import type { Metadata } from 'next'
import { PageShell } from '@/components/page-shell'
import { confirmLink } from '../actions'

export const metadata: Metadata = { title: 'Sign in', robots: { index: false, follow: false } }

/** The link in the email lands here; the button does the sign-in, so mail scanners that open links cannot use it up. */
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams
  return (
    <PageShell>
      <section className="pg head pt-wrap">
        <h1 className="say">One tap and you’re in.</h1>
        <p className="more">This signs you in on this device for 30 days.</p>
        <form action={confirmLink} className="pt-form">
          <input type="hidden" name="token" value={token} />
          <button className="btn solid" type="submit">
            See my project
          </button>
        </form>
      </section>
    </PageShell>
  )
}
