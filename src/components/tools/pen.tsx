'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * The pen. Rings, ticks, lines and tally marks that draw themselves, a little
 * unevenly, the way a hand does. A ring measures whatever it goes round and is
 * drawn at that size, so the line is the same thickness on a word and on a box.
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

/** Once round and a bit more, ending just outside where it started. Squarer than an oval, so it clears the corners of a word. */
function ring(w: number, h: number, seed: number) {
  const n = 18
  const from = 3.75 + wob(seed, 0) * 0.25
  const pts: P[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = from + t * 6.95
    const c = Math.cos(a)
    const s = Math.sin(a)
    const grow = 0.965 + t * 0.06 + wob(seed, i + 1) * 0.012
    pts.push([w / 2 + Math.sign(c) * Math.abs(c) ** 0.72 * (w / 2) * grow, h / 2 + Math.sign(s) * Math.abs(s) ** 0.72 * (h / 2) * (grow + wob(seed, i + 40) * 0.03)])
  }
  return curve(pts)
}

const line = (w: number, seed: number) => curve(Array.from({ length: 6 }, (_, i): P => [(w * i) / 5, 5 + wob(seed, i) * 2.2]))

/** Goes round its parent (which needs position: relative), or under it with `under`. */
export function Ring({ on = true, seed = 1, wait = 0, under = false }: { on?: boolean; seed?: number; wait?: number; under?: boolean }) {
  const ref = useRef<SVGSVGElement>(null)
  const [box, setBox] = useState<P>([0, 0])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setBox([Math.round(e.contentRect.width), Math.round(e.contentRect.height)]))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const [w, h] = box
  return (
    <svg ref={ref} className={under ? 'tm-pen tm-under' : 'tm-pen tm-ring'} data-on={on && w ? '' : undefined} style={{ '--wait': `${wait}ms` } as React.CSSProperties} aria-hidden="true">
      {w > 0 && <path pathLength={1} d={under ? line(w, seed) : ring(w, h, seed)} />}
    </svg>
  )
}

export function Tick({ on = true, wait = 0 }: { on?: boolean; wait?: number }) {
  return (
    <svg className="tm-pen tm-tick" viewBox="0 0 26 24" data-on={on ? '' : undefined} style={{ '--wait': `${wait}ms` } as React.CSSProperties} aria-hidden="true">
      <path pathLength={1} d="M3 13.5C5.2 15 7.4 17.6 9 21 12 13.6 17 6.8 24 2.5" />
    </svg>
  )
}

/** Tally marks: four strokes and one across, for as many as it takes. */
export function Tally({ n, max }: { n: number; max: number }) {
  return (
    <div className="tm-tally" aria-hidden="true">
      {Array.from({ length: Math.ceil(max / 5) }, (_, g) => (
        <svg key={g} className="tm-pen" viewBox="0 0 76 64" data-used={n > g * 5 ? '' : undefined}>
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
