'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { glyphs } from '@/lib/glyphs'
import { pageLine, pageName } from '@/lib/nav'
import { demoBySlug } from '@/lib/showcase'
import { useT } from './lang-provider'
import { cornersOf, matrixFor, type Quad, setTurnRunner, type Turn } from '@/lib/turn'

/**
 * How one page becomes the next. MOVE picks what plays between pages:
 *
 * Letters. "Letter roll" from Che's Menu transitions canvas: the page's name
 * and the line under it roll away letter by letter as the next page's roll in,
 * like one reel. Going back, it rolls down instead.
 *
 * Ridges. Three mountain ridges climb the screen, the last one the colour of
 * the page itself. Behind it the page changes, then all three carry on north
 * and the new page is underneath. Going back, they come down instead. Both
 * wear a demo's colours on the way to it.
 *
 * And whichever it is:
 *
 * Grow. A demo card lifts off the wall (or wheel, or list), straightens up and
 * fills the screen: the thing you tapped is the page you get.
 *
 * Only transforms move, on the compositor, so a heavy page loading behind
 * never makes it stutter. The logo keeps its own curtain (`curtain.tsx`).
 */

const MOVE: 'letters' | 'ridges' = 'letters'

const COVER = 340
const LIFT = 500
const STAGGER = 50
const GROW = 520
// One climb in two halves: it arrives at the middle still moving and leaves it moving, so the screen is never just blank.
const IN = 'cubic-bezier(.35, .1, .75, .7)'
const OUT = 'cubic-bezier(.2, .35, .25, 1)'
/** If a page has not arrived by now, stop hiding the old one. */
const GIVE_UP = 8000
/** Only a slow connection sees the mark. */
const SLOW = 450

const SHOT_W = 1280
const SHOT_H = 800
const DEMO_BAR = 40

// Three different skylines on a 1000 × 200 strip: the points of the line from left to right (small y is high).
const RIDGES: [number, number][][] = [
  [[0, 96], [70, 150], [215, 34], [300, 104], [352, 78], [470, 172], [640, 8], [742, 118], [800, 84], [905, 158], [1000, 70]],
  [[0, 40], [128, 158], [186, 112], [262, 166], [412, 20], [520, 132], [572, 98], [676, 176], [838, 30], [930, 128], [1000, 92]],
  [[0, 150], [118, 48], [204, 132], [250, 104], [340, 170], [522, 4], [618, 102], [668, 74], [772, 168], [908, 44], [1000, 140]],
]
const line = (r: [number, number][]) => r.map((p) => p.join(' ')).join('L')
/** The far side of every peak, in shadow: from the summit down its right slope and back under it. */
const shade = (r: [number, number][]) =>
  r
    .flatMap(([x, y], i) => {
      const n = r[i + 1]
      if (!n || n[1] <= y) return []
      const d = n[0] - x
      return [`M${x} ${y}L${n[0]} ${n[1]}L${x + d * 0.66} 200L${x + d * 0.3} 200L${x - d * 0.12} ${y + (200 - y) * 0.62}L${x + d * 0.16} ${y + (200 - y) * 0.36}Z`]
    })
    .join('')

// The letter roll: a plain sheet comes up, the names change on it, and it carries on.
const SHEET = 300
const ROLL = 520
/** The whole word is under way within this long, however many letters it has. */
const SPREAD = 200
const OFF = 390
const SNAP = 'cubic-bezier(.6, 0, .1, 1)'

/** A name as rows of letters, each row a window the letters roll through. On a phone: a word to a row, little ones kept with the word before. */
function spell(name: string, under: string, perLine: boolean): HTMLElement {
  const word = document.createElement('div')
  for (const row of perLine ? name.split(/ (?!\S{1,2}(?: |$))/) : [name]) {
    const line = document.createElement('p')
    for (const ch of glyphs(row)) {
      const s = document.createElement('span')
      s.textContent = ch.trim() ? ch : '\u00a0'
      line.append(s)
    }
    word.append(line)
  }
  if (under) {
    // The line underneath goes over in one piece, along with the fourth letter.
    const line = document.createElement('p')
    const s = document.createElement('span')
    line.className = 'nb-roll-under'
    s.textContent = under
    line.append(s)
    word.append(line)
  }
  return word
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export function PageTurn() {
  const router = useRouter()
  const pathname = usePathname()
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  const roll = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const arrived = useRef<(() => void) | null>(null)

  useEffect(() => {
    // Two frames: the new page has been drawn, not just added.
    const done = arrived.current
    if (done) requestAnimationFrame(() => requestAnimationFrame(done))
  }, [pathname])

  useEffect(() => {
    const root = box.current
    const sheet = roll.current
    if (!root || !sheet) return
    const layers = [...root.querySelectorAll<HTMLElement>('.nb-ridge')]
    const mark = root.querySelector<HTMLElement>('.nb-ridges-mark')

    const land = () => new Promise<void>((r) => (arrived.current = r))
    const leave = (t: Turn) => {
      if (t.history) window.history.back()
      else router.push(t.href)
    }
    const toTop = (t: Turn) => {
      if (!t.history && !t.href.includes('#')) window.scrollTo({ top: 0, behavior: 'instant' })
    }

    const called = (path: string): [string, string] => {
      const demo = demoBySlug(/^\/demos\/([\w-]+)/.exec(path)?.[1] ?? '')
      if (demo) return [demo.name, `${demo.trade}, ${demo.place}`]
      const under = pageLine(path)
      return [t(pageName(path)), under && t(under)]
    }

    async function letters(go: Turn) {
      const w = window.innerWidth
      const c = demoBySlug(/^\/demos\/([\w-]+)/.exec(go.href)?.[1] ?? '')?.c
      const paint = (k: string, v?: string) => (v ? sheet!.style.setProperty(k, v) : sheet!.style.removeProperty(k))
      paint('--r-bg', c?.bg)
      paint('--r-ink', c?.ink)
      const up = go.back ? -1 : 1
      const stack = w < 760

      const make = ([name, under]: [string, string]) => {
        const el = spell(name, under, stack)
        el.className = 'nb-roll-word'
        sheet!.append(el)
        return el
      }
      // One size for both names: as big as the longer one allows.
      const fit = (els: HTMLElement[]) => {
        sheet!.style.fontSize = '100px'
        const rows = els.flatMap((e) => [...e.querySelectorAll<HTMLElement>('p:not(.nb-roll-under)')])
        const wide = Math.max(...rows.map((r) => r.scrollWidth))
        const deep = Math.max(...els.map((e) => e.offsetHeight))
        sheet!.style.fontSize = `${Math.min((w * 0.88 * 100) / wide, (window.innerHeight * 0.6 * 100) / deep, w * 0.22, 210)}px`
      }
      const shift = (el: HTMLElement, a: number, b: number, ms: number, delay = 0, spread = SPREAD) => {
        const all = [...el.querySelectorAll<HTMLElement>('span')]
        const step = Math.min(30, spread / Math.max(1, all.length - 1))
        return Promise.all(all.map((s, i) => s.animate({ transform: [`translate3d(0, ${a}%, 0)`, `translate3d(0, ${b}%, 0)`] }, { duration: ms, delay: delay + (s.parentElement?.className ? Math.min(3, all.length) : i) * step, easing: SNAP, fill: 'both' }).finished))
      }
      const slide = (a: string, b: string, ms: number, delay: number, easing: string) =>
        sheet!.animate({ transform: [`translate3d(0, ${a}, 0)`, `translate3d(0, ${b}, 0)`] }, { duration: ms, delay, easing, fill: 'both' }).finished

      sheet!.hidden = false
      const old = make(called(location.pathname))
      const change = (name: [string, string], delay: number) => {
        const next = make(name)
        fit([old, next])
        return {
          next,
          // The last letter is as good as home a moment before it stops: leave then, not after a pause.
          done: Promise.race([Promise.all([shift(old, 0, -115 * up, ROLL, delay), shift(next, 115 * up, 0, ROLL, delay)]), wait(delay + ROLL + SPREAD - 80)]),
        }
      }

      // From the menu, let the label start rolling to blue before the sheet arrives.
      const lead = go.from?.closest('.menu-big') ? 150 : 0
      const here = land()
      // Going back through the browser's history, the name is only known once we are there.
      const early = go.history ? null : change(called(new URL(go.href, location.href).pathname), lead + SHEET * 0.55)
      if (!early) fit([old])
      await slide(up > 0 ? '100%' : '-100%', '0', SHEET, lead, 'cubic-bezier(.3, .1, .3, 1)')
      leave(go)
      await Promise.race([here, wait(go.history ? 1500 : GIVE_UP)])
      toTop(go)
      const { next, done } = early ?? change(called(location.pathname), 0)
      await done
      const main = document.getElementById('main')
      if (main && !document.querySelector('.demo-bar')) main.animate({ transform: [`translate3d(0, ${56 * up}px, 0)`, 'none'] }, { duration: OFF + 120, easing: 'cubic-bezier(.2, .7, .2, 1)' })
      await Promise.all([shift(next, 0, -115 * up, 280, 0, 90), slide('0', up > 0 ? '-100%' : '100%', OFF, 70, 'cubic-bezier(.6, 0, .2, 1)')])
      clearSheet()
    }

    function clearSheet() {
      sheet!.hidden = true
      sheet!.getAnimations().forEach((a) => a.cancel())
      sheet!.replaceChildren()
    }

    async function ridges(t: Turn) {
      const demo = /^\/demos\/([\w-]+)/.exec(t.href)
      const c = demo ? demoBySlug(demo[1])?.c : undefined
      const colours = c ? [c.soft, c.accent, c.bg] : ['', '', '']
      layers.forEach((l, i) => {
        l.style.color = colours[i]
        if (c) l.style.setProperty('--nb-shade', i === 2 ? c.accent : c.ink)
        else l.style.removeProperty('--nb-shade')
      })
      root!.dataset.dir = t.back ? 'down' : 'up'
      root!.hidden = false
      const [from, to] = t.back ? ['-100%', '100%'] : ['100%', '-100%']
      const slide = (l: HTMLElement, a: string, b: string, ms: number, delay: number, easing: string) =>
        l.animate({ transform: [`translate3d(0, ${a}, 0)`, `translate3d(0, ${b}, 0)`] }, { duration: ms, delay, easing, fill: 'both' })

      const here = land()
      await Promise.all(layers.map((l, i) => slide(l, from, '0', COVER, i * STAGGER, IN).finished))
      const slow = setTimeout(() => mark?.setAttribute('data-on', ''), SLOW)
      leave(t)
      await Promise.race([here, wait(t.history ? 1500 : GIVE_UP)])
      clearTimeout(slow)
      mark?.removeAttribute('data-on')
      toTop(t)
      // The page itself settles the last little way in the same direction.
      const main = document.getElementById('main')
      if (main && !document.querySelector('.demo-bar'))
        main.animate({ transform: [`translate3d(0, ${t.back ? -56 : 56}px, 0)`, 'none'] }, { duration: LIFT + STAGGER * 2, easing: 'cubic-bezier(.2, .7, .2, 1)' })
      const last = layers.length - 1
      await Promise.all(layers.map((l, i) => slide(l, '0', to, LIFT, (last - i) * STAGGER, OUT).finished))
      root!.hidden = true
      layers.forEach((l) => l.getAnimations().forEach((a) => a.cancel()))
    }

    async function grow(t: Turn, shot: HTMLElement) {
      const frame = shot.closest<HTMLElement>('.wall-card, .ww-shot, .demo-tile-shot') ?? shot.parentElement!
      const start = cornersOf(frame)
      const w = document.documentElement.clientWidth
      const h = window.innerHeight - DEMO_BAR
      const s = Math.max(w / SHOT_W, h / SHOT_H)
      const x = (w - SHOT_W * s) / 2
      // A real screen is rarely exactly 16:10. Up to an eighth of stretch goes unseen and lands every line where the page has it.
      const sy = Math.max(s * 0.88, Math.min(s * 1.12, h / SHOT_H))
      const y = DEMO_BAR
      const end: Quad = [[x, y], [x + SHOT_W * s, y], [x + SHOT_W * s, y + SHOT_H * sy], [x, y + SHOT_H * sy]]

      const over = document.createElement('div')
      over.className = 'nb-grow'
      over.setAttribute('aria-hidden', 'true')
      const dim = document.createElement('i')
      const card = document.createElement('div')
      card.append(shot.cloneNode(true))
      over.append(dim, card)
      document.body.append(over)
      frame.style.visibility = 'hidden'

      // Enough steps that each one is a straight line, so the browser can run it by itself.
      const N = 28
      const ease = (p: number) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2)
      const steps = Array.from({ length: N + 1 }, (_, i) => {
        const p = ease(i / N)
        const q = start.map((a, k) => [a[0] + (end[k][0] - a[0]) * p, a[1] + (end[k][1] - a[1]) * p]) as unknown as Quad
        return matrixFor(SHOT_W, SHOT_H, q)
      })
      dim.animate({ opacity: [0, 1] }, { duration: GROW * 0.55, easing: 'ease-out', fill: 'both' })
      const move = card.animate({ transform: steps, borderRadius: ['30px', '0px'] }, { duration: GROW, fill: 'both' })

      const here = land()
      // Once the wall is dark the page can change behind the card without being seen.
      await wait(GROW * 0.55)
      leave(t)
      await move.finished
      await Promise.race([here, wait(GIVE_UP)])
      toTop(t)
      frame.style.visibility = ''
      // On a phone the page is laid out differently from the card, so one melts into the other.
      const melt = w < 1000 ? { filter: ['blur(0px)', 'blur(14px)'] } : {}
      await over.animate({ opacity: [1, 0], ...melt }, { duration: w < 1000 ? 340 : 240, easing: 'ease-out', fill: 'both' }).finished
      over.remove()
    }

    function shotFor(t: Turn): HTMLElement | null {
      if (!/^\/demos\//.test(t.href) || !t.from) return null
      // The still itself is the one box drawn at full size that is not a scaled wrapper.
      const holder = (el: Element | null) => (el ? ([...el.querySelectorAll<HTMLElement>('*')].find((n) => n.offsetWidth === SHOT_W && n.offsetHeight === SHOT_H && getComputedStyle(n).transform === 'none') ?? null) : null)
      // The "Open …" button under the wheel grows the card standing above it.
      const own = holder(t.from) ?? holder(document.querySelector(`.ww-card.is-front[href="${t.href}"]`))
      if (!own) return null
      const r = own.getBoundingClientRect()
      return r.bottom > 0 && r.top < window.innerHeight ? own : null
    }

    setTurnRunner((t) => {
      if (busy.current) return true
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
      if (!t.history) {
        const to = new URL(t.href, location.href)
        if (to.origin !== location.origin || to.pathname === location.pathname) return false
      }
      busy.current = true
      const shot = shotFor(t)
      ;(shot ? grow(t, shot) : MOVE === 'letters' ? letters(t) : ridges(t))
        .catch(() => {
          root.hidden = true
          clearSheet()
          document.querySelectorAll('.nb-grow').forEach((n) => n.remove())
        })
        .finally(() => {
          arrived.current = null
          busy.current = false
        })
      return true
    })
    return () => setTurnRunner(null)
  }, [router, t])

  return (
    <>
    <div ref={roll} className="nb-roll" hidden aria-hidden="true" />
    <div ref={box} className="nb-ridges" hidden aria-hidden="true">
      {RIDGES.map((d, i) => (
        <div key={i} className="nb-ridge">
          <svg viewBox="0 0 1000 200" preserveAspectRatio="none">
            <path d={`M0 200L${line(d)}L1000 200Z`} />
            <path d={shade(d)} fill={`url(#nb-shade-${i})`} />
            <linearGradient id={`nb-shade-${i}`} x1="0" x2="0" y1="0" y2="200" gradientUnits="userSpaceOnUse">
              <stop stopColor="var(--nb-shade)" stopOpacity=".3" />
              <stop offset="1" stopColor="var(--nb-shade)" stopOpacity="0" />
            </linearGradient>
          </svg>
          <i />
          <svg viewBox="0 0 1000 200" preserveAspectRatio="none">
            {/* The same skyline cut out of the bottom edge, so the new page arrives with peaks of its own. */}
            <path d={`M0 0L${line(d)}L1000 0Z`} />
          </svg>
        </div>
      ))}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="nb-ridges-mark" src="/brand/mark.png" alt="" />
    </div>
    </>
  )
}
