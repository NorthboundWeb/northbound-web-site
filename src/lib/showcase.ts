/**
 * Demo websites for the home page wall and /demos/[slug].
 *
 * Every business here is invented to show what a Northbound site can look
 * like, and each demo page says so in a bar at the top. No real names, no
 * testimonials, no review counts: a made-up business with made-up praise
 * would still read as social proof. Prices shown belong to the pretend
 * business, not to Northbound.
 */

export type DemoVariant = 'split' | 'centered' | 'editorial' | 'bold'
export type DemoFont = 'sans' | 'serif' | 'grotesk'

export type Demo = {
  slug: string
  name: string
  trade: string
  place: string
  variant: DemoVariant
  font: DemoFont
  /** Colours: page, text, accent, text on accent, soft panel, quiet text. */
  c: { bg: string; ink: string; accent: string; on: string; soft: string; muted: string }
  kicker: string
  headline: string
  sub: string
  ctaA: string
  ctaB: string
  /** What the business sells, with the pretend business's own prices. */
  menu: { name: string; price: string; note: string }[]
  points: { title: string; body: string }[]
  hours: string
  /** What this demo shows off about a Northbound build. */
  shows: string[]
}

export const demos: Demo[] = [
  {
    slug: 'heating',
    name: 'Thornley Heating',
    trade: 'Heating engineer',
    place: 'Wakefield',
    variant: 'split',
    font: 'sans',
    c: { bg: '#a99c90', ink: '#21150f', accent: '#ff5a1f', on: '#21150f', soft: '#f6f2ee', muted: '#65564b' },
    kicker: 'Wakefield',
    headline: 'Cold house?',
    sub: 'Boilers, radiators and hot water. Tell us what’s happening and we’ll tell you what to do first.',
    ctaA: 'Book a visit',
    ctaB: 'Prices',
    menu: [
      { name: 'Boiler service', price: '£70', note: 'About 45 minutes' },
      { name: 'Boiler repair', price: 'From £85', note: 'Agreed before we start' },
      { name: 'New boiler', price: 'From £1,900', note: 'Fitted' },
    ],
    points: [
      { title: 'Same-day callouts', body: 'Book before 11am for a visit the same day, Monday to Saturday.' },
      { title: 'Price first', body: 'You get the figure before we pick up a spanner.' },
      { title: 'Text updates', body: 'A message when the engineer is on the way.' },
    ],
    hours: 'Mon–Fri 8am–6pm · Sat until 1pm',
    shows: ['What’s-wrong checker', 'Online booking', 'Prices up front'],
  },
  {
    slug: 'bakery',
    name: 'Honeycomb Bakehouse',
    trade: 'Bakery',
    place: 'Andover',
    variant: 'editorial',
    font: 'serif',
    c: { bg: '#efcd5f', ink: '#1a1612', accent: '#1a1612', on: '#fffdf8', soft: '#f7f4ed', muted: '#5a4d41' },
    kicker: 'Tuesday to Saturday',
    headline: 'Honeycomb Bakehouse',
    sub: "Sourdough, pastries and birthday cakes, baked overnight on Bakers Lane. When it's gone, it's gone.",
    ctaA: 'Order a birthday cake',
    ctaB: 'See the prices',
    menu: [
      { name: 'Country sourdough', price: '£4.80', note: '800g, two-day ferment' },
      { name: 'Cinnamon bun', price: '£3.20', note: 'Out at 9' },
      { name: 'Birthday cakes', price: 'From £32', note: "Three days' notice" },
    ],
    points: [
      { title: 'Cake orders', body: 'Pick the size, the sponge and the day. The notice period is built in.' },
      { title: 'A real price list', body: 'A page, not a PDF, readable on any phone.' },
      { title: 'Open now, or not', body: "Today's hours on the first screen, checked against the clock." },
    ],
    hours: 'Tue–Sat · from 7am',
    shows: ['Real photography', 'Cake order form', 'Open-now hours'],
  },
  {
    slug: 'lashes',
    name: 'Kestrel Lash Studio',
    trade: 'Lash and brow technician',
    place: 'Mobile, Hampshire',
    variant: 'centered',
    font: 'serif',
    c: { bg: '#24120d', ink: '#f5ddcf', accent: '#e8442e', on: '#1c0c08', soft: '#371d15', muted: '#cda999' },
    kicker: 'Lashes and brows, at yours',
    headline: 'Kestrel Lash Studio',
    sub: 'I come to you, anywhere from Winchester to Fareham. You lie down. I do the rest.',
    ctaA: 'Find a time',
    ctaB: 'Prices',
    menu: [
      { name: 'Classic', price: '£45', note: '90 minutes' },
      { name: 'Volume', price: '£60', note: '2 hours' },
      { name: 'Brow lamination', price: '£35', note: 'Tint included' },
    ],
    points: [
      { title: 'Deposit on booking', body: 'Taken securely, so the slot is really yours.' },
      { title: 'Reminders sent', body: 'A day before and two hours before.' },
      { title: 'Patch tests sorted', body: 'Booked automatically for first-time clients.' },
    ],
    hours: 'Mon–Sat · late on Thursdays',
    shows: ['Booking with a deposit', 'Patch tests handled', 'Price tabs'],
  },
  {
    slug: 'grooming',
    name: 'Bramble & Bone',
    trade: 'Dog groomer',
    place: 'Harrogate',
    variant: 'split',
    font: 'grotesk',
    c: { bg: '#f7f5f1', ink: '#07403d', accent: '#0b7f79', on: '#ffffff', soft: '#e3e7e3', muted: '#4d6361' },
    kicker: 'Dog grooming in Harrogate',
    headline: 'Which one’s yours?',
    sub: 'Tap the dog that looks like yours and the price follows it down the page.',
    ctaA: 'See who’s free',
    ctaB: 'Prices',
    menu: [
      { name: 'Little dog', price: '£32', note: 'Up to 7kg' },
      { name: 'Medium dog', price: '£46', note: '14 to 25kg' },
      { name: 'Big dog', price: '£58', note: 'Over 25kg' },
    ],
    points: [
      { title: 'Two calendars, one page', body: 'Book whichever groomer is free first.' },
      { title: 'Prices by size', body: 'No phoning round to find out what it costs.' },
      { title: 'Collection texts', body: 'A message when your dog is ready.' },
    ],
    hours: 'Tue–Sat · 8.30am–5pm',
    shows: ['Price calculator', 'Two-person diary', 'Photo-led'],
  },
  {
    slug: 'barber',
    name: 'Fade & Fellow',
    trade: 'Barber',
    place: 'Sheffield',
    variant: 'bold',
    font: 'grotesk',
    c: { bg: '#f3ead8', ink: '#15110e', accent: '#b32318', on: '#ffffff', soft: '#fffaf0', muted: '#5d5247' },
    kicker: 'Division Street, Sheffield',
    headline: 'Fade & Fellow',
    sub: 'Three barbers, three chairs. See how long each one is before you leave the house.',
    ctaA: 'Book a chair',
    ctaB: 'Prices',
    menu: [
      { name: 'Skin fade', price: '£22', note: '40 minutes' },
      { name: 'Cut and beard', price: '£28', note: 'Hot towel at the end' },
      { name: 'Under 12s', price: '£14', note: 'After school and Saturdays' },
    ],
    points: [
      { title: 'Live queue', body: 'See how long the wait is before you leave the house.' },
      { title: 'Pick your barber', body: 'Each one has their own calendar.' },
      { title: 'Text when you’re up', body: 'Grab a coffee instead of a seat.' },
    ],
    hours: 'Mon–Fri 9am–7pm · Sat 8.30am–5pm',
    shows: ['Live wait times', 'Join the queue', 'Pick your barber'],
  },
  {
    slug: 'florist',
    name: 'Wild Stem',
    trade: 'Florist',
    place: 'Bath',
    variant: 'editorial',
    font: 'serif',
    c: { bg: '#fcf1f0', ink: '#1c2621', accent: '#1e3a2c', on: '#fbe9e8', soft: '#f6cfd5', muted: '#56635b' },
    kicker: 'Florist in Bath',
    headline: 'Wild Stem',
    sub: 'What’s in the shop this week, delivered across Bath. Order by 1pm for today.',
    ctaA: 'See the flowers',
    ctaB: 'Weddings',
    menu: [
      { name: 'Market bunch', price: '£14', note: 'Whatever was best this morning' },
      { name: 'A fistful of tulips', price: '£28', note: 'Tied and wrapped' },
      { name: 'White hand-tied', price: '£65', note: 'Roses and hydrangea' },
    ],
    points: [
      { title: 'Order by 1pm', body: 'Delivered the same day, with a photo when it arrives.' },
      { title: 'Card message', body: 'Written by hand, typed by you at checkout.' },
      { title: 'Subscriptions', body: 'Weekly or monthly flowers, pause any time.' },
    ],
    hours: 'Mon–Sat · 8am–5pm',
    shows: ['Online shop', 'Same-day cut-off', 'Handwritten card preview'],
  },
  {
    slug: 'electrician',
    name: 'Brightline Electrical',
    trade: 'Electrician',
    place: 'Leicester',
    variant: 'bold',
    font: 'sans',
    c: { bg: '#ecebe6', ink: '#14130f', accent: '#ffcf0a', on: '#14130f', soft: '#ffffff', muted: '#55544d' },
    kicker: 'Electrician in Leicester',
    headline: 'Brightline',
    sub: 'Fuse boards, sockets, car chargers and landlord certificates. Send a photo, get a price.',
    ctaA: 'Get a price',
    ctaB: 'What we do',
    menu: [
      { name: 'Fault finding', price: '£75', note: 'First hour' },
      { name: 'Safety report', price: 'From £120', note: 'For landlords' },
      { name: 'Car charger', price: 'From £795', note: 'Fitted' },
    ],
    points: [
      { title: 'Photo quotes', body: 'Snap the fuse box, get a ballpark the same day.' },
      { title: 'Certificates online', body: 'Download yours whenever you need it.' },
      { title: 'Clean and tidy', body: 'Dust sheets down, everything back as it was.' },
    ],
    hours: 'Mon–Fri · 7.30am–5.30pm',
    shows: ['Working light switch', 'Photo quotes', 'Certificate lookup'],
  },
  {
    slug: 'windows',
    name: 'Clearwater',
    trade: 'Window cleaner',
    place: 'Swindon',
    variant: 'centered',
    font: 'grotesk',
    c: { bg: '#cfe6ec', ink: '#0e3a4a', accent: '#f6dc18', on: '#0e3a4a', soft: '#ffffff', muted: '#45636d' },
    kicker: 'Window cleaning in Swindon',
    headline: 'Clearwater',
    sub: 'Pull the squeegee across, then see what your house costs. From £9.',
    ctaA: 'Your price',
    ctaB: 'How it works',
    menu: [
      { name: 'Terrace', price: '£12', note: 'Every four weeks' },
      { name: 'Three-bed semi', price: '£16', note: 'Every four weeks' },
      { name: 'Detached', price: '£22', note: 'Every four weeks' },
    ],
    points: [
      { title: 'Instant prices', body: 'No visit needed for a standard house.' },
      { title: 'Pay after each clean', body: 'A card link by text when we have been.' },
      { title: 'Skip a round', body: 'One tap if you are away.' },
    ],
    hours: 'Rounds Mon–Fri',
    shows: ['A window you can wipe', 'Instant prices', 'Skip a clean'],
  },
  {
    slug: 'personal-trainer',
    name: 'Ironfield PT',
    trade: 'Personal trainer',
    place: 'Bristol',
    variant: 'bold',
    font: 'grotesk',
    c: { bg: '#000000', ink: '#eceae6', accent: '#e2562f', on: '#000000', soft: '#17171a', muted: '#a5a29c' },
    kicker: 'Small classes in Bristol',
    headline: 'Ironfield',
    sub: 'Six people, one coach, real weights. In a railway arch.',
    ctaA: 'Try a class for £10',
    ctaB: 'This week',
    menu: [
      { name: 'First class', price: '£10', note: 'Once' },
      { name: 'A class', price: '£12', note: 'Six people at most' },
      { name: 'All in', price: '£89 a month', note: 'Stop any month' },
    ],
    points: [
      { title: 'Live timetable', body: 'See spaces left and book in two taps.' },
      { title: 'Member log-in', body: 'Your plan and progress in one place.' },
      { title: 'Packs and memberships', body: 'Paid online, renewed automatically.' },
    ],
    hours: 'Mon–Fri 6am–8pm · Sat 8am–12pm',
    shows: ['Live timetable', 'Take or cancel a space', 'Finds your cheapest plan'],
  },
  {
    slug: 'tattoo',
    name: 'Black Fern Tattoo',
    trade: 'Tattoo studio',
    place: 'Manchester',
    variant: 'editorial',
    font: 'serif',
    c: { bg: '#e8dfcd', ink: '#14110e', accent: '#a92a1c', on: '#ffffff', soft: '#f6f1e5', muted: '#5c5345' },
    kicker: 'Up the stairs, in Manchester',
    headline: 'Black Fern',
    sub: 'Three tattooists. Bring an idea, a drawing or a bad photo of something you saw once.',
    ctaA: 'Tell us your idea',
    ctaB: 'Work',
    menu: [
      { name: 'The size of a coin', price: 'From £80', note: 'Under an hour' },
      { name: 'The size of your palm', price: 'From £140', note: 'About two hours' },
      { name: 'Half a sleeve', price: 'From £500', note: 'A full day, maybe two' },
    ],
    points: [
      { title: 'Idea form', body: 'Upload references and placement photos in one go.' },
      { title: 'Artist portfolios', body: 'Filter by style before you choose.' },
      { title: 'Deposits', body: 'Taken online, counted off the final price.' },
    ],
    hours: 'Tue–Sat · 11am–7pm',
    shows: ['Pin up your pictures', 'Browse by style', 'Straight to the right artist'],
  },
  {
    slug: 'garage',
    name: 'Northgate Motors',
    trade: 'Garage and MOT centre',
    place: 'Preston',
    variant: 'split',
    font: 'sans',
    c: { bg: '#17131d', ink: '#f1eef2', accent: '#2f63dc', on: '#ffffff', soft: '#dcdad8', muted: '#b8b0c1' },
    kicker: 'MOTs and repairs in Preston',
    headline: 'Northgate Motors',
    sub: 'Type in your reg to see when the MOT’s due, then book it in.',
    ctaA: 'When’s it due?',
    ctaB: 'Prices',
    menu: [
      { name: 'MOT', price: '£45', note: 'About an hour' },
      { name: 'Interim service', price: '£119', note: 'Half a day' },
      { name: 'Full service', price: '£189', note: 'Drop it off for the day' },
    ],
    points: [
      { title: 'Reg lookup', body: 'Your car’s details filled in for you.' },
      { title: 'Yearly reminders', body: 'A text a month before your MOT is due.' },
      { title: 'Approve repairs online', body: 'See photos and prices, then say yes or no.' },
    ],
    hours: 'Mon–Fri 8am–5.30pm · Sat 8am–12pm',
    shows: ['Number plate lookup', 'MOT reminders', 'Online booking'],
  },
  {
    slug: 'photographer',
    name: 'Harbour Light',
    trade: 'Wedding photographer',
    place: 'Cornwall',
    variant: 'centered',
    font: 'serif',
    c: { bg: '#ffffff', ink: '#1d2729', accent: '#33474c', on: '#f1f5f4', soft: '#f1f4f3', muted: '#5b686b' },
    kicker: 'Wedding photographs, Cornwall',
    headline: 'Harbour Light',
    sub: 'You get the day back the way it looked. Check your date first.',
    ctaA: 'See if I’m free',
    ctaB: 'Prices',
    menu: [
      { name: 'Elopement', price: '£650', note: 'Up to three hours' },
      { name: 'Half day', price: '£1,150', note: 'Ceremony to first dance' },
      { name: 'Full day', price: '£1,650', note: 'Getting ready to the dancing' },
    ],
    points: [
      { title: 'Date checker', body: 'See straight away whether your day is free.' },
      { title: 'Private galleries', body: 'Password protected, download in full size.' },
      { title: 'Plan online', body: 'Timings and must-have shots in a shared form.' },
    ],
    hours: 'Weddings all year round',
    shows: ['Date checker', 'Build your package', 'A whole day in photos'],
  },
]

export const demoBySlug = (slug: string) => demos.find((d) => d.slug === slug)
