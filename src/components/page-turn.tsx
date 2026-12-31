'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { glyphs } from '@/lib/glyphs'
import { pageLine, pageName } from '@/lib/nav'
import { demoBySlug } from '@/lib/showcase'
import { useT } from './lang-provider'
import { setTurnRunner, type Turn } from '@/lib/turn'
import { stillSet } from './still'

/**
 * How one page becomes the next.
 *
 * Letters. "Letter roll" from Che's Menu transitions canvas: the page's name
 * and the line under it roll away letter by letter as the next page's roll in,
 * like one reel. Going back, it rolls down instead. On the way to a model
 * website it wears that website's colours.
 *
 * Opening up. A picture of a model website opens until it is the website: the
 * window it was in grows to the edges of the screen while the picture inside
 * slides to where the real page has it. The thing you tapped is the page you
 * get. Any link inside (or beside) an element marked `data-window="<slug>"`
 * that holds a <Still> does this.
 *
 * Only transforms and clips move, so a heavy page loading behind never makes
 * it stutter. The logo keeps its own curtain (`curtain.tsx`).
 */

/** If a page has not arrived by now, stop hiding the old one. */
const GIVE_UP = 8000
const OPEN = 640
/** The strip along the top of a model website that says it is made up. */
const DEMO_BAR = 40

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
  const roll = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const arrived = useRef<(() => void) | null>(null)

  useEffect(() => {
    // Two frames: the new page has been drawn, not just added.
    const done = arrived.current
    if (done) requestAnimationFrame(() => requestAnimationFrame(done))
  }, [pathname])

  useEffect(() => {
    const sheet = roll.current
    if (!sheet) return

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
      const lead = go.from?.closest('.dk-pages') ? 150 : 0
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

    /** The picture this link is for, if it is on the screen: [the window it shows through, the picture]. */
    function windowFor(go: Turn): [HTMLElement, HTMLImageElement] | null {
      const slug = /^\/demos\/([\w-]+)$/.exec(go.href)?.[1]
      if (!slug || !go.from) return null
      const pane = go.from.closest<HTMLElement>(`[data-window="${slug}"]`) ?? go.from.querySelector<HTMLElement>(`[data-window="${slug}"]`) ?? document.querySelector<HTMLElement>(`[data-window="${slug}"]`)
      const pic = [...(pane?.querySelectorAll<HTMLImageElement>(`img[data-still="${slug}"]`) ?? [])].pop()
      if (!pane || !pic?.complete || !pic.naturalWidth) return null
      const r = pane.getBoundingClientRect()
      return r.bottom > 60 && r.top < window.innerHeight - 60 ? [pane, pic] : null
    }

    /** The same, from a front lying at an angle (machine/tray.tsx): the website lifts off the glass and squares up to the screen. */
    async function standUp(go: Turn, [pane, pic]: [HTMLElement, HTMLImageElement]) {
      const slug = pic.dataset.still!
      const W = document.documentElement.clientWidth
      const kind = W < 760 ? 'phone' : 'wide'
      const [a, b, c] = [...pane.querySelectorAll('i')].map((i) => i.getBoundingClientRect())
      const tall = (W * 860) / 1440
      const over = document.createElement('div')
      over.className = 'nb-open nb-laid'
      over.setAttribute('aria-hidden', 'true')
      const card = document.createElement('div')
      card.style.background = demoBySlug(slug)?.c.bg ?? ''
      card.style.transformOrigin = `0 ${DEMO_BAR}px`
      over.append(card)
      const add = (img: HTMLImageElement) => {
        img.alt = ''
        Object.assign(img.style, { left: '0', top: `${DEMO_BAR}px`, width: `${W}px` })
        card.append(img)
        return img
      }
      const big = add(Object.assign(new Image(), { sizes: '100vw', srcset: stillSet(slug, kind, 'webp') }))
      const was = add(Object.assign(new Image(), { src: pic.currentSrc }))
      await Promise.race([big.decode().catch(() => {}), wait(350)])
      document.body.append(over)
      const run = { duration: OPEN + 80, easing: 'cubic-bezier(.62, .02, .16, 1)', fill: 'both' as const }
      const laid = `matrix(${(b.left - a.left) / W}, ${(b.top - a.top) / W}, ${(c.left - a.left) / tall}, ${(c.top - a.top) / tall}, ${a.left}, ${a.top - DEMO_BAR})`
      card.animate({ clipPath: [`inset(${DEMO_BAR}px 0 ${Math.max(0, window.innerHeight - DEMO_BAR - tall)}px 0 round ${W * 0.016}px)`, 'inset(0 0 0 0 round 0px)'] }, run)
      if (kind === 'phone') was.animate({ opacity: [1, 0] }, { duration: OPEN * 0.6, delay: OPEN * 0.12, easing: 'ease', fill: 'both' })
      const up = card.animate({ transform: [laid, 'matrix(1, 0, 0, 1, 0, 0)'] }, run)
      try {
        sessionStorage.setItem(slug === 'bakery' ? 'hb-in' : `demo-in-${slug}`, '1')
      } catch {}
      const here = land()
      await up.finished
      leave(go)
      await Promise.race([here, wait(GIVE_UP)])
      toTop(go)
      over.style.opacity = '.99'
      await painted()
      await over.animate({ opacity: [0.99, 0] }, { duration: 220, easing: 'ease-out', fill: 'both' }).finished
      over.remove()
    }

    async function open(go: Turn, [pane, pic]: [HTMLElement, HTMLImageElement]) {
      const slug = pic.dataset.still!
      const W = document.documentElement.clientWidth
      const H = window.innerHeight
      const from = pane.getBoundingClientRect()
      const at = pictureOf(pic)
      const kind = W < 760 ? 'phone' : 'wide'
      const same = kind === 'wide' ? pic.currentSrc.includes('-wide-') : pic.currentSrc.includes('-phone-')

      const over = document.createElement('div')
      over.className = 'nb-open'
      over.setAttribute('aria-hidden', 'true')
      over.style.background = demoBySlug(slug)?.c.bg ?? ''
      const place = (img: HTMLImageElement) => {
        img.alt = ''
        over.append(img)
        return img
      }
      // Where the real page draws the same first screen.
      const end = { left: 0, top: DEMO_BAR, width: W }
      const big = same ? null : place(Object.assign(new Image(), { sizes: '100vw', srcset: stillSet(slug, kind, 'webp') }))
      if (big) Object.assign(big.style, { left: '0', top: `${DEMO_BAR}px`, width: `${W}px` })
      const was = place(Object.assign(new Image(), { src: pic.currentSrc }))
      Object.assign(was.style, { left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px` })
      if (big) await Promise.race([big.decode().catch(() => {}), wait(350)])
      document.body.append(over)

      const run = { duration: OPEN, easing: 'cubic-bezier(.7, 0, .15, 1)', fill: 'both' as const }
      const clip = over.animate({ clipPath: [`inset(${from.top}px ${W - from.right}px ${H - from.bottom}px ${from.left}px)`, 'inset(0 0 0 0)'] }, run)
      if (big) was.animate({ opacity: [1, 0] }, { duration: OPEN * 0.55, easing: 'ease', fill: 'both' })
      else was.animate({ transform: ['none', `translate(${end.left - at.left}px, ${end.top - at.top}px) scale(${end.width / at.width})`] }, run)

      // They have already seen its first screen, so its own way in would only show it to them twice.
      try {
        sessionStorage.setItem(slug === 'bakery' ? 'hb-in' : `demo-in-${slug}`, '1')
      } catch {}
      const here = land()
      // The page can change as soon as the picture hides most of it.
      await wait(OPEN * 0.7)
      leave(go)
      await clip.finished
      await Promise.race([here, wait(GIVE_UP)])
      toTop(go)
      // A browser does not bother to draw what is completely covered. A hair short of solid, and the page is ready underneath.
      over.style.opacity = '.99'
      await painted()
      await over.animate({ opacity: [0.99, 0] }, { duration: 220, easing: 'ease-out', fill: 'both' }).finished
      over.remove()
    }

    setTurnRunner((t) => {
      if (busy.current) return true
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
      if (!t.history) {
        const to = new URL(t.href, location.href)
        if (to.origin !== location.origin || to.pathname === location.pathname) return false
      }
      busy.current = true
      const pair = windowFor(t)
      ;(pair ? (pair[0].dataset.laid === undefined ? open(t, pair) : standUp(t, pair)) : letters(t))
        .catch(() => {
          clearSheet()
          document.querySelectorAll('.nb-open').forEach((n) => n.remove())
        })
        .finally(() => {
          arrived.current = null
          busy.current = false
        })
      return true
    })
    return () => setTurnRunner(null)
  }, [router, t])

  return <div ref={roll} className="nb-roll" hidden aria-hidden="true" />
}

/** Resolves once the photographs on the first screen are ready to be seen, so nothing is uncovered half drawn. */
async function painted() {
  const pics = [...document.querySelectorAll<HTMLImageElement>('#main img')].filter((i) => {
    const r = i.getBoundingClientRect()
    return r.width > 0 && r.top < window.innerHeight
  })
  await Promise.race([Promise.all(pics.map((i) => i.decode().catch(() => {}))), wait(1500)])
  await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
  await wait(90)
}

/** Where a picture really is, including the parts its box cuts off. */
function pictureOf(img: HTMLImageElement) {
  const b = img.getBoundingClientRect()
  const css = getComputedStyle(img)
  if (css.objectFit !== 'cover') return { left: b.left, top: b.top, width: b.width }
  const k = Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight)
  const [px, py] = css.objectPosition.split(' ').map((v) => parseFloat(v) / 100)
  return { left: b.left + (b.width - img.naturalWidth * k) * px, top: b.top + (b.height - img.naturalHeight * k) * py, width: img.naturalWidth * k }
}
