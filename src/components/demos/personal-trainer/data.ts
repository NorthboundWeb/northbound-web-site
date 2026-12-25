import { type Hours, pseudo } from '../_kit'

export const OPEN: Hours = { 1: [6, 20], 2: [6, 20], 3: [6, 20], 4: [6, 20], 5: [6, 20], 6: [8, 12] }
export const MAX = 6

export const KINDS = {
  strong: { name: 'Strong', what: 'Squat, press, pull', mins: 60 },
  bells: { name: 'Bells', what: 'Kettlebells, with plenty of rests', mins: 40 },
  start: { name: 'Start here', what: 'Never lifted? This one', mins: 50 },
} as const
export type Kind = keyof typeof KINDS

const WEEK: Record<number, [string, Kind][]> = {
  1: [['6.15am', 'strong'], ['9.30am', 'start'], ['6.30pm', 'bells']],
  2: [['6.15am', 'bells'], ['5.30pm', 'start'], ['6.45pm', 'strong']],
  3: [['6.15am', 'strong'], ['9.30am', 'bells'], ['6.30pm', 'start']],
  4: [['6.15am', 'bells'], ['5.30pm', 'strong'], ['6.45pm', 'strong']],
  5: [['6.15am', 'strong'], ['9.30am', 'start']],
  6: [['8.30am', 'strong'], ['10am', 'bells']],
}
export type Slot = { id: string; day: string; time: string; kind: Kind; left: number }

export function classes(day: string): Slot[] {
  return (WEEK[new Date(`${day}T12:00`).getDay()] ?? []).map(([time, kind]) => {
    const id = `${day} ${time}`
    return { id, day, time, kind, left: Math.floor(pseudo(id) * (MAX + 0.4)) }
  })
}

/** Which way of paying is cheapest for how often you come. */
export function best(week: number) {
  const visits = Math.round(week * 4.33)
  if (week === 1) return { plan: 'Pay as you go', cost: '£12', per: 'a class', why: `About ${visits} classes a month, £${visits * 12}. Don’t sign up to anything.` }
  if (week <= 3) return { plan: 'Ten-class card', cost: '£95', per: 'for ten', why: `£9.50 a class. A card lasts you about ${Math.round(10 / week)} weeks, and never runs out.` }
  return { plan: 'All in', cost: '£89', per: 'a month', why: `About ${visits} classes, so £${(89 / visits).toFixed(2)} each. Stop any month.` }
}
