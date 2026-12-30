import type { DemoSlug } from './showcase'

/**
 * The twelve model websites as the home page talks about them: who each one is
 * for, and which of them shows off a particular job. The websites themselves
 * are in components/demos; their pictures are in public/sites (see DEMOS.md).
 */

/** In the order the sentence reads. `am` is how the visitor's own message puts it. */
export const TRADES: { slug: DemoSlug; who: string; am: string }[] = [
  { slug: 'bakery', who: 'bakers', am: 'a baker' },
  { slug: 'barber', who: 'barbers', am: 'a barber' },
  { slug: 'grooming', who: 'dog groomers', am: 'a dog groomer' },
  { slug: 'electrician', who: 'electricians', am: 'an electrician' },
  { slug: 'florist', who: 'florists', am: 'a florist' },
  { slug: 'heating', who: 'heating engineers', am: 'a heating engineer' },
  { slug: 'lashes', who: 'lash techs', am: 'a lash tech' },
  { slug: 'garage', who: 'mechanics', am: 'a mechanic' },
  { slug: 'personal-trainer', who: 'personal trainers', am: 'a personal trainer' },
  { slug: 'photographer', who: 'photographers', am: 'a photographer' },
  { slug: 'tattoo', who: 'tattooists', am: 'a tattooist' },
  { slug: 'windows', who: 'window cleaners', am: 'a window cleaner' },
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

/** The order the pen goes round them by itself, best-looking first. */
export const ROUND: DemoSlug[] = ['heating', 'barber', 'florist', 'garage', 'grooming', 'bakery', 'windows', 'tattoo', 'lashes', 'electrician', 'photographer', 'personal-trainer']

/**
 * Jobs a website can do, each one a real part of a model website. `say` is the
 * phrase in the sentence, `ask` is the same thing in the visitor's message.
 */
export const NEEDS = [
  { id: 'bookings', say: 'take bookings', ask: 'take bookings', on: 'grooming', at: 'book' },
  { id: 'orders', say: 'take orders', ask: 'take orders', on: 'bakery', at: 'cakes' },
  { id: 'price', say: 'give people a price', ask: 'give people a price', on: 'windows', at: 'price' },
  { id: 'busy', say: 'show how busy you are', ask: 'show how busy I am', on: 'barber', at: 'top' },
  { id: 'class', say: 'fill a class', ask: 'fill my classes', on: 'personal-trainer', at: 'week' },
  { id: 'work', say: 'show off your work', ask: 'show off my work', on: 'tattoo', at: 'work' },
  { id: 'answer', say: 'answer questions', ask: 'answer the questions I get every day', on: 'heating', at: 'top' },
] as const satisfies readonly { id: string; say: string; ask: string; on: DemoSlug; at: string }[]

export type NeedId = (typeof NEEDS)[number]['id']
