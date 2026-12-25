import { type Hours, pseudo } from '../_kit'

export const HOURS: Hours = { 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [8.5, 17] }

export const CHAIRS = [
  { id: 'dev', chair: 'Chair one', name: 'Dev', does: 'Skin fades and tapers', len: 35, shift: 11 },
  { id: 'marcus', chair: 'Chair two', name: 'Marcus', does: 'Scissor cuts and longer hair', len: 40, shift: 27 },
  { id: 'tom', chair: 'Chair three', name: 'Tom', does: 'Beards and hot towel shaves', len: 30, shift: 4 },
]

export const PRICES = [
  { id: 'fade', name: 'Skin fade', price: 22, note: '40 minutes' },
  { id: 'cut', name: 'Scissor cut', price: 20, note: '35 minutes' },
  { id: 'cutbeard', name: 'Cut and beard', price: 28, note: '50 minutes, hot towel at the end' },
  { id: 'beard', name: 'Beard trim', price: 12, note: '20 minutes' },
  { id: 'shave', name: 'Hot towel shave', price: 18, note: 'Straight razor, two towels' },
  { id: 'kids', name: 'Under 12s', price: 14, note: 'After school and Saturdays' },
  { id: 'over65', name: 'Over 65s', price: 14, note: 'Any cut, Monday to Friday' },
]

export type Wait = { mins: number; queue: number }

/** How long each chair is, worked out from the clock so it counts down by itself. */
export function waits(now: Date): Wait[] {
  const t = now.getHours() * 60 + now.getMinutes()
  return CHAIRS.map((c) => {
    const at = (t + c.shift) % (c.len + 7)
    const left = at < c.len ? c.len - at : 0
    const queue = left > 0 && pseudo(`${c.id}${Math.floor((t + c.shift) / (c.len + 7))}`) > 0.6 ? 1 : 0
    return { mins: left + queue * c.len, queue }
  })
}

export const SLOTS = ['9.00', '9.40', '10.20', '11.00', '11.40', '12.20', '1.40', '2.20', '3.00', '3.40', '4.20', '5.00']
