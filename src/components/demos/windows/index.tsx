'use client'

import { Albert_Sans } from 'next/font/google'
import { useState } from 'react'
import type { CSSProperties } from 'react'
import { A, base, Done, Field, FOOT, frame, H1, Intro, iso, need, nextDays, niceDay, photos, Pick, Still, useForm, useNow } from '../_kit'
import { EXTRAS, HOUSES, OFTEN, ROUNDS, total } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Clearwater: a street behind dirty glass, and a squeegee you can pull across
   it. The price is underneath, already worked out. */

const face = Albert_Sans({ subsets: ['latin'], variable: '--cw', preload: false })
const root = `${base} ${s.root} ${face.variable}`
const { Photo, credits } = photos('windows', MAP)
const NAV = [
  ['#price', 'Your price'],
  ['#round', 'Skip a clean'],
  ['#how', 'How it works'],
]

function Top({ still, wipe = 58, setWipe }: { still?: boolean; wipe?: number; setWipe?: (n: number) => void }) {
  return (
    <div className={s.hero} id={still ? undefined : 'top'} style={{ '--wipe': `${wipe}%` } as CSSProperties}>
      {still ? (
        <Still slug="windows" className={s.view} />
      ) : (
        <>
          <Photo n="terrace" eager className={s.view} alt="A row of brick terraces with blue, yellow and red front doors" />
          <span className={s.dirty} aria-hidden="true">
            <Photo n="terrace" eager alt="" className={s.blur} />
            <Photo n="drops" eager alt="" className={s.drops} />
          </span>
        </>
      )}
      <div className={s.top}>
        <H1 still={still} className={s.h1}>
          Clearwater
        </H1>
        <nav aria-label="Clearwater">
          {NAV.map(([h, l]) => (
            <A key={h} still={still} href={h}>
              {l}
            </A>
          ))}
        </nav>
      </div>
      <span className={s.blade} aria-hidden="true" />
      {setWipe && <input className={s.pull} type="range" min={4} max={100} value={wipe} aria-label="Pull the squeegee across the window" onChange={(e) => setWipe(Number(e.target.value))} />}
      <p className={s.say}>Window cleaning in Swindon, from £9.</p>
    </div>
  )
}

function Round() {
  const now = useNow()
  const [skipped, setSkipped] = useState<string[]>([])
  const first = nextDays(now, 1, ROUNDS, 9)[0]
  const dates = first
    ? [0, 28, 56, 84].map((n) => {
        const d = new Date(`${first}T12:00`)
        d.setDate(d.getDate() + n)
        return iso(d)
      })
    : []
  return (
    <ul className={s.dates}>
      {dates.map((d) => {
        const off = skipped.includes(d)
        return (
          <li key={d} data-off={off || undefined}>
            <b>{niceDay(d)}</b>
            <span aria-live="polite">{off ? 'Skipped. Nothing to pay' : 'Front and back, £16'}</span>
            <button type="button" onClick={() => setSkipped(off ? skipped.filter((x) => x !== d) : [...skipped, d])}>
              {off ? 'Put it back' : 'Skip this one'}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function Site() {
  const [wipe, setWipe] = useState(58)
  const [house, setHouse] = useState('terrace')
  const [extras, setExtras] = useState<string[]>([])
  const [often, setOften] = useState('4')
  const f = useForm({ street: '', name: '', tel: '' }, (v) => ({ street: v.street.trim() ? '' : 'Which house is it?', name: need.name(v.name), tel: need.mobile(v.tel) }))
  const cost = total(house, extras, often)
  const h = HOUSES.find((x) => x.id === house) ?? HOUSES[1]
  const o = OFTEN.find((x) => x.id === often) ?? OFTEN[0]

  return (
    <div className={root}>
      <Intro slug="windows" name="Clearwater" className={s.intro} ms={2400}>
        <Photo n="sill" alt="" eager />
        <span className={s.film}>
          <Photo n="drops" alt="" eager />
        </span>
        <span className={s.introName}>Clearwater</span>
      </Intro>
      <div className={frame}>
        <Top wipe={wipe} setWipe={setWipe} />

        <section className={s.price} id="price">
          <div className={s.sum} aria-live="polite">
            <strong>£{cost}</strong>
            <p>
              {h.name}
              {EXTRAS.filter((x) => extras.includes(x.id)).map((x) => `, ${x.name.toLowerCase()}`)}. {o.name}.
            </p>
          </div>
          <div className={s.picks}>
            <Pick kind="house" legend="Where do you live?" name="house" value={house} onPick={setHouse} options={HOUSES.map((x) => ({ v: x.id, l: x.name }))} />
            <Pick legend="How often?" name="often" value={often} onPick={setOften} options={OFTEN.map((x) => ({ v: x.id, l: x.name }))} />
            <fieldset className={s.extras}>
              <legend>Anything else?</legend>
              {EXTRAS.map((x) => (
                <label key={x.id}>
                  <input type="checkbox" checked={extras.includes(x.id)} onChange={(e) => setExtras(e.target.checked ? [...extras, x.id] : extras.filter((y) => y !== x.id))} />
                  {x.name}, £{x.price}
                </label>
              ))}
            </fieldset>
          </div>
          {f.sent ? (
            <Done title="You’re on the round" again="Add another house" onAgain={f.again}>
              <p>
                {f.v.street.trim()}, £{cost}, {o.name.toLowerCase()}. We’ll text {f.v.tel.trim()} the evening before the first one, so you can unlock the gate.
              </p>
            </Done>
          ) : (
            <form {...f.form} className={s.join}>
              <Field label="House and street" err={f.err('street')}>
                <input {...f.bind('street')} autoComplete="street-address" />
              </Field>
              <Field label="Name" err={f.err('name')}>
                <input {...f.bind('name')} autoComplete="name" />
              </Field>
              <Field label="Mobile" err={f.err('tel')}>
                <input {...f.bind('tel')} type="tel" autoComplete="tel" />
              </Field>
              <button type="submit" className={s.btn}>
                Put me on the round
              </button>
            </form>
          )}
        </section>

        <section className={s.round} id="round">
          <Photo n="facade" alt="A brick house with sash windows and a white front door between box hedges" />
          <div>
            <h2>Away that week? Skip it</h2>
            <p>This is what you’d see for a three-bed semi. Tap one, and we drive past.</p>
            <Round />
          </div>
        </section>

        <section className={s.how} id="how">
          <h2>You don’t need to be in</h2>
          <div className={s.steps}>
            <figure>
              <Photo n="street" alt="A long curving street of bay-fronted houses" />
              <figcaption>
                <b>We text the night before.</b> Leave the back gate unlocked and bring the cat in.
              </figcaption>
            </figure>
            <figure>
              <Photo n="sill" alt="A spotless white window with a jug and two flower pots on the sill" />
              <figcaption>
                <b>We clean the lot.</b> Glass, frames and sills, with filtered water, so it dries without marks.
              </figcaption>
            </figure>
            <figure>
              <Photo n="roof" alt="Rain running down the glass roof of a conservatory" />
              <figcaption>
                <b>You pay by text.</b> A card link when we’ve finished. If it rains and you’re not happy, we come back.
              </figcaption>
            </figure>
          </div>
        </section>

        <section className={s.where}>
          <p>
            Old Town and Eastcott on Mondays, Stratton on Tuesdays, Wroughton on Wednesdays, West Swindon on Thursdays and Fridays.
          </p>
        </section>

        <footer className={s.foot}>
          <p className={s.footName}>Clearwater</p>
          <p>Window cleaning in Swindon, Monday to Friday. 01632 960507</p>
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
