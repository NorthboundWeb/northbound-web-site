'use client'

import { useEffect } from 'react'
import { POINTER_MAX, POINTER_MIN, POINTER_NAME, pointerCursor } from '@/lib/pointer-art'

/**
 * The mouse pointer: a plain black arrow that reacts. It grows over anything
 * clickable, squeezes while the button is held on it and pops back when it is
 * let go.
 *
 * It is the real system cursor, not something drawn on the page and moved
 * after the mouse, so it cannot lag or stutter however busy the page is. The
 * resting arrow is the `cursor` of <html> (set in globals.css) and everything
 * inherits it. To animate, the clickable thing under the mouse, and as much
 * of the page around it as is cheap to restyle, is given the same arrow drawn
 * a little bigger or smaller as an inline `cursor`, one frame at a time. Once
 * the arrow is back at rest the inline style is taken off again.
 *
 * Do not animate <html>'s own cursor, or a custom property, instead: every
 * element that inherits it is then restyled on every frame, which measured
 * 30ms a frame on the home page. Kept to a small box it is well under 1ms.
 *
 * What counts as clickable is decided in CSS, by `--nbp-click: 1`, never here.
 * Mouse only. With reduced motion the sizes still change, just without easing.
 */

const REST = 1
/** Over something clickable. */
const HOT = 1.5
/** While the button is held on it: this much of that size. */
const PRESS = 0.84
/** Let go after a click: this much past the size it is returning to, for a moment. */
const POP = 1.1
const POP_MS = 110
/** Further than this with the button held is a drag, not a click, so the squeeze is dropped. */
const DRAG_PX = 6
/** The animated arrow is shared with the page around the clickable thing, up to a box holding this many elements. */
const REACH = 160

/** Sizes are drawn in steps this far apart. */
const STEP = 0.02
/** The spring that carries the size to where it is going: how fast, and how much it is damped (1 is no overshoot at all). */
const SPEED = 46
const DAMPING = 0.9

const FRAMES: string[] = []
const frame = (i: number) => (FRAMES[i] ??= pointerCursor(POINTER_MIN + i * STEP))
const index = (size: number) => Math.round((Math.min(POINTER_MAX, Math.max(POINTER_MIN, size)) - POINTER_MIN) / STEP)
const REST_FRAME = index(REST)

type Box = Element & ElementCSSInlineStyle

function run(root: HTMLElement, calm: MediaQueryList) {
  let size = REST
  let speed = 0
  let shown = REST_FRAME
  let raf = 0
  let last = 0

  let hot = false
  let down = false
  let popUntil = 0
  /** The part of the page wearing the animated arrow right now, if any. */
  let stage: Box | null = null
  // Where the mouse is, and where it was when the button went down.
  let px = -1
  let py = -1
  let sx = 0
  let sy = 0

  const marked = (el: Element) => getComputedStyle(el).getPropertyValue('--nbp-click').trim() === '1'

  /** Is this something to click, and is it showing the arrow (not a text caret, a grab hand and so on)? */
  const clickable = (el: EventTarget | null): el is Element => el instanceof Element && marked(el) && getComputedStyle(el).cursor.includes(POINTER_NAME)

  /** Where to animate: the whole clickable thing, then as far out around it as is still cheap to restyle. */
  const around = (el: Element) => {
    let box = el
    while (box.parentElement && marked(box.parentElement)) box = box.parentElement
    while (box.parentElement && box.parentElement !== root && box.parentElement.getElementsByTagName('*').length <= REACH) box = box.parentElement
    return box as Box
  }

  /** Stop animating here. What shows is the plain arrow again, so that is where the size starts from next time. */
  const leave = () => {
    if (!stage) return
    stage.style.removeProperty('cursor')
    stage = null
    size = REST
    speed = 0
    shown = REST_FRAME
    down = false
    popUntil = 0
  }

  const paint = () => {
    const i = index(size)
    if (!stage || i === shown) return
    shown = i
    stage.style.cursor = frame(i)
  }

  const goal = (now: number) => {
    const base = hot ? HOT : REST
    if (down) return base * PRESS
    return now < popUntil ? base * POP : base
  }

  /** Carry the size on from `last` to `now`, show it, and say whether it has arrived. */
  const step = (now: number) => {
    const to = goal(now)
    if (calm.matches) {
      size = to
      speed = 0
    } else {
      // Small fixed steps keep the spring steady whatever the frame rate.
      let dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      while (dt > 0) {
        const h = Math.min(dt, 0.004)
        speed += (-SPEED * SPEED * (size - to) - 2 * DAMPING * SPEED * speed) * h
        size += speed * h
        dt -= h
      }
    }
    last = now
    const there = Math.abs(size - to) < STEP / 4 && Math.abs(speed) < 0.2
    if (there) {
      size = to
      speed = 0
    }
    paint()
    if (!there || now < popUntil) return false
    if (!hot) leave()
    return true
  }

  const tick = (now: number) => {
    raf = step(now) ? 0 : requestAnimationFrame(tick)
  }

  /**
   * Something changed. The first step is taken here and now, inside the mouse
   * event, so the arrow answers on the very next cursor update without waiting
   * a frame for it.
   */
  const wake = () => {
    if (raf) return
    const now = performance.now()
    last = now - 16
    if (!step(now)) raf = requestAnimationFrame(tick)
  }

  /** The mouse is over `el` now. */
  const aim = (el: EventTarget | null) => {
    // Off the part of the page that was animating: the browser is already showing the plain arrow there.
    if (stage && !(el instanceof Node && stage.isConnected && stage.contains(el))) leave()
    hot = clickable(el)
    if (hot && !stage) stage = around(el as Element)
    wake()
  }

  const onOver = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') aim(e.target)
  }

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    px = e.clientX
    py = e.clientY
    if (!down) return
    // Dragging something, or the button came up where it could not be seen.
    if (e.buttons === 0 || Math.hypot(px - sx, py - sy) > DRAG_PX) {
      down = false
      wake()
    }
  }

  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    sx = px = e.clientX
    sy = py = e.clientY
    aim(e.target)
    if (!hot) return
    down = true
    popUntil = 0
    wake()
  }

  const onUp = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || !down) return
    down = false
    if (!calm.matches) popUntil = performance.now() + POP_MS
    wake()
  }

  /** The mouse left the page, or the window lost it: back to the plain arrow. */
  const onGone = () => {
    hot = false
    leave()
  }

  // Scrolling moves the page under a mouse that is standing still, so look again.
  let looking = 0
  const onScroll = () => {
    if (looking || px < 0) return
    looking = requestAnimationFrame(() => {
      looking = 0
      aim(document.elementFromPoint(px, py))
    })
  }

  const opts = { capture: true, passive: true } as const
  window.addEventListener('pointerover', onOver, opts)
  window.addEventListener('pointermove', onMove, opts)
  window.addEventListener('pointerdown', onDown, opts)
  window.addEventListener('pointerup', onUp, opts)
  window.addEventListener('pointercancel', onGone, opts)
  window.addEventListener('scroll', onScroll, opts)
  window.addEventListener('blur', onGone)
  root.addEventListener('pointerleave', onGone)

  return () => {
    cancelAnimationFrame(raf)
    cancelAnimationFrame(looking)
    window.removeEventListener('pointerover', onOver, opts)
    window.removeEventListener('pointermove', onMove, opts)
    window.removeEventListener('pointerdown', onDown, opts)
    window.removeEventListener('pointerup', onUp, opts)
    window.removeEventListener('pointercancel', onGone, opts)
    window.removeEventListener('scroll', onScroll, opts)
    window.removeEventListener('blur', onGone)
    root.removeEventListener('pointerleave', onGone)
    leave()
  }
}

export function Pointer() {
  useEffect(() => {
    // Only where there is a real mouse or trackpad; the same test as the CSS.
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let stop: (() => void) | null = null
    const sync = () => {
      if (mouse.matches && !stop) stop = run(document.documentElement, calm)
      else if (!mouse.matches && stop) {
        stop()
        stop = null
      }
    }
    sync()
    mouse.addEventListener('change', sync)
    return () => {
      mouse.removeEventListener('change', sync)
      stop?.()
    }
  }, [])

  return null
}
