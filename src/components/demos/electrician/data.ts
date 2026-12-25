import type { Hours } from '../_kit'

export const HOURS: Hours = { 1: [7.5, 17.5], 2: [7.5, 17.5], 3: [7.5, 17.5], 4: [7.5, 17.5], 5: [7.5, 17.5] }

export const JOBS = [
  { id: 'fault', name: 'Something keeps tripping', from: 75, to: 180, how: 'Usually found in the first hour' },
  { id: 'socket', name: 'Extra sockets or lights', from: 90, to: 160, how: 'Per room, made good after' },
  { id: 'board', name: 'New fuse board', from: 480, to: 720, how: 'One day, power off for about four hours' },
  { id: 'ev', name: 'Car charger', from: 795, to: 1100, how: 'Half a day, if the board has room' },
  { id: 'rewire', name: 'Full rewire', from: 3200, to: 5400, how: 'Five to eight days in a three-bed' },
]

/** The more photos, the tighter the price can be. */
export function range(id: string, photos: number) {
  const j = JOBS.find((x) => x.id === id) ?? JOBS[0]
  const cut = Math.min(photos, 3) * 0.14
  const mid = (j.from + j.to) / 2
  const half = ((j.to - j.from) / 2) * (1 - cut)
  const r = (n: number) => Math.round(n / 5) * 5
  return { from: r(mid - half), to: r(mid + half), how: j.how }
}

export const CERTS: Record<string, { place: string; done: string; next: string; result: string; note: string }> = {
  'BL-2041': { place: 'Flat 2, 18 Tudor Road', done: '14 March 2024', next: '14 March 2029', result: 'Satisfactory', note: 'Nothing needs doing.' },
  'BL-1987': { place: '7 Fosse Lane', done: '2 June 2023', next: '2 June 2028', result: 'Satisfactory', note: 'One spare way left in the board.' },
  'BL-2103': { place: '41 Narborough Road', done: '9 September 2025', next: 'Repairs first', result: 'Unsatisfactory', note: 'Kitchen sockets need an RCD. Quote sent the same day.' },
}
