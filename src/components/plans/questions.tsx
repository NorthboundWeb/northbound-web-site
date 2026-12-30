import Link from '@/components/turn-link'
import { buildPackages, SETUP_PRICE } from '@/lib/services'

/** The questions people ask before they message, answered in full: nothing to open. */
const [pro, ult, custom] = buildPackages

const ASKED = [
  {
    q: 'How long does it take?',
    a: 'Up to 24 hours to look at your request, then an estimated 72 hours to build. Bigger requests and Custom work take longer, and I tell you the date before I start. These are estimates, not guarantees: slow content or feedback moves the date.',
  },
  {
    q: 'Do I own the website?',
    a: `Your domain and content are always yours. The website is yours after 12 months. Leave sooner and you can buy it for £${pro.buyout} on Pro or £${ult.buyout} on Ultimate.`,
  },
  {
    q: 'Can I cancel?',
    a: `Yes. Cancel a monthly plan before your next payment date and no more payments are taken. Paying for the year is a bit cheaper: £${pro.yearly} for Pro or £${ult.yearly} for Ultimate.`,
  },
  {
    q: 'What do you need from me?',
    a: 'Your business details, your logo if you have one, the photos you want used, your services and prices, and how customers should reach you. Writing, photography and logo design are not part of Pro or Ultimate, but I can quote for them.',
  },
  {
    q: 'When do I pay?',
    a: `The £${SETUP_PRICE} setup is paid before I start. After that, the monthly plan is taken on the 1st. Custom is from £${custom.monthly} a month and quoted in writing first. There is no VAT to add.`,
  },
  {
    q: 'What if something breaks?',
    a: 'I fix it. Fixes and security work are part of every plan and never use up your edits.',
  },
]

export function Questions() {
  return (
    <section className="pg pl-ask" aria-labelledby="pl-ask-h">
      <h2 id="pl-ask-h">Before you message</h2>
      <dl>
        {ASKED.map((x) => (
          <div key={x.q}>
            <dt>{x.q}</dt>
            <dd>{x.a}</dd>
          </div>
        ))}
      </dl>
      <p className="more">
        It’s all written down in the{' '}
        <Link href="/terms" className="go">
          full terms
        </Link>
        .
      </p>
    </section>
  )
}
