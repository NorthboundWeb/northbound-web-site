import type { Metadata } from 'next'
import Link from '@/components/turn-link'
import { notFound } from 'next/navigation'
import { PageShell } from '@/components/page-shell'
import { TIMELINE_TERMS, buildPackages, everyPlan, priceLine } from '@/lib/services'

export function generateStaticParams() {
  return buildPackages.map(({ slug }) => ({ slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = buildPackages.find((x) => x.slug === slug)
  return { title: p ? `${p.name} website` : 'Services' }
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params

  const p = buildPackages.find((x) => x.slug === slug)
  if (!p) notFound()
  const others = buildPackages.filter((x) => x.slug !== p.slug)

  return (
    <PageShell>
      <section className="page-head wrap">
        <p className="eyebrow">
          <Link href="/services">Services</Link> / {p.name}
        </p>
        <h1 className="section-h big">
          {p.name}.
          <span>{priceLine(p)}.</span>
        </h1>
        <p className="section-sub">{p.summary}</p>
      </section>

      <section className="band wrap detail">
        <div>
          <h2 className="detail-h">What you get</h2>
          <ul className="ticks big">
            {p.includes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <h2 className="detail-h" style={{ marginTop: 36 }}>Every month</h2>
          <ul className="ticks big">
            {[...p.everyMonth, ...everyPlan].map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          {p.note && <p className="note" style={{ marginTop: 20 }}>{p.note}</p>}
        </div>
        <aside className="detail-side">
          <p className="label">Best for</p>
          <p>{p.bestFor}</p>
          <p className="label" style={{ marginTop: 20 }}>
            Timeline
          </p>
          <p>
            <b>{p.timeline}.</b> {TIMELINE_TERMS}
          </p>
          <p className="label" style={{ marginTop: 20 }}>
            Payment
          </p>
          <p>
            {p.setup === null
              ? `Setup and monthly price quoted in writing, from £${p.monthly} a month.`
              : `£${p.setup} to set up, paid before I start. Then £${p.monthly} a month, taken on the 1st, or £${p.yearly} for a year up front.`}
          </p>
          <p className="label" style={{ marginTop: 20 }}>
            Ownership
          </p>
          <p>
            Your domain and content are always yours. The website is yours after 12 months
            {p.buyout === null ? '.' : `, or buy it sooner for £${p.buyout}.`}
          </p>
          <Link className="btn solid wide-btn" href="/start">
            {p.cta}
          </Link>
        </aside>
      </section>

      <section className="band wrap">
        <p className="eyebrow">Compare</p>
        <div className="other-row">
          {others.map((o) => (
            <Link key={o.slug} href={`/services/${o.slug}`} className="other">
              <b>{o.name}</b>
              <span>
                {o.variable ? 'from ' : ''}£{o.monthly} a month
              </span>
              <span className="arr" aria-hidden="true">
                →
              </span>
            </Link>
          ))}
          <Link href="/services" className="other">
            <b>All plans</b>
            <span>side by side</span>
            <span className="arr" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </section>
    </PageShell>
  )
}
