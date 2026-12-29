import type { Metadata } from 'next'
import { PageShell } from '@/components/page-shell'
import { Plans } from '@/components/plans/plans'
import { commercialTerms, managementTerms, standards} from '@/lib/services'

export const metadata: Metadata = { title: 'Services' }

export default function ServicesPage() {
  return (
    <PageShell>
      <section className="page-head wrap">
        <p className="eyebrow">Services / Management</p>
        <h1 className="section-h big">
          Looked after.
          <span>Once it is live.</span>
        </h1>
        <p className="section-sub">Press a plan to see what you get. Press a feature to see what it means.</p>
      </section>

      <Plans />

      <section className="band wrap" aria-labelledby="standards">
        <h2 id="standards" className="section-h">
          Every build.
          <span>The same standards.</span>
        </h2>
        <div className="std-grid">
          {standards.map((s, i) => (
            <div key={s.title} className="std">
              <span className="svc-n">{String(i + 1).padStart(2, '0')}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="band wrap" aria-labelledby="terms">
        <h2 id="terms" className="section-h">
          The terms.
          <span>Written down.</span>
        </h2>
        <div className="terms-grid">
          {commercialTerms.map((t) => (
            <div key={t.title}>
              <h3>{t.title}</h3>
              <ul>
                {t.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3>Your plan</h3>
            <ul>
              {managementTerms.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </PageShell>
  )
}
