/**
 * NB Craft v1.0.0 — ten high-craft transitions for Northbound Web builds.
 *
 * The look lives in nb-craft.css; this file is the behaviour. Every function takes an element,
 * wires it up and hands back a controller with destroy(). Nothing here needs a framework, a
 * build step or a package: in a plain page load nb-craft.js and call NBCraft.init(), which wires
 * every element carrying a data-nbc attribute; in React call the function from an effect.
 *
 *   toggle     Toggle squash       the knob stretches as it slides, then lands round
 *   hold       Hold to confirm     fills while held, drains back if let go early
 *   magnetic   Magnetic button     leans towards the mouse, the label leans further
 *   pills      Tap pill glide      the front edge moves first, the back catches up
 *   skeleton   Skeleton handoff    the shimmer itself reveals the content
 *   progress   Button to progress  the button becomes the bar, then turns back
 *   menu       Origin-aware menu   grows from the button that was clicked
 *   search     Search expand       the icon unrolls into the field and slides aside
 *   range      Velocity tilt       the bubble swings with how fast it is dragged
 *   heart      Liquid heart        fills like a glass, sloshes, then settles
 *
 * House rules kept throughout: keyboard and touch work wherever a mouse does, nothing depends
 * on hover alone, and with prefers-reduced-motion every control still does its job without
 * the travel.
 */

export const VERSION = '1.0.0'

export type Controller = { destroy: () => void }

const hasWindow = typeof window !== 'undefined'
const media = (q: string) => hasWindow && typeof window.matchMedia === 'function' && window.matchMedia(q).matches
/** The visitor has asked for less motion. */
const calm = () => media('(prefers-reduced-motion: reduce)')
/** A real mouse or trackpad, not a finger. */
const fineMouse = () => media('(hover: hover) and (pointer: fine)')

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const px = (n: number) => `${Math.round(n * 100) / 100}px`

function emit<T>(el: Element, name: string, detail: T) {
  el.dispatchEvent(new CustomEvent<T>(name, { bubbles: true, detail }))
}

/** Change an element's words in place. A lone text node is kept, not replaced, so a framework that rendered it can still update it later. */
function setText(el: Element, text: string) {
  const only = el.childNodes.length === 1 ? el.firstChild : null
  if (only && only.nodeType === 3) only.nodeValue = text
  else el.textContent = text
}

/** Find a part by class, or make it. */
function part<K extends keyof HTMLElementTagNameMap>(host: Element, cls: string, tag: K, where: 'start' | 'end' = 'end'): HTMLElementTagNameMap[K] {
  const found = host.querySelector<HTMLElementTagNameMap[K]>(`:scope > .${cls}`)
  if (found) return found
  const el = document.createElement(tag)
  el.className = cls
  if (where === 'start') host.insertBefore(el, host.firstChild)
  else host.appendChild(el)
  return el
}

/**
 * A damped spring, stepped in small fixed slices so it behaves the same at any frame rate.
 * `k` is stiffness, `c` damping. Lower damping swings more before it settles.
 */
function spring(k: number, c: number) {
  let x = 0
  let v = 0
  return {
    get value() {
      return x
    },
    set(to: number) {
      x = to
      v = 0
    },
    /** Move towards `to` over `dt` seconds. True once it has arrived and stopped. */
    step(to: number, dt: number, rest = 0.01) {
      let left = clamp(dt, 0, 0.05)
      while (left > 0) {
        const h = Math.min(left, 0.004)
        v += (-k * (x - to) - c * v) * h
        x += v * h
        left -= h
      }
      if (Math.abs(x - to) < rest && Math.abs(v) < rest * 20) {
        x = to
        v = 0
        return true
      }
      return false
    },
  }
}

/* ───────────────────────────── 1. Toggle squash ───────────────────────────── */

export type ToggleOptions = { onChange?: (on: boolean) => void }
export type ToggleController = Controller & { set: (on: boolean) => void; readonly on: boolean }

/**
 * A switch. The squash itself is pure CSS (see .nbc-toggle), driven by aria-checked, so in React
 * you can skip this function and simply render the button with the right aria-checked.
 *
 *   <button class="nbc-toggle" data-nbc="toggle" aria-label="Email me updates"></button>
 */
export function toggle(el: HTMLElement, opts: ToggleOptions = {}): ToggleController {
  if (!el.hasAttribute('role')) el.setAttribute('role', 'switch')
  if (!el.hasAttribute('aria-checked')) el.setAttribute('aria-checked', 'false')
  if (el instanceof HTMLButtonElement && !el.hasAttribute('type')) el.type = 'button'
  part(el, 'nbc-toggle__knob', 'span')
  const isOn = () => el.getAttribute('aria-checked') === 'true'
  const set = (on: boolean) => {
    if (on === isOn()) return
    el.setAttribute('aria-checked', String(on))
    opts.onChange?.(on)
    emit(el, 'nbc:change', { checked: on })
  }
  const onClick = () => set(!isOn())
  el.addEventListener('click', onClick)
  return {
    destroy: () => el.removeEventListener('click', onClick),
    set,
    get on() {
      return isOn()
    },
  }
}

/* ───────────────────────────── 2. Hold to confirm ───────────────────────────── */

export type HoldOptions = {
  /** How long the button must be held, in ms. Default 1100, or data-nbc-hold. */
  duration?: number
  /** Called once, when the hold completes. */
  onConfirm?: () => void
  /** Called as the fill moves, 0 to 1. */
  onProgress?: (p: number) => void
  /** What the label says once confirmed. Or data-nbc-done. */
  doneLabel?: string
  /** Go back to the start this many ms after confirming. Or data-nbc-reset. Leave out to stay done. */
  resetAfter?: number
}
export type HoldController = Controller & { reset: () => void; readonly done: boolean }

/**
 * A button that only acts after being held: the safe way to delete. Press and the fill runs
 * left to right; let go early and it drains back; hold to the end and it confirms.
 * Space or Enter held on the keyboard does the same. A screen reader's single activation (which
 * cannot be held) arms it and a second one confirms.
 *
 *   <button class="nbc-hold" data-nbc="hold" data-nbc-done="Deleted">
 *     <span class="nbc-hold__label">Hold to delete</span>
 *   </button>
 *
 * Fires `nbc:confirm`. Add data-nbc-submit to submit the button's form when it confirms.
 */
export function hold(el: HTMLElement, opts: HoldOptions = {}): HoldController {
  const total = Math.max(300, opts.duration ?? (Number(el.dataset.nbcHold) || 1100))
  const drain = Math.max(220, total * 0.3)
  if (el instanceof HTMLButtonElement && !el.hasAttribute('type')) el.type = 'button'
  const fill = part(el, 'nbc-hold__fill', 'span', 'start')
  fill.setAttribute('aria-hidden', 'true')
  const label = el.querySelector<HTMLElement>('.nbc-hold__label')
  const restLabel = label?.textContent ?? ''
  if (label && !label.hasAttribute('aria-live')) label.setAttribute('aria-live', 'polite')

  let p = 0
  let holding = false
  let done = false
  let raf = 0
  let last = 0
  let pointer = -1
  let resetTimer = 0
  let armedUntil = 0
  let lastPointerAt = -1e9
  /** This code changed the label's words, so it is this code's job to put them back. */
  let relabelled = false

  const paint = () => {
    el.style.setProperty('--nbc-p', p.toFixed(4))
    opts.onProgress?.(p)
  }

  const finish = () => {
    raf = 0
    holding = false
    done = true
    p = 1
    paint()
    el.classList.remove('is-holding', 'is-draining')
    el.classList.add('is-done')
    // A shorter word ("Deleted") must not shrink the button under the finger: keep its width
    // (the laid-out width; the press scale and the pop must not be measured into it).
    el.style.minWidth = getComputedStyle(el).width
    const doneLabel = opts.doneLabel ?? el.dataset.nbcDone
    if (label && doneLabel) {
      setText(label, doneLabel)
      relabelled = true
    } else if (label && relabelled) {
      // armed by a screen reader a moment ago: the words go back before the caller's own take over
      setText(label, restLabel)
      relabelled = false
    }
    try {
      navigator.vibrate?.(12)
    } catch {
      // No haptics here: nothing to do.
    }
    opts.onConfirm?.()
    emit(el, 'nbc:confirm', {})
    if (el.hasAttribute('data-nbc-submit') && el instanceof HTMLButtonElement) el.form?.requestSubmit()
    const after = opts.resetAfter ?? Number(el.dataset.nbcReset)
    if (after > 0) resetTimer = window.setTimeout(reset, after)
  }

  const frame = (now: number) => {
    const dt = Math.min(64, now - last)
    last = now
    p = holding ? Math.min(1, p + dt / total) : Math.max(0, p - dt / drain)
    paint()
    if (holding && p >= 1) return finish()
    if (!holding && p <= 0) {
      raf = 0
      el.classList.remove('is-draining')
      return
    }
    raf = requestAnimationFrame(frame)
  }
  const run = () => {
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  const off = () => el.matches(':disabled, [aria-disabled="true"]')
  const start = () => {
    if (done || holding || off()) return
    holding = true
    el.classList.add('is-holding')
    el.classList.remove('is-draining')
    run()
  }
  const stop = () => {
    if (!holding) return
    holding = false
    el.classList.remove('is-holding')
    if (p > 0) el.classList.add('is-draining')
    run()
  }
  function reset() {
    window.clearTimeout(resetTimer)
    cancelAnimationFrame(raf)
    raf = 0
    done = false
    holding = false
    armedUntil = 0
    p = 0
    paint()
    el.classList.remove('is-done', 'is-holding', 'is-draining')
    el.style.minWidth = ''
    if (label && relabelled) setText(label, restLabel)
    relabelled = false
  }

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    lastPointerAt = performance.now()
    pointer = e.pointerId
    try {
      el.setPointerCapture(pointer)
    } catch {
      // Capture is a nicety: without it, leaving the button simply ends the hold.
    }
    start()
  }
  const onUp = (e: PointerEvent) => {
    // Any release counts as "a press happened": the click that follows a slide-off is still
    // delivered here (the pointer is captured) and must not be read as a screen reader's.
    lastPointerAt = performance.now()
    if (e.pointerId !== pointer) return
    pointer = -1
    stop()
  }
  const onMove = (e: PointerEvent) => {
    if (!holding || e.pointerId !== pointer) return
    const r = el.getBoundingClientRect()
    const slop = 14
    if (e.clientX < r.left - slop || e.clientX > r.right + slop || e.clientY < r.top - slop || e.clientY > r.bottom + slop) {
      pointer = -1
      stop()
    }
  }
  const isKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter'
  const onKeyDown = (e: KeyboardEvent) => {
    if (!isKey(e)) return
    e.preventDefault()
    lastPointerAt = performance.now()
    if (!e.repeat) start()
  }
  const onKeyUp = (e: KeyboardEvent) => {
    if (!isKey(e)) return
    e.preventDefault()
    lastPointerAt = performance.now()
    stop()
  }
  const onClick = (e: MouseEvent) => {
    // A hold button never acts on a plain click.
    e.preventDefault()
    if (done || off()) return
    // No press came before this click: it was made by a screen reader or a switch device,
    // which cannot hold. The first one arms it, a second within six seconds confirms.
    if (performance.now() - lastPointerAt < 800) return
    const now = performance.now()
    if (now < armedUntil) return finish()
    armedUntil = now + 6000
    if (label) {
      setText(label, el.dataset.nbcAgain ?? 'Press again to confirm')
      relabelled = true
    }
    window.setTimeout(() => {
      if (!done && performance.now() >= armedUntil && label && relabelled) {
        setText(label, restLabel)
        relabelled = false
      }
    }, 6100)
  }
  const onContext = (e: Event) => {
    if (holding) e.preventDefault()
  }

  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointerup', onUp)
  el.addEventListener('pointercancel', onUp)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('keydown', onKeyDown)
  el.addEventListener('keyup', onKeyUp)
  el.addEventListener('blur', stop)
  el.addEventListener('click', onClick)
  el.addEventListener('contextmenu', onContext)

  return {
    destroy() {
      window.clearTimeout(resetTimer)
      cancelAnimationFrame(raf)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('keydown', onKeyDown)
      el.removeEventListener('keyup', onKeyUp)
      el.removeEventListener('blur', stop)
      el.removeEventListener('click', onClick)
      el.removeEventListener('contextmenu', onContext)
    },
    reset,
    get done() {
      return done
    },
  }
}

/* ───────────────────────────── 3. Magnetic button ───────────────────────────── */

export type MagneticOptions = {
  /** How far outside the button the pull starts, in px. Default 60. */
  reach?: number
  /** How much of the mouse's offset the button follows, 0 to 1. Default 0.28. */
  strength?: number
  /** The furthest the button may travel, in px. Default 12. */
  max?: number
  /** How much further the label goes than the button. Default 0.5 (half as far again). */
  label?: number
}

type Magnet = { el: HTMLElement; aim: (x: number, y: number, inside: boolean) => void; dirty: () => void }
const magnets = new Set<Magnet>()
let magnetX = -1
let magnetY = -1
const magnetMove = (e: PointerEvent) => {
  if (e.pointerType !== 'mouse') return
  magnetX = e.clientX
  magnetY = e.clientY
  magnets.forEach((m) => m.aim(magnetX, magnetY, true))
}
const magnetGone = () => magnets.forEach((m) => m.aim(0, 0, false))
const magnetDirty = () => magnets.forEach((m) => m.dirty())
function magnetListen(on: boolean) {
  const root = document.documentElement
  if (on) {
    window.addEventListener('pointermove', magnetMove, { passive: true })
    window.addEventListener('blur', magnetGone)
    window.addEventListener('scroll', magnetDirty, { passive: true, capture: true })
    window.addEventListener('resize', magnetDirty, { passive: true })
    root.addEventListener('pointerleave', magnetGone)
  } else {
    window.removeEventListener('pointermove', magnetMove)
    window.removeEventListener('blur', magnetGone)
    window.removeEventListener('scroll', magnetDirty, { capture: true })
    window.removeEventListener('resize', magnetDirty)
    root.removeEventListener('pointerleave', magnetGone)
  }
}

/**
 * The button leans towards the mouse before the mouse reaches it, and the label inside leans
 * a little further, so the whole thing feels pulled. It springs back when the mouse moves off.
 * Mouse only: on a touch screen, and with reduced motion, it does nothing at all.
 *
 *   <a class="btn nbc-magnetic" data-nbc="magnetic" href="/start">
 *     <span class="nbc-magnetic__label">Get started</span>
 *   </a>
 */
export function magnetic(el: HTMLElement, opts: MagneticOptions = {}): Controller {
  if (!hasWindow) return { destroy() {} }
  const reach = opts.reach ?? (Number(el.dataset.nbcReach) || 60)
  const strength = opts.strength ?? (Number(el.dataset.nbcStrength) || 0.28)
  const max = opts.max ?? (Number(el.dataset.nbcMax) || 12)
  const further = opts.label ?? 0.5
  el.classList.add('nbc-magnetic')

  const sx = spring(260, 20)
  const sy = spring(260, 20)
  let tx = 0
  let ty = 0
  let raf = 0
  let last = 0
  let rect: { cx: number; cy: number; hw: number; hh: number } | null = null

  const measure = () => {
    // Where the button sits at rest: what is on screen, less the offset it is wearing now.
    const r = el.getBoundingClientRect()
    rect = { cx: r.left + r.width / 2 - sx.value, cy: r.top + r.height / 2 - sy.value, hw: r.width / 2, hh: r.height / 2 }
    return rect
  }

  const paint = () => {
    const x = sx.value
    const y = sy.value
    el.style.setProperty('--nbc-mx', px(x))
    el.style.setProperty('--nbc-my', px(y))
    el.style.setProperty('--nbc-lx', px(x * further))
    el.style.setProperty('--nbc-ly', px(y * further))
  }
  const clear = () => {
    for (const k of ['--nbc-mx', '--nbc-my', '--nbc-lx', '--nbc-ly']) el.style.removeProperty(k)
    el.style.removeProperty('will-change')
  }

  const tick = (now: number) => {
    const dt = (now - last) / 1000
    last = now
    const ax = sx.step(tx, dt, 0.02)
    const ay = sy.step(ty, dt, 0.02)
    if (ax && ay) {
      raf = 0
      if (tx === 0 && ty === 0) clear()
      else paint()
      return
    }
    paint()
    raf = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (raf) return
    last = performance.now()
    el.style.willChange = 'translate'
    raf = requestAnimationFrame(tick)
  }

  const me: Magnet = {
    el,
    aim(x, y, inside) {
      if (!el.isConnected) return void retire()
      if (!inside || calm() || !fineMouse()) {
        if (tx !== 0 || ty !== 0) {
          tx = ty = 0
          wake()
        }
        return
      }
      const r = rect ?? measure()
      const dx = x - r.cx
      const dy = y - r.cy
      if (Math.abs(dx) < r.hw + reach && Math.abs(dy) < r.hh + reach) {
        tx = clamp(dx * strength, -max, max)
        ty = clamp(dy * strength, -max, max)
      } else {
        tx = ty = 0
      }
      if (tx !== sx.value || ty !== sy.value) wake()
    },
    dirty() {
      rect = null
    },
  }

  /** Stop for good. Also called by itself once the button has left the page. */
  function retire() {
    cancelAnimationFrame(raf)
    raf = 0
    if (magnets.delete(me) && magnets.size === 0) magnetListen(false)
    clear()
  }

  if (magnets.size === 0) magnetListen(true)
  magnets.add(me)

  return { destroy: retire }
}

/* ───────────────────────────── 4. Tap pill glide ───────────────────────────── */

export type PillsOptions = {
  /** false: only follow whichever option is marked selected (React owns the state). Default true. */
  manage?: boolean
  /** Which children are options. Default: buttons, links and anything with role tab or radio. */
  items?: string
  onChange?: (index: number, item: HTMLElement) => void
}
export type PillsController = Controller & { sync: (animate?: boolean) => void }

const SELECTED = '[aria-selected="true"], [aria-checked="true"], [aria-pressed="true"], [aria-current]:not([aria-current="false"])'
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
/** Ease out, going a touch past the end and back. */
const easeOutBack = (t: number, s = 1.1) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2)

/**
 * A row of options with one thumb that slides behind the chosen one. The thumb's two edges run
 * on different clocks: the edge facing the new option arrives first and the other catches up,
 * so it stretches across the gap and lands at the new option's width.
 *
 *   <div class="nbc-pills" data-nbc="pills" role="tablist">
 *     <button role="tab" aria-selected="true">Day</button>
 *     <button role="tab" aria-selected="false">Week</button>
 *   </div>
 *
 * Any container works (it needs position: relative); the thumb is added for you. It watches the
 * options, so changing aria-selected (or aria-checked, aria-pressed, aria-current) from your own
 * code moves it. Arrow keys move along the row when `manage` is on. Fires `nbc:change`.
 */
export function pills(el: HTMLElement, opts: PillsOptions = {}): PillsController {
  const manage = opts.manage ?? el.dataset.nbcManage !== 'false'
  const query = opts.items ?? ':scope > button, :scope > a, :scope > [role="tab"], :scope > [role="radio"], :scope > li > button, :scope > li > a'
  // In a list the thumb must itself be a list item to keep the markup valid.
  const thumb = part(el, 'nbc-pills__thumb', el instanceof HTMLUListElement || el instanceof HTMLOListElement ? 'li' : 'span', 'start')
  thumb.setAttribute('aria-hidden', 'true')
  thumb.setAttribute('role', 'presentation')
  if (hasWindow && getComputedStyle(el).position === 'static') el.style.position = 'relative'

  const items = () => Array.from(el.querySelectorAll<HTMLElement>(query))
  const chosen = () => items().find((i) => i.matches(SELECTED)) ?? null
  const attr = (i: HTMLElement) => (i.hasAttribute('aria-checked') ? 'aria-checked' : i.hasAttribute('aria-pressed') ? 'aria-pressed' : 'aria-selected')

  type Box = { l: number; t: number; w: number; h: number }
  let shown: HTMLElement | null = null
  let box: Box | null = null

  /** The option's box in the container's own space, scroll included. */
  const boxOf = (i: HTMLElement): Box => {
    const a = el.getBoundingClientRect()
    const b = i.getBoundingClientRect()
    return { l: b.left - a.left - el.clientLeft + el.scrollLeft, t: b.top - a.top - el.clientTop + el.scrollTop, w: b.width, h: b.height }
  }
  const place = (b: Box) => {
    thumb.style.left = px(b.l)
    thumb.style.top = px(b.t)
    thumb.style.width = px(b.w)
    thumb.style.height = px(b.h)
  }

  const sync = (animate = true) => {
    const to = chosen()
    if (!to) {
      el.classList.remove('has-thumb')
      shown = null
      box = null
      return
    }
    const next = boxOf(to)
    // Same option, same place: nothing to do (and a glide in flight is left to finish).
    if (to === shown && box && Math.abs(box.l - next.l) < 0.5 && Math.abs(box.t - next.t) < 0.5 && Math.abs(box.w - next.w) < 0.5 && Math.abs(box.h - next.h) < 0.5) return
    // Where the thumb is right now, mid-flight included.
    const a = el.getBoundingClientRect()
    const tr = thumb.getBoundingClientRect()
    const from: Box | null = box && el.classList.contains('has-thumb') ? { l: tr.left - a.left - el.clientLeft + el.scrollLeft, t: tr.top - a.top - el.clientTop + el.scrollTop, w: tr.width, h: tr.height } : null
    thumb.getAnimations?.().forEach((x) => x.cancel())
    place(next)
    if (!animate && !el.classList.contains('has-thumb')) {
      // First placement on load: simply be there, no fade.
      thumb.style.transition = 'none'
      el.classList.add('has-thumb')
      void thumb.offsetWidth
      thumb.style.transition = ''
    }
    el.classList.add('has-thumb')
    const moved = from && (Math.abs(from.l - next.l) > 0.5 || Math.abs(from.t - next.t) > 0.5 || Math.abs(from.w - next.w) > 0.5)
    if (animate && moved && from && to !== shown && !calm() && typeof thumb.animate === 'function') {
      const right = next.l + next.w / 2 >= from.l + from.w / 2
      const frames: Keyframe[] = []
      const steps = 16
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const lead = easeOut(clamp(t / 0.6, 0, 1))
        const trail = easeOutBack(clamp((t - 0.18) / 0.82, 0, 1))
        const l = lerp(from.l, next.l, right ? trail : lead)
        const r = lerp(from.l + from.w, next.l + next.w, right ? lead : trail)
        frames.push({ left: px(l), width: px(Math.max(6, r - l)), top: px(lerp(from.t, next.t, lead)), height: px(lerp(from.h, next.h, lead)), offset: t })
      }
      const far = Math.abs(next.l - from.l) + Math.abs(next.t - from.t)
      thumb.animate(frames, { duration: clamp(260 + far * 0.35, 280, 460), easing: 'linear' })
    }
    shown = to
    box = next
  }

  const choose = (i: HTMLElement) => {
    const all = items()
    const a = attr(i)
    all.forEach((x) => {
      x.setAttribute(a, String(x === i))
      if (x.getAttribute('role') === 'tab' || x.getAttribute('role') === 'radio') x.tabIndex = x === i ? 0 : -1
    })
    sync()
    const index = all.indexOf(i)
    opts.onChange?.(index, i)
    emit(el, 'nbc:change', { index, item: i, value: i.dataset.value ?? i.textContent?.trim() ?? '' })
  }

  const onClick = (e: Event) => {
    const i = (e.target as Element | null)?.closest<HTMLElement>(query.replace(/:scope > /g, ''))
    if (i && el.contains(i) && items().includes(i) && !i.matches(SELECTED)) choose(i)
  }
  const onKey = (e: KeyboardEvent) => {
    const all = items()
    const at = all.indexOf(document.activeElement as HTMLElement)
    if (at < 0) return
    let to = -1
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = (at + 1) % all.length
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = (at - 1 + all.length) % all.length
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = all.length - 1
    if (to < 0) return
    e.preventDefault()
    all[to].focus()
    choose(all[to])
  }
  if (manage) {
    el.addEventListener('click', onClick)
    el.addEventListener('keydown', onKey)
  }

  // Follow the state wherever it is changed from, and keep up with layout.
  const mo = typeof MutationObserver === 'function' ? new MutationObserver(() => sync()) : null
  mo?.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected', 'aria-checked', 'aria-pressed', 'aria-current'] })
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => sync(false)) : null
  ro?.observe(el)
  items().forEach((i) => ro?.observe(i))
  const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts
  let alive = true
  fonts?.ready.then(() => alive && sync(false)).catch(() => {})
  sync(false)

  return {
    destroy() {
      alive = false
      mo?.disconnect()
      ro?.disconnect()
      el.removeEventListener('click', onClick)
      el.removeEventListener('keydown', onKey)
      thumb.getAnimations?.().forEach((x) => x.cancel())
    },
    sync,
  }
}

/* ───────────────────────────── 5. Skeleton handoff ───────────────────────────── */

export type SkeletonController = Controller & {
  /** The content is ready: run the handoff. Resolves when it has settled. */
  reveal: () => Promise<void>
  /** Back to loading. */
  reset: () => void
}

/**
 * A placeholder that hands over to the real thing without a hard swap. Ghost and content share
 * one grid cell, so nothing jumps. When the content is ready, one last shimmer sweeps across:
 * content appears behind it, the ghost goes ahead of it.
 *
 *   <div class="nbc-skel" data-nbc="skeleton" aria-busy="true">
 *     <div class="nbc-skel__ghost" aria-hidden="true"> <span class="nbc-skel__bone" style="height:120px"></span> … </div>
 *     <div class="nbc-skel__real"> the real content </div>
 *   </div>
 *
 * Call reveal(), or just add the class `is-ready` from your own code (React: toggle the class
 * and that is all). This function also lines the bones up so the light reads as one band
 * crossing the whole card. Fires `nbc:ready` once settled.
 */
export function skeleton(el: HTMLElement): SkeletonController {
  const bones = () => Array.from(el.querySelectorAll<HTMLElement>('.nbc-skel__bone'))
  const align = () => {
    const host = el.getBoundingClientRect()
    if (!host.width) return
    for (const b of bones()) {
      const r = b.getBoundingClientRect()
      b.style.setProperty('--nbc-bx', px(host.left - r.left))
      b.style.setProperty('--nbc-bw', px(host.width))
    }
    el.classList.add('is-aligned')
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(align) : null
  ro?.observe(el)
  align()

  let settle = 0
  let waiting: (() => void)[] = []
  const settled = () => {
    window.clearTimeout(settle)
    if (!el.classList.contains('is-ready')) return
    el.classList.add('is-settled')
    el.setAttribute('aria-busy', 'false')
    emit(el, 'nbc:ready', {})
    waiting.forEach((f) => f())
    waiting = []
  }
  const begin = () => {
    if (el.classList.contains('is-settled')) return
    const ms = parseFloat(getComputedStyle(el).getPropertyValue('--nbc-skel-ms')) * 1000 || 800
    window.clearTimeout(settle)
    settle = window.setTimeout(settled, (calm() ? 260 : ms) + 60)
  }
  // Whoever adds .is-ready (this controller or your own code), settle afterwards.
  const mo = typeof MutationObserver === 'function' ? new MutationObserver(() => el.classList.contains('is-ready') && begin()) : null
  mo?.observe(el, { attributes: true, attributeFilter: ['class'] })
  if (el.classList.contains('is-ready')) begin()

  return {
    destroy() {
      window.clearTimeout(settle)
      ro?.disconnect()
      mo?.disconnect()
    },
    reveal() {
      return new Promise<void>((resolve) => {
        if (el.classList.contains('is-settled')) return resolve()
        waiting.push(resolve)
        el.classList.add('is-ready')
        begin()
      })
    },
    reset() {
      window.clearTimeout(settle)
      el.classList.remove('is-ready', 'is-settled')
      el.setAttribute('aria-busy', 'true')
      align()
    },
  }
}

/* ───────────────────────────── 6. Button to progress ───────────────────────────── */

export type ProgressOptions = {
  /** How wide the bar is, in px. Default: the wider of 220px and the button. Or data-nbc-bar. `false` keeps the button's width. */
  barWidth?: number | false
  /** Show the percentage under the bar. Default true when the progress is real. */
  percent?: boolean
}
type StartOptions = { indeterminate?: boolean; at?: number }
export type ProgressController = Controller & {
  /**
   * Button to bar. `indeterminate`: no real figure is known, so a segment sweeps along the bar
   * and no percentage is shown. `at`: where the bar starts, 0 to 1. Called while the bar is still
   * turning back into a button from the last run, it waits for that to finish and then starts.
   */
  start: (o?: StartOptions) => void
  /** Real progress, 0 to 1. */
  set: (p: number) => void
  /** Fill to the end, then bar back to button. `label` replaces the button's words. */
  done: (label?: string) => Promise<void>
  /** Bar back to button, as a failure. */
  fail: (label?: string) => Promise<void>
  /** Straight back to the first label. */
  reset: () => void
  readonly busy: boolean
}

/**
 * One element all the way through: the button thins out into a progress bar, fills, and
 * thickens back into a button with its next label. No spinner swapped in beside it.
 *
 *   <button class="nbc-prog" data-nbc="progress">Upload</button>
 *
 *   const p = NBCraft.progress(button)
 *   p.start(); p.set(0.4); await p.done('Open file')
 *
 * Only pass real figures to set(). When there is no real figure, start({ indeterminate: true }):
 * a segment sweeps along the bar, which says "working" without pretending to know how far.
 *
 * While it is a bar the button is marked busy and does nothing if pressed. The bar is something
 * to look at: for screen readers, say what is happening in a status line of your own
 * (`<p role="status">Uploading, 2 of 5</p>`).
 */
export function progress(el: HTMLElement, opts: ProgressOptions = {}): ProgressController {
  if (el instanceof HTMLButtonElement && !el.hasAttribute('type')) el.type = 'button'
  // Wrap whatever is inside as the label, then add the shape that morphs.
  let label = el.querySelector<HTMLElement>(':scope > .nbc-prog__label')
  if (!label) {
    label = document.createElement('span')
    label.className = 'nbc-prog__label'
    while (el.firstChild) label.appendChild(el.firstChild)
    el.appendChild(label)
  }
  const shape = part(el, 'nbc-prog__shape', 'span', 'start')
  shape.setAttribute('aria-hidden', 'true')
  if (!shape.firstElementChild) shape.appendChild(document.createElement('i'))
  const pct = part(el, 'nbc-prog__pct', 'span')
  pct.setAttribute('aria-hidden', 'true')
  const firstLabel = label.innerHTML
  /** This code changed the label, so reset() puts the first one back. */
  let relabelled = false

  let busy = false
  let p = 0
  /** On its way back to being a button. */
  let turning = false
  /** A start() asked for while turning back: run once that has finished. */
  let queued: StartOptions | null = null
  let timers: number[] = []
  const later = (f: () => void, ms: number) => {
    const t = window.setTimeout(f, ms)
    timers.push(t)
    return t
  }
  const wait = (ms: number) => new Promise<void>((r) => later(r, ms))

  const paint = () => {
    el.style.setProperty('--nbc-p', p.toFixed(4))
    pct.textContent = `${Math.round(p * 100)}%`
  }

  const barWidth = (now: number) => {
    const asked = opts.barWidth ?? (el.dataset.nbcBar === 'false' ? false : Number(el.dataset.nbcBar) || undefined)
    if (asked === false) return null
    const room = el.parentElement ? el.parentElement.clientWidth : Infinity
    return Math.min(room, asked ?? Math.max(220, now))
  }

  // A bar is not a button: while busy, a press (Enter and Space included) does nothing.
  const swallow = (e: Event) => {
    if (!busy || turning) return
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  el.addEventListener('click', swallow, true)

  const start = (o: StartOptions = {}) => {
    if (turning) {
      queued = o
      return
    }
    if (busy) return
    busy = true
    p = clamp(o.at ?? 0, 0, 1)
    paint()
    el.classList.remove('is-failed')
    el.classList.toggle('is-waiting', !!o.indeterminate)
    el.classList.toggle('has-pct', !o.indeterminate && (opts.percent ?? el.dataset.nbcPercent !== 'false'))
    const now = el.getBoundingClientRect().width
    const to = barWidth(now)
    if (to !== null) {
      el.style.width = px(now)
      void el.offsetWidth
      el.style.width = px(to)
    }
    el.classList.add('is-busy')
    el.setAttribute('aria-busy', 'true')
    el.setAttribute('aria-disabled', 'true')
  }

  const set = (v: number) => {
    if (queued) queued.at = v
    if (!busy || turning) return
    p = clamp(v, 0, 1)
    paint()
  }

  const back = async (text: string | undefined, failed: boolean) => {
    if (!busy || turning) return
    turning = true
    const waiting = el.classList.contains('is-waiting')
    if (!failed && !waiting) {
      p = 1
      paint()
      await wait(calm() ? 0 : 380)
    }
    if (text !== undefined && label) {
      setText(label, text)
      relabelled = true
    }
    el.classList.toggle('is-failed', failed)
    const from = el.getBoundingClientRect().width
    const locked = el.style.width !== ''
    el.classList.remove('is-busy', 'has-pct', 'is-waiting')
    if (locked) {
      // Measure the button's natural width with its new label, then travel to it.
      el.style.transition = 'none'
      el.style.width = ''
      const to = el.getBoundingClientRect().width
      el.style.width = px(from)
      void el.offsetWidth
      el.style.transition = ''
      el.style.width = px(to)
    }
    el.setAttribute('aria-busy', 'false')
    el.removeAttribute('aria-disabled')
    await wait(calm() ? 0 : 520)
    el.style.width = ''
    p = 0
    el.style.setProperty('--nbc-p', '0')
    pct.textContent = ''
    busy = false
    turning = false
    emit(el, failed ? 'nbc:failed' : 'nbc:done', {})
    if (queued) {
      const next = queued
      queued = null
      start(next)
    }
  }

  return {
    destroy() {
      timers.forEach((t) => window.clearTimeout(t))
      timers = []
      el.removeEventListener('click', swallow, true)
    },
    start,
    set,
    done: (text) => back(text, false),
    fail: (text) => back(text, true),
    reset() {
      timers.forEach((t) => window.clearTimeout(t))
      timers = []
      busy = false
      turning = false
      queued = null
      p = 0
      el.classList.remove('is-busy', 'is-failed', 'has-pct', 'is-waiting')
      el.style.width = ''
      el.style.setProperty('--nbc-p', '0')
      pct.textContent = ''
      el.removeAttribute('aria-busy')
      el.removeAttribute('aria-disabled')
      if (label && relabelled) label.innerHTML = firstLabel
      relabelled = false
    },
    get busy() {
      return busy
    },
  }
}

/* ───────────────────────────── 7. Origin-aware menu ───────────────────────────── */

export type MenuOptions = {
  /** The menu element. Default: the element named by aria-controls, else the trigger's next sibling. */
  menu?: HTMLElement
  onSelect?: (item: HTMLElement) => void
  onOpen?: () => void
  onClose?: () => void
  /** Gap between the button and the menu, in px. Default 8. */
  gap?: number
  /** Which edge of the button the menu lines up with. Default 'auto': whichever keeps it nearer the middle of the screen. Or data-nbc-align. */
  align?: 'auto' | 'start' | 'end'
}
export type MenuController = Controller & { open: () => void; close: () => void; readonly isOpen: boolean }

/**
 * Point `transform-origin` at the centre of `from`, measured in `el`'s own box, so anything
 * that scales `el` appears to grow out of `from`. Used by the menu; exported because it is
 * useful by itself for any popover, sheet or card that opens from something that was clicked.
 */
export function originFrom(el: HTMLElement, from: Element) {
  const a = el.getBoundingClientRect()
  const b = from.getBoundingClientRect()
  el.style.setProperty('--nbc-ox', px(b.left + b.width / 2 - a.left))
  el.style.setProperty('--nbc-oy', px(b.top + b.height / 2 - a.top))
}

/**
 * A menu that grows out of the button that opened it and shrinks back into it, rather than
 * fading in from nowhere. It opens below the button, or above when there is no room, lined up
 * with whichever edge keeps it on screen. Escape, a click outside or Tab closes it; arrow keys
 * walk the items; focus goes back to the button.
 *
 *   <button data-nbc="menu" aria-haspopup="menu" aria-controls="more">More</button>
 *   <div class="nbc-menu" id="more" role="menu" hidden>
 *     <button role="menuitem">Rename</button>
 *     <button role="menuitem" class="is-danger">Delete</button>
 *   </div>
 *
 * The button and menu need a shared positioned parent. Fires `nbc:select` on the trigger.
 */
export function menu(trigger: HTMLElement, opts: MenuOptions = {}): MenuController {
  const found = opts.menu ?? (trigger.getAttribute('aria-controls') ? document.getElementById(trigger.getAttribute('aria-controls') as string) : null) ?? (trigger.nextElementSibling as HTMLElement | null)
  if (!found) return { destroy() {}, open() {}, close() {}, isOpen: false }
  const pop: HTMLElement = found
  const gap = opts.gap ?? 8
  const align = opts.align ?? (trigger.dataset.nbcAlign as MenuOptions['align']) ?? 'auto'
  if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'menu')
  trigger.setAttribute('aria-expanded', 'false')
  pop.hidden = true

  let open = false
  let closing = 0
  let opener: Event | null = null
  const itemsOf = () => Array.from(pop.querySelectorAll<HTMLElement>('[role="menuitem"], [role="option"] button, :scope > button, :scope > a, :scope > li > button, :scope > li > a')).filter((i) => !i.matches(':disabled'))

  const place = () => {
    const host = pop.offsetParent instanceof HTMLElement ? pop.offsetParent : document.body
    const h = host.getBoundingClientRect()
    const t = trigger.getBoundingClientRect()
    const w = pop.offsetWidth
    const ht = pop.offsetHeight
    const vw = document.documentElement.clientWidth
    const vh = window.innerHeight
    // Line up with the button's nearer edge, then keep it on screen.
    const endAligned = align === 'auto' ? t.left + t.width / 2 > vw / 2 : align === 'end'
    const left = clamp(endAligned ? t.right - w : t.left, 8, Math.max(8, vw - w - 8))
    const below = t.bottom + gap + ht <= vh - 8 || t.top - gap - ht < 8
    const top = below ? t.bottom + gap : t.top - gap - ht
    pop.style.left = px(left - h.left - host.clientLeft + host.scrollLeft)
    pop.style.top = px(top - h.top - host.clientTop + host.scrollTop)
    pop.style.right = 'auto'
    pop.style.bottom = 'auto'
    pop.style.setProperty('--nbc-ox', px(t.left + t.width / 2 - left))
    pop.style.setProperty('--nbc-oy', px(t.top + t.height / 2 - top))
  }

  const onOutside = (e: PointerEvent) => {
    const n = e.target as Node
    if (!pop.contains(n) && !trigger.contains(n)) shut(false)
  }
  const onKey = (e: KeyboardEvent) => {
    // The key press that opened the menu arrives here too, on its way up the page: not ours.
    if (e === opener) return
    if (e.key === 'Escape') {
      e.preventDefault()
      return shut(true)
    }
    if (e.key === 'Tab') return shut(false)
    const all = itemsOf()
    if (!all.length) return
    const at = all.indexOf(document.activeElement as HTMLElement)
    let to = -1
    if (e.key === 'ArrowDown') to = at < 0 ? 0 : (at + 1) % all.length
    else if (e.key === 'ArrowUp') to = at < 0 ? all.length - 1 : (at - 1 + all.length) % all.length
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = all.length - 1
    if (to < 0) return
    e.preventDefault()
    all[to].focus()
  }
  const onResize = () => open && place()

  function show(viaKeyboard = false) {
    if (open) return
    window.clearTimeout(closing)
    open = true
    pop.classList.remove('is-closing')
    pop.hidden = false
    place()
    pop.classList.add('is-opening')
    trigger.setAttribute('aria-expanded', 'true')
    document.addEventListener('pointerdown', onOutside, true)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    if (viaKeyboard) itemsOf()[0]?.focus()
    opts.onOpen?.()
  }
  function shut(refocus: boolean) {
    if (!open) return
    open = false
    document.removeEventListener('pointerdown', onOutside, true)
    document.removeEventListener('keydown', onKey)
    window.removeEventListener('resize', onResize)
    trigger.setAttribute('aria-expanded', 'false')
    if (refocus || pop.contains(document.activeElement)) trigger.focus()
    pop.classList.remove('is-opening')
    pop.classList.add('is-closing')
    closing = window.setTimeout(
      () => {
        pop.hidden = true
        pop.classList.remove('is-closing')
      },
      calm() ? 0 : 170
    )
    opts.onClose?.()
  }

  const onTrigger = (e: MouseEvent) => {
    if (open) shut(false)
    else show(e.detail === 0)
  }
  const onTriggerKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' && !open) {
      e.preventDefault()
      opener = e
      show(true)
    }
  }
  const onPick = (e: MouseEvent) => {
    const item = (e.target as Element | null)?.closest<HTMLElement>('[role="menuitem"], button, a')
    if (!item || !pop.contains(item)) return
    opts.onSelect?.(item)
    emit(trigger, 'nbc:select', { item, value: item.dataset.value ?? item.textContent?.trim() ?? '' })
    if (!item.hasAttribute('data-nbc-keep')) shut(true)
  }

  trigger.addEventListener('click', onTrigger)
  trigger.addEventListener('keydown', onTriggerKey)
  pop.addEventListener('click', onPick)

  return {
    destroy() {
      window.clearTimeout(closing)
      trigger.removeEventListener('click', onTrigger)
      trigger.removeEventListener('keydown', onTriggerKey)
      pop.removeEventListener('click', onPick)
      document.removeEventListener('pointerdown', onOutside, true)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    },
    open: () => show(false),
    close: () => shut(false),
    get isOpen() {
      return open
    },
  }
}

/* ───────────────────────────── 8. Search expand ───────────────────────────── */

export type SearchOptions = {
  /** Called on submit with what was typed. When given, the form does not navigate. */
  onSubmit?: (q: string) => void
  /** Open with Cmd+K / Ctrl+K. Default false. Or data-nbc-hotkey. */
  hotkey?: boolean
}
export type SearchController = Controller & { open: () => void; close: () => void; readonly isOpen: boolean }

/**
 * A round search button that unrolls into a field. The icon keeps its seat at the left edge,
 * so as the pill widens the icon slides aside and the field follows it out. It closes again
 * when left empty. Escape clears, then closes.
 *
 *   <form class="nbc-search" data-nbc="search" role="search">
 *     <button class="nbc-search__btn" type="button" aria-label="Search"> (icon) </button>
 *     <input class="nbc-search__input" type="search" name="q" placeholder="Search" aria-label="Search">
 *   </form>
 *
 * Set --nbc-sw for the open width and --nbc-sh for the height. Fires `nbc:search` on submit.
 * As a real form it navigates to its action with ?q=…; give it data-nbc-inline (or onSubmit) to
 * stay on the page and show the results yourself.
 */
export function search(el: HTMLElement, opts: SearchOptions = {}): SearchController {
  const btn = el.querySelector<HTMLElement>('.nbc-search__btn')
  const input = el.querySelector<HTMLInputElement>('input')
  if (!btn || !input) return { destroy() {}, open() {}, close() {}, isOpen: false }
  const hotkey = opts.hotkey ?? el.hasAttribute('data-nbc-hotkey')
  /** Stay on the page when submitted: the page itself shows the results. */
  const inline = !!opts.onSubmit || el.hasAttribute('data-nbc-inline')
  let open = el.classList.contains('is-open')

  const reflect = () => {
    el.classList.toggle('is-open', open)
    btn.setAttribute('aria-expanded', String(open))
    input.tabIndex = open ? 0 : -1
  }
  const show = () => {
    if (!open) {
      open = true
      reflect()
      emit(el, 'nbc:open', {})
    }
    input.focus({ preventScroll: true })
  }
  const shut = (refocus = false) => {
    if (!open) return
    open = false
    reflect()
    if (refocus) btn.focus({ preventScroll: true })
    emit(el, 'nbc:close', {})
  }
  const submit = () => {
    const q = input.value.trim()
    if (!q) return
    opts.onSubmit?.(q)
    emit(el, 'nbc:search', { query: q })
  }

  const onBtn = () => {
    if (!open) return show()
    if (input.value.trim()) {
      if (el instanceof HTMLFormElement) el.requestSubmit()
      else submit()
    } else shut(true)
  }
  const onSubmit = (e: Event) => {
    if (inline || !input.value.trim()) e.preventDefault()
    submit()
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !open) return
    e.preventDefault()
    if (input.value) {
      input.value = ''
      input.dispatchEvent(new Event('input', { bubbles: true }))
    } else shut(true)
  }
  const onFocusOut = (e: FocusEvent) => {
    const to = e.relatedTarget as Node | null
    if (to && el.contains(to)) return
    if (!input.value.trim()) shut()
  }
  const onHot = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      show()
    }
  }

  btn.addEventListener('click', onBtn)
  el.addEventListener('submit', onSubmit)
  el.addEventListener('keydown', onKey)
  el.addEventListener('focusout', onFocusOut)
  if (hotkey) document.addEventListener('keydown', onHot)
  reflect()

  return {
    destroy() {
      btn.removeEventListener('click', onBtn)
      el.removeEventListener('submit', onSubmit)
      el.removeEventListener('keydown', onKey)
      el.removeEventListener('focusout', onFocusOut)
      document.removeEventListener('keydown', onHot)
    },
    open: show,
    close: () => shut(false),
    get isOpen() {
      return open
    },
  }
}

/* ───────────────────────────── 9. Velocity tilt ───────────────────────────── */

export type RangeOptions = {
  /** The most the bubble may lean, in degrees. Default 16, or data-nbc-tilt. 0 turns the swing off. */
  tilt?: number
  /** How the value is written in the bubble. */
  format?: (value: number) => string
  onInput?: (value: number) => void
}
export type RangeController = Controller & { sync: () => void }

/**
 * A slider whose value bubble hangs from the thumb: drag it and the bubble swings back, further
 * the faster you drag, then settles with a small sway when you stop. Built on a real range
 * input, so arrow keys, touch and screen readers work without any extra code.
 *
 *   <div class="nbc-range" data-nbc="range">
 *     <input type="range" min="0" max="100" value="20" aria-label="Budget">
 *   </div>
 *
 * The lean is the only turning motion in the kit. It is capped (16° by default) and
 * data-nbc-tilt="0" switches it off, leaving a bubble that simply follows the thumb.
 */
export function range(el: HTMLElement, opts: RangeOptions = {}): RangeController {
  const found = el.querySelector<HTMLInputElement>('input[type="range"]')
  if (!found) return { destroy() {}, sync() {} }
  const input: HTMLInputElement = found
  const bubble = part(el, 'nbc-range__bubble', 'output')
  if (input.id && !bubble.hasAttribute('for')) bubble.setAttribute('for', input.id)
  const maxTilt = clamp(opts.tilt ?? (el.dataset.nbcTilt !== undefined ? Number(el.dataset.nbcTilt) : 16), 0, 40)
  const lean = spring(170, 11)

  let lastX = 0
  let lastT = 0
  let speed = 0
  let target = 0
  let raf = 0
  let lastFrame = 0
  let idle = 0

  const ratio = () => {
    const min = Number(input.min || 0)
    const max = Number(input.max || 100)
    return max > min ? (Number(input.value) - min) / (max - min) : 0
  }
  const sync = () => {
    const v = ratio()
    el.style.setProperty('--nbc-v', v.toFixed(4))
    const n = Number(input.value)
    bubble.textContent = opts.format ? opts.format(n) : String(n)
  }

  const tick = (now: number) => {
    const dt = (now - lastFrame) / 1000
    lastFrame = now
    const there = lean.step(target, dt, 0.03)
    el.style.setProperty('--nbc-tilt', `${lean.value.toFixed(2)}deg`)
    if (there && target === 0) {
      raf = 0
      el.style.setProperty('--nbc-tilt', '0deg')
      return
    }
    raf = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (raf) return
    lastFrame = performance.now()
    raf = requestAnimationFrame(tick)
  }

  const onInput = () => {
    sync()
    opts.onInput?.(Number(input.value))
    if (!maxTilt || calm()) return
    const now = performance.now()
    const x = ratio() * input.getBoundingClientRect().width
    const dt = now - lastT
    if (dt > 0 && dt < 120) {
      // px per ms, smoothed so one jumpy event does not flick the bubble
      speed = lerp(speed, (x - lastX) / dt, 0.5)
      // moving right swings the top of the bubble back to the left (negative turn), and the reverse
      target = clamp(-speed * 14, -maxTilt, maxTilt)
    }
    lastX = x
    lastT = now
    window.clearTimeout(idle)
    idle = window.setTimeout(() => {
      speed = 0
      target = 0
      wake()
    }, 90)
    wake()
  }

  input.addEventListener('input', onInput)
  sync()

  return {
    destroy() {
      cancelAnimationFrame(raf)
      window.clearTimeout(idle)
      input.removeEventListener('input', onInput)
    },
    sync,
  }
}

/* ───────────────────────────── 10. Liquid heart ───────────────────────────── */

export type HeartOptions = { onChange?: (on: boolean) => void }
export type HeartController = Controller & { set: (on: boolean, animate?: boolean) => void; readonly on: boolean }

const HEART = 'M24 41.5C10.5 31.4 3.5 24 3.5 14.9 3.5 8.5 8.4 3.6 14.3 3.6c3.9 0 7.5 2 9.7 5.4 2.2-3.4 5.8-5.4 9.7-5.4 5.9 0 10.8 4.9 10.8 11.3 0 9.1-7 16.5-20.5 26.6Z'
const GLOSS = 'M9.2 13.4c.3-3.4 3-6 6.3-6.3 1.5-.1 2.4.6 2.3 1.5-.1.9-1.2 1.2-2.5 1.7-1.8.7-3 2.1-3.5 3.9-.3 1.2-.8 2.2-1.6 2.1-.8-.1-1.1-1.3-1-2.6Z'
let heartCount = 0

/**
 * A like button that fills like a glass: the colour rises from the bottom with a tilting,
 * rippling surface, sloshes as it climbs, then the heart gives one small pop and settles.
 * Un-liking drains it. A real button with aria-pressed, so it works from the keyboard and reads
 * correctly. The drawing is added for you.
 *
 *   <button class="nbc-heart" data-nbc="heart" aria-label="Save this one"></button>
 *
 * Fires `nbc:change` with { pressed }.
 */
export function heart(el: HTMLElement, opts: HeartOptions = {}): HeartController {
  if (el instanceof HTMLButtonElement && !el.hasAttribute('type')) el.type = 'button'
  if (!el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', 'false')
  const NS = 'http://www.w3.org/2000/svg'
  let svg = el.querySelector<SVGSVGElement>('svg.nbc-heart__art')
  let liquid = el.querySelector<SVGPathElement>('.nbc-heart__liquid')
  if (!svg || !liquid) {
    const id = `nbc-heart-${++heartCount}`
    svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('class', 'nbc-heart__art')
    svg.setAttribute('viewBox', '0 0 48 45')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('focusable', 'false')
    svg.innerHTML =
      `<defs><clipPath id="${id}"><path d="${HEART}"/></clipPath></defs>` +
      `<g clip-path="url(#${id})"><path class="nbc-heart__liquid" d=""/><path class="nbc-heart__gloss" d="${GLOSS}"/></g>` +
      `<path class="nbc-heart__outline" d="${HEART}"/>`
    el.appendChild(svg)
    liquid = svg.querySelector<SVGPathElement>('.nbc-heart__liquid')
  }
  const wet = liquid as SVGPathElement
  const isOn = () => el.getAttribute('aria-pressed') === 'true'

  let level = isOn() ? 1.2 : 0
  let raf = 0

  /** Draw the liquid: `lv` is how full (0 empty, 1 brim), `slope` the surface's lean, `ripple` its wave height, `phase` where the wave is. */
  const draw = (lv: number, slope: number, ripple: number, phase: number) => {
    if (lv <= 0) return wet.setAttribute('d', '')
    const top = 43 - lv * 41
    let d = 'M-2 48'
    for (let x = -2; x <= 50; x += 4) {
      const y = top + slope * (x - 24) + ripple * Math.sin(x * 0.32 + phase)
      d += `L${x} ${y.toFixed(2)}`
    }
    wet.setAttribute('d', `${d}L50 48Z`)
  }
  draw(level, 0, 0, 0)
  el.classList.toggle('is-full', isOn())

  const play = (on: boolean) => {
    cancelAnimationFrame(raf)
    el.classList.remove('is-pop')
    if (calm()) {
      level = on ? 1.2 : 0
      draw(level, 0, 0, 0)
      el.classList.toggle('is-full', on)
      return
    }
    const from = level
    const to = on ? 1.2 : 0
    const ms = on ? 760 : 380
    const t0 = performance.now()
    if (!on) el.classList.remove('is-full')
    const frame = (now: number) => {
      const t = clamp((now - t0) / ms, 0, 1)
      // rise: slow in, slow out; drain: quick away
      const e = on ? (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2) : t * t
      level = lerp(from, to, e)
      const fade = 1 - t
      // the surface leans one way, then the other, less each time: the slosh
      const slope = (on ? 0.2 : 0.07) * Math.sin(t * Math.PI * 4.2 + 0.5) * fade
      const ripple = (on ? 1.5 : 0.8) * (0.35 + fade * 0.65)
      draw(level, slope, ripple, t * 9)
      if (t < 1) {
        raf = requestAnimationFrame(frame)
        return
      }
      raf = 0
      draw(level, 0, 0, 0)
      if (on) {
        el.classList.add('is-full', 'is-pop')
        window.setTimeout(() => el.classList.remove('is-pop'), 600)
      }
    }
    raf = requestAnimationFrame(frame)
  }

  const set = (on: boolean, animate = true) => {
    if (on === isOn()) return
    el.setAttribute('aria-pressed', String(on))
    if (animate) play(on)
    else {
      level = on ? 1.2 : 0
      draw(level, 0, 0, 0)
      el.classList.toggle('is-full', on)
    }
    opts.onChange?.(on)
    emit(el, 'nbc:change', { pressed: on })
  }
  const onClick = () => set(!isOn())
  el.addEventListener('click', onClick)

  return {
    destroy() {
      cancelAnimationFrame(raf)
      el.removeEventListener('click', onClick)
    },
    set,
    get on() {
      return isOn()
    },
  }
}

/* ───────────────────────────── wiring by attribute ───────────────────────────── */

const KINDS: Record<string, (el: HTMLElement) => Controller> = {
  toggle,
  hold,
  magnetic,
  pills,
  skeleton,
  progress,
  menu,
  search,
  range,
  heart,
}
const wired = new WeakMap<HTMLElement, Controller>()

/**
 * Wire every element under `root` that carries data-nbc="toggle|hold|magnetic|pills|skeleton|
 * progress|menu|search|range|heart". Safe to call again after adding more to the page.
 */
export function init(root: ParentNode = document): Controller {
  const made: HTMLElement[] = []
  root.querySelectorAll<HTMLElement>('[data-nbc]').forEach((el) => {
    const make = KINDS[el.dataset.nbc ?? '']
    if (!make || wired.has(el)) return
    wired.set(el, make(el))
    made.push(el)
  })
  return {
    destroy() {
      made.forEach((el) => {
        wired.get(el)?.destroy()
        wired.delete(el)
      })
    },
  }
}

/** The controller made by init() for an element, to call its methods (progress, skeleton and so on). */
export function get<T extends Controller = Controller>(el: HTMLElement): T | undefined {
  return wired.get(el) as T | undefined
}
