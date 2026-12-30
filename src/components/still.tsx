/**
 * A picture of a model website: its first screen on a phone (390 × 780) or on
 * a computer (1440 × 900), or one of its working parts (390 × 660). Made by
 * photographing the real pages, so take new ones if a model changes (DEMOS.md).
 */
const SIZE = { phone: [390, 780], wide: [1440, 900], part: [390, 660] } as const
const WIDTHS = { phone: [720, 1170], wide: [1200, 2200], part: [720] } as const
type Kind = keyof typeof SIZE

export const stillSet = (name: string, kind: Kind, ext: 'avif' | 'webp') =>
  WIDTHS[kind].map((w) => `/sites/${kind === 'part' ? `part-${name}` : `${name}-${kind}`}-${w}.${ext} ${w}w`).join(', ')

const file = (name: string, kind: Kind) => `/sites/${kind === 'part' ? `part-${name}` : `${name}-${kind}`}-${WIDTHS[kind][0]}.webp`

/** Give `wideFrom` to show the computer view on screens at least that wide and the phone view below it. */
export function Still({ name, kind = 'phone', wideFrom, sizes, alt = '', eager, className, style }: { name: string; kind?: Kind; wideFrom?: number; sizes: string; alt?: string; eager?: boolean; className?: string; style?: React.CSSProperties }) {
  const [w, h] = SIZE[kind]
  return (
    <picture>
      {wideFrom &&
        (['avif', 'webp'] as const).map((x) => <source key={x} media={`(min-width: ${wideFrom}px)`} type={`image/${x}`} srcSet={stillSet(name, 'wide', x)} sizes={sizes} width={SIZE.wide[0]} height={SIZE.wide[1]} />)}
      <source type="image/avif" srcSet={stillSet(name, kind, 'avif')} sizes={sizes} />
      <img src={file(name, kind)} srcSet={stillSet(name, kind, 'webp')} sizes={sizes} width={w} height={h} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" draggable={false} className={className} style={style} data-still={name} />
    </picture>
  )
}
