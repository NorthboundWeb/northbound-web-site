'use client'

import { Barlow, Saira_Condensed } from 'next/font/google'
import { useState } from 'react'
import { A, base, DayPick, Done, Field, FOOT, frame, H1, Intro, need, nextDays, niceDay, openNow, photos, Pick, pseudo, Still, useForm, useNow } from '../_kit'
import { type Car, HOURS, JOBS, readReg, REPAIRS, SLOTS } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Northgate Motors: two cars up on the lift and a number plate you can type
   in. Everything else follows from the plate. */

const cond = Saira_Condensed({ weight: ['600', '700'], subsets: ['latin'], variable: '--ng-cond', preload: false })
const body = Barlow({ weight: ['500', '700'], subsets: ['latin'], variable: '--ng-body', preload: false })
const root = `${base} ${s.root} ${cond.variable} ${body.variable}`
const { Photo, credits } = photos('garage', MAP)
const NAV = [
  ['#book', 'Book in'],
  ['#prices', 'Prices'],
  ['#garage', 'The garage'],
  ['#find', 'Find us'],
]

function Reminder({ car }: { car: Car }) {
  const f = useForm({ tel: '' }, (v) => ({ tel: need.mobile(v.tel) }))
  if (f.sent) return <p role="status">Done. We’ll text {f.v.tel.trim()} a month before. (Demo only: nothing has been sent.)</p>
  return (
    <form {...f.form} className={s.remind}>
      <Field label={`Text me a month before ${niceDay(car.due)}`} err={f.err('tel')}>
        <input {...f.bind('tel')} type="tel" autoComplete="tel" placeholder="Your mobile" />
      </Field>
      <button type="submit">Remind me</button>
    </form>
  )
}

function Plate({ now, car, setCar }: { now: Date | null; car: Car | null; setCar: (c: Car | null) => void }) {
  const [reg, setReg] = useState('')
  const [bad, setBad] = useState(false)
  return (
    <>
      <form
        className={s.plateForm}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          const c = readReg(reg, now ?? new Date())
          setCar(c)
          setBad(!c)
        }}
      >
        <label htmlFor="ng-reg">Type in your reg</label>
        <div className={s.plate}>
          <span>UK</span>
          <input id="ng-reg" value={reg} onChange={(e) => setReg(e.target.value.toUpperCase())} placeholder="AB16 CDE" maxLength={9} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={bad} />
        </div>
        <button type="submit" className={s.go}>
          When’s it due?
        </button>
      </form>
      <div aria-live="polite" className={s.found}>
        {bad && <p>That doesn’t look like a UK reg from after 2001. Two letters, two numbers, three letters.</p>}
        {car && (
          <>
            <p className={s.due}>
              MOT due {niceDay(car.due)} {car.due.slice(0, 4)}
            </p>
            <p>
              {car.what}, first registered {car.first}. {car.days < 31 ? `That’s ${car.days} days away, so you can book it now and keep the same date.` : `That’s ${car.days} days away.`}
            </p>
            {car.days < 31 ? <a href="#book">Pick a day</a> : <Reminder key={car.reg} car={car} />}
          </>
        )}
      </div>
    </>
  )
}

function Top({ still, now = null, car = null, setCar }: { still?: boolean; now?: Date | null; car?: Car | null; setCar?: (c: Car | null) => void }) {
  return (
    <div className={s.hero} id={still ? undefined : 'top'}>
      <div className={s.lift}>{still ? <Still slug="garage" /> : <Photo n="lift" eager alt="Two red cars in the garage at night, one up on a blue lift above the other" />}</div>
      <nav aria-label="Northgate Motors">
        {NAV.map(([h, l]) => (
          <A key={h} still={still} href={h}>
            {l}
          </A>
        ))}
      </nav>
      <div className={s.upper}>
        <H1 still={still} className={s.h1}>
          Northgate Motors
        </H1>
        {setCar ? (
          <Plate now={now} car={car} setCar={setCar} />
        ) : (
          <div className={s.plateForm}>
            <span>Type in your reg</span>
            <div className={s.plate}>
              <span>UK</span>
              <b>AB16 CDE</b>
            </div>
            <span className={s.go}>When’s it due?</span>
          </div>
        )}
      </div>
      <ul className={s.lower}>
        {JOBS.slice(0, 3).map((j) => (
          <li key={j.id}>
            <b>{j.name}</b>
            <strong>£{j.price}</strong>
            <span>{j.time}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Book({ now, car }: { now: Date | null; car: Car | null }) {
  const f = useForm({ job: 'mot', day: '', time: '', name: '', tel: '' }, (v) => ({
    day: v.day ? '' : 'Pick a day.',
    time: v.time ? '' : 'Pick a time.',
    name: need.name(v.name),
    tel: need.mobile(v.tel),
  }))
  const { v, set } = f
  const j = JOBS.find((x) => x.id === v.job) ?? JOBS[0]
  const sat = v.day !== '' && new Date(`${v.day}T12:00`).getDay() === 6
  if (f.sent) {
    return (
      <Done title="Booked in" again="Book another car" onAgain={f.again}>
        <p>
          {j.name}
          {car ? ` for ${car.reg}` : ''}, {niceDay(v.day)} at {v.time}. £{j.price}. We’ll text {v.tel.trim()} the day before, and again when it’s ready.
        </p>
      </Done>
    )
  }
  return (
    <form {...f.form} className={s.form}>
      <Pick kind="jobs" legend="What’s it in for?" name="job" value={v.job} onPick={(job) => set({ job })} options={JOBS.map((x) => ({ v: x.id, l: `${x.name} £${x.price}` }))} />
      <DayPick days={nextDays(now, 8, HOURS)} value={v.day} onPick={(day) => set({ day, time: '' })} err={f.err('day')} />
      <Pick legend="Drop it off at" name="time" value={v.time} onPick={(time) => set({ time })} err={f.err('time')} options={SLOTS.map((t, i) => ({ v: t, l: t, off: (sat && i > 3) || (v.day !== '' && pseudo(v.day + t) < 0.35) }))} />
      <div className={s.two}>
        <Field label="Your name" err={f.err('name')}>
          <input {...f.bind('name')} autoComplete="name" />
        </Field>
        <Field label="Mobile" err={f.err('tel')}>
          <input {...f.bind('tel')} type="tel" autoComplete="tel" />
        </Field>
      </div>
      <button type="submit" className={s.btn}>
        Book {car ? car.reg : 'it'} in
      </button>
    </form>
  )
}

export function Site() {
  const now = useNow()
  const [car, setCar] = useState<Car | null>(null)
  const o = openNow(now, HOURS)
  return (
    <div className={root}>
      <Intro slug="garage" name="Northgate Motors" className={s.intro} ms={2500}>
        <Photo n="wall" alt="" eager />
        <span className={s.door}>
          <span>Northgate Motors</span>
        </span>
      </Intro>
      <div className={frame}>
        <Top now={now} car={car} setCar={setCar} />

        <section className={s.book} id="book">
          <div>
            <h2>Book in</h2>
            <p>There’s a kettle and a couple of chairs if you’d rather wait. If it fails, we show you why before we fix anything, and the retest’s free for ten working days.</p>
          </div>
          <Book now={now} car={car} />
        </section>

        <section className={s.prices} id="prices">
          <Photo n="tyre" alt="A mechanic in black gloves lifting a wheel onto a car" />
          <div>
            <h2>The other jobs</h2>
            <dl>
              {REPAIRS.map(([a, b]) => (
                <div key={a}>
                  <dt>{a}</dt>
                  <dd>{b}</dd>
                </div>
              ))}
            </dl>
            <p>Parts, labour and VAT. We send you a photo and a price by text, and you say yes or no.</p>
          </div>
        </section>

        <section className={s.garage} id="garage">
          <Photo n="under" alt="A mechanic standing under a raised car, looking up at the exhaust" className={s.g1} />
          <div className={s.g2}>
            <h2>Come and look underneath</h2>
            <p>If something needs doing, you can walk under the car with us and see it. We keep the old parts in a box until you’ve gone, in case you want them.</p>
          </div>
          <Photo n="kit" alt="A worn socket set open on the bench" className={s.g3} />
          <Photo n="hands" alt="Two mechanics working under the bonnet of a red car" className={s.g4} />
        </section>

        <section className={s.find} id="find">
          <h2>Find us</h2>
          <p>
            Unit 9, Northgate Works, Preston. Turn in by the tile shop and keep left.
            {o.text && <b> {o.text}.</b>}
          </p>
          <dl>
            <dt>Monday to Friday</dt>
            <dd>8am to 5.30pm</dd>
            <dt>Saturday</dt>
            <dd>8am to 12pm</dd>
            <dt>Phone</dt>
            <dd>01632 960739</dd>
          </dl>
        </section>

        <footer className={s.foot}>
          <p>Northgate Motors, Unit 9, Northgate Works, Preston.</p>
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
