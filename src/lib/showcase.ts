/**
 * The model websites: names, colours and what each one shows off. The websites
 * themselves are in src/components/demos.
 *
 * Every business here is invented to show what a Northbound website can do, and
 * each one says so in a strip along the top. No real names, no testimonials, no
 * review counts: a made-up business with made-up praise would still read as
 * social proof.
 */

export type DemoSlug = 'heating' | 'bakery' | 'lashes' | 'grooming' | 'barber' | 'florist' | 'electrician' | 'windows' | 'personal-trainer' | 'tattoo' | 'garage' | 'photographer'

export type Demo = {
  slug: DemoSlug
  name: string
  trade: string
  place: string
  /** Colours: page, text, accent, text on accent, soft panel, quiet text. */
  c: { bg: string; ink: string; accent: string; on: string; soft: string; muted: string }
  /** Its main button. */
  ctaA: string
  /** What a visitor can do on it. */
  points: { title: string; body: string }[]
  /** The same, in a few words each. */
  shows: string[]
}

export const demos: Demo[] = [
  {
    slug: 'heating',
    name: 'Thornley Heating',
    trade: 'Heating engineer',
    place: 'Wakefield',
    c: { bg: '#a99c90', ink: '#21150f', accent: '#ff5a1f', on: '#21150f', soft: '#f6f2ee', muted: '#65564b' },
    ctaA: 'Book a visit',
    points: [
      { title: 'Same-day callouts', body: 'Book before 11am for a visit the same day, Monday to Saturday.' },
      { title: 'Price first', body: 'You get the figure before we pick up a spanner.' },
      { title: 'Text updates', body: 'A message when the engineer is on the way.' },
    ],
    shows: ['What’s-wrong checker', 'Online booking', 'Prices up front'],
  },
  {
    slug: 'bakery',
    name: 'Honeycomb Bakehouse',
    trade: 'Bakery',
    place: 'Andover',
    c: { bg: '#efcd5f', ink: '#1a1612', accent: '#1a1612', on: '#fffdf8', soft: '#f7f4ed', muted: '#5a4d41' },
    ctaA: 'Order a birthday cake',
    points: [
      { title: 'Cake orders', body: 'Pick the size, the sponge and the day. The notice period is built in.' },
      { title: 'A real price list', body: 'A page, not a PDF, readable on any phone.' },
      { title: 'Open now, or not', body: "Today's hours on the first screen, checked against the clock." },
    ],
    shows: ['Real photography', 'Cake order form', 'Open-now hours'],
  },
  {
    slug: 'lashes',
    name: 'Kestrel Lash Studio',
    trade: 'Lash and brow technician',
    place: 'Mobile, Hampshire',
    c: { bg: '#24120d', ink: '#f5ddcf', accent: '#e8442e', on: '#1c0c08', soft: '#371d15', muted: '#cda999' },
    ctaA: 'Find a time',
    points: [
      { title: 'Deposit on booking', body: 'Taken securely, so the slot is really yours.' },
      { title: 'Reminders sent', body: 'A day before and two hours before.' },
      { title: 'Patch tests sorted', body: 'Booked automatically for first-time clients.' },
    ],
    shows: ['Booking with a deposit', 'Patch tests handled', 'Price tabs'],
  },
  {
    slug: 'grooming',
    name: 'Bramble & Bone',
    trade: 'Dog groomer',
    place: 'Harrogate',
    c: { bg: '#f7f5f1', ink: '#07403d', accent: '#0b7f79', on: '#ffffff', soft: '#e3e7e3', muted: '#4d6361' },
    ctaA: 'See who’s free',
    points: [
      { title: 'Two calendars, one page', body: 'Book whichever groomer is free first.' },
      { title: 'Prices by size', body: 'No phoning round to find out what it costs.' },
      { title: 'Collection texts', body: 'A message when your dog is ready.' },
    ],
    shows: ['Price calculator', 'Two-person diary', 'Photo-led'],
  },
  {
    slug: 'barber',
    name: 'Fade & Fellow',
    trade: 'Barber',
    place: 'Sheffield',
    c: { bg: '#f3ead8', ink: '#15110e', accent: '#b32318', on: '#ffffff', soft: '#fffaf0', muted: '#5d5247' },
    ctaA: 'Book a chair',
    points: [
      { title: 'Live queue', body: 'See how long the wait is before you leave the house.' },
      { title: 'Pick your barber', body: 'Each one has their own calendar.' },
      { title: 'Text when you’re up', body: 'Grab a coffee instead of a seat.' },
    ],
    shows: ['Live wait times', 'Join the queue', 'Pick your barber'],
  },
  {
    slug: 'florist',
    name: 'Wild Stem',
    trade: 'Florist',
    place: 'Bath',
    c: { bg: '#fcf1f0', ink: '#1c2621', accent: '#1e3a2c', on: '#fbe9e8', soft: '#f6cfd5', muted: '#56635b' },
    ctaA: 'See the flowers',
    points: [
      { title: 'Order by 1pm', body: 'Delivered the same day, with a photo when it arrives.' },
      { title: 'Card message', body: 'Written by hand, typed by you at checkout.' },
      { title: 'Subscriptions', body: 'Weekly or monthly flowers, pause any time.' },
    ],
    shows: ['Online shop', 'Same-day cut-off', 'Handwritten card preview'],
  },
  {
    slug: 'electrician',
    name: 'Brightline Electrical',
    trade: 'Electrician',
    place: 'Leicester',
    c: { bg: '#ecebe6', ink: '#14130f', accent: '#ffcf0a', on: '#14130f', soft: '#ffffff', muted: '#55544d' },
    ctaA: 'Get a price',
    points: [
      { title: 'Photo quotes', body: 'Snap the fuse box, get a ballpark the same day.' },
      { title: 'Certificates online', body: 'Download yours whenever you need it.' },
      { title: 'Clean and tidy', body: 'Dust sheets down, everything back as it was.' },
    ],
    shows: ['Working light switch', 'Photo quotes', 'Certificate lookup'],
  },
  {
    slug: 'windows',
    name: 'Clearwater',
    trade: 'Window cleaner',
    place: 'Swindon',
    c: { bg: '#cfe6ec', ink: '#0e3a4a', accent: '#f6dc18', on: '#0e3a4a', soft: '#ffffff', muted: '#45636d' },
    ctaA: 'Your price',
    points: [
      { title: 'Instant prices', body: 'No visit needed for a standard house.' },
      { title: 'Pay after each clean', body: 'A card link by text when we have been.' },
      { title: 'Skip a round', body: 'One tap if you are away.' },
    ],
    shows: ['A window you can wipe', 'Instant prices', 'Skip a clean'],
  },
  {
    slug: 'personal-trainer',
    name: 'Ironfield PT',
    trade: 'Personal trainer',
    place: 'Bristol',
    c: { bg: '#000000', ink: '#eceae6', accent: '#e2562f', on: '#000000', soft: '#17171a', muted: '#a5a29c' },
    ctaA: 'Try a class for £10',
    points: [
      { title: 'Live timetable', body: 'See spaces left and book in two taps.' },
      { title: 'Member log-in', body: 'Your plan and progress in one place.' },
      { title: 'Packs and memberships', body: 'Paid online, renewed automatically.' },
    ],
    shows: ['Live timetable', 'Take or cancel a space', 'Finds your cheapest plan'],
  },
  {
    slug: 'tattoo',
    name: 'Black Fern Tattoo',
    trade: 'Tattoo studio',
    place: 'Manchester',
    c: { bg: '#e8dfcd', ink: '#14110e', accent: '#a92a1c', on: '#ffffff', soft: '#f6f1e5', muted: '#5c5345' },
    ctaA: 'Tell us your idea',
    points: [
      { title: 'Idea form', body: 'Upload references and placement photos in one go.' },
      { title: 'Artist portfolios', body: 'Filter by style before you choose.' },
      { title: 'Deposits', body: 'Taken online, counted off the final price.' },
    ],
    shows: ['Pin up your pictures', 'Browse by style', 'Straight to the right artist'],
  },
  {
    slug: 'garage',
    name: 'Northgate Motors',
    trade: 'Garage and MOT centre',
    place: 'Preston',
    c: { bg: '#17131d', ink: '#f1eef2', accent: '#2f63dc', on: '#ffffff', soft: '#dcdad8', muted: '#b8b0c1' },
    ctaA: 'When’s it due?',
    points: [
      { title: 'Reg lookup', body: 'Your car’s details filled in for you.' },
      { title: 'Yearly reminders', body: 'A text a month before your MOT is due.' },
      { title: 'Approve repairs online', body: 'See photos and prices, then say yes or no.' },
    ],
    shows: ['Number plate lookup', 'MOT reminders', 'Online booking'],
  },
  {
    slug: 'photographer',
    name: 'Harbour Light',
    trade: 'Wedding photographer',
    place: 'Cornwall',
    c: { bg: '#ffffff', ink: '#1d2729', accent: '#33474c', on: '#f1f5f4', soft: '#f1f4f3', muted: '#5b686b' },
    ctaA: 'See if I’m free',
    points: [
      { title: 'Date checker', body: 'See straight away whether your day is free.' },
      { title: 'Private galleries', body: 'Password protected, download in full size.' },
      { title: 'Plan online', body: 'Timings and must-have shots in a shared form.' },
    ],
    shows: ['Date checker', 'Build your package', 'A whole day in photos'],
  },
]

export const demoBySlug = (slug: string) => demos.find((d) => d.slug === slug)
