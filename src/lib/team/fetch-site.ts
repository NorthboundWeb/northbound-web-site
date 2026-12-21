/**
 * Fetches a public web page for the website check, server-side.
 *
 * Because the server fetches whatever URL is typed in, every hop is checked:
 * only http(s) on ports 80/443, and the host must resolve to public addresses
 * only (no localhost, private ranges, link-local or cloud metadata). Redirects
 * are followed by hand, up to 5, each one checked again. The body is capped.
 */
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

export type FetchedPage = {
  requestedUrl: string
  finalUrl: string
  status: number
  headers: Record<string, string>
  html: string
  bytes: number
  ms: number
  redirects: number
  truncated: boolean
}

export class ScanError extends Error {}

const MAX_BYTES = 3 * 1024 * 1024
const MAX_REDIRECTS = 5
const TIMEOUT_MS = 15_000
const UA = 'Mozilla/5.0 (compatible; NorthboundWebsiteCheck/1.0; +https://northboundweb.co.uk)'

/** Turns what someone typed ("rosiescafe.co.uk", "www.x.com/menu") into a URL. */
export function normaliseUrl(input: string): URL {
  let s = input.trim()
  if (!s) throw new ScanError('Type a website address first.')
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s
  let u: URL
  try {
    u = new URL(s)
  } catch {
    throw new ScanError('That doesn’t look like a website address.')
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new ScanError('Only http and https addresses can be checked.')
  if (u.username || u.password) throw new ScanError('Addresses with a username or password can’t be checked.')
  if (!u.hostname.includes('.') && !isIP(u.hostname)) throw new ScanError('That doesn’t look like a website address.')
  u.hash = ''
  return u
}

function v4ToInt(ip: string) {
  return ip.split('.').reduce((n, p) => n * 256 + Number(p), 0)
}

const V4_BLOCKED: [string, number][] = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
]

/** True for any address the scanner must never connect to. */
export function isBlockedAddress(ip: string): boolean {
  const v = isIP(ip)
  if (v === 4) {
    const n = v4ToInt(ip)
    return V4_BLOCKED.some(([base, bits]) => {
      const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0
      return ((n & mask) >>> 0) === ((v4ToInt(base) & mask) >>> 0)
    })
  }
  if (v === 6) {
    const a = ip.toLowerCase()
    if (a === '::' || a === '::1') return true
    const mapped = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
    if (mapped) return isBlockedAddress(mapped[1])
    if (/^::ffff:[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(a)) return true
    const first = parseInt(a.split(':')[0] || '0', 16)
    if ((first & 0xfe00) === 0xfc00) return true // fc00::/7 unique local
    if ((first & 0xffc0) === 0xfe80) return true // fe80::/10 link local
    if ((first & 0xff00) === 0xff00) return true // multicast
    if (a.startsWith('64:ff9b:') || a.startsWith('2001:db8:')) return true
    return false
  }
  return true
}

async function assertPublic(u: URL) {
  if (u.port && u.port !== '80' && u.port !== '443') throw new ScanError('Only normal web ports (80 and 443) can be checked.')
  const host = u.hostname.replace(/^\[|\]$/g, '')
  if (/^(localhost|.*\.localhost|.*\.local|.*\.internal)$/i.test(host)) throw new ScanError('That address isn’t a public website.')
  let addrs: { address: string }[]
  try {
    addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true })
  } catch {
    throw new ScanError('Couldn’t find that website. Check the address is spelt right.')
  }
  if (!addrs.length || addrs.some((a) => isBlockedAddress(a.address))) throw new ScanError('That address isn’t a public website.')
}

async function readCapped(res: Response): Promise<{ text: string; bytes: number; truncated: boolean }> {
  if (!res.body) return { text: '', bytes: 0, truncated: false }
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let bytes = 0
  let truncated = false
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.byteLength
    if (bytes > MAX_BYTES) {
      chunks.push(value.subarray(0, value.byteLength - (bytes - MAX_BYTES)))
      truncated = true
      await reader.cancel().catch(() => {})
      break
    }
    chunks.push(value)
  }
  const buf = Buffer.concat(chunks.map((c) => Buffer.from(c)))
  return { text: new TextDecoder('utf-8', { fatal: false }).decode(buf), bytes: Math.min(bytes, MAX_BYTES), truncated }
}

export async function fetchSite(input: string | URL): Promise<FetchedPage> {
  let url = typeof input === 'string' ? normaliseUrl(input) : input
  const requestedUrl = url.toString()
  const started = Date.now()
  const signal = AbortSignal.timeout(TIMEOUT_MS)
  let redirects = 0
  for (;;) {
    await assertPublic(url)
    let res: Response
    try {
      res = await fetch(url, {
        redirect: 'manual',
        signal,
        headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5', 'accept-language': 'en-GB,en;q=0.8' },
        cache: 'no-store',
      })
    } catch (e) {
      if (signal.aborted) throw new ScanError('The website took too long to answer (over 15 seconds).')
      if (url.protocol === 'https:' && redirects === 0) {
        // Some small-business sites still have no working https. Try http once so we can report it.
        url = new URL(url.toString().replace(/^https:/, 'http:'))
        redirects++
        continue
      }
      throw new ScanError('Couldn’t connect to that website. ' + (e instanceof Error && /certificate|ssl|tls/i.test(String(e.cause ?? e.message)) ? 'Its security certificate looks broken.' : 'It may be down.'))
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      if (++redirects > MAX_REDIRECTS) throw new ScanError('The website redirects too many times.')
      url = new URL(res.headers.get('location') as string, url)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new ScanError('The website redirects somewhere that can’t be checked.')
      await res.body?.cancel().catch(() => {})
      continue
    }
    const type = res.headers.get('content-type') ?? ''
    if (type && !/html|xml|text\/plain/i.test(type)) {
      await res.body?.cancel().catch(() => {})
      throw new ScanError('That address leads to a file, not a web page, so there’s nothing to check. Make sure it’s their website address.')
    }
    const { text, bytes, truncated } = await readCapped(res)
    const headers: Record<string, string> = {}
    res.headers.forEach((v, k) => (headers[k] = v))
    return { requestedUrl, finalUrl: url.toString(), status: res.status, headers, html: text, bytes, ms: Date.now() - started, redirects, truncated }
  }
}

/** Does the plain http:// version of this host send people on to https? */
export async function httpUpgrades(host: string): Promise<boolean | null> {
  try {
    const u = new URL('http://' + host + '/')
    await assertPublic(u)
    const res = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(6000), headers: { 'user-agent': UA }, cache: 'no-store' })
    await res.body?.cancel().catch(() => {})
    const loc = res.headers.get('location') ?? ''
    return res.status >= 300 && res.status < 400 && /^https:/i.test(new URL(loc, u).toString())
  } catch {
    return null
  }
}

/**
 * True when the site turned our check away (bot protection, a login wall or a
 * rate limit) rather than serving its real page. Those can't be scored, and
 * must never be reported as "broken": the site works fine for real visitors.
 */
export function looksBlocked(page: Pick<FetchedPage, 'status' | 'headers' | 'html'>): boolean {
  if ([401, 403, 406, 407, 429, 451, 503].includes(page.status)) return true
  if (page.headers['cf-mitigated']) return true
  const title = (page.html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim()
  return /^(just a moment|attention required|access denied|are you a robot|security check|verifying you are human|pardon our interruption|403 forbidden)/i.test(title)
}
