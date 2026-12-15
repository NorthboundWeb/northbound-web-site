'use client'

import { useEffect, useRef } from 'react'

/**
 * A living background: soft bands of colour drift and fold over each other
 * like an aurora. It reacts to the mouse: the bands gather under the pointer,
 * a fast move stirs them along with it, and a click sends a ripple out from
 * where it landed.
 * Drawn on a low-resolution canvas (a quarter of the panel) and blurred by
 * CSS, so it costs very little; it pauses when off screen and freezes to a
 * single frame for people who prefer reduced motion.
 */
type Blob = { x: number; y: number; r: number; vx: number; vy: number; hue: number; sat: number; phase: number }

const PALETTE = [
  [215, 90, 56], // blue
  [168, 85, 48], // teal
  [268, 70, 52], // violet
  [14, 85, 55], // ember
  [40, 90, 56], // amber
  [195, 90, 50], // cyan
] as const

/** Cooler bands for the "Start a project" half: blues, cyan and indigo around the brand accent. */
export const COOL_PALETTE = [
  [222, 95, 58], // brand blue
  [200, 90, 52], // cyan
  [250, 75, 56], // indigo
  [232, 90, 62], // sky
  [185, 80, 46], // teal
  [262, 65, 50], // violet
] as const

type Palette = readonly (readonly [number, number, number])[]

export function Aurora({ className, palette = PALETTE, base = '#0a0d14' }: { className?: string; palette?: Palette; base?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const SCALE = 0.25
    let w = 1
    let h = 1
    let raf = 0
    let running = false
    let t = Math.random() * 1000
    const pointer = { x: 0.5, y: 0.5, on: false, tx: 0.5, ty: 0.5, vx: 0, vy: 0 }
    // Clicks: a ring that spreads from the spot and pushes the bands outwards.
    const ripples: { x: number; y: number; age: number }[] = []

    const blobs: Blob[] = palette.map(([hue, sat], i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.45 + Math.random() * 0.3,
      vx: (Math.random() - 0.5) * 0.0012,
      vy: (Math.random() - 0.5) * 0.0012,
      hue,
      sat,
      phase: (i / palette.length) * Math.PI * 2,
    }))

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      w = Math.max(2, Math.round(r.width * SCALE))
      h = Math.max(2, Math.round(r.height * SCALE))
      canvas.width = w
      canvas.height = h
    }

    // Light mode gets its own look: a pale base with soft tinted bands that darken
    // (multiply) instead of glow. Dark mode is drawn exactly as before.
    let lightMode = document.documentElement.dataset.theme !== 'dark'
    const mo = new MutationObserver(() => {
      lightMode = document.documentElement.dataset.theme !== 'dark'
      if (reduced) frame()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    const frame = () => {
      t += 0.004
      const dx = (pointer.tx - pointer.x) * 0.14
      const dy = (pointer.ty - pointer.y) * 0.14
      pointer.x += dx
      pointer.y += dy
      // How fast the pointer is going, smoothed: this is what stirs the bands.
      pointer.vx = pointer.vx * 0.85 + dx * 0.15
      pointer.vy = pointer.vy * 0.85 + dy * 0.15
      for (const r of ripples) r.age += 0.022
      while (ripples.length && ripples[0].age > 1) ripples.shift()

      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = lightMode ? '#f1f5ff' : base
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = lightMode ? 'multiply' : 'lighter'

      for (const b of blobs) {
        // Slow wander, a gentle orbit, and a pull towards the pointer when present.
        b.x += b.vx + Math.sin(t + b.phase) * 0.0009
        b.y += b.vy + Math.cos(t * 0.8 + b.phase) * 0.0009
        if (pointer.on) {
          // Each band keeps its own place in a loose ring round the pointer, so they gather without piling up.
          const ox = pointer.x + Math.cos(b.phase + t * 0.6) * 0.26 - b.x
          const oy = pointer.y + Math.sin(b.phase + t * 0.6) * 0.26 - b.y
          const near = Math.max(0, 1 - Math.hypot(ox, oy) / 0.9)
          b.x += ox * 0.02 + pointer.vx * near * 1.6
          b.y += oy * 0.02 + pointer.vy * near * 1.6
        }
        for (const r of ripples) {
          const ox = b.x - r.x
          const oy = b.y - r.y
          const d = Math.hypot(ox, oy) || 0.001
          const push = Math.max(0, 1 - Math.abs(d - r.age * 0.9) / 0.25) * (1 - r.age) * 0.012
          b.x += (ox / d) * push
          b.y += (oy / d) * push
        }
        if (b.x < -0.2 || b.x > 1.2) b.vx *= -1
        if (b.y < -0.2 || b.y > 1.2) b.vy *= -1

        const rad = b.r * Math.max(w, h) * (0.9 + 0.1 * Math.sin(t * 1.3 + b.phase))
        const cx = b.x * w
        const cy = b.y * h
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
        if (lightMode) {
          const l = 78 + 4 * Math.sin(t + b.phase)
          g.addColorStop(0, `hsla(${b.hue}, ${b.sat}%, ${l}%, .75)`)
          g.addColorStop(0.55, `hsla(${b.hue}, ${b.sat}%, ${l + 6}%, .3)`)
          g.addColorStop(1, 'hsla(0, 0%, 100%, 0)')
        } else {
          const light = 40 + 5 * Math.sin(t + b.phase)
          g.addColorStop(0, `hsla(${b.hue}, ${b.sat}%, ${light}%, .3)`)
          g.addColorStop(0.55, `hsla(${b.hue}, ${b.sat}%, ${light - 10}%, .1)`)
          g.addColorStop(1, 'hsla(0, 0%, 0%, 0)')
        }
        ctx.fillStyle = g
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
      }

      // A faint highlight that follows the pointer.
      if (pointer.on) {
        ctx.globalCompositeOperation = lightMode ? 'source-over' : 'lighter'
        const px = pointer.x * w
        const py = pointer.y * h
        const r = Math.max(w, h) * (0.42 + Math.min(0.2, Math.hypot(pointer.vx, pointer.vy) * 6))
        const g = ctx.createRadialGradient(px, py, 0, px, py, r)
        g.addColorStop(0, lightMode ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.16)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(px - r, py - r, r * 2, r * 2)
      }

      for (const rp of ripples) {
        ctx.globalCompositeOperation = lightMode ? 'source-over' : 'lighter'
        const cx = rp.x * w
        const cy = rp.y * h
        const rad = Math.max(w, h) * (0.08 + rp.age * 0.9)
        const a = (1 - rp.age) * (lightMode ? 0.7 : 0.22)
        const g = ctx.createRadialGradient(cx, cy, rad * 0.55, cx, cy, rad)
        g.addColorStop(0, 'rgba(255,255,255,0)')
        g.addColorStop(0.75, `rgba(255,255,255,${a})`)
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
      }

      if (running && !reduced) raf = requestAnimationFrame(frame)
    }

    const start = () => {
      if (running) return
      running = true
      raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.05 })
    io.observe(canvas)
    if (reduced) frame()

    const host = canvas.parentElement ?? canvas
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      pointer.tx = (e.clientX - r.left) / r.width
      pointer.ty = (e.clientY - r.top) / r.height
      pointer.on = true
    }
    const onLeave = () => {
      pointer.on = false
    }
    const onDown = (e: PointerEvent) => {
      if (reduced) return
      const r = host.getBoundingClientRect()
      ripples.push({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, age: 0 })
      if (ripples.length > 4) ripples.shift()
    }
    host.addEventListener('pointerdown', onDown, { passive: true })
    host.addEventListener('pointermove', onMove, { passive: true })
    host.addEventListener('pointerleave', onLeave)
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVis)

    return () => {
      stop()
      mo.disconnect()
      ro.disconnect()
      io.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      host.removeEventListener('pointerdown', onDown)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [palette, base])

  return <canvas ref={ref} className={className ?? 'aurora'} aria-hidden="true" />
}
