import type { DemoSlug } from './showcase'

/**
 * The street on the home page and the Work page: one long 3D model, rendered a
 * shop at a time (scripts/street). The order is the order the shops were built
 * in, so the bulbs, lamps and kerb run on from one picture to the next. `yours`
 * is the empty one; `yours-on` is the same shop with somebody in it.
 */
export type ShopSlug = DemoSlug | 'yours'
export const STREET: ShopSlug[] = ['photographer', 'heating', 'bakery', 'barber', 'florist', 'yours', 'grooming', 'lashes', 'garage', 'tattoo', 'personal-trainer', 'electrician', 'windows']

/** Where the street is standing when you arrive: the shop with the best reason to be looked at, at that time of day. */
export function firstShop(min: number): number {
  const at: ShopSlug = min < 360 ? 'heating' : min < 630 ? 'bakery' : min < 960 ? 'barber' : min < 1110 ? 'florist' : min < 1290 ? 'grooming' : 'heating'
  return STREET.indexOf(at)
}

/** Colours the empty shop can be painted: its sign, and its website to match. */
export const PAINTS = [
  { id: 'blue', name: 'Blue', c: '#1757c9', ink: '#ffffff' },
  { id: 'green', name: 'Green', c: '#1f6b4c', ink: '#ffffff' },
  { id: 'red', name: 'Red', c: '#b3282d', ink: '#ffffff' },
  { id: 'yellow', name: 'Yellow', c: '#f2b51d', ink: '#20160a' },
  { id: 'pink', name: 'Pink', c: '#e58aa4', ink: '#2c0d17' },
  { id: 'black', name: 'Black', c: '#24262c', ink: '#ffffff' },
] as const
export type PaintId = (typeof PAINTS)[number]['id']
