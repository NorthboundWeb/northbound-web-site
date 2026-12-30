'use client'

import { usePathname } from 'next/navigation'
import Link from '@/components/turn-link'
import { PAGES } from '@/lib/nav'
import { useT } from './lang-provider'
import { LogoLink } from './logo-link'

/** The top of every page: the mark, and on a wide screen the pages beside it. It scrolls away; the bar at the bottom stays (dock.tsx). */
export function SiteTop() {
  const t = useT()
  const pathname = usePathname()
  return (
    <header className="top-site">
      <LogoLink />
      <nav aria-label={t('Pages')}>
        {PAGES.slice(1).map((p) => (
          <Link key={p.href} href={p.href} aria-current={pathname === p.href || pathname.startsWith(`${p.href}/`) ? 'page' : undefined}>
            {t(p.label)}
          </Link>
        ))}
      </nav>
    </header>
  )
}
