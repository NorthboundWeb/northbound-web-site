import type { Hours } from '../_kit'

export const ROUNDS: Hours = { 1: [8, 16], 2: [8, 16], 3: [8, 16], 4: [8, 16], 5: [8, 16] }

export const HOUSES = [
  { id: 'flat', name: 'Flat', price: 9 },
  { id: 'terrace', name: 'Terrace', price: 12 },
  { id: 'semi', name: 'Three-bed semi', price: 16 },
  { id: 'detached', name: 'Detached', price: 22 },
]
export const EXTRAS = [
  { id: 'cons', name: 'Conservatory', price: 8 },
  { id: 'roof', name: 'Skylights', price: 3 },
  { id: 'gutter', name: 'Wipe the gutters down', price: 5 },
]
export const OFTEN = [
  { id: '4', name: 'Every four weeks', add: 0 },
  { id: '8', name: 'Every eight weeks', add: 4 },
  { id: 'once', name: 'Just once', add: 14 },
]
export function total(house: string, extras: string[], often: string): number {
  return (HOUSES.find((x) => x.id === house)?.price ?? 0) + EXTRAS.filter((x) => extras.includes(x.id)).reduce((n, x) => n + x.price, 0) + (OFTEN.find((x) => x.id === often)?.add ?? 0)
}
