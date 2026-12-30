import { DOES } from './models'
import { PAGES } from './nav'
import { buildPackages } from './services'
import { demos } from './showcase'

/** Everything the menu's search box can find. Built from the same data the pages use. */
export type SearchItem = { href: string; title: string; kind: string; words: string }

const SEARCH_INDEX: SearchItem[] = [
  ...PAGES.map((p) => ({ href: p.href, title: p.label, kind: 'Page', words: p.label })),
  ...buildPackages.map((p) => ({
    href: `/services/${p.slug}`,
    title: `${p.name} plan`,
    kind: `${p.variable ? 'From ' : ''}£${p.monthly} a month`,
    words: [p.name, p.summary, p.bestFor, ...p.includes, 'price prices pricing cost monthly yearly management hosting website'].join(' '),
  })),
  ...demos.map((d) => ({
    href: `/demos/${d.slug}`,
    title: d.name,
    kind: 'Model website',
    words: [d.trade, d.place, DOES[d.slug], ...d.shows, ...d.points.map((x) => x.title)].join(' '),
  })),
  { href: '/tools', title: 'Check your website', kind: 'Tool', words: 'site check scan score speed google padlock phone tool seo' },
  { href: '/tools#plan', title: 'Which plan fits?', kind: 'Tool', words: 'plan finder pro ultimate custom which price jobs pay for it calculator' },
  { href: '/start', title: 'Start a project', kind: 'Request', words: 'start project build quote enquiry contact get started photos date message whatsapp' },
  { href: '/terms', title: 'Terms', kind: 'Page', words: 'terms conditions cancel refund ownership payment bank' },
  { href: '/privacy', title: 'Privacy', kind: 'Page', words: 'privacy data cookies gdpr' },
]

export function search(q: string): SearchItem[] {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  return SEARCH_INDEX.map((item) => {
    const title = item.title.toLowerCase()
    const all = `${title} ${item.words.toLowerCase()}`
    if (!terms.every((t) => all.includes(t))) return null
    const score = terms.reduce((s, t) => s + (title.includes(t) ? 3 : 1), 0)
    return { item, score }
  })
    .filter((x): x is { item: SearchItem; score: number } => x !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.item)
}
