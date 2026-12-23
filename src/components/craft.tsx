'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { hold, init, magnetic, pills, progress, type ProgressController } from '@/lib/craft'

/**
 * React bindings for NB Craft, the ten high-craft transitions (behaviour in
 * `src/lib/craft.ts`, look in `src/app/nb-craft.css`, the site's own colours and
 * sizes for them in `src/app/craft-site.css`).
 *
 * Each binding renders its parts in JSX and lets the kit drive them. The kit only
 * ever touches classes, inline custom properties and ARIA attributes that React is
 * not managing, so the two never fight over the same node.
 */

/**
 * Wires every element that carries `data-nbc` and was rendered on the server (the
 * floating Message me pill, for one). Mounted once in the root layout; looks again
 * on each page change.
 */
export function CraftAuto() {
  const pathname = usePathname()
  useEffect(() => {
    const c = init(document)
    return () => c.destroy()
  }, [pathname])
  return null
}

/** Magnetic button: the element leans towards the mouse. Put `nbc-magnetic__label` on its text to have that lean further. */
export function useMagnetic<E extends HTMLElement>() {
  const ref = useRef<E>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const c = magnetic(el)
    return () => c.destroy()
  }, [])
  return ref
}

/**
 * Tap pill glide: one thumb slides behind whichever option is marked selected
 * (aria-selected, aria-pressed, aria-checked or aria-current). React keeps the
 * state; the thumb follows it.
 */
export function usePillGlide<E extends HTMLElement>() {
  const ref = useRef<E>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const c = pills(el, { manage: false })
    return () => c.destroy()
  }, [])
  return ref
}

type HoldButtonProps = {
  /** Called once, when the button has been held to the end. */
  onConfirm?: () => void
  /** How long it must be held, in ms. */
  duration?: number
  /** Submit the form the button is in once confirmed. */
  submit?: boolean
  /** What the label says once confirmed. */
  done?: string
  className?: string
  children: React.ReactNode
}

/**
 * Hold to confirm: fills while held, drains back if let go early, acts only at
 * the end. For anything that throws work away.
 */
export function HoldButton({ onConfirm, duration = 1100, submit = false, done, className = '', children }: HoldButtonProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const latest = useRef(onConfirm)
  const [confirmed, setConfirmed] = useState(false)

  useEffect(() => {
    latest.current = onConfirm
  }, [onConfirm])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const c = hold(el, {
      duration,
      onConfirm: () => {
        setConfirmed(true)
        if (submit) el.form?.requestSubmit()
        latest.current?.()
      },
    })
    return () => c.destroy()
  }, [duration, submit])

  return (
    <button ref={ref} type="button" className={`nbc-hold ${className}`.trim()}>
      <span className="nbc-hold__fill" aria-hidden="true" />
      <span className="nbc-hold__label">{confirmed && done ? done : children}</span>
    </button>
  )
}

type ProgressButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  /**
   * `null`: an ordinary button. A number from 0 to 1: the button is a progress bar
   * showing that much, which must be a real figure. `'waiting'`: busy, with no
   * figure to show, so a segment sweeps the bar instead.
   */
  progress: number | 'waiting' | null
  /** Width of the bar in px. `false` keeps the button's own width. */
  barWidth?: number | false
  children: React.ReactNode
}

/**
 * Button to progress: the button itself thins into the bar, fills, and thickens
 * back into a button. Change `children` while it is a bar and the new label is
 * what it turns back into.
 */
export function ProgressButton({ progress: value, barWidth, className = '', children, ...rest }: ProgressButtonProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const ctrl = useRef<ProgressController | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const c = progress(el, { barWidth })
    ctrl.current = c
    return () => {
      c.destroy()
      ctrl.current = null
    }
  }, [barWidth])

  useEffect(() => {
    const c = ctrl.current
    if (!c) return
    if (value === null) {
      if (c.busy) void c.done()
      return
    }
    // start() does nothing if it is already a bar, and waits its turn if the bar is still
    // turning back into a button from the run before.
    c.start({ indeterminate: value === 'waiting', at: typeof value === 'number' ? value : 0 })
    if (typeof value === 'number') c.set(value)
  }, [value])

  return (
    <button ref={ref} className={`nbc-prog ${className}`.trim()} {...rest}>
      <span className="nbc-prog__shape" aria-hidden="true">
        <i />
      </span>
      <span className="nbc-prog__label">{children}</span>
      <span className="nbc-prog__pct" aria-hidden="true" />
    </button>
  )
}
