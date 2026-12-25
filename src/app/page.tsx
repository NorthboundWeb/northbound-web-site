import Link from '@/components/turn-link'
import { Faq, Process } from '@/components/faq'
import { ContactSplit } from '@/components/contact-split'
import { LoopToTop } from '@/components/loop-to-top'
import { PageShell } from '@/components/page-shell'
import { ServiceTicker } from '@/components/service-ticker'
import { SiteWall } from '@/components/site-wall'
import { getT } from '@/lib/i18n/server'
import { ADVANCED_MANAGEMENT_PRICE, commercialTerms, managementTerms, process } from '@/lib/services'

/** The clickable list beside the wall: each one opens the page that covers it. */
const TAGS = [
  { label: 'Small-business websites', href: '/services/pro' },
  { label: 'Website redesigns', href: '/work' },
  { label: 'Landing pages', href: '/services/pro' },
  { label: 'Online booking', href: '/services/ultimate' },
  { label: 'Local SEO', href: '/services/ultimate' },
  { label: 'Online shops', href: '/demos/florist' },
  { label: 'Monthly website care', href: '/services/management' },
  { label: 'Custom web apps', href: '/services/custom' },
  { label: 'Website check', href: '/tools' },
]

const SERVICES = [
  {
    n: '01',
    href: '/services/pro',
    kicker: 'Pro · £249',
    title: 'A professional small-business site',
    body: 'Up to five pages designed for mobile and desktop, a contact form, basic SEO and bookings for one calendar.',
  },
  {
    n: '02',
    href: '/services/ultimate',
    kicker: 'Ultimate · £349',
    title: 'Enhanced pages, local search, a whole team booked in',
    body: 'Up to eight pages, local SEO set up properly, and bookings across several staff calendars with reminders and payments.',
  },
  {
    n: '03',
    href: '/services/custom',
    kicker: 'Custom · from £249',
    title: 'Work that does not fit a package',
    body: 'Web applications, integrations and specific requirements, scoped and priced in writing before anything starts.',
  },
  {
    n: '04',
    href: '/services/management',
    kicker: `Management · from £${ADVANCED_MANAGEMENT_PRICE}/month`,
    title: 'Website maintenance also available',
    body: 'Hosting, security, monitoring and a set amount of update time each month. Optional, and the first month is free.',
  },
]

const FAQS = [
  {
    q: 'What does a website cost?',
    a: `Pro is £249 and Ultimate is £349. Those are the prices, not starting points. Custom work starts from £249 and is quoted in writing before anything begins. Your first website is built with no deposit up front: if you like it you buy it, and if you do not you owe nothing. After that, a 50% deposit starts each new website or system and the rest is due once you have approved it, before it goes live.`,
  },
  {
    q: 'How long does it take?',
    a: 'Up to 24 hours to process your request, then an estimated 72 hours to build. Larger requests, custom builds and systems take longer, and I tell you the date before I start. These are estimates, not guarantees: slow content or feedback moves the date.',
  },
  {
    q: 'Do I own the website?',
    a: 'Yes. The domain stays in your name and the code lives in a repository you own. If you ever want another developer to take over, you hand them the repository and they can start.',
  },
  {
    q: 'Do I have to take a monthly plan?',
    a: `No. Management is optional and is never a condition of having a site built. If you want it, plans start from £${ADVANCED_MANAGEMENT_PRICE} a month and the first month is free. It does not turn into a paid plan unless you decide to carry on.`,
  },
  {
    q: 'What do I need to provide?',
    a: 'Your business details, any logo or branding you already have, photos you want used, accurate service and price information, and how customers should contact you. Copywriting, photography and logo design are not part of the fixed packages.',
  },
  {
    q: 'Who will I be dealing with?',
    a: 'Me, the person who designs and builds the site. There is no account manager passing messages along.',
  },
]

export default async function Home() {
  const { t, lang } = await getT()
  return (
    <PageShell after={<LoopToTop />}>
      <section className="hero wrap">
        <SiteWall />
        <ServiceTicker items={TAGS.map((x) => ({ ...x, label: t(x.label) }))} />
        <div className="hero-text">
          <p className="hero-line">{t('An independent web studio building fast, honest websites for UK small businesses.')}</p>
          <h1 className="hero-h">
            {t('Websites that get you found.')}
            <span>{t('Priced before we start.')}</span>
          </h1>
          <a className="scroll-cue" href="#contact">
            {t('Scroll down')}
          </a>
        </div>
      </section>

      <ContactSplit />

      <section id="about" className="band wrap">
        <p className="eyebrow">{t('Design, build, bookings and care. One person, start to finish.')}</p>
        <h2 className="section-h">
          {t('What I build.')}
          <span>{t('And look after.')}</span>
        </h2>
        <div className="svc-list">
          {SERVICES.map((s) => (
            <article key={s.n} className="svc">
              <span className="svc-n">{s.n}</span>
              <div>
                <p className="label">{t(s.kicker)}</p>
                <h3>{t(s.title)}</h3>
                <p>{t(s.body)}</p>
              </div>
              <Link className="svc-go" href={s.href}>
                {t('Explore in detail')} <span aria-hidden="true">→</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="band wrap">
        <h2 className="section-h">
          {t('From first message')}
          <span>{t('to a live site.')}</span>
        </h2>
        <p className="section-sub">{t('How it works')}</p>
        <Process steps={process.map((x) => ({ ...x, title: t(x.title), body: t(x.body) }))} />
      </section>

      <section className="band wrap faq-band">
        <div>
          <p className="eyebrow">{t('FAQs')}</p>
          <h2 className="section-h">
            {t('Straight answers.')}
            <span>{t('No small print surprises.')}</span>
          </h2>
        </div>
        <Faq items={FAQS.map((x) => ({ q: t(x.q), a: t(x.a) }))} />
      </section>

      <section id="terms" className="band wrap terms-band" aria-labelledby="terms-h">
        <p className="eyebrow">{t('The small print, in plain English')}</p>
        <h2 id="terms-h" className="section-h">
          {t('Terms.')}
          <span>{t('Written down before we start.')}</span>
        </h2>
        <div className="terms-grid">
          {commercialTerms.map((g) => (
            <div key={g.title}>
              <h3>{t(g.title)}</h3>
              <ul>
                {g.points.map((x) => (
                  <li key={x}>{t(x)}</li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3>{t('Management plans')}</h3>
            <ul>
              {managementTerms.map((x) => (
                <li key={x}>{t(x)}</li>
              ))}
            </ul>
          </div>
        </div>
        {lang !== 'en' && <p className="note" style={{ marginTop: 24 }}>{t('Translations are provided for convenience. If anything differs, the English version applies.')}</p>}
      </section>

    </PageShell>
  )
}
