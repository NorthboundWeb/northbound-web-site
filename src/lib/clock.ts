'use client'

import { useSyncExternalStore } from 'react'
import { TIME_KEY } from './boot-scripts'
import { look, nearest, ukNow, type Moment } from './day'

/**
 * The time the whole site is lit by. It is the real time in the UK until
 * somebody drags the sun (home page) or presses the light switch (menu); what
 * they choose lasts for the browser tab. It sets the sky's colours and light or
 * dark on <html>, which every page's colours follow.
 */
export type Day = Moment & { live: boolean }

let now: Day | null = null
let timer: ReturnType<typeof setInterval> | undefined
const subs = new Set<() => void>()

function read(): Day {
  if (now) return now
  const real = ukNow()
  try {
    const v = JSON.parse(sessionStorage.getItem(TIME_KEY) ?? 'null') as { min?: number } | null
    if (typeof v?.min === 'number' && v.min >= 0 && v.min < 1440) return (now = { ...real, min: v.min, live: false })
  } catch {}
  return (now = { ...real, live: true })
}

function paint() {
  const day = read()
  const l = look(day)
  const { sky, dark } = l
  const el = document.documentElement
  el.style.setProperty('--sky-a', sky[0])
  el.style.setProperty('--sky-b', sky[1])
  const theme = dark ? 'dark' : 'light'
  if (el.dataset.theme !== theme) el.dataset.theme = theme
  const light = nearest(l)
  if (el.dataset.light !== light) el.dataset.light = light
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sky[0])
  try {
    if (day.live) sessionStorage.removeItem(TIME_KEY)
    else sessionStorage.setItem(TIME_KEY, JSON.stringify({ min: day.min, a: sky[0], b: sky[1], theme, light }))
  } catch {}
}

/** A time of day in minutes, or null to go back to the real one. */
export function setTime(min: number | null) {
  now = min === null ? { ...ukNow(), live: true } : { ...ukNow(), min: Math.max(0, Math.min(1439, min)), live: false }
  paint()
  subs.forEach((f) => f())
}

/** The light switch: the middle of the day or the late evening, or simply back to now if now already looks like that. */
export function setDark(dark: boolean) {
  const real = ukNow()
  setTime(look(real).dark === dark ? null : dark ? 22 * 60 : 12 * 60 + 30)
}

function tick() {
  if (!read().live) return
  const real = ukNow()
  if (real.min === now!.min && real.date === now!.date) return
  now = { ...real, live: true }
  paint()
  subs.forEach((f) => f())
}

function subscribe(f: () => void) {
  if (!subs.size) {
    paint()
    timer = setInterval(tick, 5000)
  }
  subs.add(f)
  return () => {
    subs.delete(f)
    if (!subs.size) clearInterval(timer)
  }
}

/** `first` is what the server drew, so the page that arrives and the page that wakes up are the same. */
export const useDay = (first: Day): Day => useSyncExternalStore(subscribe, read, () => first)
