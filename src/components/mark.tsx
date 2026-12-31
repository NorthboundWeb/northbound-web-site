import './mark.css'

/**
 * How the site shows that something has been chosen: it lights up, like a
 * window with the light on. A lit panel sits behind the words and stays on.
 * Ticks and a painted-out line are the only other marks. Whatever holds a `Lit`
 * needs `position: relative` and a stacking context of its own (`z-index: 0`).
 */
const wait = (ms = 0) => ({ '--wait': `${ms}ms` }) as React.CSSProperties

export function Lit({ on = true, wait: ms }: { on?: boolean; wait?: number }) {
  return <span className="mk-lit" data-on={on ? '' : undefined} style={wait(ms)} aria-hidden="true" />
}

/** One line painted through the words. */
export function Stroke({ on = true, wait: ms }: { on?: boolean; wait?: number }) {
  return <span className="mk-stroke" data-on={on ? '' : undefined} style={wait(ms)} aria-hidden="true" />
}

export function Tick({ on = true, wait: ms }: { on?: boolean; wait?: number }) {
  return (
    <svg className="mk-tick" viewBox="0 0 26 24" data-on={on ? '' : undefined} style={wait(ms)} aria-hidden="true">
      <path pathLength={1} d="M3 12.5 9.5 19.5 23 4.5" />
    </svg>
  )
}

/** One window for each, the ones that count with their lights on. */
export function Tally({ n, max }: { n: number; max: number }) {
  return (
    <div className="mk-tally" aria-hidden="true">
      {Array.from({ length: max }, (_, i) => (
        <i key={i} data-on={i < n ? '' : undefined} />
      ))}
    </div>
  )
}
