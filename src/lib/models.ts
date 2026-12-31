import type { DemoSlug } from './showcase'

/**
 * The twelve model websites as the home page talks about them: who each one is
 * for, and which of them shows off a particular job. The websites themselves
 * are in components/demos; their pictures are in public/sites (see DEMOS.md).
 */

/** `am` is how the visitor's own message puts it. */
export const TRADES: { slug: DemoSlug; am: string }[] = [
  { slug: 'bakery', am: 'a baker' },
  { slug: 'barber', am: 'a barber' },
  { slug: 'grooming', am: 'a dog groomer' },
  { slug: 'electrician', am: 'an electrician' },
  { slug: 'florist', am: 'a florist' },
  { slug: 'heating', am: 'a heating engineer' },
  { slug: 'lashes', am: 'a lash tech' },
  { slug: 'garage', am: 'a mechanic' },
  { slug: 'personal-trainer', am: 'a personal trainer' },
  { slug: 'photographer', am: 'a photographer' },
  { slug: 'tattoo', am: 'a tattooist' },
  { slug: 'windows', am: 'a window cleaner' },
]

/** Each one in a line: what it is and the thing worth trying. */
export const DOES: Record<DemoSlug, string> = {
  heating: 'A heating engineer. It tells you what to check, then books the visit.',
  barber: 'A barber. It shows the wait at every chair and lets you join the queue.',
  lashes: 'A lash studio. It takes the booking, the deposit and the patch test.',
  grooming: 'A dog groomer. Tap your dog and the price follows it down the page.',
  garage: 'A garage. Type in a number plate to see when the MOT’s due.',
  bakery: 'A bakery. It takes cake orders and knows how much notice they need.',
  windows: 'A window cleaner. Wipe the window, then see what your house costs.',
  'personal-trainer': 'A personal trainer. Take a space on a timetable that keeps count.',
  florist: 'A florist. The shop stops taking orders for today at 1pm.',
  electrician: 'An electrician. The light switch works, and so do the photo quotes.',
  tattoo: 'A tattoo studio. Pin up your ideas and it finds the right artist.',
  photographer: 'A wedding photographer. Check your date, then build a package.',
}

/**
 * Jobs a website can do, each one a real part of a model website. `say` is
 * what the button says, `ask` is the same thing in the visitor's message.
 */
export const NEEDS = [
  { id: 'bookings', say: 'Take bookings', ask: 'take bookings', on: 'grooming', at: 'book' },
  { id: 'orders', say: 'Take orders', ask: 'take orders', on: 'bakery', at: 'cakes' },
  { id: 'price', say: 'Give people a price', ask: 'give people a price', on: 'windows', at: 'price' },
  { id: 'busy', say: 'Show how busy you are', ask: 'show how busy I am', on: 'barber', at: 'top' },
  { id: 'class', say: 'Fill a class', ask: 'fill my classes', on: 'personal-trainer', at: 'week' },
  { id: 'work', say: 'Show off your work', ask: 'show off my work', on: 'tattoo', at: 'work' },
  { id: 'answer', say: 'Answer questions', ask: 'answer the questions I get every day', on: 'heating', at: 'top' },
] as const satisfies readonly { id: string; say: string; ask: string; on: DemoSlug; at: string }[]

export type NeedId = (typeof NEEDS)[number]['id']

/** The order the twelve fronts are shown in: neighbours should not look alike. */
export const DEMOS_IN_ORDER: DemoSlug[] = ['barber', 'bakery', 'grooming', 'photographer', 'garage', 'florist', 'personal-trainer', 'lashes', 'electrician', 'tattoo', 'windows', 'heating']
