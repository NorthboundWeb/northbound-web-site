import { type Hours, pseudo } from '../_kit'

export const HOURS: Hours = { 2: [8.5, 17], 3: [8.5, 17], 4: [8.5, 17], 5: [8.5, 17], 6: [8.5, 17] }

export const DOGS = [
  { id: 'toy', photo: 'yorkie', size: 'Little', upto: 'Up to 7kg', price: 32, time: 'An hour and a half', alt: 'A small tan terrier with paws up on the edge of a bath' },
  { id: 'small', photo: 'pug', size: 'Solid', upto: '7 to 14kg', price: 38, time: 'An hour and a half', alt: 'A pug wrapped in a white towel, looking unimpressed' },
  { id: 'medium', photo: 'bath', size: 'Medium', upto: '14 to 25kg', price: 46, time: 'About two hours', alt: 'A brown collie cross peering over the side of a bath with a teal towel' },
  { id: 'large', photo: 'golden', size: 'Big', upto: 'Over 25kg', price: 58, time: 'Two and a half hours', alt: 'A soaking wet golden retriever staring at the camera' },
] as const

export const JOBS = [
  { id: 'full', name: 'Full groom', share: 1, note: 'Bath, dry, trim, nails and ears' },
  { id: 'bath', name: 'Bath and brush', share: 0.65, note: 'No scissors' },
  { id: 'nails', name: 'Just nails', share: 0, note: 'Ten minutes, any size' },
]
export const COATS = [
  { id: 'short', name: 'Short and smooth', extra: 0 },
  { id: 'curly', name: 'Curly', extra: 6 },
  { id: 'thick', name: 'Thick and sheds', extra: 8 },
  { id: 'matted', name: 'A bit matted', extra: 14 },
]
export function price(dog: string, job: string, coat: string): number {
  const d = DOGS.find((x) => x.id === dog) ?? DOGS[0]
  const j = JOBS.find((x) => x.id === job) ?? JOBS[0]
  if (j.id === 'nails') return 12
  return Math.round(d.price * j.share) + (COATS.find((x) => x.id === coat)?.extra ?? 0)
}

export const GROOMERS = ['Jess', 'Rowan']
export const TIMES = ['8.30', '10.30', '12.30', '2.30']
export const busy = (day: string, who: string, time: string) => pseudo(day + who + time) < 0.5
