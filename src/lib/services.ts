/**
 * Northbound Web's offer: monthly website plans, each with a one-off setup.
 *
 * These are the real advertised prices, not illustrations. Only Custom is
 * variable (setup quoted, "from £59" a month), because its scope is agreed per
 * project.
 *
 * Everything a customer is promised lives in this file. Do not add
 * deliverables here that have not been agreed as part of the offer, and do not
 * promise unlimited fixes, updates or support anywhere. There is no free
 * build, free preview or free month: do not reintroduce one.
 */

/** The one-off cost to set up Pro or Ultimate, paid in full before work starts. */
export const SETUP_PRICE = 79

export type PlanId = 'pro' | 'ultimate' | 'custom'

export type BuildPackage = {
  slug: PlanId
  name: string
  /** £ a month. */
  monthly: number
  /** £ for a year paid up front; null where it is agreed in the quote. */
  yearly: number | null
  /** £ one-off; null where it is quoted. */
  setup: number | null
  /** £ to own the website if leaving before 12 months; null where it is in the quote. */
  buyout: number | null
  /** True where the monthly price is a floor rather than the advertised figure. */
  variable?: boolean
  badge?: string
  summary: string
  bestFor: string
  /** What is built. */
  includes: string[]
  /** What happens every month, on top of what every plan has. */
  everyMonth: string[]
  /**
   * An estimate, never a guarantee. Always render alongside TIMELINE_TERMS so
   * the conditions the estimate depends on are never separated from it.
   */
  timeline: string
  /** Label for the card's call to action. */
  cta: string
  /** The short list used by the sales kit. Must stay within the offer. */
  highlights: string[]
  /** Shown as small print under the plan — used to bound what is included. */
  note?: string
}

export const buildPackages: BuildPackage[] = [
  {
    slug: 'pro',
    name: 'Pro',
    monthly: 39,
    yearly: 420,
    setup: SETUP_PRICE,
    buyout: 249,
    summary:
      'A professional small-business site: every page designed for mobile and desktop, with bookings handled for you.',
    bestFor:
      'Sole traders and small teams who take enquiries and bookings and want to look the part.',
    includes: [
      'Up to 5 pages, each designed for mobile and desktop',
      'Contact form and basic SEO',
      'Booking setup for one staff calendar, with email confirmations',
      '1 revision round',
    ],
    everyMonth: ['2 small edits a month'],
    timeline: 'Up to 24 hours to process, then an estimated 72 hours to build',
    cta: 'Choose Pro',
    highlights: [
      'Up to 5 pages, designed for mobile and desktop',
      '2 small edits a month',
      'Booking setup for one staff calendar, with email confirmations',
      '1 round of revisions',
    ],
  },
  {
    slug: 'ultimate',
    name: 'Ultimate',
    monthly: 59,
    yearly: 640,
    setup: SETUP_PRICE,
    buyout: 349,
    badge: 'Most popular',
    summary:
      'More pages, local search set up properly, a booking system that runs a whole team, and more done for you each month.',
    bestFor:
      'Businesses with several services or staff, where bookings and local search matter.',
    includes: [
      'Up to 8 pages, each designed for mobile and desktop',
      'Contact form and basic SEO',
      'Local SEO setup',
      'Booking setup for multiple staff calendars, with reminders, booking payments, cancellation and rescheduling, and custom questions',
      '2 revision rounds',
    ],
    everyMonth: [
      'High priority requests',
      '6 small edits a month',
      'A new page every 3 months',
      'Google profile updates each month',
      'A visitor report each month',
    ],
    timeline: 'Up to 24 hours to process, then an estimated 72 hours to build; larger requests can take longer',
    cta: 'Choose Ultimate',
    highlights: [
      'Up to 8 pages, designed for mobile and desktop',
      '6 small edits a month and a new page every 3 months',
      'Google profile updates and a visitor report each month',
      '2 rounds of revisions',
    ],
    note: 'Booking payments run through Stripe, so card details never touch the website. Stripe\'s own fees apply to each payment.',
  },
  {
    slug: 'custom',
    name: 'Custom',
    monthly: 59,
    yearly: null,
    setup: null,
    buyout: null,
    variable: true,
    summary:
      'For work that does not fit a package. Pages, functionality, booking needs and SEO scope are agreed up front.',
    bestFor:
      'Web applications, integrations, and businesses with specific requirements.',
    includes: [
      'Pages, functionality, booking needs and SEO scope agreed upfront',
      'A work system built for your business, such as job tracking, stock or staff logs',
      'Bespoke integrations where needed',
      'Revisions and timeline set in your quote',
    ],
    everyMonth: [
      'High priority requests',
      'Small edits and new pages as agreed in your quote',
      'Google profile updates each month',
      'A visitor report each month',
    ],
    timeline: 'Agreed with your brief',
    cta: 'Discuss a Custom build',
    highlights: [
      'Pages, features and SEO agreed up front',
      'A work system built for the business',
      'Bespoke integrations where you need them',
      'Setup and monthly price quoted in writing first',
    ],
    note: '£59 a month is where Custom starts, not what every custom project costs. Setup and the monthly price are quoted in writing before any work begins.',
  },
]

/** What every plan has, every month. */
export const everyPlan = [
  'Hosting and backups',
  'Security, 24/7',
  'A site health check every month',
  'A reply as soon as I can',
  'Booking and ordering',
]

/** "£79 setup, then £39 a month" */
export const priceLine = (p: BuildPackage) =>
  p.setup === null ? `Setup quoted, then from £${p.monthly} a month` : `£${p.setup} setup, then £${p.monthly} a month`

/**
 * The terms that bound every plan. Shown wherever plans are, so the limits are
 * as visible as the features.
 */
export const managementTerms = [
  'You can cancel a monthly plan before your next payment date, which stops future payments.',
  'Your domain and your content are always yours.',
  'The website becomes yours after 12 monthly payments, or one year paid up front.',
  'If you leave before then, you can buy the website for £249 on Pro or £349 on Ultimate. For Custom, the figure is in your quote. If you do not buy it, it is taken offline.',
  'Unused edits do not roll over to the next month.',
  'Safety and security work — patching, certificate renewals, fixing something that has broken — is part of the plan and never counts as one of your edits.',
  'Extra work beyond your plan can be quoted separately.',
  'If you end a plan and the website is yours, I will set out your options for moving it to another suitable hosting provider.',
]

/**
 * The conditions every timeline estimate depends on. Render this wherever a
 * `timeline` is shown; an estimate separated from its conditions reads as a
 * guarantee, which is exactly what these are not.
 */
export const TIMELINE_TERMS =
  'Estimates, not guarantees. The clock starts once I have your request and the setup cost and I have the information, content and assets needed to begin. Delays in content, feedback or approvals can move the completion date.'

/**
 * The practical commercial terms, shown on the services page. Wording here is
 * deliberately bounded — read the constraints at the top of this file before
 * editing any of it.
 */
export const commercialTerms: { title: string; points: string[] }[] = [
  {
    title: 'Payment',
    points: [
      'Pro and Ultimate are £79 to set up, then £39 or £59 a month. Or pay £420 or £640 for a year up front instead of monthly.',
      'Custom setup and monthly price are quoted in writing before anything starts, from £59 a month.',
      'The full setup cost is paid before I start building.',
      'Monthly payments are due on the 1st of each month. A yearly payment is due up front.',
      'Northbound is not VAT registered, so no VAT is added to any price.',
      'Hosting is included in every plan. Domains and third-party provider fees are separate unless a quote says otherwise.',
    ],
  },
  {
    title: 'Timescales',
    points: [
      'Processing — up to 24 hours from your request.',
      'Building — an estimated 72 hours after that, for Pro and Ultimate.',
      'Larger requests, Custom builds and systems take longer; the date is agreed with you before I start.',
      TIMELINE_TERMS,
    ],
  },
  {
    title: 'Revisions and feedback',
    points: [
      'Each plan includes a set number of revision rounds on your build — one on Pro, two on Ultimate. Custom is agreed in your quote.',
      'Please send the feedback for each round within 10 working days of getting the preview link.',
      'If it arrives later than that, the project may be paused and the estimated completion date may move.',
      'Silence is never treated as approval. If I have not heard from you, I will follow up rather than sign the work off on your behalf.',
    ],
  },
  {
    title: 'Domains',
    points: [
      'Your domain should be owned and controlled by you.',
      'I can help you buy one, configure it, and connect it to your site.',
      'Domain registration and renewal charges are separate, unless a written quote says otherwise.',
    ],
  },
  {
    title: 'Content and images',
    points: [
      'You normally supply your business information, any branding or logo files you have, specific photographs you want used, accurate service or product details, and your contact information.',
      'I format and structure what you send, and make reasonable improvements to it as part of the build.',
      'Professional copywriting, photography, logo or brand design, and paid stock assets are not included in Pro or Ultimate. Anything substantially outside a plan can be quoted separately.',
      'Waiting on content is the most common reason a project runs past its estimate.',
    ],
  },
]

/** The steps a project actually runs through, used on the home and approach pages. */
export const process = [
  {
    step: '01',
    title: 'Conversation',
    body: 'A few messages to work out what the site is for, who it is talking to, and which plan fits. No charge and no obligation — and if a smaller plan would do the job, that is the one I will point you at.',
  },
  {
    step: '02',
    title: 'Confirmation',
    body: 'You know the price before anything starts, because it is published. For Custom, the scope and the figures are agreed in writing first. You pay the setup cost in full, then I start.',
  },
  {
    step: '03',
    title: 'Design',
    body: 'Structure and layout first, then the visual design, reviewed with you before a line of production code is written. Changing a design is cheap; changing a built site is not.',
  },
  {
    step: '04',
    title: 'Build',
    body: 'Built in the open on a live preview link you can check at any point. Up to 24 hours to process your request, then an estimated 72 hours to build, counted from the arrival of your content; larger requests take longer — an estimate rather than a promise, since it moves if content or feedback is slow.',
  },
  {
    step: '05',
    title: 'Revisions',
    body: 'Your plan includes a set number of revision rounds — one on Pro, two on Ultimate. A round means you collect your changes, send them over, and I work through them together. Feedback within 10 working days of the preview keeps things moving; later than that and the finish date can shift. I will never take silence as approval.',
  },
  {
    step: '06',
    title: 'Launch',
    body: 'Testing across real devices, then a careful DNS switch — planned in advance so nothing goes dark. From then on your plan looks after it.',
  },
]

/** Standards applied to every build — the differentiator, so stated plainly. */
export const standards = [
  {
    title: 'Fast by default',
    body: 'Pages are pre-rendered and served from a global edge network. Performance is a design constraint from the start, not an optimisation pass bolted on at the end when it is too late to fix cheaply.',
  },
  {
    title: 'Accessible',
    body: 'Real semantic HTML, keyboard navigation, sensible contrast and labelled form fields. It is the right thing to do, it is better for search, and in the UK accessibility is increasingly a legal expectation rather than a nice-to-have.',
  },
  {
    title: 'Secure',
    body: 'Secrets stay server-side and never reach the browser. Forms validate on the server, not just in the page. Where a project stores data, access rules are enforced by the database rather than by trusting the front end to behave.',
  },
  {
    title: 'Yours to keep',
    body: 'Your domain and content are always yours, and the website is yours after 12 months. No proprietary page builder: once it is yours, another developer can take the code and get to work.',
  },
  {
    title: 'Privacy-conscious',
    body: 'Analytics configured to answer business questions without hoovering up personal data. UK GDPR is considered when the system is designed rather than patched in after someone asks about it.',
  },
  {
    title: 'Monitored',
    body: 'Sites are built so that downtime can be spotted by monitoring rather than by a customer emailing to say the contact form has been broken for a fortnight. Uptime monitoring is part of every plan.',
  },
]

/** The home page's route: three junctions from first message to a live site. */
export const junctions = [
  {
    code: 'J1',
    title: 'Tell us the plan',
    body: 'Your business, what you want from it, and what the website needs to do.',
  },
  {
    code: 'J2',
    title: 'Make it yours',
    body: 'We agree the brief and build the first version, then refine it with you.',
  },
  {
    code: 'J3',
    title: 'Put it out there',
    body: "Once you've approved it, it goes live and your plan keeps it running.",
  },
]
