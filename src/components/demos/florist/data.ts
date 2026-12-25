import type { Hours } from '../_kit'

export const HOURS: Hours = { 1: [8, 17], 2: [8, 17], 3: [8, 17], 4: [8, 17], 5: [8, 17], 6: [8, 17] }
export const CUTOFF = 13
export const DELIVERY = 6

export const FLOWERS = [
  { id: 'hand', name: 'A fistful of tulips', price: 28, kind: 'wrapped', note: 'Parrot tulips, tied and wrapped', alt: 'A hand holding up a loose bunch of parrot tulips' },
  { id: 'roses', name: 'Garden roses and cornflowers', price: 48, kind: 'vase', note: 'In a low glass bowl you keep', alt: 'Pink garden roses and blue cornflowers in a glass bowl' },
  { id: 'jar', name: 'Coral jar', price: 38, kind: 'vase', note: 'Ranunculus and stock in a jar', alt: 'Coral ranunculus and stock in a jam jar tied with string' },
  { id: 'wrap', name: 'White hand-tied', price: 65, kind: 'wrapped', note: 'Roses and hydrangea in brown paper', alt: 'A white hand-tied bouquet of roses and hydrangea in brown paper' },
  { id: 'peach', name: 'The big peach one', price: 58, kind: 'vase', note: 'Peach roses and berries, vase included', alt: 'A full vase of peach roses with dark leaves and berries' },
  { id: 'papers', name: 'Market bunch', price: 14, kind: 'wrapped', note: 'Whatever was best this morning', alt: 'Dozens of small bunches of flowers wrapped in brown paper' },
] as const
export type FlowerId = (typeof FLOWERS)[number]['id']

export const FILTERS = [
  { v: 'all', l: 'Everything' },
  { v: 'wrapped', l: 'Wrapped' },
  { v: 'vase', l: 'In a vase' },
  { v: 'under40', l: 'Under £40' },
]
