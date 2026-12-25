import type { Hours } from '../_kit'

export const HOURS: Hours = { 1: [9.5, 18], 2: [9.5, 18], 3: [9.5, 18], 4: [9.5, 20], 5: [9.5, 18], 6: [9, 14] }
export const DEPOSIT = 10

export const LOOKS = [
  { photo: 'light', name: 'Bare', line: 'Yours, as they are' },
  { photo: 'eye', name: 'Classic', line: 'One lash on each of yours' },
  { photo: 'lash', name: 'Volume', line: 'Light fans, darker line' },
] as const

export const MENU = [
  {
    id: 'sets',
    tab: 'Full sets',
    items: [
      { id: 'classic', name: 'Classic', price: 45, time: '90 minutes', note: 'Like good mascara, without the mascara' },
      { id: 'hybrid', name: 'Hybrid', price: 52, time: '1 hr 45', note: 'Half and half. Most people end up here' },
      { id: 'volume', name: 'Volume', price: 60, time: '2 hours', note: 'Soft, full, and you’ll notice it' },
    ],
  },
  {
    id: 'infills',
    tab: 'Infills',
    items: [
      { id: 'in2', name: 'Two weeks', price: 25, time: '45 minutes', note: 'At least half still on' },
      { id: 'in3', name: 'Three weeks', price: 32, time: '1 hour', note: 'At least a third still on' },
      { id: 'off', name: 'Take them off', price: 12, time: '30 minutes', note: 'Free if you’re having a new set' },
    ],
  },
  {
    id: 'brows',
    tab: 'Lifts and brows',
    items: [
      { id: 'lift', name: 'Lash lift and tint', price: 40, time: '1 hour', note: 'Your own lashes, curled for six weeks' },
      { id: 'lam', name: 'Brow lamination', price: 35, time: '50 minutes', note: 'Tint included' },
      { id: 'tint', name: 'Shape and tint', price: 18, time: '25 minutes', note: 'Wax or tweezers, you choose' },
    ],
  },
]
export const ALL = MENU.flatMap((m) => m.items)
export const TIMES = ['9.30', '10.30', '11.30', '1.00', '2.30', '4.00', '5.00']
