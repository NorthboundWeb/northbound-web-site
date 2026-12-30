'use client'

import { useEffect, useRef, useState } from 'react'
import './pen.css'

/**
 * The pen: the one mark that runs through the whole site. Whatever a visitor
 * picks gets circled in it. Rings, ticks, lines and tally marks draw
 * themselves, a little unevenly, the way a hand does. A ring measures whatever
 * it goes round and is drawn at that size, so the line is the same thickness on
 * a word and on a box.
 */
type P = [number, number]

/** A small repeatable wobble: the same seed always gives the same line. */
const wob = (seed: number, i: number) => {
  const v = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453
  return (v - Math.floor(v)) * 2 - 1
}

/** A smooth curve through the points. */
function curve(p: P[]) {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)]
    const b = p[i]
    const c = p[i + 1]
    const e = p[Math.min(p.length - 1, i + 2)]
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`
  }
  return d
}

/**
 * A loop round a box of this size, never the same twice. The seed decides where
 * the pen lands, which way it goes, how far past the start it runs, how it
 * leans and where it bulges. It always closes: the end passes the start, and lands
 * within a few pixels of it. It may swing out as much
 * as it likes but hardly ever in, so it does not cross the words.
 */
function ring(w: number, h: number, seed: number) {
  const r = (i: number) => wob(seed, i)
  const u = (i: number) => (r(i) + 1) / 2
  const way = u(1) < 0.72 ? -1 : 1
  const from = 4.1 + r(2) * 0.95
  const sweep = Math.PI * 2 + 0.5 + u(4) ** 1.6 * 1.9
  const square = 0.66 + u(5) * 0.2
  const lean = (r(6) * Math.min(13, h * 0.16)) / w
  const slip = 1 + r(7) * 4
  const a2 = r(8) * 3.14
  const a3 = r(9) * 3.14
  const bx = Math.min(9, w * 0.05)
  const by = Math.min(8, h * 0.09)
  const n = 22
  const pts: P[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = from + way * t * sweep
    const c = Math.cos(a)
    const s = Math.sin(a)
    // the second time round it lands a little further out, or in, than the first
    const grow = slip * (t - 0.35)
    const out = 0.35 + 0.5 * Math.sin(2 * a + a2) + 0.4 * Math.sin(3 * a + a3) + r(20 + i) * 0.16
    const px = Math.sign(c) * Math.abs(c) ** square * (w / 2 + grow + bx * out)
    const py = Math.sign(s) * Math.abs(s) ** square * (h / 2 + grow + by * out)
    pts.push([w / 2 + r(10) * 2 + px, h / 2 + r(11) * 1.5 + py + px * lean])
  }
  return curve(pts)
}

/**
 * Goes round its parent (which needs position: relative). It is a new loop
 * every time it is drawn: when `on` comes back, or when `take` changes.
 */
export function Ring({ on = true, take = 0, wait = 0 }: { on?: boolean; take?: number; wait?: number }) {
  const ref = useRef<SVGSVGElement>(null)
  const [box, setBox] = useState<{ w: number; h: number; luck: number } | null>(null)
  const [was, setWas] = useState(on)
  const [times, setTimes] = useState(0)
  if (on !== was) {
    setWas(on)
    if (on) setTimes(times + 1)
  }
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const luck = Math.random() * 900
    const ro = new ResizeObserver(([e]) => setBox({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height), luck }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const no = times * 31 + take * 17
  return (
    <svg ref={ref} className="pen pen-ring" data-on={on ? '' : undefined} style={{ '--wait': `${wait}ms` } as React.CSSProperties} aria-hidden="true">
      {box && box.w > 0 && <path key={no} pathLength={1} d={ring(box.w, box.h, box.luck + no)} />}
    </svg>
  )
}

/** One stroke along something: through the middle of it, or underneath. */
export function Stroke({ on = true, wait = 0, under = false }: { on?: boolean; wait?: number; under?: boolean }) {
  const ref = useRef<SVGSVGElement>(null)
  const [box, setBox] = useState<{ w: number; h: number; luck: number } | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const luck = Math.random() * 900
    const ro = new ResizeObserver(([e]) => setBox({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height), luck }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  let d = ''
  if (box && box.w > 0) {
    const { w, h, luck } = box
    const y = under ? h * 0.97 : h * 0.56
    const tilt = wob(luck, 1) * Math.min(5, w * 0.012)
    const pts: P[] = Array.from({ length: 6 }, (_, i) => {
      const t = i / 5
      return [-8 + t * (w + 18) + wob(luck, 10 + i) * 3, y + tilt * (t * 2 - 1) + wob(luck, 20 + i) * Math.min(3, h * 0.05)]
    })
    d = curve(pts)
  }
  return (
    <svg ref={ref} className="pen pen-stroke" data-on={on ? '' : undefined} style={{ '--wait': `${wait}ms` } as React.CSSProperties} aria-hidden="true">
      {d && <path pathLength={1} d={d} />}
    </svg>
  )
}

/**
 * The same sort of loop as a clip-path, so something can be opened up through
 * a hole drawn by hand. Two holes with the same seed have the same number of
 * points, so one can grow into the other.
 */
export function hole(x: number, y: number, r: number, seed: number): string {
  const n = 40
  const p2 = wob(seed, 1) * 3.14
  const p3 = wob(seed, 2) * 3.14
  return `polygon(${Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const k = 1 + 0.07 * Math.sin(2 * a + p2) + 0.05 * Math.sin(3 * a + p3) + wob(seed, 10 + i) * 0.012
    return `${(x + Math.cos(a) * r * k).toFixed(1)}px ${(y + Math.sin(a) * r * k).toFixed(1)}px`
  }).join(',')})`
}

export function Tick({ on = true, wait = 0 }: { on?: boolean; wait?: number }) {
  return (
    <svg className="pen pen-tick" viewBox="0 0 26 24" data-on={on ? '' : undefined} style={{ '--wait': `${wait}ms` } as React.CSSProperties} aria-hidden="true">
      <path pathLength={1} d="M3 13.5C5.2 15 7.4 17.6 9 21 12 13.6 17 6.8 24 2.5" />
    </svg>
  )
}

/** Tally marks: four strokes and one across, for as many as it takes. */
export function Tally({ n, max }: { n: number; max: number }) {
  return (
    <div className="pen-tally" aria-hidden="true">
      {Array.from({ length: Math.ceil(max / 5) }, (_, g) => (
        <svg key={g} className="pen" viewBox="0 0 76 64" data-used={n > g * 5 ? '' : undefined}>
          {Array.from({ length: 5 }, (_, i) => {
            const k = g * 5 + i
            const x = 13 + i * 15
            const d = i < 4 ? curve([[x + wob(k, 1) * 2, 6 + wob(k, 2) * 3], [x + wob(k, 3) * 1.6, 32], [x + wob(k, 4) * 2.4, 58 + wob(k, 5) * 3]]) : curve([[3, 50 + wob(k, 1) * 4], [36, 33 + wob(k, 2) * 2], [72, 12 + wob(k, 3) * 4]])
            return <path key={i} pathLength={1} d={d} data-on={k < n ? '' : undefined} style={{ '--wait': `${Math.min(k, 14) * 45}ms` } as React.CSSProperties} />
          })}
        </svg>
      ))}
    </div>
  )
}
