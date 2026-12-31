import type { DemoSlug } from '@/lib/showcase'
import { Still } from '../still'
import './tray.css'

/** The parts, from the bottom up. */
export const TRAYS = ['hosting', 'security', 'google', 'booking', 'words', 'photos'] as const
export type TrayName = (typeof TRAYS)[number]

/** How far one part sits above the next when they are together, as a share of the picture's width. */
export const STEP = 0.04974
export const RATIO = 982 / 1440

const set = (name: string, ext: string) => [480, 960, 1440].map((w) => `/machine/${name}-${w}.${ext} ${w}w`).join(', ')

export function Part({ name, sizes, eager }: { name: string; sizes: string; eager?: boolean }) {
  return (
    <picture>
      <source type="image/avif" srcSet={set(name, 'avif')} sizes={sizes} />
      <img src={`/machine/${name}-960.webp`} srcSet={set(name, 'webp')} sizes={sizes} width={1440} height={982} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />
    </picture>
  )
}

export function Tray({ name, sizes, eager }: { name: TrayName; sizes: string; eager?: boolean }) {
  return (
    <span className="ty">
      <Part name={name} sizes={sizes} eager={eager} />
    </span>
  )
}

/** The front: a frame in that business's colour with its website on it. The three marks say where the glass is, for page-turn.tsx. */
export function Front({ slug, sizes, eager }: { slug: DemoSlug; sizes: string; eager?: boolean }) {
  return (
    <span className="ty">
      <Part name={`front-${slug}`} sizes={sizes} eager={eager} />
      <span className="ty-web" data-window={slug} data-laid>
        <Still name={slug} kind="wide" sizes={sizes} />
        <i />
        <i />
        <i />
      </span>
    </span>
  )
}

/** A stack that stays put. `gap` is how far apart the parts are: 1 is together. */
export function Stack({ parts, front, gap = 1, sizes }: { parts: readonly TrayName[]; front?: DemoSlug; gap?: number; sizes: string }) {
  const n = parts.length + (front ? 1 : 0)
  return (
    <span className="mc" style={{ display: 'block', aspectRatio: `1 / ${(RATIO + STEP * gap * (n - 1)).toFixed(4)}` }} aria-hidden="true">
      {parts.map((p, i) => (
        <span key={p} className="ty" style={{ translate: `0 ${((-STEP * gap * i * 100) / RATIO).toFixed(2)}%` }}>
          <Part name={p} sizes={sizes} />
        </span>
      ))}
      {front && (
        <span className="ty" style={{ translate: `0 ${((-STEP * gap * parts.length * 100) / RATIO).toFixed(2)}%` }}>
          <Front slug={front} sizes={sizes} />
        </span>
      )}
    </span>
  )
}
