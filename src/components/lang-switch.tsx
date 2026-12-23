'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { menu } from '@/lib/craft'
import { LANGS, LANG_COOKIE } from '@/lib/i18n'
import { Flag } from './flag'
import { useLang, useT } from './lang-provider'

/** The choice sticks for a year. */
function saveLang(code: string) {
  document.cookie = `${LANG_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`
}

/**
 * The little language chip in the header pill. Opens a short list that grows out
 * of the chip and shrinks back into it (origin-aware menu, `menu()` in
 * src/lib/craft.ts, which also looks after a click outside, Escape, the arrow
 * keys and putting focus back on the chip).
 */
export function LangSwitch() {
  const lang = useLang()
  const t = useT()
  const router = useRouter()
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const here = LANGS.find((l) => l.code === lang) ?? LANGS[0]

  useEffect(() => {
    const b = button.current
    const l = list.current
    if (!b || !l) return
    const c = menu(b, {
      menu: l,
      gap: 12,
      align: 'end',
      onSelect: (item) => {
        const code = item.dataset.lang
        if (!code) return
        saveLang(code)
        router.refresh()
      },
    })
    return () => c.destroy()
  }, [router])

  return (
    <div className="lang">
      <button ref={button} type="button" className="pillbar-chip lang-btn" aria-haspopup="listbox" aria-expanded={false} aria-label={t('Language')} title={t('Language')}>
        {here.short}
      </button>
      <ul ref={list} className="lang-pop nbc-origin" role="listbox" aria-label={t('Language')} hidden>
        {LANGS.map((l) => (
          <li key={l.code} role="option" aria-selected={l.code === lang}>
            <button type="button" lang={l.html} data-lang={l.code} className={l.code === lang ? 'on' : undefined}>
              <Flag code={l.code} fill />
              <span className="lang-name">{l.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
