'use client'

import { Anton, Karla } from 'next/font/google'
import { useState } from 'react'
import { A, base, DAYS, Done, Field, FOOT, frame, H1, Intro, need, nextDays, niceDay, photos, Still, useForm, useNow } from '../_kit'
import { best, classes, KINDS, MAX, OPEN, type Slot } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Ironfield: a chalked fist and a red kettlebell coming out of the dark, with
   the name lying under it like weight on the floor. */

const big = Anton({ weight: '400', subsets: ['latin'], variable: '--if-big', preload: false })
const body = Karla({ subsets: ['latin'], variable: '--if-body', preload: false })
const root = `${base} ${s.root} ${big.variable} ${body.variable}`
const { Photo, credits } = photos('personal-trainer', MAP)
const NAV = [
  ['#week', 'This week'],
  ['#cost', 'What it costs'],
  ['#first', 'Your first class'],
]

function Top({ still }: { still?: boolean }) {
  return (
    <div className={s.hero} id={still ? undefined : 'top'}>
      <div className={s.bell}>{still ? <Still slug="personal-trainer" /> : <Photo n="chalk" eager alt="A chalked hand gripping a worn red kettlebell against black" />}</div>
      <nav aria-label="Ironfield PT">
        {NAV.map(([h, l]) => (
          <A key={h} still={still} href={h}>
            {l}
          </A>
        ))}
      </nav>
      <div className={s.lead}>
        <p>Six people, one coach, real weights. In a railway arch in Bristol.</p>
        <A still={still} href="#week" className={s.cta}>
          Try a class for £10
        </A>
      </div>
      <H1 still={still} className={s.h1}>
        Ironfield
      </H1>
    </div>
  )
}

function Book({ slot, close, done }: { slot: Slot; close: () => void; done: () => void }) {
  const f = useForm({ name: '', tel: '' }, (v) => ({ name: need.name(v.name), tel: need.mobile(v.tel) }))
  const k = KINDS[slot.kind]
  if (f.sent) {
    return (
      <Done
        title="That’s your space"
        again="Back to the timetable"
        onAgain={() => {
          done()
          close()
        }}
      >
        <p>
          {k.name}, {niceDay(slot.day)} at {slot.time}. Come ten minutes early, {f.v.name.trim()}. We’ll text {f.v.tel.trim()} the door code.
        </p>
      </Done>
    )
  }
  return (
    <form {...f.form} className={s.form}>
      <p>
        <b>{k.name}</b> {niceDay(slot.day)}, {slot.time}. {slot.left} {slot.left === 1 ? 'space' : 'spaces'} left.
      </p>
      <Field label="Name" err={f.err('name')}>
        <input {...f.bind('name')} autoComplete="name" autoFocus />
      </Field>
      <Field label="Mobile" err={f.err('tel')}>
        <input {...f.bind('tel')} type="tel" autoComplete="tel" />
      </Field>
      <button type="submit" className={s.cta}>
        Take the space
      </button>
      <button type="button" className={s.quiet} onClick={close}>
        Not this one
      </button>
    </form>
  )
}

export function Site() {
  const now = useNow()
  const days = nextDays(now, 6, OPEN)
  const [pick, setPick] = useState<Slot | null>(null)
  const [mine, setMine] = useState<string[]>([])
  const [week, setWeek] = useState(2)
  const b = best(week)

  return (
    <div className={root}>
      <Intro slug="personal-trainer" name="Ironfield PT" className={s.intro} ms={2300}>
        <Photo n="dumbbell" alt="" eager />
        <span className={s.introName}>Ironfield</span>
      </Intro>
      <div className={frame}>
        <Top />

        <section className={s.week} id="week">
          <div className={s.weekHead}>
            <h2>This week</h2>
            <p>Tap a class to take a space. Six is the most we’ll have in.</p>
          </div>
          <div className={s.table}>
            {days.map((d) => (
              <div key={d}>
                <h3>
                  {DAYS[new Date(`${d}T12:00`).getDay()].slice(0, 3)} {Number(d.slice(8))}
                </h3>
                {classes(d).map((c) => {
                  const got = mine.includes(c.id)
                  const left = c.left - (got ? 1 : 0)
                  return (
                    <button key={c.id} type="button" disabled={c.left === 0} aria-pressed={got || pick?.id === c.id} data-got={got || undefined} onClick={() => (got ? setMine(mine.filter((x) => x !== c.id)) : setPick(c))}>
                      <span>{c.time}</span>
                      <b>{KINDS[c.kind].name}</b>
                      <i aria-hidden="true">
                        {Array.from({ length: MAX }, (_, i) => (
                          <u key={i} data-full={i < MAX - left || undefined} />
                        ))}
                      </i>
                      <small>{got ? 'You’re in. Tap to cancel' : c.left === 0 ? 'Full' : `${left} left`}</small>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
          {pick && (
            <div className={s.slip}>
              <Book key={pick.id} slot={pick} close={() => setPick(null)} done={() => setMine([...mine, pick.id])} />
            </div>
          )}
          <dl className={s.kinds}>
            {Object.values(KINDS).map((k) => (
              <div key={k.name}>
                <dt>{k.name}</dt>
                <dd>
                  {k.what}. {k.mins} minutes.
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={s.cost} id="cost">
          <div>
            <h2>How often will you really come?</h2>
            <label htmlFor="if-week" className={s.often}>
              {week === 1 ? 'Once a week' : week === 2 ? 'Twice a week' : `${week} times a week`}
            </label>
            <input id="if-week" type="range" min={1} max={6} value={week} onChange={(e) => setWeek(Number(e.target.value))} />
            <div className={s.ticks} aria-hidden="true">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
          </div>
          <div className={s.plan} aria-live="polite">
            <p>{b.plan}</p>
            <strong>{b.cost}</strong> <span>{b.per}</span>
            <p>{b.why}</p>
          </div>
          <p className={s.one}>One-to-one is £40 for 45 minutes, any morning after ten.</p>
        </section>

        <section className={s.first} id="first">
          <Photo n="press" alt="A woman pressing a loaded barbell overhead in front of a black brick wall" className={s.p1} />
          <div className={s.t1}>
            <h2>Your first class</h2>
            <p>Bring trainers and a bottle of water. You’ll lift something in the first ten minutes, and it won’t be heavy. Nobody films, nobody shouts, and you can stop whenever you want.</p>
          </div>
          <Photo n="deadlift" alt="Someone in red trainers setting up behind a loaded bar" className={s.p2} />
          <Photo n="plate" alt="A bar and a plate resting on a gym floor" className={s.p3} />
        </section>

        <section className={s.find}>
          <Photo n="bells" alt="Rows of kettlebells on a rack floor, in black and white" />
          <div>
            <h2>Arch 11</h2>
            <p>Lower Station Road, Bristol. Bikes come inside. Open from 6am in the week and 8am on Saturday. 01632 960228</p>
            <p>Tell us about injuries before you start. If you’re under a doctor, check with them first.</p>
          </div>
        </section>

        <footer className={s.foot}>
          <p>Ironfield PT, Arch 11, Lower Station Road, Bristol.</p>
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
