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

/** What goes in the window of the empty shop once it is somebody's: the first line of their website, and its button. */
export const YOURS: Record<DemoSlug, readonly [string, string]> = {
  bakery: ['Baked before you’re up', 'Order a cake'],
  barber: ['Walk in or book a chair', 'Join the queue'],
  grooming: ['Muddy in, fluffy out', 'Book your dog in'],
  electrician: ['Safe, tested and tidy', 'Get a quote'],
  florist: ['Cut this morning', 'Send some flowers'],
  heating: ['Warm again by tonight', 'Tell us what’s wrong'],
  lashes: ['Lashes that last', 'Book an appointment'],
  garage: ['Honest work on any car', 'Book it in'],
  'personal-trainer': ['Stronger by summer', 'Take a space'],
  photographer: ['Your day, as it was', 'Check your date'],
  tattoo: ['Drawn for you', 'Start an idea'],
  windows: ['See out again', 'Get a price'],
}

/**
 * Jobs a website can do, each one a real part of a model website, at the time
 * of day somebody would want it. `say` is the job, `ask` is the same thing in
 * the visitor's message, and `sky` is the colour of that hour.
 */
export const NEEDS = [
  { id: 'answer', time: 410, say: 'Answer questions', ask: 'answer the questions I get every day', on: 'heating', at: 'top', what: 'Someone wakes up to a cold house. Your website asks what’s wrong and tells them what to check, before you’ve had a coffee.', sky: '#f5b89a', ink: '#0b1638' },
  { id: 'orders', time: 555, say: 'Take orders', ask: 'take orders', on: 'bakery', at: 'cakes', what: 'A cake for Saturday gets ordered while there’s a queue at the counter. It knows how much notice you need, so nobody asks for tomorrow.', sky: '#bfe0fb', ink: '#0b1638' },
  { id: 'busy', time: 750, say: 'Show how busy you are', ask: 'show how busy I am', on: 'barber', at: 'top', what: 'They’ve only got a lunch break. They look at how long the wait is and come when it’s quiet.', sky: '#7dbdf5', ink: '#0b1638' },
  { id: 'price', time: 940, say: 'Give people a price', ask: 'give people a price', on: 'windows', at: 'price', what: 'How much for a three-bed semi? They get an answer while you’re still up the ladder.', sky: '#ffdc8c', ink: '#0b1638' },
  { id: 'class', time: 1075, say: 'Fill a class', ask: 'fill my classes', on: 'personal-trainer', at: 'week', what: 'Someone drops out of tonight’s session. The space shows up and somebody else takes it.', sky: '#ff9d5c', ink: '#0b1638' },
  { id: 'work', time: 1230, say: 'Show off your work', ask: 'show off my work', on: 'tattoo', at: 'work', what: 'They’re on the sofa, choosing between you and two others. Yours is the one with the photos.', sky: '#3f43a3', ink: '#ffffff' },
  { id: 'bookings', time: 1390, say: 'Take bookings', ask: 'take bookings', on: 'grooming', at: 'book', what: 'The dog needs a wash and it’s gone eleven. They book him in. You find out at breakfast.', sky: '#141c56', ink: '#ffffff' },
] as const satisfies readonly { id: string; time: number; say: string; ask: string; on: DemoSlug; at: string; what: string; sky: string; ink: string }[]

export type NeedId = (typeof NEEDS)[number]['id']
