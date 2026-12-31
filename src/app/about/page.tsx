import type { Metadata } from 'next'
import { Crossed, Ticked } from '@/components/about/crossed'
import { PageShell } from '@/components/page-shell'
import { SETUP_PRICE } from '@/lib/services'
import '@/components/about/about.css'

export const metadata: Metadata = { title: 'About', description: 'Northbound Web is Che: one person who designs, builds and looks after your website.' }

/*
  Deliberately makes no claims that need checking: no years of experience,
  client counts or past projects. Add them only when they are real.
*/
const WONT = ['A sales call', 'An account manager', 'A stock template', 'A surprise bill', 'Jargon']

const WILL = [
  { say: 'The price first', why: 'It’s on this website, and it’s what you pay. If you ask for something new later, we agree the cost in writing before I build it.' },
  { say: 'Your name on things', why: 'Your domain and your content are always yours. The website is yours after 12 months, or sooner if you buy it.' },
  { say: 'A straight answer', why: 'If Pro does the job, I won’t sell you Ultimate. If you don’t need someone like me at all, I’ll tell you.' },
  { say: 'Someone who fixes it', why: 'I check speed, links and forms every month. Fixing something that has broken never counts as one of your edits.' },
]

const HOW = [
  { say: 'We talk', why: 'A few messages about what the website is for and who it’s for. It costs nothing and you don’t have to go ahead.' },
  { say: 'You pay the setup', why: `£${SETUP_PRICE} for Pro or Ultimate, so you know the figure already. Custom work is priced in writing first.` },
  { say: 'I design it', why: 'Layout first, then how it looks. You see it before I build it, because a design is easy to change and a finished website isn’t.' },
  { say: 'I build it', why: 'On a private link you can open whenever you like. I allow about three days once I have your words and photos, and longer for bigger jobs.' },
  { say: 'You change things', why: 'Collect up what you’d like different and send it over. That’s one round of changes on Pro and two on Ultimate.' },
  { say: 'It goes live', why: 'I test it on phones and computers, then point your domain at it. From then on your plan looks after it.' },
]

export default function AboutPage() {
  return (
    <PageShell reply>
      <section className="pg head">
        <h1 className="say">Small on purpose.</h1>
        <span className="head-part" aria-hidden="true">
          <picture>
            <source type="image/avif" srcSet="/machine/spanner-720.avif 720w, /machine/spanner-1200.avif 1200w" sizes="(min-width: 900px) 40vw, 86vw" />
            <img src="/machine/spanner-720.webp" width={1200} height={582} alt="" />
          </picture>
        </span>
        <div className="ab-in">
          <p className="say">Northbound Web is me, Che. I design your website, build it and look after it. When you send a message, I’m the one who reads it.</p>
        </div>
      </section>
      <section className="pg ab-part">
        <h2>What you won’t get</h2>
        <Crossed items={WONT} />
      </section>
      <section className="pg ab-part">
        <h2>What you will</h2>
        <Ticked items={WILL} />
      </section>
      <section className="pg ab-part">
        <h2>How a website gets made</h2>
        <ol className="ab-how">
          {HOW.map((x) => (
            <li key={x.say}>
              <h3>{x.say}</h3>
              <p>{x.why}</p>
            </li>
          ))}
        </ol>
      </section>
    </PageShell>
  )
}
