import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ServiceCard } from '@/components/home/service'
import { PageShell } from '@/components/page-shell'
import { AskAbout } from '@/components/plans/ask-about'
import Link from '@/components/turn-link'
import { TIMELINE_TERMS, buildPackages, everyPlan, priceLine } from '@/lib/services'
import { todayUK } from '@/lib/start/options'
import '@/components/plans/plans.css'

export function generateStaticParams() {
  return buildPackages.map(({ slug }) => ({ slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = buildPackages.find((x) => x.slug === slug)
  return { title: p ? `${p.name} plan` : 'Plans', description: p ? `${priceLine(p)}. ${p.summary}` : undefined }
}

export default async function PlanPage({ params }: Props) {
  const { slug } = await params
  const p = buildPackages.find((x) => x.slug === slug)
  if (!p) notFound()
  const facts: [string, string][] = [
    ['Best for', p.bestFor],
    ['How long it takes', `${p.timeline}. ${TIMELINE_TERMS}`],
    [
      'Paying',
      p.setup === null
        ? `Setup and the monthly price are quoted in writing, from £${p.monthly} a month.`
        : `£${p.setup} to set up, paid before I start. Then £${p.monthly} a month, taken on the 1st, or £${p.yearly} for a year up front.`,
    ],
    ['Owning it', `Your domain and content are always yours. The website is yours after 12 months${p.buyout === null ? '.' : `, or buy it sooner for £${p.buyout}.`}`],
    ...(p.note ? ([['Worth knowing', p.note]] as [string, string][]) : []),
  ]

  return (
    <PageShell reply>
      <AskAbout plan={p.slug} />
      <section className="pg head">
        <h1 className="say">
          {p.name} is {p.setup === null ? `quoted, from £${p.monthly} a month.` : `£${p.monthly} a month.`}
        </h1>
        <p className="more">{p.summary}</p>
      </section>
      <section className="pg pl-year">
        <ServiceCard today={todayUK()} plan={p.slug} />
      </section>
      <section className="pg">
        <div className="pl-one">
          <div>
            <h2>What I build</h2>
            <ul>
              {p.includes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2>What you get every month</h2>
            <ul>
              {[...p.everyMonth, ...everyPlan].map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <dl>
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="pl-others">
          <Link href="/services" className="go">
            Compare all three
          </Link>
          {buildPackages
            .filter((x) => x.slug !== p.slug)
            .map((x) => (
              <Link key={x.slug} href={`/services/${x.slug}`} className="go">
                {x.name}
              </Link>
            ))}
        </p>
      </section>
    </PageShell>
  )
}
