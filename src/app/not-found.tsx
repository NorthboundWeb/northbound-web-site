import type { Metadata } from 'next'
import { PageShell } from '@/components/page-shell'
import { Stroke } from '@/components/mark'
import Link from '@/components/turn-link'

export const metadata: Metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <PageShell>
      <section className="pg head lost">
        <h1 className="say">
          <s>
            This page
            <Stroke wait={500} />
          </s>{' '}
          isn’t here.
        </h1>
        <p className="more">
          It may have moved. The{' '}
          <Link href="/" className="go">
            front page
          </Link>{' '}
          has everything, or look at the{' '}
          <Link href="/work" className="go">
            twelve websites
          </Link>
          .
        </p>
      </section>
    </PageShell>
  )
}
