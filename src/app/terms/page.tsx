import type { Metadata } from 'next'
import Link from '@/components/turn-link'
import { PageShell } from '@/components/page-shell'
import { BANK_DETAILS } from '@/lib/contact'
import { commercialTerms, managementTerms } from '@/lib/services'

export const metadata: Metadata = { title: 'Terms' }

/*
  Built from the same wording as the services page (src/lib/services.ts), so the
  terms here can never drift from what is shown next to the prices. Edit the
  terms there, not here.
*/
export default function TermsPage() {
  return (
    <PageShell>
      <section className="pg head">
        <h1 className="say">The terms, in plain English.</h1>
      </section>
      <section className="pg doc">
        {[...commercialTerms, { title: 'Your plan', points: managementTerms }].map((g) => (
          <div key={g.title}>
            <h2>{g.title}</h2>
            <ul>
              {g.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <h2>How to pay</h2>
          <ul>
            <li>Payment is by bank transfer. Pay only when an invoice or amount has been agreed with you.</li>
            <li>Account name: {BANK_DETAILS.accountName}</li>
            <li>Sort code: {BANK_DETAILS.sortCode}</li>
            <li>Account number: {BANK_DETAILS.accountNumber}</li>
            <li>Please use the name of your business as the payment reference.</li>
          </ul>
        </div>
        <p>
          Prices are on the <Link href="/services">plans page</Link>. How I handle your details is in the <Link href="/privacy">privacy notice</Link>.
        </p>
        <p className="doc-date">Last updated 29 December 2026.</p>
      </section>
    </PageShell>
  )
}
