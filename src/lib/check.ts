/**
 * The public website check on /tools: what each check means to the person who
 * owns the site, and how the checks add up. Safe in the browser: the scanning
 * itself is src/lib/team/analyse.ts, run by src/app/tools/check/route.ts.
 *
 * The checks are sorted into the five questions a customer has, in order. The
 * page asks them like a test paper and marks the answers in pen.
 */
import type { SpeedResult } from '@/lib/team/pagespeed'

export type Check = {
  id: string
  weight: number
  /** How well it did, 0 to 1. */
  frac: number
  data?: { n?: number; ms?: number; score?: number; text?: string }
}

/** The parts of a page a customer meets, so the tools page can show them back with the marks on. */
export type Seen = {
  title: string
  desc: string
  image: string
  cta: string
  tel: boolean
  number: boolean
  form: boolean
  whatsapp: boolean
  email: boolean
  price: string
  photos: number
  ms: number
}

export type CheckReply =
  | { ok: true; kind: 'site'; host: string; url: string; unsure: boolean; checks: Check[]; seen: Seen }
  | { ok: true; kind: 'social'; host: string; url: string }
  | { ok: true; kind: 'broken'; host: string; url: string }
  | { ok: false; message: string }

/** Google's answers as checks. `speed` replaces the rough one made from how long the page took to answer. */
export function speedChecks(sp: Pick<SpeedResult, 'performance' | 'accessibility' | 'lcpMs'>): Check[] {
  const out: Check[] = []
  const p = sp.performance
  if (p != null) out.push({ id: 'speed', weight: 12, frac: p >= 0.9 ? 1 : p, data: { score: Math.round(p * 100), ms: sp.lcpMs ?? undefined } })
  const a = sp.accessibility
  if (a != null) out.push({ id: 'a11y', weight: 3, frac: a >= 0.9 ? 1 : a, data: { score: Math.round(a * 100) } })
  return out
}

export const PASS = 0.75

export const STEPS = [
  { id: 'find', label: 'Find', q: 'Can people find you?', weak: 'being found on Google', ids: ['title', 'desc', 'h1', 'schema', 'words', 'og', 'alt'] },
  { id: 'open', label: 'Open', q: 'Does it open well on a phone?', weak: 'how it opens on a phone', ids: ['mobile', 'speed', 'https', 'a11y'] },
  { id: 'trust', label: 'Trust', q: 'Does it make people trust you?', weak: 'building trust', ids: ['reviews', 'photos', 'fresh', 'icon'] },
  { id: 'answers', label: 'Answers', q: 'Does it answer what people ask first?', weak: 'answering what customers ask first', ids: ['prices', 'hours'] },
  { id: 'contact', label: 'Contact', q: 'Is it easy to get in touch?', weak: 'getting in touch', ids: ['call', 'cta', 'contact'] },
] as const

const secs = (ms?: number) => (ms ? (ms / 1000).toFixed(1) : '')

type Copy = { good: string; bad: (d: NonNullable<Check['data']>) => [title: string, fix: string] }

const COPY: Record<string, Copy> = {
  title: {
    good: 'A clear title on Google',
    bad: (d) => [
      d.text ? 'Your title on Google is weak' : 'Google has no title for you',
      d.text ? `It reads “${d.text}”. Say what you do and where, like “Plumber in Andover”, then your name.` : 'Add a page title that says what you do and where, then your name.',
    ],
  },
  desc: {
    good: 'A summary under your name on Google',
    bad: (d) => [
      d.n ? 'Your Google summary is the wrong length' : 'No summary for Google to show',
      d.n ? `It is ${d.n} characters. Between 50 and 160 shows best.` : 'Google picks a random bit of your page instead. Write one or two sentences that sell what you do.',
    ],
  },
  h1: { good: 'A clear main heading', bad: () => ['No main heading', 'The first big line should say what you do, for visitors and for Google.'] },
  schema: { good: 'Business details Google can read', bad: () => ['Google cannot read your business details', 'Your name, area and hours can be marked up in the code, which helps with “near me” searches.'] },
  words: { good: 'Enough to read', bad: () => ['There is very little to read', 'Describe each service in a few plain sentences, so people and Google know what you offer.'] },
  og: { good: 'A picture when your link is shared', bad: () => ['No picture when your link is shared', 'On WhatsApp and Facebook your link shows up plain. Add a share image.'] },
  alt: { good: 'Photos described for Google', bad: (d) => ['Photos have no descriptions', `${d.n ? `${d.n} of your images have` : 'Your images have'} no description. A few words each helps Google and people using screen readers.`] },
  mobile: { good: 'Set up for phones', bad: () => ['Not set up for phones', 'It shows as a tiny desktop page people have to pinch and zoom. It needs a layout that rearranges for small screens.'] },
  speed: {
    good: 'Quick to load',
    bad: (d) =>
      d.score != null
        ? ['Slow on a phone', `Google gives its phone speed ${d.score} out of 100${d.ms ? `, with the main content showing after about ${secs(d.ms)} seconds` : ''}. Large photos are a common cause, so start by shrinking those.`]
        : ['Slow to answer', `The page took ${secs(d.ms)} seconds to come back. Ask your host about it, or cut down what loads first.`],
  },
  https: { good: 'Secure, with the padlock', bad: () => ['Browsers say “Not secure”', 'People get a warning before they read a word. Ask your host to switch on an SSL certificate. Many include one.'] },
  a11y: { good: 'Easy to read and use', bad: (d) => ['Hard to use for some people', `Google scores this ${d.score} out of 100. Faint text and buttons without labels are the usual causes.`] },
  reviews: { good: 'Reviews on the page', bad: () => ['No reviews on the page', 'Put your two or three best Google reviews where people will see them.'] },
  photos: { good: 'Plenty of photos', bad: (d) => [d.n ? 'Hardly any photos' : 'No photos', 'Add photos of your own work. They show you are real faster than any wording.'] },
  fresh: { good: 'Looks up to date', bad: (d) => ['It looks out of date', `The bottom of the page says ${d.n}. Old dates make people wonder if you are still trading.`] },
  icon: { good: 'Your icon in the browser tab', bad: () => ['No icon in the browser tab', 'A small version of your logo helps people find your tab again.'] },
  prices: { good: 'Prices, or a price guide', bad: () => ['No prices', 'Even a “from” price helps people decide to get in touch.'] },
  hours: { good: 'Opening hours', bad: () => ['No opening hours', '“Are they open?” is one of the first things people look for. Put your hours on the page.'] },
  call: {
    good: 'A number people can tap to call',
    bad: (d) => [d.n ? 'Your number cannot be tapped' : 'No phone number on the page', d.n ? 'On a phone it has to be copied out. Make it a tap-to-call link.' : 'Many people look for a number first. Add one they can tap.'],
  },
  cta: { good: 'A clear next step', bad: () => ['No clear next step', 'Tell people what to do: book, call or get a quote. Use one obvious button near the top.'] },
  contact: { good: 'More than one way to reach you', bad: (d) => [d.text ? 'Only one way to reach you' : 'No form, WhatsApp or email', d.text ? `It is just ${d.text}. Add a short form or a WhatsApp button for people who prefer it.` : 'Add at least one, for people who would rather not ring.'] },
}

export type Finding = { id: string; title: string; fix: string; cost: number }

export const goodLine = (c: Check) => COPY[c.id]?.good ?? ''

export function badLine(c: Check): Finding {
  const [title, fix] = COPY[c.id]?.bad(c.data ?? {}) ?? [c.id, '']
  return { id: c.id, title, fix, cost: c.weight * (1 - c.frac) }
}

/** 0 to 1 over a set of checks, weighted; null when none of them ran. */
export function rate(checks: Check[]): number | null {
  const total = checks.reduce((a, c) => a + c.weight, 0)
  return total ? checks.reduce((a, c) => a + c.weight * c.frac, 0) / total : null
}

export type Step = { id: string; label: string; q: string; weak: string; rate: number; good: Check[]; fix: Finding[] }

export type Report = { score: number; steps: Step[]; weakest: number; first: Finding[]; verdict: string }

export function report(checks: Check[]): Report {
  const steps: Step[] = STEPS.map((s) => {
    const mine = checks.filter((c) => (s.ids as readonly string[]).includes(c.id))
    return {
      id: s.id,
      label: s.label,
      q: s.q,
      weak: s.weak,
      rate: rate(mine) ?? 0,
      good: mine.filter((c) => c.frac >= PASS),
      fix: mine.filter((c) => c.frac < PASS).map(badLine).sort((a, b) => b.cost - a.cost),
    }
  })
  const score = Math.round((rate(checks) ?? 0) * 100)
  const weakest = steps.reduce((low, s, i) => (s.rate < steps[low].rate ? i : low), 0)
  const first = steps.flatMap((s) => s.fix).sort((a, b) => b.cost - a.cost).slice(0, 3)
  const verdict = first.length === 0 ? 'I found nothing worth fixing on this page.' : score >= 80 ? 'It does the main jobs well.' : score >= 60 ? 'The basics are there, with some gaps.' : score >= 40 ? 'It makes customers work harder than they should.' : 'It needs a proper look.'
  return { score, steps, weakest, first, verdict }
}
