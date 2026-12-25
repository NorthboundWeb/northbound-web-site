import { pseudo } from '../_kit'

export const DAY = [
  { n: 'dress', t: '10.40', c: 'The dress, before anyone’s awake properly.', alt: 'A lace wedding dress on a wooden hanger against a plain wall' },
  { n: 'rings', t: '12.15', c: 'Rings, while the best man still has them.', alt: 'Two gold rings linked on a white ribbon' },
  { n: 'doors', t: '2.00', c: 'The last few seconds outside.', alt: 'A couple walking out through big wooden doors, in black and white' },
  { n: 'barn', t: '2.45', c: 'Petals, and everyone you know.', alt: 'A couple walking through a barn while guests throw petals' },
  { n: 'confetti', t: '3.10', c: 'One of these always ends up framed.', alt: 'A couple kissing outside in falling confetti' },
  { n: 'hands', t: '6.30', c: 'Speeches. I stay out of the way.', alt: 'A bride in lace and a groom holding hands close up' },
  { n: 'shore', t: '7.50', c: 'Ten minutes on the beach, just you two.', alt: 'A couple holding hands on a wide empty beach' },
  { n: 'tent', t: '10.00', c: 'I leave when the dancing gets blurry.', alt: 'Guests dancing under string lights in a marquee' },
] as const

export const PACKS = [
  { id: 'elope', name: 'Elopement', price: 650, hours: 'Up to three hours', gets: ['Just the two of you, or a handful of guests', '150 edited photographs', 'Online gallery in three weeks'] },
  { id: 'half', name: 'Half day', price: 1150, hours: 'Ceremony to first dance', gets: ['Up to six hours', '350 edited photographs', 'Online gallery in six weeks'] },
  { id: 'full', name: 'Full day', price: 1650, hours: 'Getting ready to the dancing', gets: ['Up to eleven hours', '600 edited photographs', 'Online gallery in six weeks'] },
]
export const EXTRAS = [
  { id: 'second', name: 'A second photographer', price: 250 },
  { id: 'album', name: 'A linen album, 40 pages', price: 320 },
  { id: 'walk', name: 'A practice walk before the day', price: 140 },
]

/** Made-up bookings: most summer Saturdays have gone, most Tuesdays haven't. */
export function booked(day: string): boolean {
  const d = new Date(`${day}T12:00`)
  const summer = d.getMonth() >= 4 && d.getMonth() <= 8
  const busy = d.getDay() === 6 ? (summer ? 0.72 : 0.4) : d.getDay() === 5 ? 0.35 : 0.1
  return pseudo(`hl${day}`) < busy
}

/** The closest free days either side of a booked one. */
export function near(day: string, today: string): string[] {
  const out: string[] = []
  for (let i = 1; out.length < 3 && i < 30; i++) {
    for (const s of [-1, 1]) {
      const d = new Date(`${day}T12:00`)
      d.setDate(d.getDate() + i * s)
      const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      if ([0, 5, 6].includes(d.getDay()) && v > today && !booked(v) && out.length < 3) out.push(v)
    }
  }
  return out.sort()
}
