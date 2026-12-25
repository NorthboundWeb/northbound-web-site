'use client'

import { Alfa_Slab_One, Barlow } from 'next/font/google'
import { useState } from 'react'
import { A, base, DayPick, Done, Field, FOOT, frame, H1, Intro, need, nextDays, niceDay, openNow, photos, Pick, pseudo, Still, useForm, useNow } from '../_kit'
import { CHAIRS, HOURS, PRICES, SLOTS, type Wait, waits } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Fade & Fellow: the name painted across the shop front, the three chairs in
   the photo, and each chair's wait written underneath it. */

const slab = Alfa_Slab_One({ weight: '400', subsets: ['latin'], variable: '--ff-slab', preload: false })
const body = Barlow({ weight: ['500', '700'], subsets: ['latin'], variable: '--ff-body', preload: false })
const root = `${base} ${s.root} ${slab.variable} ${body.variable}`
const { Photo, credits } = photos('barber', MAP)

const NAV = [
  ['#prices', 'Prices'],
  ['#book', 'Book a chair'],
  ['#shop', 'The barbers'],
  ['#find', 'Find us'],
]
const long = (w: Wait) => (w.mins === 0 ? 'Free now' : `${w.mins} min`)

function Join({ i, wait, close }: { i: number; wait: Wait; close: () => void }) {
  const c = CHAIRS[i]
  const f = useForm({ name: '', tel: '' }, (v) => ({ name: need.name(v.name), tel: need.mobile(v.tel) }))
  if (f.sent) {
    return (
      <Done title={`You’re down for ${c.name}`} again="Close" onAgain={close}>
        <p>{wait.mins === 0 ? `Come straight in, ${f.v.name.trim()}. The chair’s free.` : `${f.v.name.trim()}, that’s about ${wait.mins} minutes. We’ll text ${f.v.tel.trim()} five minutes before.`}</p>
      </Done>
    )
  }
  return (
    <form {...f.form} className={s.joinForm}>
      <p>
        Waiting for <b>{c.name}</b>: {wait.mins === 0 ? 'free now' : `about ${wait.mins} minutes`}
      </p>
      <Field label="Your name" err={f.err('name')}>
        <input {...f.bind('name')} autoComplete="given-name" autoFocus />
      </Field>
      <Field label="Mobile" err={f.err('tel')}>
        <input {...f.bind('tel')} type="tel" autoComplete="tel" />
      </Field>
      <button type="submit" className={s.btn}>
        Join the queue
      </button>
      <button type="button" className={s.quiet} onClick={close}>
        Not now
      </button>
    </form>
  )
}

function Book({ now }: { now: Date | null }) {
  const f = useForm({ what: 'fade', who: 'dev', day: '', time: '', name: '', tel: '' }, (v) => ({
    day: v.day ? '' : 'Pick a day.',
    time: v.time ? '' : 'Pick a time.',
    name: need.name(v.name),
    tel: need.mobile(v.tel),
  }))
  const { v, set } = f
  const job = PRICES.find((p) => p.id === v.what) ?? PRICES[0]
  const who = CHAIRS.find((c) => c.id === v.who) ?? CHAIRS[0]
  if (f.sent) {
    return (
      <Done title="Your chair’s booked" again="Book another" onAgain={f.again}>
        <p>
          {job.name} with {who.name}, {niceDay(v.day)} at {v.time}. That’s £{job.price}, paid in the shop. We’ll text {v.tel.trim()} the day before.
        </p>
      </Done>
    )
  }
  return (
    <form {...f.form} className={s.form}>
      <Field label="What are you after?">
        <select {...f.bind('what')}>
          {PRICES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}, £{p.price}
            </option>
          ))}
        </select>
      </Field>
      <Pick legend="Whose chair?" name="who" value={v.who} onPick={(who) => set({ who, time: '' })} options={CHAIRS.map((c) => ({ v: c.id, l: c.name }))} />
      <DayPick days={nextDays(now, 7, HOURS)} value={v.day} onPick={(day) => set({ day, time: '' })} err={f.err('day')} />
      {v.day && (
        <Pick
          legend={`Times with ${who.name}`}
          name="time"
          value={v.time}
          onPick={(time) => set({ time })}
          err={f.err('time')}
          options={SLOTS.map((t) => ({ v: t, l: t, off: pseudo(v.day + v.who + t) < 0.4 }))}
        />
      )}
      <div className={s.two}>
        <Field label="Your name" err={f.err('name')}>
          <input {...f.bind('name')} autoComplete="name" />
        </Field>
        <Field label="Mobile" err={f.err('tel')}>
          <input {...f.bind('tel')} type="tel" autoComplete="tel" />
        </Field>
      </div>
      <button type="submit" className={s.btn}>
        Book the chair, £{job.price} on the day
      </button>
    </form>
  )
}

function Top({ still, now, joining, onJoin }: { still?: boolean; now?: Date | null; joining?: number | null; onJoin?: (i: number | null) => void }) {
  const live = now ? openNow(now, HOURS) : null
  // Out of hours the board shows a normal afternoon, and says so.
  const board = now && live?.open ? waits(now) : [{ mins: 12, queue: 0 }, { mins: 0, queue: 0 }, { mins: 25, queue: 1 }]
  return (
    <>
      <div className={s.bar}>
        <span className={s.where}>14 Division Street, Sheffield</span>
        <nav aria-label="Fade & Fellow">
          {NAV.map(([h, l]) => (
            <A key={h} still={still} href={h}>
              {l}
            </A>
          ))}
        </nav>
      </div>
      <div className={s.hero} id={still ? undefined : 'top'}>
        <H1 still={still} className={s.sign}>
          Fade &amp; Fellow
        </H1>
        <div className={s.front}>{still ? <Still slug="barber" /> : <Photo n="shop" eager alt="Three black leather barber chairs in a brick shop, a lamp over each mirror" />}</div>
        <ul className={s.board}>
          {CHAIRS.map((c, i) => (
            <li key={c.id}>
              <span className={s.chair}>{c.chair}</span>
              <b className={s.who}>{c.name}</b>
              <strong data-free={board[i].mins === 0 || undefined}>{long(board[i])}</strong>
              <span className={s.does}>{c.does}</span>
              {onJoin && (
                <button type="button" className={s.join} aria-expanded={joining === i} onClick={() => onJoin(joining === i ? null : i)}>
                  Join {c.name}’s queue
                </button>
              )}
            </li>
          ))}
        </ul>
        {joining != null && onJoin && (
          <div className={s.joinBox}>
            <Join key={joining} i={joining} wait={board[joining]} close={() => onJoin(null)} />
          </div>
        )}
        <p className={s.status}>
          {still || live?.open ? 'Walk in any time. The wait is live and counts down through the day.' : live ? `${live.text}. The board shows a normal afternoon.` : ' '}
        </p>
      </div>
    </>
  )
}

export function Site() {
  const now = useNow(20_000)
  const [joining, setJoining] = useState<number | null>(null)
  return (
    <div className={root}>
      <Intro slug="barber" name="Fade & Fellow" className={s.intro}>
        <Photo n="pole" alt="" eager className={s.introPole} />
        <span className={s.introSign}>
          <b>Fade</b>
          <b>&amp; Fellow</b>
        </span>
      </Intro>
      <div className={frame}>
        <Top now={now} joining={joining} onJoin={setJoining} />

        <section className={s.prices} id="prices">
          <Photo n="cut" alt="A barber combing and cutting the top of a fresh fade" />
          <div>
            <h2>Prices</h2>
            <ul>
              {PRICES.map((p) => (
                <li key={p.id}>
                  <b>{p.name}</b>
                  <span>{p.note}</span>
                  <strong>£{p.price}</strong>
                </li>
              ))}
            </ul>
            <p>Card or cash. If your fade needs tidying inside a week, come back and we’ll sort it for nothing.</p>
          </div>
        </section>

        <section className={s.book} id="book">
          <div className={s.bookHead}>
            <h2>Book a chair</h2>
            <p>Every chair keeps a few walk-in spaces, so you don’t have to book. Saturdays fill up by Thursday.</p>
            <Photo n="chair" alt="A black barber chair on a black and white chequered floor" />
          </div>
          <Book now={now} />
        </section>

        <section className={s.shop} id="shop">
          <h2>Three barbers, three chairs</h2>
          <div className={s.shots}>
            <figure>
              <Photo n="clippers" alt="A tattooed barber taking clippers up the back of a neck" />
              <figcaption>
                <b>Dev</b> does the fades. He’ll tell you if your parting wants moving.
              </figcaption>
            </figure>
            <figure>
              <Photo n="tools" alt="Clippers, guards and scissors laid out on a wooden bench" />
              <figcaption>
                <b>Marcus</b> cuts with scissors. Textured crops, curtains, anything longer than a guard.
              </figcaption>
            </figure>
            <figure>
              <Photo n="brush" alt="A shaving brush on the counter next to a barber’s pole" />
              <figcaption>
                <b>Tom</b> shapes beards and shaves with a straight razor and hot towels.
              </figcaption>
            </figure>
          </div>
        </section>

        <section className={s.find} id="find">
          <Photo n="pole" alt="A red, white and blue barber’s pole on the wall outside" />
          <div>
            <h2>Look for the pole</h2>
            <p className={s.addr}>14 Division Street, Sheffield</p>
            <dl>
              <dt>Monday to Friday</dt>
              <dd>9am to 7pm</dd>
              <dt>Saturday</dt>
              <dd>8.30am to 5pm</dd>
              <dt>Sunday</dt>
              <dd>Closed</dd>
              <dt>Phone</dt>
              <dd>01632 960118</dd>
            </dl>
            <p>Last walk-in is half an hour before we close. There’s a step at the door, so knock if you need a hand with a pram or a chair.</p>
          </div>
        </section>

        <footer className={s.foot}>
          <p className={s.footSign}>Fade &amp; Fellow</p>
          <p>14 Division Street, Sheffield. Monday to Saturday.</p>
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
