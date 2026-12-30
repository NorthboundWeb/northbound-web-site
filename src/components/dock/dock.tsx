'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Link from '@/components/turn-link'
import { MESSAGE_EVENT, messageOf, sendHref, setBrief, useBrief } from '@/lib/brief'
import { buildPackages } from '@/lib/services'
import { LANG_COOKIE, LANGS } from '@/lib/i18n'
import { PAGES } from '@/lib/nav'
import { search } from '@/lib/search'
import { Flag } from '../flag'
import { useLang, useT } from '../lang-provider'
import { RollLabel } from '../roll-label'
import { ThemeToggle } from '../theme-toggle'
import './dock.css'

/**
 * The one bar that stays with you, where a thumb already is: the menu on the
 * left, a message to Che on the right. Pressing either grows the same bar
 * upwards into what you asked for; the buttons themselves never move. The
 * message is whatever has been circled on the site so far (lib/brief.ts), and
 * the button that opened it is the button that sends it.
 */
type Sheet = '' | 'menu' | 'msg'

const GROW = 'cubic-bezier(.3, .9, .25, 1)'
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function Dock({ connected }: { connected: boolean }) {
  const t = useT()
  const pathname = usePathname()
  const brief = useBrief()
  const [open, setOpen] = useState<Sheet>('')
  /** The page just chosen: its label rolls to blue at once, before the page has changed. */
  const [going, setGoing] = useState('')
  const [seen, setSeen] = useState(pathname)
  const box = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLButtonElement>(null)
  const send = useRef<HTMLAnchorElement>(null)

  if (seen !== pathname) {
    setSeen(pathname)
    setOpen('')
    setGoing('')
  }

  /** The bar itself, as a window onto the sheet behind it. */
  const pill = () => {
    const s = sheet.current!.getBoundingClientRect()
    const r = row.current!.getBoundingClientRect()
    return `inset(${r.top - s.top}px ${s.right - r.right}px ${s.bottom - r.bottom}px ${r.left - s.left}px round 30px)`
  }

  function show(next: Sheet) {
    const el = sheet.current
    if (!el || next === open) return
    if (!next) {
      const back = open === 'menu' ? menu.current : send.current
      const end = () => {
        setOpen('')
        if (box.current?.contains(document.activeElement)) back?.focus({ preventScroll: true })
      }
      if (calm()) return end()
      box.current!.dataset.shut = ''
      const a = el.animate({ clipPath: ['inset(0 0 0 0 round 30px)', pill()] }, { duration: 260, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'both' })
      a.finished
        .then(() => {
          flushSync(end)
          a.cancel()
        })
        .catch(() => {})
        .finally(() => delete box.current?.dataset.shut)
      return
    }
    const was = open ? el.offsetHeight : 0
    flushSync(() => setOpen(next))
    if (!calm()) {
      const from = was ? `inset(${Math.max(0, el.offsetHeight - was)}px 0 0 0 round 30px)` : pill()
      el.animate({ clipPath: [from, 'inset(0 0 0 0 round 30px)'] }, { duration: 440, easing: GROW })
    }
    // A keyboard on a phone would cover what they came to read, so only a real keyboard gets the box straight away.
    if (matchMedia('(hover: hover)').matches) el.querySelector<HTMLElement>(next === 'menu' ? 'a' : 'textarea')?.focus({ preventScroll: true })
  }

  const go = useRef(show)
  useEffect(() => {
    go.current = show
  })
  useEffect(() => {
    const ask = () => go.current('msg')
    window.addEventListener(MESSAGE_EVENT, ask)
    return () => window.removeEventListener(MESSAGE_EVENT, ask)
  }, [])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') go.current('')
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [open])

  // An on-screen keyboard shrinks what can be seen without moving the bar, so lift the bar over it.
  useEffect(() => {
    const vv = window.visualViewport
    const el = box.current
    if (!vv || !el || open !== 'msg') return
    const fit = () => {
      const kb = vv.scale > 1.05 ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
      el.style.setProperty('--kb', `${kb > 80 ? kb : 0}px`)
      el.style.setProperty('--vh', `${Math.round(vv.height)}px`)
    }
    fit()
    vv.addEventListener('resize', fit)
    vv.addEventListener('scroll', fit)
    return () => {
      vv.removeEventListener('resize', fit)
      vv.removeEventListener('scroll', fit)
      el.style.removeProperty('--kb')
      el.style.removeProperty('--vh')
    }
  }, [open])

  // Something was circled: the message has changed, so its button gives one quiet pulse.
  const text = messageOf(brief)
  const said = useRef(text)
  useEffect(() => {
    if (said.current === text) return
    said.current = text
    if (open || calm()) return
    send.current?.animate({ boxShadow: ['0 0 0 0 rgba(79, 144, 255, .75)', '0 0 0 14px rgba(79, 144, 255, 0)'] }, { duration: 650, easing: 'ease-out' })
  }, [text, open])

  // Among the plans, the button says which one they are asking about.
  const plan = pathname.startsWith('/services') && buildPackages.find((p) => p.slug === brief.plan)

  return (
    <>
      <div className="dk-dim" data-on={open ? '' : undefined} onClick={() => show('')} aria-hidden="true" />
      <div ref={box} className="dk" data-open={open || undefined}>
        <div ref={sheet} className="dk-sheet" role="dialog" aria-label={open === 'msg' ? t('Your message') : t('Menu')} inert={!open}>
          {open === 'menu' && <Menu connected={connected} going={going} onGo={setGoing} close={() => show('')} />}
          {open === 'msg' && (
            <div className="dk-msg">
              <label htmlFor="dk-text">{t('Your message to Che')}</label>
              <textarea id="dk-text" rows={5} value={text} onChange={(e) => setBrief({ text: e.target.value })} />
              <p>
                {t('Opens WhatsApp with this typed out, and you press send. No calls.')}{' '}
                {brief.text !== null && (
                  <button type="button" onClick={() => setBrief({ text: null })}>
                    {t('Undo my changes')}
                  </button>
                )}
              </p>
              {connected && <Link href={`/email?message=${encodeURIComponent(text)}`}>{t('Email it instead')}</Link>}
            </div>
          )}
        </div>
        <div ref={row} className="dk-row">
          <button ref={menu} type="button" className="dk-b" aria-expanded={open !== ''} onClick={() => show(open ? '' : 'menu')}>
            <Two on={open !== ''} a={t('Menu')} b={t('Close')}>
              <svg viewBox="0 0 18 18" aria-hidden="true">
                <path d="M2 5.5h14M2 12.5h14" />
              </svg>
              <svg viewBox="0 0 18 18" aria-hidden="true">
                <path d="M3.5 3.5l11 11M14.5 3.5l-11 11" />
              </svg>
            </Two>
          </button>
          <a
            ref={send}
            className="dk-b dk-send"
            href={sendHref(brief)}
            target="_blank"
            rel="noopener noreferrer"
            role={open === 'msg' ? undefined : 'button'}
            aria-expanded={open === 'msg' ? undefined : false}
            onClick={(e) => {
              if (open === 'msg' || e.metaKey || e.ctrlKey) return
              e.preventDefault()
              show('msg')
            }}
          >
            <Two on={open === 'msg'} a={plan ? t('Ask about {plan}', { plan: plan.name }) : t('Message me')} b={t('Send on WhatsApp')} />
          </a>
        </div>
      </div>
    </>
  )
}

/** Two labels in one place, the one not in use blurred away. The button is as wide as the longer, so nothing shifts. */
function Two({ on, a, b, children }: { on: boolean; a: string; b: string; children?: [React.ReactNode, React.ReactNode] }) {
  return (
    <>
      <span data-on={on ? undefined : ''} aria-hidden={on}>
        {children?.[0]}
        {a}
      </span>
      <span data-on={on ? '' : undefined} aria-hidden={!on}>
        {children?.[1]}
        {b}
      </span>
    </>
  )
}

function Menu({ connected, going, onGo, close }: { connected: boolean; going: string; onGo: (href: string) => void; close: () => void }) {
  const t = useT()
  const pathname = usePathname()
  const [find, setFind] = useState(false)
  const [q, setQ] = useState('')
  const results = useMemo(() => search(q), [q])
  const input = useRef<HTMLInputElement>(null)
  // Going elsewhere, the sheet stays until the next page has covered it.
  const stay = (href: string) => {
    if (href.split(/[?#]/)[0] === pathname) close()
  }
  return (
    <div className="dk-menu">
      {q.trim() ? (
        <ul className="dk-found" aria-live="polite">
          {results.map((r) => (
            <li key={r.href + r.title}>
              <Link href={r.href} onClick={() => stay(r.href)}>
                {r.title}
                <small>{r.kind}</small>
              </Link>
            </li>
          ))}
          {!results.length && <li className="dk-none">{t('Nothing found for “{q}”. Try “bookings”, “price” or “SEO”.', { q: q.trim() })}</li>}
        </ul>
      ) : (
        <nav aria-label={t('Pages')}>
          <ul className="dk-pages">
            {PAGES.map((p) => (
              <li key={p.href}>
                <Link href={p.href} aria-current={pathname === p.href ? 'page' : undefined} onClick={() => stay(p.href)} onNavigate={() => onGo(p.href)}>
                  <RollLabel text={t(p.label)} on={(going || pathname) === p.href} />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="dk-tools" data-find={find ? '' : undefined}>
        <form role="search" onSubmit={(e) => e.preventDefault()}>
          <button
            type="button"
            aria-label={t('Search the site')}
            aria-expanded={find}
            onClick={() => {
              flushSync(() => setFind(!find))
              if (find) setQ('')
              else input.current?.focus({ preventScroll: true })
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {find ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4" />}
            </svg>
          </button>
          <label htmlFor="dk-q" className="sr">
            {t('Search the site')}
          </label>
          <input ref={input} id="dk-q" type="search" placeholder={t('Search')} autoComplete="off" value={q} tabIndex={find ? 0 : -1} onChange={(e) => setQ(e.target.value)} />
        </form>
        <Languages />
        <ThemeToggle />
        {connected && (
          <a className="dk-login" href="/portal">
            {t('Client login')}
          </a>
        )}
      </div>
    </div>
  )
}

/** Your flag. Press it and the others slide out beside it. */
function Languages() {
  const lang = useLang()
  const t = useT()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const all = [...LANGS].sort((a, b) => Number(b.code === lang) - Number(a.code === lang))
  return (
    <div className="dk-langs" data-open={open ? '' : undefined} role="group" aria-label={t('Language')}>
      {all.map((l, i) => (
        <button
          key={l.code}
          type="button"
          lang={l.html}
          title={l.name}
          aria-label={i === 0 ? `${t('Language')}: ${l.name}` : l.name}
          aria-expanded={i === 0 ? open : undefined}
          tabIndex={i === 0 || open ? 0 : -1}
          onClick={() => {
            if (i === 0) return setOpen(!open)
            document.cookie = `${LANG_COOKIE}=${l.code}; path=/; max-age=31536000; samesite=lax`
            setOpen(false)
            router.refresh()
          }}
        >
          <Flag code={l.code} size={28} />
        </button>
      ))}
    </div>
  )
}
