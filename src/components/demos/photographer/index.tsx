'use client'

import { EB_Garamond } from 'next/font/google'
import { useState } from 'react'
import { A, base, Done, Field, FOOT, frame, H1, Intro, iso, need, niceDay, photos, Still, useForm, useNow } from '../_kit'
import { booked, DAY, EXTRAS, near, PACKS } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Harbour Light: one photograph the size of the screen with the name in its
   sky, then a wedding from the dress to the dancing with the time under each. */

const face = EB_Garamond({ style: ['normal', 'italic'], subsets: ['latin'], variable: '--hl', preload: false })
const root = `${base} ${s.root} ${face.variable}`
const { Photo, credits } = photos('photographer', MAP)
const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`
const NAV = [
  ['#day', 'One wedding'],
  ['#prices', 'Prices'],
  ['#write', 'Write to me'],
]
const nice = (d: string) => `${niceDay(d)} ${d.slice(0, 4)}`

function Top({ still }: { still?: boolean }) {
  return (
    <div className={s.hero} id={still ? undefined : 'top'}>
      {still ? <Still slug="photographer" /> : <Photo n="sea" eager alt="A couple in wedding clothes wading into the sea, kicking up the water" />}
      <div className={s.sky}>
        <H1 still={still} className={s.name}>
          Harbour Light
        </H1>
        <p>Wedding photographs, Cornwall</p>
        <nav aria-label="Harbour Light">
          {NAV.map(([h, l]) => (
            <A key={h} still={still} href={h}>
              {l}
            </A>
          ))}
        </nav>
      </div>
    </div>
  )
}

function Dates({ today, day, setDay }: { today: string; day: string; setDay: (d: string) => void }) {
  const [text, setText] = useState('')
  const past = day !== '' && day <= today
  const gone = day !== '' && !past && booked(day)
  return (
    <section className={s.dates} id="date">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setDay(text)
        }}
      >
        <label htmlFor="hl-date">When are you getting married?</label>
        <input id="hl-date" type="date" min={today} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit">See if I’m free</button>
      </form>
      <div className={s.answer} aria-live="polite">
        {past && <p>That day’s been. Try one that’s still to come.</p>}
        {day && !past && !gone && (
          <p>
            I’m free on {nice(day)}. <a href="#write">Write to me</a> and I’ll pencil you in for a week.
          </p>
        )}
        {gone && (
          <>
            <p>I’m already at a wedding on {nice(day)}. These are the closest I have:</p>
            <ul>
              {near(day, today).map((d) => (
                <li key={d}>
                  <button
                    type="button"
                    onClick={() => {
                      setText(d)
                      setDay(d)
                    }}
                  >
                    {nice(d)}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}

export function Site() {
  const now = useNow()
  const today = now ? iso(now) : ''
  const [day, setDay] = useState('')
  const [pack, setPack] = useState('half')
  const [extras, setExtras] = useState<string[]>([])
  const f = useForm({ name: '', email: '', where: '', msg: '' }, (v) => ({ name: need.name(v.name), email: need.email(v.email) }))
  const p = PACKS.find((x) => x.id === pack) ?? PACKS[1]
  const added = EXTRAS.filter((x) => extras.includes(x.id))
  const total = p.price + added.reduce((n, x) => n + x.price, 0)
  const free = day !== '' && day > today && !booked(day)

  return (
    <div className={root}>
      <Intro slug="photographer" name="Harbour Light" className={s.intro} ms={3000}>
        <Photo n="sea" alt="" eager />
        <span>Harbour Light</span>
      </Intro>
      <div className={frame}>
        <Top />
        <Dates today={today} day={day} setDay={setDay} />

        <section className={s.about}>
          <p>I photograph weddings on this coast, mostly small ones. I don’t shout, I don’t line people up for an hour, and I bring a towel. You get the day back the way it looked.</p>
        </section>

        <section className={s.day} id="day">
          <h2>One wedding, start to finish</h2>
          <ol>
            {DAY.map((x) => (
              <li key={x.n} data-n={x.n}>
                <Photo n={x.n} alt={x.alt} />
                <p>
                  <time>{x.t}</time> {x.c}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className={s.prices} id="prices">
          <h2>Prices</h2>
          <div className={s.packs} role="radiogroup" aria-label="Choose how long you’d like me for">
            {PACKS.map((x) => (
              <label key={x.id} className={s.pack}>
                <input type="radio" name="pack" value={x.id} checked={pack === x.id} onChange={() => setPack(x.id)} />
                <h3>{x.name}</h3>
                <b>{pounds(x.price)}</b>
                <i>{x.hours}</i>
                <ul>
                  {x.gets.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </label>
            ))}
          </div>
          <fieldset className={s.extras}>
            <legend>Add to it, if you like</legend>
            {EXTRAS.map((x) => (
              <label key={x.id}>
                <input type="checkbox" checked={extras.includes(x.id)} onChange={(e) => setExtras(e.target.checked ? [...extras, x.id] : extras.filter((y) => y !== x.id))} />
                <span>{x.name}</span>
                <b>{pounds(x.price)}</b>
              </label>
            ))}
          </fieldset>
          <p className={s.total} aria-live="polite">
            {p.name}
            {added.map((x) => ` + ${x.name.toLowerCase()}`)} <b>{pounds(total)}</b>
          </p>
          <p className={s.small}>Travel in Cornwall is included. A quarter holds the date, and the rest is due two weeks before.</p>
        </section>

        <section className={s.write} id="write">
          <div className={s.writePic}>
            <Photo n="shore" alt="" />
          </div>
          <div className={s.letter}>
            <h2>Write to me</h2>
            {f.sent ? (
              <Done title="Thank you, that’s with me" again="Write another" onAgain={f.again}>
                <p>
                  {f.v.name.trim()}, I’ll reply to {f.v.email.trim()} within two days
                  {free ? `, and I’ve pencilled in ${nice(day)}` : ''}. {p.name}, {pounds(total)}.
                </p>
              </Done>
            ) : (
              <form {...f.form}>
                <p>
                  {free ? `For ${nice(day)}` : 'Date still to choose'}, {p.name.toLowerCase()} at {pounds(total)}. Change either one above.
                </p>
                <Field label="Your names" err={f.err('name')}>
                  <input {...f.bind('name')} autoComplete="name" />
                </Field>
                <Field label="Email" err={f.err('email')}>
                  <input {...f.bind('email')} type="email" autoComplete="email" />
                </Field>
                <Field label="Where’s the wedding?">
                  <input {...f.bind('where')} placeholder="Not sure yet is fine" />
                </Field>
                <Field label="Tell me about it">
                  <textarea {...f.bind('msg')} />
                </Field>
                <button type="submit" className={s.btn}>
                  Send
                </button>
              </form>
            )}
          </div>
        </section>

        <footer className={s.foot}>
          <p>Harbour Light. Weddings across Cornwall, all year round. Replies Monday to Thursday.</p>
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
