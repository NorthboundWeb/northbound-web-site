'use client'

import { useSyncExternalStore } from 'react'
import { setDark } from '@/lib/clock'
import { useT } from './lang-provider'

/**
 * Light or dark, in the menu. The site is lit for the time of day, so this is
 * the sun coming up or going down: it moves the clock to the middle of the day
 * or late evening (lib/clock.ts). The new light spreads out from the button in
 * a growing circle where the browser can do that.
 */
const watch = (f: () => void) => {
  const mo = new MutationObserver(f)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => mo.disconnect()
}

export function ThemeToggle() {
  const t = useT()
  const dark = useSyncExternalStore(watch, () => document.documentElement.dataset.theme === 'dark', () => true)

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
    if (!doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return setDark(!dark)
    const r = e.currentTarget.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    doc
      .startViewTransition(() => setDark(!dark))
      .ready.then(() => document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] }, { duration: 700, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }))
      .catch(() => {})
  }

  return (
    <button type="button" className="theme-btn" onClick={toggle} aria-label={dark ? t('Switch to daytime') : t('Switch to night')} suppressHydrationWarning>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark ? <path d="M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /> : <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />}
      </svg>
    </button>
  )
}
