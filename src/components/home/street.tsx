'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from '@/components/turn-link'
import { clock, headline, look, ukNow, LIGHTS, type Light } from '@/lib/day'
import { setTime, useDay, type Day } from '@/lib/clock'
import { demoBySlug } from '@/lib/showcase'
import { firstShop, STREET } from '@/lib/street'
import type { Lang } from '@/lib/i18n'
import { useLang, useT } from '../lang-provider'
import { Building, litBy } from '../street/shop'
import { YourShop } from '../street/your-shop'
import { Still } from '../still'
import { Stars } from './stars'

/**
 * The first thing on the site: a street at the time it is right now, with a
 * model website in every window. Tap a window and that website opens out of it
 * (page-turn.tsx). Drag the sun or the moon and the day goes with it, headline
 * and all. The street is wider than any screen, so it is swiped, or dragged.
 */
const LOCALE: Record<Lang, string> = { en: 'en-GB', es: 'es-ES', pl: 'pl-PL', fr: 'fr-FR' }
const SIZES = '(min-width: 760px) 34svh, 250px'

const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function Street({ first }: { first: Day }) {
  const t = useT()
  const lang = useLang()
  const day = useDay(first)
  const l = look(day)
  const [lights, setLights] = useState<Light[]>(() => [...new Set([l.under, l.over])])
  const [start] = useState(() => firstShop(first.min))
  const [moved, setMoved] = useState(false)
  const [edge, setEdge] = useState({ a: false, z: false })
  const row = useRef<HTMLOListElement>(null)

  // A light is fetched the first time it is needed, and then kept.
  const need = [l.under, l.over].filter((x) => !lights.includes(x))
  if (need.length) setLights([...lights, ...need])

  // The server draws the street already pulled along to the right shop; here that becomes a real scroll position, in the same place.
  useBefore(() => {
    const el = row.current
    if (!el || el.dataset.set) return
    el.dataset.set = ''
    const end = el.children[0] as HTMLElement
    const by = Math.round((start + 0.72) * end.getBoundingClientRect().width)
    end.style.marginLeft = '0px'
    el.scrollLeft = by
  }, [start])

  useEffect(() => {
    const el = row.current
    if (!el) return
    const see = () => setEdge({ a: el.scrollLeft < 8, z: el.scrollLeft > el.scrollWidth - el.clientWidth - 8 })
    const wait = setTimeout(see, 0)
    el.addEventListener('scroll', see, { passive: true })
    // A mouse can take hold of the street and pull it.
    let from: { x: number; at: number } | null = null
    let pulled = false
    const down = (e: PointerEvent) => {
      pulled = false
      if (e.pointerType === 'mouse' && e.button === 0) from = { x: e.clientX, at: el.scrollLeft }
    }
    const move = (e: PointerEvent) => {
      if (!from) return
      if (Math.abs(e.clientX - from.x) > 6) pulled = true
      if (pulled) el.scrollLeft = from.at - (e.clientX - from.x)
    }
    const up = () => (from = null)
    const click = (e: MouseEvent) => {
      if (!pulled) return
      e.preventDefault()
      e.stopPropagation()
      pulled = false
    }
    const still = (e: Event) => e.preventDefault()
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    el.addEventListener('click', click, true)
    el.addEventListener('dragstart', still)
    return () => {
      clearTimeout(wait)
      el.removeEventListener('scroll', see)
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      el.removeEventListener('click', click, true)
      el.removeEventListener('dragstart', still)
    }
  }, [])

  const walk = (d: number) => {
    const el = row.current
    if (!el) return
    const w = (el.children[1] as HTMLElement).offsetWidth
    el.scrollBy({ left: d * w * Math.max(1, Math.floor(el.clientWidth / w) - 1), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  const said = t(headline(day), { time: clock(day.min), day: new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${day.date}T12:00:00Z`)) })
  const [time, ...rest] = said.split('. ')
  const at = day.min / 1439

  return (
    <section className="st" data-dark={l.dark ? '' : undefined} style={{ ...litBy(l.under, l.over, l.by), '--at': at, '--high': l.high.toFixed(3), '--stars': Math.min(1, Math.max(0, (-l.alt - 3) / 7)).toFixed(2) } as React.CSSProperties}>
      <Stars />
      <div className="pg st-say">
        <h1>
          <span>{time}.</span> {rest.join('. ')}
        </h1>
        <div>
          <p>{t('I’m Che. I build websites for small businesses. Tap a window to try one.')}</p>
          <span className="st-walk">
            {[-1, 1].map((d) => (
              <button key={d} type="button" onClick={() => walk(d)} disabled={d < 0 ? edge.a : edge.z} aria-label={d < 0 ? t('Along the street, left') : t('Along the street, right')}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={d < 0 ? 'M20 12H4M11 5l-7 7 7 7' : 'M4 12h16M13 5l7 7-7 7'} />
                </svg>
              </button>
            ))}
          </span>
        </div>
      </div>

      <div className="st-arc" data-noswipe>
        <i className="st-sun" aria-hidden="true" data-up={l.dark ? undefined : ''} />
        <i className="st-moon" aria-hidden="true" data-up={l.dark ? '' : undefined} />
      </div>
      <ol className="st-row" ref={row} data-noswipe>
        <li className="st-end" style={{ marginLeft: `calc(var(--sw) * ${-(start + 0.72)})` }} aria-hidden="true">
          <Building slug="west" lights={lights} sizes={SIZES} />
        </li>
        {STREET.map((slug, i) => {
          const near = Math.abs(i - start) < 2
          if (slug === 'yours')
            return (
              <li key={slug}>
                <a href="#yours">
                  <span className="sr">{t('The empty shop. Put your name on it.')}</span>
                  <YourShop lights={lights} sizes={SIZES} eager={near} />
                </a>
              </li>
            )
          const d = demoBySlug(slug)!
          return (
            <li key={slug}>
              <Link href={`/demos/${slug}`} aria-label={t('{name}: open the website in the window', { name: d.name })}>
                <Building slug={slug} lights={lights} sizes={SIZES} eager={near} />
                <span className="bd-win" data-window={slug}>
                  <Still name={slug} kind="wide" sizes="(min-width: 760px) 24svh, 170px" />
                </span>
              </Link>
            </li>
          )
        })}
        <li className="st-end" aria-hidden="true">
          <Building slug="east" lights={lights} sizes={SIZES} />
        </li>
      </ol>
      <div className="st-time" data-noswipe>
        <input
          type="range"
          min={0}
          max={1439}
          step={1}
          value={day.min}
          aria-label={t('Time of day')}
          aria-valuetext={clock(day.min)}
          onPointerDown={() => setLights(LIGHTS)}
          onChange={(e) => {
            setMoved(true)
            setTime(Number(e.target.value))
          }}
        />
        <span className="st-pill" data-moved={moved || !day.live ? '' : undefined} aria-hidden="true">
          <svg viewBox="0 0 10 14">
            <path d="M8 1 2 7l6 6" />
          </svg>
          <b>{clock(day.min)}</b>
          <svg viewBox="0 0 10 14">
            <path d="m2 1 6 6-6 6" />
          </svg>
        </span>
      </div>
      <div className="pg st-under">
        <p>{t('The shops are made up. The websites work.')}</p>
        <button type="button" onClick={() => setTime(null)} data-on={day.live ? undefined : ''} disabled={day.live}>
          {t('Back to {time}', { time: clock(day.live ? day.min : ukNow().min) })}
        </button>
      </div>
    </section>
  )
}
