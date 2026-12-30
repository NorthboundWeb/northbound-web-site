'use client'

import { useEffect, useRef } from 'react'
import { STEPS } from '@/lib/check'

/**
 * The result, drawn as a mountain range: one peak for each step a customer
 * takes, as tall as that step scored, with the sun risen to the overall score.
 * Before a check it is low hills; while one runs the line moves like water.
 *
 * Everything that moves is written straight to the SVG on animation frames, so
 * React only renders when the numbers change.
 */
export type RangeState = 'idle' | 'busy' | 'done'

const W = 1000
const H = 320
const IDLE = [0.13, 0.2, 0.1, 0.17, 0.12]
const x = (i: number) => 100 + i * 200

type P = [number, number]
/* no two peaks the same: left shoulder, left step, right step, right shoulder */
const CUT = [
  [54, 0.6, 26, 0.74],
  [66, 0.5, 34, 0.68],
  [44, 0.7, 20, 0.8],
  [60, 0.55, 40, 0.6],
  [48, 0.66, 24, 0.7],
]
const pts = (p: P[]) => p.map(([a, b]) => `${a.toFixed(1)},${(H - b).toFixed(1)}`).join(' ')

/** Heights (0–1) to the outline of the range, plus the shaded side of each peak. */
function shape(h: number[]) {
  const top = h.map((v) => 12 + v * H * 0.5)
  const dip = (a: number, b: number) => Math.min(a, b) * 0.34 + 3
  const line: P[] = [[0, top[0] * 0.3]]
  const faces: P[][] = []
  top.forEach((t, i) => {
    const c = x(i)
    const right = i < top.length - 1 ? dip(t, top[i + 1]) : t * 0.26
    const [l, lh, r, rh] = CUT[i]
    line.push([c - l, t * lh], [c - l + 14, t * (lh + 0.02)], [c, t], [c + r, t * rh], [c + r + 18, t * (rh - 0.08)])
    line.push([i < top.length - 1 ? c + 100 : W, right])
    faces.push([[c, t], [c + r, t * rh], [c + r + 18, t * (rh - 0.08)], [i < top.length - 1 ? c + 100 : W, right], [i < top.length - 1 ? c + 100 : W, 0], [c + 22, 0], [c + 6, t * 0.36], [c + 14, t * 0.58]])
  })
  return { top, line, faces }
}

export function Range({ state, heights, score, picked, onPick }: { state: RangeState; heights: number[]; score: number; picked: number; onPick: (i: number) => void }) {
  const root = useRef<HTMLDivElement>(null)
  const target = useRef({ state, heights, score })
  const wake = useRef<() => void>(() => {})

  useEffect(() => {
    target.current = { state, heights, score }
    wake.current()
  }, [state, heights, score])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const $ = <E extends Element>(s: string) => el.querySelector(s) as E
    const $$ = <E extends Element>(s: string) => [...el.querySelectorAll(s)] as E[]
    const land = $<SVGPolygonElement>('.tl-land')
    const back = $<SVGPolygonElement>('.tl-back')
    const rim = $<SVGPolylineElement>('.tl-rim')
    const faces = $$<SVGPolygonElement>('.tl-face')
    const tags = $$<HTMLElement>('.tl-tag')
    const nums = $$<HTMLElement>('.tl-tag b')
    const sun = $<HTMLElement>('.tl-sun')
    const total = $<HTMLElement>('.tl-sun b')
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

    const now = IDLE.slice()
    const speed = IDLE.map(() => 0)
    let up = 0.02
    let upSpeed = 0
    let shown = 0
    let raf = 0
    let last = 0
    let since = 0
    let was: RangeState = 'idle'

    const step = (t: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (t - last) / 1000))
      last = t
      const g = target.current
      if (g.state !== was) {
        was = g.state
        since = t
      }
      const busy = g.state === 'busy'
      let moving = busy && !calm
      now.forEach((v, i) => {
        // the peaks come up one after another, in the order a customer meets them
        const waiting = g.state === 'done' && t - since < i * 110
        const goal = g.state === 'done' ? g.heights[i] : busy ? 0.12 + (calm ? 0 : 0.055 * Math.sin(t / 260 - i * 1.15)) : IDLE[i]
        if (waiting) {
          moving = true
          return
        }
        if (calm) {
          now[i] = goal
          return
        }
        speed[i] += ((goal - v) * 120 - speed[i] * 17) * dt
        now[i] = v + speed[i] * dt
        if (Math.abs(goal - now[i]) > 0.0008 || Math.abs(speed[i]) > 0.002) moving = true
      })
      // higher for a better score, and always clear of the peak in front of it and its number
      const upGoal = g.state === 'done' ? Math.max(0.34 + 0.5 * (g.score / 100), 0.37 + 0.5 * g.heights[2]) : 0.07
      if (calm) up = upGoal
      else {
        upSpeed += ((upGoal - up) * 26 - upSpeed * 9.5) * dt
        up += upSpeed * dt
        if (Math.abs(upGoal - up) > 0.0008 || Math.abs(upSpeed) > 0.002) moving = true
      }
      shown = g.state === 'done' ? (calm ? g.score : shown + (g.score - shown) * Math.min(1, dt * 5)) : 0
      if (g.state === 'done' && Math.abs(g.score - shown) > 0.3) moving = true

      const s = shape(now.map((v) => Math.max(0, v)))
      land.setAttribute('points', pts([[0, 0], ...s.line, [W, 0]]))
      rim.setAttribute('points', pts(s.line))
      faces.forEach((f, i) => f.setAttribute('points', pts(s.faces[i])))
      // a second ridge behind, made from the same scores and set between the peaks
      const far: P[] = [[0, 26 + s.top[0] * 0.5]]
      for (let i = 0; i < 4; i++) {
        const m = 24 + (s.top[i] + s.top[i + 1]) * 0.36
        far.push([x(i) + 62, m * 0.84], [x(i) + 100, m], [x(i) + 150, m * 0.8])
      }
      far.push([W, 26 + s.top[4] * 0.5])
      back.setAttribute('points', pts([[0, 0], ...far, [W, 0]]))
      tags.forEach((n, i) => {
        n.style.bottom = `${((s.top[i] / H) * 100).toFixed(2)}%`
        nums[i].textContent = String(Math.round(Math.max(0, now[i]) * 100))
      })
      sun.style.bottom = `${(up * 100).toFixed(2)}%`
      total.textContent = String(Math.round(shown))
      raf = moving ? requestAnimationFrame(step) : 0
    }
    wake.current = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(step)
    }
    wake.current()
    return () => {
      cancelAnimationFrame(raf)
      wake.current = () => {}
    }
  }, [])

  return (
    <div className="tl-range" ref={root} data-state={state}>
      <div className="tl-sky">
        <div className="tl-sun" aria-hidden="true">
          <p>
            <b>0</b>
            <small>out of 100</small>
          </p>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <polygon className="tl-back" />
          <polygon className="tl-land" />
          {STEPS.map((s, i) => (
            <polygon key={s.id} className="tl-face" data-on={state === 'done' && picked === i ? '' : undefined} />
          ))}
          <polyline className="tl-rim" vectorEffect="non-scaling-stroke" />
        </svg>
        {STEPS.map((s, i) => (
          <span key={s.id} className="tl-tag" style={{ left: `${x(i) / 10}%` }} data-on={picked === i ? '' : undefined} aria-hidden="true">
            <b>0</b>
          </span>
        ))}
      </div>
      <div className="tl-steps" role="group" aria-label="The five steps a customer takes">
        {STEPS.map((s, i) => (
          <button key={s.id} type="button" disabled={state !== 'done'} aria-pressed={state === 'done' && picked === i} onClick={() => onPick(i)}>
            <span>{s.label}</span>
            {state === 'done' && <span className="sr">, scored {Math.round((heights[i] ?? 0) * 100)} out of 100</span>}
          </button>
        ))}
      </div>
    </div>
  )
}
