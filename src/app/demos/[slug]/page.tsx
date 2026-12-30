import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ModelSite } from '@/components/demos/registry'
import Link from '@/components/turn-link'
import { demoBySlug, demos } from '@/lib/showcase'

export function generateStaticParams() {
  return demos.map((d) => ({ slug: d.slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const d = demoBySlug(slug)
  return { title: d ? `${d.name}, a model website` : 'Model website' }
}

/** A model website, with a strip along the top that says so and a way to ask for one like it. */
export default async function DemoPage({ params }: Props) {
  const { slug } = await params
  const d = demoBySlug(slug)
  if (!d) notFound()
  const next = demos[(demos.indexOf(d) + 1) % demos.length]

  return (
    <>
      <div className="demo-bar" role="note">
        <Link back href="/work">
          All twelve
        </Link>
        <p>
          {d.name} is made up<span>, but everything on it works. Nothing you type is sent</span>.
        </p>
        <Link href={`/demos/${next.slug}`}>Next</Link>
      </div>
      <main id="main">
        <ModelSite slug={d.slug} />
      </main>
      <aside className="demo-pitch" aria-label="About this model website">
        <Link href={`/start?like=${d.slug}`}>I want one like this</Link>
      </aside>
    </>
  )
}
