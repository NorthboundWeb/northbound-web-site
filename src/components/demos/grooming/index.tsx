'use client'

import { Caprasimo, Nunito_Sans } from 'next/font/google'
import { useState } from 'react'
import { A, base, DAYS, Done, Field, FOOT, frame, H1, Intro, need, nextDays, niceDay, photos, Pick, Still, useForm, useNow } from '../_kit'
import { busy, COATS, DOGS, GROOMERS, HOURS, JOBS, price, TIMES } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Bramble & Bone: four dogs in a row across the whole screen. Tap the one
   that looks like yours and the price follows it down the page. */

const round = Caprasimo({ weight: '400', subsets: ['latin'], variable: '--bb-round', preload: false })
const body = Nunito_Sans({ subsets: ['latin'], variable: '--bb-body', preload: false })
const root = `${base} ${s.root} ${round.variable} ${body.variable}`
const { Photo, credits } = photos('grooming', MAP)
const NAV = [
  ['#price', 'Prices'],
  ['#book', 'Book'],
  ['#how', 'What happens'],
  ['#find', 'Find us'],
]

function Top({ still, dog, setDog }: { still?: boolean; dog?: string; setDog?: (d: string) => void }) {
  return (
    <>
      <div className={s.bar}>
        <H1 still={still} className={s.logo}>
          Bramble &amp; Bone
        </H1>
        <nav aria-label="Bramble & Bone">
          {NAV.map(([h, l]) => (
            <A key={h} still={still} href={h}>
              {l}
            </A>
          ))}
        </nav>
      </div>
      {setDog ? (
        <fieldset className={s.dogs} id="top">
          <legend className={s.ask}>Which one’s yours?</legend>
          {DOGS.map((d) => (
            <label key={d.id} className={s.dog}>
              <input type="radio" name="dog" value={d.id} checked={dog === d.id} onChange={() => setDog(d.id)} />
              <Photo n={d.photo} eager alt={d.alt} />
              <span>
                <b>{d.size}</b>
                {d.upto}
                <strong>£{d.price}</strong>
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <div className={s.dogs}>
          <p className={s.ask}>Which one’s yours?</p>
          <Still slug="grooming" className={s.row} />
          {DOGS.map((d) => (
            <div key={d.id} className={s.dog}>
              <span>
                <b>{d.size}</b>
                {d.upto}
                <strong>£{d.price}</strong>
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export function Site() {
  const now = useNow()
  const [dog, setDog] = useState('')
  const [job, setJob] = useState('full')
  const [coat, setCoat] = useState('short')
  const [slot, setSlot] = useState('')
  const [askSlot, setAskSlot] = useState(false)
  const f = useForm({ pet: '', name: '', tel: '' }, (v) => ({ pet: v.pet.trim() ? '' : 'What’s the dog called?', name: need.name(v.name), tel: need.mobile(v.tel) }))
  const d = DOGS.find((x) => x.id === dog) ?? DOGS[2]
  const j = JOBS.find((x) => x.id === job) ?? JOBS[0]
  const cost = price(d.id, job, coat)
  const days = nextDays(now, 5, HOURS)
  const [day, who, time] = slot.split('|')

  return (
    <div className={root}>
      <Intro slug="grooming" name="Bramble & Bone" className={s.intro}>
        <Photo n="towel" alt="" eager />
        <span className={s.introName}>
          Bramble
          <br />
          &amp; Bone
        </span>
      </Intro>
      <div className={frame}>
        <Top dog={dog} setDog={setDog} />

        <section className={s.price} id="price">
          <div className={s.picks}>
            <Pick kind="big" legend="What do they need?" name="job" value={job} onPick={setJob} options={JOBS.map((x) => ({ v: x.id, l: <><b>{x.name}</b> {x.note}</> }))} />
            {job !== 'nails' && <Pick legend="What’s the coat like?" name="coat" value={coat} onPick={setCoat} options={COATS.map((x) => ({ v: x.id, l: x.name }))} />}
          </div>
          <div className={s.sum} aria-live="polite">
            <p>
              {j.name}, {d.size.toLowerCase()} dog
            </p>
            <strong>£{cost}</strong>
            <p>{job === 'nails' ? 'Ten minutes. No need to book, just knock.' : `${d.time}. Pay when you pick them up.`}</p>
            <a href="#book">See who’s free</a>
          </div>
        </section>

        <section className={s.book} id="book">
          <h2>Two groomers, one diary</h2>
          {f.sent ? (
            <Done
              title={`We’ll see ${f.v.pet.trim()} soon`}
              again="Book another dog"
              onAgain={() => {
                setSlot('')
                setAskSlot(false)
                f.again()
              }}
            >
              <p>
                {niceDay(day)} at {time} with {who}. {j.name}, £{cost}. We’ll text {f.v.tel.trim()} when they’re dry and ready to go.
              </p>
            </Done>
          ) : (
            <form
              {...f.form}
              onSubmit={(e) => {
                setAskSlot(true)
                if (slot) f.form.onSubmit(e)
                else {
                  e.preventDefault()
                  e.currentTarget.querySelector<HTMLElement>('input[name="slot"]:enabled')?.focus()
                }
              }}
            >
              <div className={s.diary} role="radiogroup" aria-label="Pick a time">
                {days.map((v) => (
                  <div key={v} className={s.day}>
                    <h3>
                      {DAYS[new Date(`${v}T12:00`).getDay()].slice(0, 3)} {Number(v.slice(8))}
                    </h3>
                    {GROOMERS.map((g) => (
                      <div key={g}>
                        <p>{g}</p>
                        {TIMES.map((t) => {
                          const id = `${v}|${g}|${t}`
                          return (
                            <label key={id}>
                              <input type="radio" name="slot" value={id} disabled={busy(v, g, t)} checked={slot === id} onChange={() => setSlot(id)} aria-label={`${niceDay(v)}, ${t} with ${g}`} />
                              <span>{t}</span>
                            </label>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              {askSlot && !slot && <small data-k="err">Pick a time first. The crossed-out ones have gone.</small>}
              <div className={s.who}>
                <Field label="Dog’s name" err={f.err('pet')}>
                  <input {...f.bind('pet')} autoComplete="off" />
                </Field>
                <Field label="Your name" err={f.err('name')}>
                  <input {...f.bind('name')} autoComplete="name" />
                </Field>
                <Field label="Mobile" err={f.err('tel')}>
                  <input {...f.bind('tel')} type="tel" autoComplete="tel" />
                </Field>
                <button type="submit" className={s.btn}>
                  Book {f.v.pet.trim() || 'them'} in, £{cost}
                </button>
              </div>
            </form>
          )}
        </section>

        <section className={s.how} id="how">
          <figure>
            <Photo n="basin" alt="A cream puppy sitting in a white basin under the tap" />
            <figcaption>
              <h3>In the bath</h3>
              <p>Warm water, no scent, and nobody’s tied up. If they hate it, we stop and ring you.</p>
            </figcaption>
          </figure>
          <figure>
            <Photo n="groom" alt="A small fluffy dog in a purple towel being combed" />
            <figcaption>
              <h3>Dry and trim</h3>
              <p>Towels first, then a quiet dryer. Tell us how short, or bring a photo from last time.</p>
            </figcaption>
          </figure>
          <figure>
            <Photo n="towel" alt="A grey schnauzer wearing a navy towel like a cape" />
            <figcaption>
              <h3>Home time</h3>
              <p>You get a text and a photo. Nervous dogs can have the first slot, when it’s quiet.</p>
            </figcaption>
          </figure>
        </section>

        <section className={s.find} id="find">
          <h2>Down the side of the pet shop</h2>
          <div>
            <p>3 Tewit Yard, Harrogate. Tuesday to Saturday, 8.30am to 5pm.</p>
            <p>You can park outside for ten minutes at each end. 01632 960846</p>
          </div>
        </section>

        <footer className={s.foot}>
          <p>Bramble &amp; Bone, 3 Tewit Yard, Harrogate.</p>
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
