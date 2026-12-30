import { z } from 'zod'
import { speedChecks, type CheckReply } from '@/lib/check'
import { limited } from '@/lib/portal/session'
import { analyse } from '@/lib/team/analyse'
import { ScanError, fetchSite, looksBlocked, normaliseUrl } from '@/lib/team/fetch-site'
import { pageSpeed } from '@/lib/team/pagespeed'

/*
  /tools/check — the public website check. Two calls, so nobody waits half a
  minute for the first answer:

    { do: 'page',  url }  fetches the page and checks it (a second or two)
    { do: 'speed', url }  asks Google for its phone speed test (up to 40 seconds)

  Anyone can call it, so: same-origin only, limited per visitor, and the fetch
  itself only ever reaches public web addresses (see fetch-site.ts). Nothing is
  stored, and the page's own HTML is never sent back.
*/

export const maxDuration = 60

const json = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const no = (message: string, status: number) => json({ ok: false, message } satisfies CheckReply, status)

function sameOrigin(request: Request) {
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return false
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

const Body = z.object({ do: z.enum(['page', 'speed']), url: z.string().min(1).max(500) })

export async function POST(request: Request) {
  if (!sameOrigin(request)) return no('Not allowed.', 403)

  let data: z.infer<typeof Body>
  try {
    const text = await request.text()
    if (text.length > 2000) throw new Error('too big')
    data = Body.parse(JSON.parse(text))
  } catch {
    return no('Type a website address first.', 400)
  }

  try {
    const url = normaliseUrl(data.url)

    if (data.do === 'speed') {
      if (await limited('tools-speed', 12, 30 * 60 * 1000)) return json({ ok: true, checks: [] })
      const sp = await pageSpeed(url.toString())
      return json({ ok: true, checks: sp ? speedChecks(sp) : [] })
    }

    if (await limited('tools-page', 12, 10 * 60 * 1000)) return no('That is a lot of checks. Wait a few minutes and try again.', 429)
    const page = await fetchSite(url)
    if (looksBlocked(page)) return no('That site turns automatic checks away, so I cannot score it. It may still work fine for real visitors.', 422)
    const r = analyse(page)
    const reply: CheckReply = r.kind === 'site' && r.seen ? { ok: true, kind: 'site', host: r.host, url: r.url, unsure: r.unsure, checks: r.checks, seen: r.seen } : { ok: true, kind: r.kind === 'social' ? 'social' : 'broken', host: r.host, url: r.url }
    return json(reply)
  } catch (e) {
    if (e instanceof ScanError) return no(e.message, 422)
    console.error('public check failed:', e instanceof Error ? e.message : e)
    return no('Something went wrong checking that site. Try again in a moment.', 500)
  }
}
