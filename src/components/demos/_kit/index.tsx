'use client'
/* eslint-disable @next/next/no-img-element -- photos are already sized and compressed in public/demos */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import k from './kit.module.css'

/* Behaviour the demo sites share: the way in, dates, opening hours, form
   checks and photos. No look of its own beyond plain defaults with zero
   specificity, so each demo's stylesheet decides how it looks. Style the
   parts through their data-k names. */

export const base = k.base
export const frame = k.frame

/* ---------- photographs ---------- */

export type PhotoMap = Readonly<Record<string, { w: number; h: number; by: string }>>

/** A photo component for one demo's folder. `alt=""` marks a decorative one. */
export function photos<P extends PhotoMap>(slug: string, map: P) {
  function Photo({ n, alt, className, eager, style }: { n: keyof P & string; alt: string; className?: string; eager?: boolean; style?: CSSProperties }) {
    return <img src={`/demos/${slug}/${n}.webp`} width={map[n].w} height={map[n].h} alt={alt} className={className} style={style} loading={eager ? undefined : 'lazy'} draggable={false} />
  }
  const names = [...new Set(Object.values(map).map((p) => p.by))]
  const credits = `Photographs by ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} on Unsplash.`
  return { Photo, credits }
}

/** The small first-screen photo used on the home wall. */
export function Still({ slug, className }: { slug: string; className?: string }) {
  return <img src={`/demos/${slug}/shot.webp`} alt="" className={className} loading="lazy" draggable={false} />
}

/** A link on the site, plain text on the wall. */
export function A({ still, href, className, children }: { still?: boolean; href: string; className?: string; children: ReactNode }) {
  return still ? <span className={className}>{children}</span> : <a href={href} className={className}>{children}</a>
}

/** The page's one h1 on the site, a plain box on the wall. */
export function H1({ still, className, children }: { still?: boolean; className?: string; children: ReactNode }) {
  return still ? <div className={className}>{children}</div> : <h1 className={className}>{children}</h1>
}

/* ---------- the way in ---------- */

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Covers the first screen once a visit, then lets you in by itself. A tap, key or scroll skips it. */
export function Intro({ slug, name, className, ms = 2800, children }: { slug: string; name: string; className: string; ms?: number; children: ReactNode }) {
  const box = useRef<HTMLButtonElement>(null)

  useBeforePaint(() => {
    const el = box.current
    if (!el) return
    const key = `demo-in-${slug}`
    let seen = matchMedia('(prefers-reduced-motion: reduce)').matches
    try {
      seen ||= sessionStorage.getItem(key) !== null
    } catch {}
    if (seen) {
      el.hidden = true
      return
    }
    let gone = 0
    const enter = () => {
      if (el.dataset.out) return
      el.dataset.out = '1'
      try {
        sessionStorage.setItem(key, '1')
      } catch {}
      gone = window.setTimeout(() => (el.hidden = true), 950)
    }
    const auto = window.setTimeout(enter, ms)
    const press = (e: KeyboardEvent) => {
      if (['Escape', 'ArrowDown', 'PageDown'].includes(e.key)) enter()
    }
    el.addEventListener('click', enter)
    window.addEventListener('keydown', press)
    window.addEventListener('scroll', enter, { passive: true })
    return () => {
      clearTimeout(auto)
      clearTimeout(gone)
      el.removeEventListener('click', enter)
      window.removeEventListener('keydown', press)
      window.removeEventListener('scroll', enter)
    }
  }, [slug, ms])

  return (
    <>
      <noscript>
        <style>{`.${k.intro}{display:none!important}`}</style>
      </noscript>
      <button ref={box} type="button" className={`${k.intro} ${className}`} aria-label={`Come in to ${name}`}>
        {children}
        <span className={k.credit}>
          <img src="/brand/mark.png" alt="" />A Northbound Web creation
        </span>
      </button>
    </>
  )
}

/* ---------- dates and hours ---------- */

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** Opening hours by day of the week, 0 = Sunday. Days not listed are closed. */
export type Hours = Record<number, [number, number] | undefined>

/** The time now, once the page is running in the browser. Null in the first render. */
export function useNow(every = 60_000): Date | null {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    const tick = () => setNow(new Date())
    const first = setTimeout(tick, 0)
    const id = setInterval(tick, every)
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [every])
  return now
}

export const clock = (h: number) => {
  const m = Math.round((h % 1) * 60)
  const x = Math.floor(h)
  return `${x > 12 ? x - 12 : x}${m ? `.${String(m).padStart(2, '0')}` : ''}${x >= 12 ? 'pm' : 'am'}`
}

export function openNow(now: Date | null, hours: Hours): { open: boolean; text: string } {
  if (!now) return { open: false, text: '' }
  const day = now.getDay()
  const h = now.getHours() + now.getMinutes() / 60
  const today = hours[day]
  if (today && h >= today[0] && h < today[1]) return { open: true, text: `Open until ${clock(today[1])}` }
  if (today && h < today[0]) return { open: false, text: `Opens at ${clock(today[0])} today` }
  for (let i = 1; i <= 7; i++) {
    const next = hours[(day + i) % 7]
    if (next) return { open: false, text: `Closed. Opens ${i === 1 ? 'tomorrow' : DAYS[(day + i) % 7]} at ${clock(next[0])}` }
  }
  return { open: false, text: '' }
}

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const at = (v: string) => new Date(`${v}T12:00`)
export const niceDay = (v: string) => `${DAYS[at(v).getDay()]} ${at(v).getDate()} ${at(v).toLocaleDateString('en-GB', { month: 'long' })}`

/** The next n days the business is open, starting `from` days away. */
export function nextDays(now: Date | null, n: number, hours: Hours, from = 1): string[] {
  if (!now) return []
  const out: string[] = []
  const d = new Date(now)
  d.setDate(d.getDate() + from)
  while (out.length < n) {
    if (hours[d.getDay()]) out.push(iso(d))
    d.setDate(d.getDate() + 1)
  }
  return out
}

/** The same made-up number from 0 to 1 for the same text, so a full slot stays full. */
export function pseudo(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}

/* ---------- forms ---------- */

type Values = Record<string, string>

export const need = {
  name: (v: string) => (v.trim() ? '' : 'Add your name.'),
  mobile: (v: string) => (v.replace(/\D/g, '').length >= 10 ? '' : 'Add a mobile number so we can text you.'),
  email: (v: string) => (/^\S+@\S+\.\S+$/.test(v.trim()) ? '' : 'Add an email address, like name@example.com.'),
}

/** Values, errors and "is it ready" for one small form. */
export function useForm<T extends Values>(start: T, check: (v: T) => Partial<Record<keyof T, string>>) {
  const [v, setV] = useState(start)
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)
  const errs = check(v)
  const set = useCallback((patch: Partial<T>) => setV((old) => ({ ...old, ...patch })), [])
  const err = (n: keyof T) => (tried ? (errs[n] ?? '') : '')
  return {
    v,
    set,
    err,
    sent,
    bind: (n: keyof T & string) => ({
      name: n,
      value: v[n],
      'aria-invalid': err(n) !== '',
      onChange: (e: { target: { value: string } }) => set({ [n]: e.target.value } as Partial<T>),
    }),
    form: {
      noValidate: true,
      onSubmit: (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setTried(true)
        const bad = Object.keys(start).find((n) => errs[n])
        if (bad) e.currentTarget.querySelector<HTMLElement>(`[name="${bad}"]`)?.focus()
        else setSent(true)
      },
    },
    again: () => {
      setV(start)
      setTried(false)
      setSent(false)
    },
  }
}

export function Field({ label, err, hint, children }: { label: string; err?: string; hint?: string; children: ReactNode }) {
  return (
    <label data-k="field">
      <span data-k="label">{label}</span>
      {children}
      {hint && <small data-k="hint">{hint}</small>}
      {err ? <small data-k="err">{err}</small> : null}
    </label>
  )
}

export type Choice = { v: string; l: ReactNode; off?: boolean }

/** One choice from a few, as real radio buttons. */
export function Pick({ legend, name, options, value, onPick, err, kind, hide }: { legend: string; name: string; options: readonly Choice[]; value: string; onPick: (v: string) => void; err?: string; kind?: string; hide?: boolean }) {
  return (
    <fieldset data-k="pick" data-kind={kind}>
      <legend data-k="label" className={hide ? k.sr : undefined}>
        {legend}
      </legend>
      <div data-k="opts">
        {options.map((o) => (
          <label key={o.v} data-k="opt" data-off={o.off || undefined}>
            <input type="radio" name={name} value={o.v} checked={value === o.v} disabled={o.off} onChange={() => onPick(o.v)} />
            <span>{o.l}</span>
          </label>
        ))}
      </div>
      {err ? <small data-k="err">{err}</small> : null}
    </fieldset>
  )
}

/** A strip of days to choose from. */
export function DayPick({ days, value, onPick, err, legend = 'Day', name = 'day' }: { days: string[]; value: string; onPick: (v: string) => void; err?: string; legend?: string; name?: string }) {
  return (
    <Pick
      kind="days"
      legend={legend}
      name={name}
      value={value}
      onPick={onPick}
      err={err}
      options={days.map((d) => ({
        v: d,
        l: (
          <>
            {DAYS[at(d).getDay()].slice(0, 3)} <b>{at(d).getDate()}</b> {at(d).toLocaleDateString('en-GB', { month: 'short' })}
          </>
        ),
      }))}
    />
  )
}

/** The "it worked" panel. Takes the reader's place so it is read out. */
export function Done({ title, children, again, onAgain }: { title: string; children: ReactNode; again: string; onAgain: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    box.current?.focus({ preventScroll: true })
    box.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  return (
    <div data-k="done" ref={box} tabIndex={-1} role="status">
      <h3>{title}</h3>
      {children}
      <p data-k="fine">Demo only: nothing has been sent.</p>
      <button type="button" data-k="again" onClick={onAgain}>
        {again}
      </button>
    </div>
  )
}

export const FOOT = 'Concept site by Northbound Web. This business is made up.'
