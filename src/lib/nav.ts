/** The site's pages, used by the menu and the footer. */
export const PAGES = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/work', label: 'Work' },
  { href: '/about', label: 'About' },
  { href: '/tools', label: 'Tools' },
  { href: '/start', label: 'Start a project' },
] as const

/** What a page is called, from its address: what the letter roll spells out on the way there. */
const OTHER: Record<string, string> = { '/email': 'Email me', '/privacy': 'Privacy', '/terms': 'Terms', '/store': 'Store', '/portal': 'Client area' }

export function pageName(path: string): string {
  const known = PAGES.find((p) => p.href === path)?.label ?? OTHER[path]
  if (known) return known
  const last = path.split('/').filter(Boolean).pop() ?? ''
  const words = decodeURIComponent(last).replace(/-/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** The line that rolls in under the name. Each is said on the page it belongs to. */
const LINES: Record<string, string> = {
  '/': 'Websites that get you found.',
  '/services': 'One price on each.',
  '/work': 'Twelve working sites.',
  '/about': 'Small on purpose.',
  '/tools': 'See what to fix.',
  '/start': 'Tell me what you need',
}
export const pageLine = (path: string): string => LINES[path] ?? ''

export const SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com/northboundweb.uk' },
] as const
