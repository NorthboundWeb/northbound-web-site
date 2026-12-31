'use client'

import { useEffect, useRef } from 'react'
import { useT } from '../lang-provider'
import { Front, Part, RATIO, STEP, TRAYS, type TrayName } from '../machine/tray'

/**
 * The first thing on the site: a website as a machine, in one piece. Scrolling
 * takes it apart, lifts the lid off each part in turn to say what it does, and
 * puts it back together. It only ever follows the scroll: nothing holds the page
 * or moves it. The seven marks jump to a part.
 */
const PARTS: { id: TrayName | 'front'; say: string; what: string; c: string }[] = [
  { id: 'front', say: 'The front', what: 'The bit people see. I design it around your business, for phones and for computers.', c: '#ff6a3d' },
  { id: 'photos', say: 'Your photos', what: 'Your work, your place, your people. You send them, I make them look right and load fast.', c: '#1b2b24' },
  { id: 'words', say: 'Your words', what: 'What you do, where you are and what it costs. Say it how you’d say it to a customer.', c: '#e0bd8a' },
  { id: 'booking', say: 'Booking and ordering', what: 'People book a time or place an order themselves, so you’re not answering messages at ten at night.', c: '#ff5330' },
  { id: 'google', say: 'Getting found', what: 'Built so Google can read it. On Ultimate I keep your Google profile up to date as well.', c: '#f6f1e2' },
  { id: 'security', say: 'The lock', what: 'The padlock in the address bar, and security that runs day and night.', c: '#7db7d8' },
  { id: 'hosting', say: 'The engine', what: 'Hosting keeps it online. Backups mean there’s always a copy if something goes wrong.', c: '#16513f' },
]
const N = PARTS.length

/* Each stop on the way down: how long it takes to get there and how long it stays, in screens. */
const STOPS = [{ go: 0, stay: 0.06 }, { go: 0.55, stay: 0.16 }, ...PARTS.map(() => ({ go: 0.24, stay: 0.24 })), { go: 0.42, stay: 0.12 }]
const LONG = STOPS.reduce((a, s) => a + s.go + s.stay, 0)
const ends = STOPS.map((_, i) => STOPS.slice(0, i + 1).reduce((a, s) => a + s.go + s.stay, 0) - STOPS[i].stay)

const ease = (t: number) => t * t * (3 - 2 * t)

export function Story() {
  const t = useT()
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = root.current!
    const stage = el.querySelector<HTMLElement>('.sy-stage')!
    const box = el.querySelector<HTMLElement>('.sy-box')!
    const layers = [...el.querySelectorAll<HTMLElement>('.sy-box > [data-n]')].sort((a, b) => +a.dataset.n! - +b.dataset.n!)
    const shade = el.querySelector<HTMLElement>('.sy-shade')!
    const hello = el.querySelector<HTMLElement>('.sy-hello')!
    const says = [...el.querySelectorAll<HTMLElement>('.sy-says > li')]
    const dots = [...el.querySelectorAll<HTMLElement>('.sy-dots button')]
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let H = 0
    let frames: number[][] = [] // for each stop: every layer's height, then the size of the lot
    let now: number[] = []
    let raf = 0
    let last = 0
    let said = -2

    function measure() {
      H = stage.clientHeight
      const w = box.clientWidth
      const h = w * RATIO
      const c = w * STEP
      const wide = window.innerWidth >= 900
      const foot = wide ? 40 : 84 + el.querySelector<HTMLElement>('.sy-says')!.offsetHeight + 14
      const room = H - foot
      const mid = (total: number, a: number, b: number) => a + Math.max(0, (b - a - total) / 2)
      const helloEnd = hello.offsetTop + hello.offsetHeight
      const together = h + c * (N - 1)
      const y0 = wide ? mid(together, 60, H - 60) : Math.max(helloEnd + 4, H - 84 - together - 6)
      const small = wide ? Math.min(1, (H - 150) / (h + w * 0.115 * (N - 1))) : 0.84
      const gap = Math.min(w * 0.17, ((wide ? H - 90 : room + 20) / small - h) / (N - 1))
      const yx = mid((h + gap * (N - 1)) * small, wide ? 50 : 14, wide ? H - 40 : room + 6)
      const row = (f: (i: number) => number, s = 1) => [...PARTS.map((_, i) => f(i)), s]
      const lift = h * 0.82
      const at = (k: number) => {
        const under = h + (k < N - 1 ? c * (N - 1 - k) : 0)
        const y = Math.max(wide ? H * (k ? 0.34 : 0.08) : 20, Math.min(room - under, wide ? H * 0.42 : room - under))
        return row((i) => (i === k ? y : i < k ? y - lift - (k - 1 - i) * c : y + (i - k) * c + (i > k ? 12 : 0)))
      }
      const yz = wide ? y0 : mid(together, 30, H - 96)
      frames = [row((i) => y0 + i * c), row((i) => yx + i * gap * small, small), ...PARTS.map((_, k) => at(k)), row((i) => yz + i * c)]
    }

    function aim(): number[] {
      const s = Math.max(0, -el.getBoundingClientRect().top / H)
      let i = 0
      while (i < STOPS.length - 1 && s > ends[i] + STOPS[i].stay) i++
      const p = i ? Math.min(1, Math.max(0, (s - (ends[i] - STOPS[i].go)) / STOPS[i].go)) : 1
      const e = ease(p)
      const a = frames[Math.max(0, i - 1)]
      const b = frames[i]
      // What is being said changes half way between two stops.
      const k = p > (i === 1 ? 0.8 : 0.5) ? i : i - 1
      if (k !== said) {
        said = k
        says.forEach((x, n) => x.toggleAttribute('data-on', n === k - 1))
        dots.forEach((x, n) => (n === k - 2 ? x.setAttribute('aria-current', 'step') : x.removeAttribute('aria-current')))
        el.dataset.at = String(k)
      }
      const away = i === 0 ? 0 : i === 1 ? Math.min(1, p * 2.2) : 1
      hello.style.opacity = String(1 - away)
      hello.style.translate = `0 ${-60 * away}px`
      hello.style.pointerEvents = away === 1 ? 'none' : ''
      return a.map((v, n) => v + (b[n] - v) * e)
    }

    function draw(t: number) {
      const to = aim()
      const k = calm || !now.length ? 1 : 1 - Math.exp(-Math.min(50, t - last) / 62)
      last = t
      let off = 0
      now = to.map((v, i) => {
        const x = now.length ? now[i] + (v - now[i]) * k : v
        off = Math.max(off, Math.abs(v - x) * (i === N ? 400 : 1))
        return x
      })
      const s = now[N]
      layers.forEach((l, i) => (l.style.transform = `translate3d(0, ${now[i].toFixed(2)}px, 0) scale(${s.toFixed(4)})`))
      shade.style.transform = `translate3d(0, ${now[N - 1].toFixed(2)}px, 0) scale(${s.toFixed(4)})`
      raf = off > 0.15 ? requestAnimationFrame(draw) : 0
    }
    const go = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(draw)
    }
    const again = () => {
      measure()
      now = []
      go()
    }
    again()
    el.dataset.ready = ''
    const size = new ResizeObserver(again)
    size.observe(stage)
    size.observe(hello)
    window.addEventListener('scroll', go, { passive: true })
    return () => {
      size.disconnect()
      window.removeEventListener('scroll', go)
      cancelAnimationFrame(raf)
    }
  }, [])

  const jump = (k: number) => {
    const el = root.current!
    const top = el.getBoundingClientRect().top + scrollY + (ends[k + 2] + 0.05) * el.querySelector<HTMLElement>('.sy-stage')!.clientHeight
    scrollTo({ top, behavior: 'instant' })
  }

  return (
    <section className="sy" ref={root} style={{ '--long': LONG } as React.CSSProperties}>
      <div className="sy-stage">
        <div className="pg sy-in">
          <div className="sy-hello">
            <h1>{t('I build websites. Then I service them.')}</h1>
            <p>{t('I’m Che. Plenty of websites get built and forgotten. Yours gets looked after every month.')}</p>
          </div>
          <div className="sy-box" aria-hidden="true">
            <span className="sy-shade">
              <img src="/machine/shadow.webp" width={936} height={638} alt="" />
            </span>
            {[...TRAYS].map((name, i) => (
              <span key={name} className="ty" data-n={N - 1 - i}>
                <Part name={name} sizes="(min-width: 900px) 48vw, 92vw" eager />
              </span>
            ))}
            <span data-n={0}>
              <Front slug="heating" sizes="(min-width: 900px) 48vw, 92vw" eager />
            </span>
          </div>
          <div className="sy-side">
            <ol className="sy-says">
              <li>
                <h2>{t('Seven parts.')}</h2>
                <p>{t('Here’s what you’re paying for, one at a time.')}</p>
              </li>
              {PARTS.map((p) => (
                <li key={p.id}>
                  <h2>{t(p.say)}</h2>
                  <p>{t(p.what)}</p>
                </li>
              ))}
              <li>
                <h2>{t('All one thing.')}</h2>
                <p>{t('I put it together, put it online and keep it running.')}</p>
              </li>
            </ol>
            <div className="sy-dots">
              {PARTS.map((p, k) => (
                <button key={p.id} type="button" onClick={() => jump(k)} aria-label={t(p.say)} style={{ '--c': p.c } as React.CSSProperties} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
