let frame = 0

/** Keeps something exactly where it is on the screen while things above it open or close, for this many milliseconds. */
export function holdStill(el: HTMLElement, ms: number) {
  const root = document.documentElement
  const top = el.getBoundingClientRect().top
  const until = performance.now() + ms
  cancelAnimationFrame(frame)
  // The browser would try to help, and the two would fight.
  root.style.overflowAnchor = 'none'
  const keep = () => {
    const off = el.getBoundingClientRect().top - top
    if (Math.abs(off) >= 1) window.scrollBy({ top: off, behavior: 'instant' })
    if (performance.now() < until) frame = requestAnimationFrame(keep)
    else root.style.overflowAnchor = ''
  }
  keep()
}
