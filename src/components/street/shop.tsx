import { LIGHTS, type Light } from '@/lib/day'
import './shop.css'

/**
 * One building, in as many lights as have been needed so far. They are stacked,
 * and lib/day.ts says how much of each shows, so turning day into night is a
 * change of two CSS variables on whatever holds the street.
 */
const WIDTHS = [480, 720]
const set = (slug: string, light: Light, ext: string) => WIDTHS.map((w) => `/street/${slug}-${light}-${w}.${ext} ${w}w`).join(', ')

export function Building({ slug, lights, sizes, eager }: { slug: string; lights: Light[]; sizes: string; eager?: boolean }) {
  return (
    <>
      {LIGHTS.filter((l) => lights.includes(l)).map((l) => (
        <picture key={l} className="bd" data-light={l}>
          <source type="image/avif" srcSet={set(slug, l, 'avif')} sizes={sizes} />
          <img src={`/street/${slug}-${l}-720.webp`} srcSet={set(slug, l, 'webp')} sizes={sizes} width={720} height={1509} alt="" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" draggable={false} />
        </picture>
      ))}
    </>
  )
}

/** The variables a street needs to be lit the way `look()` says. */
export function litBy(under: Light, over: Light, by: number): React.CSSProperties {
  const v: Record<string, string | number> = {}
  for (const l of LIGHTS) v[`--${l}`] = l === under ? 1 : l === over ? by : 0
  if (under === over) v[`--${under}`] = 1
  v['--over'] = LIGHTS.indexOf(over)
  for (const l of LIGHTS) v[`--${l}-z`] = l === over && over !== under ? 2 : 1
  return v as React.CSSProperties
}
