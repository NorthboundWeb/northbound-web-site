/**
 * Asking for a page change with an animation. `TurnLink` and `PageTurn` do the
 * work; anything else can call `turnTo('/start')` or `turnBack()`.
 */
export type Turn = {
  href: string
  /** Where the click came from: a demo card grows out of here. */
  from?: Element | null
  /** Going back up a level: the ridges come down instead of up. */
  back?: boolean
  /** Use the browser's own history instead of going to `href`. */
  history?: boolean
}

let runner: ((t: Turn) => boolean) | null = null

export function setTurnRunner(fn: ((t: Turn) => boolean) | null) {
  runner = fn
}

/** True if the animation took the page change on. False means: just go there. */
export function turnTo(href: string, opts: Omit<Turn, 'href'> = {}): boolean {
  return runner ? runner({ href, ...opts }) : false
}

export function turnBack(): boolean {
  return turnTo('', { back: true, history: true })
}

/* ---------- a flat card, wherever it is on a tilted wall ---------- */

type Pt = readonly [number, number]
export type Quad = readonly [Pt, Pt, Pt, Pt]

/** The four corners of an element as they really land on screen, tilt and all. */
export function cornersOf(el: HTMLElement): Quad {
  const at = (l: string, t: string): Pt => {
    const p = document.createElement('i')
    p.style.cssText = `position:absolute;left:${l};top:${t};width:0;height:0;pointer-events:none`
    el.append(p)
    const r = p.getBoundingClientRect()
    p.remove()
    return [r.left, r.top]
  }
  return [at('0', '0'), at('100%', '0'), at('100%', '100%'), at('0', '100%')]
}

/** The matrix3d that puts a w × h box exactly onto those four corners. */
export function matrixFor(w: number, h: number, [a, b, c, d]: Quad): string {
  const dx1 = b[0] - c[0]
  const dx2 = d[0] - c[0]
  const dx3 = a[0] - b[0] + c[0] - d[0]
  const dy1 = b[1] - c[1]
  const dy2 = d[1] - c[1]
  const dy3 = a[1] - b[1] + c[1] - d[1]
  const det = dx1 * dy2 - dx2 * dy1 || 1e-9
  const g = (dx3 * dy2 - dx2 * dy3) / det
  const k = (dx1 * dy3 - dx3 * dy1) / det
  const m = [
    (b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w,
    (d[0] - a[0] + k * d[0]) / h, (d[1] - a[1] + k * d[1]) / h, 0, k / h,
    0, 0, 1, 0,
    a[0], a[1], 0, 1,
  ]
  return `matrix3d(${m.map((n) => +n.toFixed(8)).join(',')})`
}
