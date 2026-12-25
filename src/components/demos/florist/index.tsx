'use client'

import { Marcellus, Mulish } from 'next/font/google'
import { useState } from 'react'
import { A, base, DayPick, Done, Field, FOOT, frame, H1, Intro, iso, need, nextDays, niceDay, openNow, photos, Pick, Still, useForm, useNow } from '../_kit'
import { CUTOFF, DELIVERY, FILTERS, type FlowerId, FLOWERS, HOURS } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Wild Stem: a painted shop fascia over the real window, buckets out on the
   pavement, and a card you can see being written. */

const sign = Marcellus({ weight: '400', subsets: ['latin'], variable: '--ws-sign', preload: false })
const body = Mulish({ subsets: ['latin'], variable: '--ws-body', preload: false })
const root = `${base} ${s.root} ${sign.variable} ${body.variable}`
const { Photo, credits } = photos('florist', MAP)

const NAV = [
  ['#flowers', 'Flowers'],
  ['#weddings', 'Weddings'],
  ['#find', 'The shop'],
]
type Basket = Partial<Record<FlowerId, number>>

/** Can it still go out today, and how long is left to say so. */
function cut(now: Date | null) {
  if (!now) return { today: false, line: '' }
  const left = CUTOFF * 60 - now.getHours() * 60 - now.getMinutes()
  const open = !!HOURS[now.getDay()]
  if (!open || left <= 0) return { today: false, line: `Next delivery ${niceDay(nextDays(now, 1, HOURS)[0])}` }
  const h = Math.floor(left / 60)
  return { today: true, line: `${h ? `${h} hr ` : ''}${left % 60} min left to order for today` }
}

function Top({ still, now, count = 0 }: { still?: boolean; now?: Date | null; count?: number }) {
  return (
    <>
      <div className={s.fascia} id={still ? undefined : 'top'}>
        <span className={s.side}>Florist</span>
        <H1 still={still} className={s.sign}>
          Wild Stem
        </H1>
        <span className={s.side}>Bath</span>
      </div>
      <div className={s.window}>{still ? <Still slug="florist" /> : <Photo n="front" eager alt="Buckets of roses, peonies and anemones stacked up outside the shop window" />}</div>
      <div className={s.sill}>
        <nav aria-label="Wild Stem">
          {NAV.map(([h, l]) => (
            <A key={h} still={still} href={h}>
              {l}
            </A>
          ))}
          <A still={still} href="#order" className={s.basket}>
            Your order{count > 0 && ` (${count})`}
          </A>
        </nav>
        <p className={s.left}>{still ? 'Order by 1pm for today' : cut(now ?? null).line}</p>
      </div>
    </>
  )
}

function Order({ basket, setBasket, now }: { basket: Basket; setBasket: (b: Basket) => void; now: Date | null }) {
  const f = useForm({ day: '', to: '', post: '', msg: '', name: '', tel: '' }, (v) => ({
    day: v.day ? '' : 'Pick a day.',
    to: v.to.trim() ? '' : 'Who are they for?',
    post: /^ba\d/i.test(v.post.trim()) ? '' : 'We deliver to BA postcodes. Try BA1 2AB.',
    name: need.name(v.name),
    tel: need.mobile(v.tel),
  }))
  const { v, set } = f
  const lines = FLOWERS.filter((x) => basket[x.id])
  const total = lines.reduce((n, x) => n + x.price * (basket[x.id] ?? 0), 0) + DELIVERY
  const days = now ? [...(cut(now).today ? [iso(now)] : []), ...nextDays(now, 6, HOURS)] : []

  if (f.sent) {
    return (
      <Done
        title="We’ve got your order"
        again="Send some more"
        onAgain={() => {
          setBasket({})
          f.again()
        }}
      >
        <p>
          {lines.map((x) => `${basket[x.id]} × ${x.name}`).join(', ')}, for {v.to.trim()} on {niceDay(v.day)}. £{total} with delivery. We’ll text {v.tel.trim()} when they’re on the doorstep.
        </p>
      </Done>
    )
  }
  if (!lines.length) {
    return (
      <p className={s.empty}>
        Nothing in here yet. <a href="#flowers">Pick some flowers</a> and they’ll show up here.
      </p>
    )
  }
  return (
    <form {...f.form} className={s.form}>
      <div>
        <ul className={s.lines}>
          {lines.map((x) => (
            <li key={x.id}>
              <Photo n={x.id} alt="" />
              <span>{x.name}</span>
              <span className={s.qty}>
                <button type="button" aria-label={`One fewer ${x.name}`} onClick={() => setBasket({ ...basket, [x.id]: (basket[x.id] ?? 1) - 1 })}>
                  −
                </button>
                <b aria-live="polite">{basket[x.id]}</b>
                <button type="button" aria-label={`One more ${x.name}`} onClick={() => setBasket({ ...basket, [x.id]: (basket[x.id] ?? 0) + 1 })}>
                  +
                </button>
              </span>
              <b>£{x.price * (basket[x.id] ?? 0)}</b>
            </li>
          ))}
          <li>
            <span className={s.van}>Delivery in Bath</span>
            <b>£{DELIVERY}</b>
          </li>
        </ul>
        <DayPick days={days} value={v.day} onPick={(day) => set({ day })} err={f.err('day')} legend="Which day?" />
        <div className={s.two}>
          <Field label="Who are they for?" err={f.err('to')}>
            <input {...f.bind('to')} autoComplete="off" />
          </Field>
          <Field label="Their postcode" err={f.err('post')}>
            <input {...f.bind('post')} autoComplete="off" placeholder="BA1 2AB" />
          </Field>
          <Field label="Your name" err={f.err('name')}>
            <input {...f.bind('name')} autoComplete="name" />
          </Field>
          <Field label="Your mobile" err={f.err('tel')}>
            <input {...f.bind('tel')} type="tel" autoComplete="tel" />
          </Field>
        </div>
      </div>
      <div className={s.cardSide}>
        <div className={s.card} aria-hidden="true">
          <p>{v.to.trim() ? `${v.to.trim()},` : 'Dear you,'}</p>
          <p>{v.msg.trim() || 'Your words go here. We write every card by hand.'}</p>
          <p>{v.name.trim().split(' ')[0]}</p>
        </div>
        <Field label="What should the card say?" hint={`${160 - v.msg.length} letters left`}>
          <textarea {...f.bind('msg')} maxLength={160} />
        </Field>
        <button type="submit" className={s.btn}>
          Send the flowers, £{total}
        </button>
      </div>
    </form>
  )
}

export function Site() {
  const now = useNow()
  const [show, setShow] = useState('all')
  const [basket, setBasket] = useState<Basket>({})
  const count = Object.values(basket).reduce((a, b) => a + b, 0)
  const list = FLOWERS.filter((x) => show === 'all' || x.kind === show || (show === 'under40' && x.price < 40))
  const o = openNow(now, HOURS)

  return (
    <div className={root}>
      <Intro slug="florist" name="Wild Stem" className={s.intro}>
        <Photo n="papers" alt="" eager />
        <span className={s.shutter} />
        <span className={s.shutter} />
        <span className={s.introSign}>Wild Stem</span>
      </Intro>
      <div className={frame}>
        <Top now={now} count={count} />

        <section className={s.shop} id="flowers">
          <div className={s.shopHead}>
            <h2>In the shop this week</h2>
            <Pick hide legend="Show" name="show" options={FILTERS} value={show} onPick={setShow} />
          </div>
          <ul className={s.grid}>
            {list.map((x) => (
              <li key={x.id}>
                <Photo n={x.id} alt={x.alt} />
                <div className={s.tag}>
                  <h3>{x.name}</h3>
                  <b>£{x.price}</b>
                  <p>{x.note}</p>
                </div>
                <button type="button" onClick={() => setBasket({ ...basket, [x.id]: (basket[x.id] ?? 0) + 1 })}>
                  {basket[x.id] ? `Add another (${basket[x.id]} in your order)` : 'Add to your order'}
                </button>
              </li>
            ))}
          </ul>
          <p className={s.small}>We buy at the market three mornings a week, so a stem or two may change. The colours won’t.</p>
        </section>

        <section className={s.order} id="order">
          <h2>Your order</h2>
          <Order basket={basket} setBasket={setBasket} now={now} />
        </section>

        <section className={s.weddings} id="weddings">
          <Photo n="peony" alt="Pink peonies and garden roses packed into zinc buckets" />
          <div>
            <h2>Weddings</h2>
            <p>We take one wedding a weekend, so nobody’s flowers get rushed. Come in for a coffee, bring a photo of the dress, and we’ll work out what’s in season on the day.</p>
            <dl>
              <dt>Bouquet and buttonholes</dt>
              <dd>from £180</dd>
              <dt>Ceremony and tables</dt>
              <dd>from £450</dd>
              <dt>The whole day, set up for you</dt>
              <dd>from £950</dd>
            </dl>
          </div>
        </section>

        <section className={s.find} id="find">
          <div>
            <h2>The shop</h2>
            <p className={s.addr}>22 Walcot Buildings, Bath</p>
          </div>
          <dl>
            <dt>Monday to Saturday</dt>
            <dd>8am to 5pm</dd>
            <dt>Sunday</dt>
            <dd>Closed</dd>
            <dt>Phone</dt>
            <dd>01632 960274</dd>
          </dl>
          <p>
            {o.text && <b>{o.text}. </b>}
            Best choice is before ten. We sell single stems too, from £2, and we’ll wrap anything you bring us.
          </p>
        </section>

        <footer className={s.foot}>
          <p className={s.sign}>Wild Stem</p>
          <p>22 Walcot Buildings, Bath. Monday to Saturday, 8am to 5pm.</p>
          <p>
            {FOOT} {credits}
          </p>
        </footer>
      </div>
    </div>
  )
}

/** Static first screen for the home-page wall: 1280 × 800, no hooks. */
export function Shot() {
  return (
    <div className={`${root} ${s.shot}`} aria-hidden="true">
      <div className={frame}>
        <Top still />
      </div>
    </div>
  )
}
