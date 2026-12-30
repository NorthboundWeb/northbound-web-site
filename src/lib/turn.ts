/**
 * Asking for a page change with an animation. `TurnLink` and `PageTurn` do the
 * work; anything else can call `turnTo('/start')` or `turnBack()`.
 */
export type Turn = {
  href: string
  /** Where the click came from: a picture of a model website opens up from here. */
  from?: Element | null
  /** Going back up a level: the letters roll down instead of up. */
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
