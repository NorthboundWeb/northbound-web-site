/**
 * Turns a fetched page (plus Google's speed test, when it answers) into a
 * score out of 100, what we'd keep and what we'd change. Pure: no network,
 * so it can be tested on saved pages.
 *
 * Each check is worth points, weighted by how much it matters to a customer
 * finding a local business on their phone. Checks that couldn't run (Google's
 * test timed out) are left out of the total rather than counted as fails.
 */
import { speedChecks, type Check, type Seen } from '@/lib/check'
import type { SpeedResult } from './pagespeed'

export type Finding = { id: string; title: string; detail: string; weight: number }

export type ScanResult = {
  url: string
  host: string
  /** The page's own title, used to guess the business name when saving a client. */
  title: string
  score: number
  grade: 'Strong' | 'Decent' | 'Weak' | 'Poor'
  verdict: string
  pitch: string
  keep: Finding[]
  change: Finding[]
  facts: { label: string; value: string }[]
  notes: string[]
  /** True when the page couldn't be read properly, so the score is a rough guess. */
  unsure: boolean
  scannedAt: string
  /** What sort of page answered: only `site` was really checked. */
  kind: 'site' | 'social' | 'broken'
  /** Every check that ran, for the public tools page, which has its own wording (src/lib/check.ts). */
  checks: Check[]
  /** What a customer would see, for the public page to show back. Only on `site`. */
  seen?: Seen
}

export type ScanInput = {
  requestedUrl: string
  finalUrl: string
  status: number
  headers: Record<string, string>
  html: string
  bytes: number
  ms: number
  truncated?: boolean
  httpUpgrades?: boolean | null
  speed?: SpeedResult | null
  now?: Date
}

const SOCIAL = /(^|\.)(facebook\.com|fb\.me|instagram\.com|linktr\.ee|tiktok\.com|x\.com|twitter\.com|linkedin\.com|yell\.com|checkatrade\.com|google\.com|business\.site|g\.page)$/i

const BUILDERS: [RegExp, string][] = [
  [/static\.wixstatic\.com|wix\.com Website Builder|_wixCssImports|X-Wix-/i, 'Wix'],
  [/squarespace(-cdn)?\.com|Squarespace/i, 'Squarespace'],
  [/cdn\.shopify\.com|Shopify\.theme/i, 'Shopify'],
  [/wp-content\/|wp-includes\/|generator" content="WordPress/i, 'WordPress'],
  [/img1\.wsimg\.com|GoDaddy Website Builder/i, 'GoDaddy'],
  [/webflow\.(com|io)|data-wf-site/i, 'Webflow'],
  [/weebly\.com|editmysite\.com/i, 'Weebly'],
  [/jimdo(cdn)?\.com/i, 'Jimdo'],
  [/framerusercontent\.com|framer\.com\/m\//i, 'Framer'],
  [/sites\.google\.com|gstatic\.com\/sites/i, 'Google Sites'],
  [/_next\/static/i, 'Next.js (custom built)'],
  [/one\.com|ionos|1and1/i, 'Hosting-company builder'],
]

const decode = (s: string) =>
  s
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&pound;|&#163;/gi, '£')
    .replace(/&copy;|&#169;/gi, '©')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&#8217;/gi, '’')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n) || 32))

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

function attr(tag: string, name: string) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))
  return m ? decode(m[2] ?? m[3] ?? m[4] ?? '').trim() : null
}

function metaContent(html: string, key: string) {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? []
  for (const t of tags) {
    const n = (attr(t, 'name') ?? attr(t, 'property') ?? '').toLowerCase()
    if (n === key) return attr(t, 'content')
  }
  return null
}

function visibleText(html: string) {
  return decode(
    html
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(script|style|noscript|svg|template|iframe)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim()
}

const CTA = /\b(book|booking|quote|call( us| now)?|contact|enquir|enquire|order|get in touch|message|whatsapp|reserve|appointment|request|buy|shop now|get started|free estimate)\b/i

export function analyse(input: ScanInput): ScanResult {
  const now = input.now ?? new Date()
  const final = new URL(input.finalUrl)
  const host = final.hostname.replace(/^www\./, '')
  const html = input.html
  const text = visibleText(html)
  const words = text ? text.split(' ').filter((w) => /[a-z]/i.test(w)).length : 0
  const lower = html.toLowerCase()

  const checks: { id: string; weight: number; earned: number; data?: Check['data']; keep?: [string, string]; change?: [string, string] }[] = []
  const add = (id: string, weight: number, ok: boolean | number, keep: [string, string] | null, change: [string, string] | null, data?: Check['data']) => {
    const frac = typeof ok === 'number' ? Math.max(0, Math.min(1, ok)) : ok ? 1 : 0
    checks.push({ id, weight, earned: weight * frac, data, keep: frac >= 0.75 && keep ? keep : undefined, change: frac < 0.75 && change ? change : undefined })
  }
  const notes: string[] = []
  const facts: { label: string; value: string }[] = []

  // A social page or listing, not a website.
  if (SOCIAL.test(final.hostname)) {
    return {
      url: input.finalUrl,
      host,
      title: '',
      score: 5,
      grade: 'Poor',
      verdict: 'This is a social page or listing, not a website of their own.',
      pitch: 'Great lead: they have no website. Pitch a first site.',
      keep: [{ id: 'social', title: 'They’re active online', detail: 'They already have a page people can find. Their photos and reviews from it can go on a proper site.', weight: 1 }],
      change: [{ id: 'own-site', title: 'Get a website of their own', detail: 'A social page can’t show up properly on Google for their trade and town, and they don’t control it. A simple site with their number, hours, prices and photos fixes that.', weight: 1 }],
      facts: [{ label: 'Address', value: input.finalUrl }],
      notes: [],
      unsure: false,
      scannedAt: now.toISOString(),
      kind: 'social',
      checks: [],
    }
  }

  // 1. Secure
  const https = final.protocol === 'https:'
  add('https', 8, https, ['Secure (https)', 'Browsers show the padlock, so visitors aren’t warned off.'], ['Not secure (no https)', 'Browsers label it “Not secure”. That puts people off, especially on forms.'])
  if (https && input.httpUpgrades === false) notes.push('The plain http:// address doesn’t forward to https.')

  // 2. Phones
  const viewport = metaContent(html, 'viewport') ?? ''
  const mobile = /width\s*=\s*device-width/i.test(viewport)
  add('mobile', 10, mobile, ['Set up for phones', 'The page fits a phone screen instead of shrinking a desktop layout.'], ['Not built for phones', 'There’s no mobile setup, so on a phone it shows as a tiny desktop page people have to pinch and zoom.'])

  // 3. Speed (Google), or a rough stand-in if Google didn't answer.
  const sp = input.speed ?? null
  if (sp?.performance != null) {
    const p = sp.performance
    const lcp = sp.lcpMs != null ? ` Main content shows after about ${(sp.lcpMs / 1000).toFixed(1)}s.` : ''
    const [speedCheck] = speedChecks(sp)
    add('speed', speedCheck.weight, speedCheck.frac, ['Fast on mobile', `Google’s mobile speed score is ${Math.round(p * 100)}/100.${lcp}`], [
      p < 0.5 ? 'Slow on mobile' : 'Could load faster on mobile',
      `Google’s mobile speed score is ${Math.round(p * 100)}/100.${lcp} Slow pages lose people before they see anything.`,
    ], speedCheck.data)
    facts.push({ label: 'Google speed (mobile)', value: `${Math.round(p * 100)}/100` })
  } else {
    notes.push('Google’s speed test didn’t answer in time, so speed is judged from the page size and response time only.')
    const heavy = input.bytes > 400_000 || input.ms > 2500
    add('speed', 6, !heavy, ['Responds quickly', `The page came back in ${(input.ms / 1000).toFixed(1)}s.`], ['Slow to respond', `The page took ${(input.ms / 1000).toFixed(1)}s to come back${input.bytes > 400_000 ? ` and its HTML alone is ${Math.round(input.bytes / 1024)} KB` : ''}.`], { ms: input.ms })
  }
  if (sp?.accessibility != null) {
    const a = sp.accessibility
    add('a11y', 3, a >= 0.9 ? 1 : a, ['Easy to use for everyone', `Google’s accessibility score is ${Math.round(a * 100)}/100.`], ['Hard to use for some visitors', `Google’s accessibility score is ${Math.round(a * 100)}/100: things like low-contrast text or unlabelled buttons.`])
  }

  // 4. Phone number / tap to call
  const telLinks = (html.match(/href\s*=\s*["']tel:[^"']+/gi) ?? []).length
  const phoneInText = /(\+44\s?\(?0?\)?\s?|\b0)(\d[\s-]?){9,10}\b/.test(text)
  const whatsapp = /wa\.me\/|api\.whatsapp\.com|whatsapp/i.test(lower)
  if (telLinks) add('call', 8, true, ['Tap-to-call number', 'Customers on a phone can ring with one tap.'], null)
  else if (phoneInText) add('call', 8, 0.4, null, ['Phone number isn’t tappable', 'The number is there, but on a phone it has to be copied out. A tap-to-call link gets more calls.'], { n: 1 })
  else add('call', 8, whatsapp ? 0.5 : 0, null, ['No phone number on the page', whatsapp ? 'There’s WhatsApp, but no number to ring. Some customers just want to call.' : 'Customers can’t see a number to call. That’s the first thing most local customers look for.'], { n: 0 })

  // 5. A clear next step
  const ctas: string[] = []
  for (const m of html.matchAll(/<(a|button)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const t = visibleText(m[2]).replace(/\s+/g, ' ').trim()
    if (t && t.length <= 40 && CTA.test(t)) ctas.push(t)
    if (ctas.length >= 8) break
  }
  const firstCta = ctas[0]
  add('cta', 8, ctas.length > 0, ['Clear next step', `There’s an obvious button to act on${firstCta ? `, like “${clip(firstCta, 30)}”` : ''}.`], ['No clear next step', 'Nothing tells people what to do next: book, call, get a quote. One clear button near the top makes a big difference.'])

  // 6. Ways to get in touch
  const form = /<form\b/i.test(html)
  const mailto = /href\s*=\s*["']mailto:/i.test(html)
  const routes = [form && 'a form', whatsapp && 'WhatsApp', mailto && 'email', telLinks > 0 && 'phone'].filter(Boolean) as string[]
  add('contact', 6, routes.length >= 2 ? 1 : routes.length === 1 ? 0.6 : 0, ['Easy to get in touch', `People can reach them by ${routes.join(', ')}.`], [routes.length ? 'Only one way to get in touch' : 'No easy way to get in touch', routes.length ? `Only ${routes[0]}. Adding a quick enquiry form or WhatsApp button catches people who won’t call.` : 'No form, WhatsApp or email link on the page.'], { text: routes.join(', ') })

  // 7. Opening hours
  const hours =
    /opening\s*hours|open(ing)?\s*times|business\s*hours|"openingHours|openingHoursSpecification/i.test(html) ||
    /\b(mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?)\b[^.]{0,30}\b\d{1,2}([:.]\d{2})?\s*(am|pm)?\s*(-|–|to|until|till)\s*\d{1,2}/i.test(text)
  add('hours', 5, hours, ['Opening hours shown', 'People can see when they’re open without ringing.'], ['No opening hours', '“Are they open?” is one of the first things people check. If the site doesn’t say, they ring someone who does.'])

  // 8. Prices
  const prices = /£\s?\d/.test(text)
  add('prices', 5, prices, ['Shows prices', 'A rough idea of cost up front brings in the right enquiries.'], ['No prices or price guide', 'Even a “from £…” guide helps people decide to get in touch, and puts off time-wasters.'])

  // 9. Reviews
  const reviews = /\b(reviews?|testimonials?|trustpilot|checkatrade|rated \d|5[\s-]star|five[\s-]star|what (our )?(customers|clients) say)\b|★/i.test(text) || /aggregateRating/i.test(html)
  add('reviews', 6, reviews, ['Shows reviews', 'Customers can see what other people thought. That builds trust fast.'], ['No reviews on the site', 'People trust other customers more than the business itself. Their best Google reviews should be on the page.'])

  // 10. Photos and alt text
  const imgs = html.match(/<img\b[^>]*>/gi) ?? []
  const realImgs = imgs.filter((t) => !/(width|height)\s*=\s*["']?1["'\s>]/i.test(t) && !/\.svg(\?|["'])/i.test(t))
  const bgImgs = (html.match(/background(-image)?\s*:\s*url\(/gi) ?? []).length
  const photoCount = realImgs.length + Math.min(bgImgs, 6)
  add('photos', 5, photoCount >= 4 ? 1 : photoCount >= 2 ? 0.5 : 0, ['Plenty of photos', `About ${photoCount} images on the page. Real photos of the work sell it.`], ['Hardly any photos', photoCount ? `Only ${photoCount} image${photoCount === 1 ? '' : 's'}. Photos of their own work are the quickest way to show they’re the real deal.` : 'No photos at all. Photos of their own work are the quickest way to show they’re the real deal.'], { n: photoCount })
  if (realImgs.length >= 3) {
    const withAlt = realImgs.filter((t) => (attr(t, 'alt') ?? '').length > 0).length
    const cover = withAlt / realImgs.length
    add('alt', 3, cover >= 0.8 ? 1 : cover, null, ['Images have no descriptions', `${realImgs.length - withAlt} of ${realImgs.length} images have no alt text. That hurts Google image search and screen readers.`], { n: realImgs.length - withAlt })
  }

  // 11. Title and description (how they look on Google)
  const title = decode((html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim())
  const goodTitle = title.length >= 10 && title.length <= 70 && !/^(home|untitled|welcome|index)$/i.test(title)
  add('title', 5, goodTitle ? 1 : title ? 0.4 : 0, ['Good page title', `Shows on Google as “${clip(title, 60)}”.`], title ? ['Weak page title', `Google shows “${clip(title, 60)}”. It should say what they do and where, like “Plumber in Andover | Name”.`] : ['No page title', 'Google has no title to show, so it makes one up.'], { text: clip(title, 60) })
  const desc = metaContent(html, 'description') ?? ''
  add('desc', 4, desc.length >= 50 && desc.length <= 170 ? 1 : desc ? 0.5 : 0, ['Good Google description', 'There’s a written summary for search results.'], [desc ? 'Google description needs work' : 'No Google description', desc ? `It’s ${desc.length} characters; 50–160 reads best in search results.` : 'Search results show a random bit of the page instead of a summary that sells them.'], { n: desc.length })

  // 12. Main heading
  const h1s = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi) ?? []).map((h) => visibleText(h)).filter(Boolean)
  add('h1', 3, h1s.length >= 1, h1s[0] ? ['Clear main heading', `“${clip(h1s[0], 60)}”`] : null, ['No main heading', 'The page has no H1, so it’s less clear to visitors and Google what it’s about.'])

  // 13. Local business details for Google
  const schema = /application\/ld\+json/i.test(html) && /"@type"\s*:\s*"[^"]*(LocalBusiness|Organization|Store|Restaurant|Cafe|Bakery|Plumber|Electrician|HomeAndConstructionBusiness|ProfessionalService|AutoRepair|BeautySalon|HairSalon|Dentist|Contractor|RoofingContractor|GeneralContractor)/i.test(html)
  add('schema', 3, schema, ['Business details marked up for Google', 'Name, address and hours are in a format Google reads directly.'], ['Nothing marked up for Google', 'No business schema, so Google has less to go on for local searches like “[trade] near me”.'])

  // 14. Share preview
  const ogImage = metaContent(html, 'og:image')
  add('og', 3, !!ogImage, ['Looks good when shared', 'Links sent on WhatsApp or Facebook show a picture.'], ['No picture when shared', 'Links sent on WhatsApp or Facebook show no image, so they’re easy to scroll past.'])

  // 15. Up to date
  const years = [...text.matchAll(/(?:©|copyright)\s*(?:\d{4}\s*[-–]\s*)?(\d{4})/gi)].map((m) => Number(m[1])).filter((y) => y > 1995 && y <= now.getFullYear() + 1)
  if (years.length) {
    const y = Math.max(...years)
    const fresh = y >= now.getFullYear() - 1
    add('fresh', 4, fresh, ['Looks up to date', `The footer says © ${y}.`], ['Looks out of date', `The footer still says © ${y}. Old dates make people wonder if they’re still trading.`], { n: y })
    facts.push({ label: 'Footer year', value: String(y) })
  }

  // 16. Enough to read
  if (words < 120) add('words', 3, false, null, ['Very little on the page', `About ${words} words. Not much for customers to read or for Google to rank.`])

  // 17. Favicon
  const icon = /<link\b[^>]*rel\s*=\s*["'][^"']*icon[^"']*["']/i.test(html)
  add('icon', 2, icon, null, ['No tab icon', 'There’s no favicon, the little logo in the browser tab and bookmarks.'])

  // What the public page shows back to the owner. Text only, plus one https image address.
  let image = ''
  try {
    const u = ogImage ? new URL(ogImage, final) : null
    if (u?.protocol === 'https:' && u.href.length < 1000) image = u.href
  } catch {}
  const seen: Seen = {
    title: clip(title, 70),
    desc: clip(desc, 170),
    image,
    cta: clip(ctas.find((t) => !/whatsapp/i.test(t)) ?? firstCta ?? '', 28),
    tel: telLinks > 0,
    number: phoneInText,
    form,
    whatsapp,
    email: mailto,
    price: clip(text.match(/(?:from\s+)?£\s?\d[\d,]*(?:\.\d{2})?/i)?.[0] ?? '', 20),
    photos: photoCount,
    ms: input.ms,
  }

  // Score
  const total = checks.reduce((a, c) => a + c.weight, 0)
  const earned = checks.reduce((a, c) => a + c.earned, 0)
  let score = total ? Math.round((earned / total) * 100) : 0
  const broken = input.status >= 400
  if (broken) score = Math.min(score, 10)

  // JavaScript-built pages show little in their raw HTML, so the checks can't see much.
  const scripts = (html.match(/<script\b/gi) ?? []).length
  const unsure = !broken && words < 60 && scripts > 5
  if (input.truncated) notes.push('The page is very large, so only the first 3 MB was checked.')

  const grade: ScanResult['grade'] = score >= 80 ? 'Strong' : score >= 60 ? 'Decent' : score >= 40 ? 'Weak' : 'Poor'
  let verdict = {
    Strong: 'A strong website. It does the main jobs well.',
    Decent: 'A decent website with a few gaps that are probably costing them enquiries.',
    Weak: 'A weak website. Customers can find them, but the site makes it harder than it should be to pick them.',
    Poor: 'A poor website. On a phone it’s likely doing more harm than good.',
  }[grade]
  let pitch = {
    Strong: 'Hard sell. Lead with management or one specific improvement, not a rebuild.',
    Decent: 'Worth a message. Pitch the top two or three changes.',
    Weak: 'Good lead. Pitch a rebuild.',
    Poor: 'Great lead. Pitch a rebuild.',
  }[grade]

  if (broken) {
    verdict = `The site is broken right now. It answered with an error (${input.status}), so customers see nothing useful.`
    pitch = 'Open it on your own phone first. If it’s broken for you too, telling them is a strong way in.'
  } else if (unsure) {
    verdict = 'We couldn’t read this site properly, so treat the score as a rough guess. It builds its pages with JavaScript, which hides the content from this check.'
    pitch = 'Open the site and judge it by eye before you pitch.'
  }

  const builder = BUILDERS.find(([re]) => re.test(html) || Object.entries(input.headers).some(([k, v]) => re.test(`${k}: ${v}`)))?.[1]
  facts.unshift({ label: 'Address', value: input.finalUrl })
  if (builder) facts.push({ label: 'Built with', value: builder })
  facts.push({ label: 'Response', value: `${(input.ms / 1000).toFixed(1)}s, ${Math.max(1, Math.round(input.bytes / 1024))} KB of HTML` })
  if (sp?.seo != null) facts.push({ label: 'Google SEO score', value: `${Math.round(sp.seo * 100)}/100` })

  const toFinding = (c: (typeof checks)[number], which: 'keep' | 'change'): Finding | null => {
    const t = c[which]
    return t ? { id: c.id, title: t[0], detail: t[1], weight: c.weight } : null
  }
  const byWeight = (a: Finding, b: Finding) => b.weight - a.weight
  const keep = checks.map((c) => toFinding(c, 'keep')).filter((x): x is Finding => !!x).sort(byWeight)
  const change = checks
    .map((c) => {
      const f = toFinding(c, 'change')
      return f ? { ...f, weight: c.weight - c.earned } : null
    })
    .filter((x): x is Finding => !!x)
    .sort(byWeight)

  if (broken) {
    return { url: input.finalUrl, host, title, score, grade, verdict, pitch, keep: [], change: [{ id: 'broken', title: `Fix the broken site (error ${input.status})`, detail: 'Nothing else matters until the page loads. Open it yourself to confirm before you mention it.', weight: 100 }], facts, notes, unsure: false, scannedAt: now.toISOString(), kind: 'broken', checks: [] }
  }
  return { url: input.finalUrl, host, title, score, grade, verdict, pitch, keep, change, facts, notes, unsure, scannedAt: now.toISOString(), kind: 'site', seen, checks: checks.map((c) => ({ id: c.id, weight: c.weight, frac: c.weight ? c.earned / c.weight : 0, data: c.data })) }
}
