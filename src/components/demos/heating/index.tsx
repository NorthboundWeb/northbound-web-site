'use client'

import { Familjen_Grotesk } from 'next/font/google'
import { useState } from 'react'
import { A, base, DayPick, Done, Field, FOOT, frame, H1, Intro, need, nextDays, niceDay, openNow, photos, Pick, pseudo, Still, useForm, useNow } from '../_kit'
import { FAULTS, HOURS, SLOTS } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Thornley Heating: the cat on the radiator, the wall behind it carried on up
   the page, and the five things people actually ring about. */

const face = Familjen_Grotesk({ subsets: ['latin'], variable: '--th', preload: false })
const root = `${base} ${s.root} ${face.variable}`
const { Photo, credits } = photos('heating', MAP)
const NAV = [
  ['#prices', 'Prices'],
  ['#book', 'Book a visit'],
  ['#us', 'Who turns up'],
]

function Top({ still, fault, setFault, line }: { still?: boolean; fault?: string; setFault?: (f: string) => void; line?: string }) {
  return (
    <>
      <div className={s.bar}>
        <A still={still} href="#top" className={s.logo}>
          Thornley Heating
        </A>
        <nav aria-label="Thornley Heating">
          {NAV.map(([h, l]) => (
            <A key={h} still={still} href={h}>
              {l}
            </A>
          ))}
        </nav>
        <span className={s.tel}>01632 960362</span>
      </div>
      <div className={s.hero} id={still ? undefined : 'top'}>
        <div className={s.cat}>{still ? <Still slug="heating" /> : <Photo n="cat" eager alt="A white and tabby cat asleep along the top of a warm radiator" />}</div>
        <div className={s.head}>
          <H1 still={still} className={s.h1}>
            Cold house?
          </H1>
          <p>
            Boilers, radiators and hot water in Wakefield. {line}
          </p>
        </div>
      </div>
      <div className={s.ask}>
        <p>What’s happening?</p>
        <ul>
          {FAULTS.map((f) => (
            <li key={f.id}>
              {setFault ? (
                <button type="button" aria-pressed={fault === f.id} data-stop={f.stop} onClick={() => setFault(f.id)}>
                  {f.label}
                </button>
              ) : (
                <span data-stop={f.stop}>{f.label}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

function Book({ now, fault }: { now: Date | null; fault: string }) {
  const f = useForm({ day: '', slot: '', post: '', name: '', tel: '', note: '' }, (v) => ({
    day: v.day ? '' : 'Pick a day.',
    slot: v.slot ? '' : 'Pick a time.',
    post: /^wf\d/i.test(v.post.trim()) ? '' : 'We cover WF postcodes. Try WF1 2AB.',
    name: need.name(v.name),
    tel: need.mobile(v.tel),
  }))
  const { v, set } = f
  const what = FAULTS.find((x) => x.id === fault)
  const slot = SLOTS.find((x) => x.v === v.slot)
  if (what?.stop) {
    return (
      <div className={s.stop}>
        <h3>Not this one</h3>
        <p>If you can smell gas, go outside and ring 0800 111 999. Come back to us once it’s been made safe.</p>
      </div>
    )
  }
  if (f.sent) {
    return (
      <Done title="You’re in the diary" again="Book another visit" onAgain={f.again}>
        <p>
          {niceDay(v.day)}, {slot?.l}. {what ? `${what.label}. ` : ''}We’ll text {v.tel.trim()} when the van’s on its way, and tell you the price before anyone picks up a spanner.
        </p>
      </Done>
    )
  }
  const sat = v.day !== '' && new Date(`${v.day}T12:00`).getDay() === 6
  return (
    <form {...f.form} className={s.form}>
      <DayPick days={nextDays(now, 7, HOURS)} value={v.day} onPick={(day) => set({ day, slot: '' })} err={f.err('day')} />
      <Pick legend="When should we come?" name="slot" value={v.slot} onPick={(slot) => set({ slot })} err={f.err('slot')} options={SLOTS.map((x) => ({ ...x, off: (sat && Number(x.v) > 10) || (v.day !== '' && pseudo(v.day + x.v) < 0.28) }))} />
      <div className={s.two}>
        <Field label="Your name" err={f.err('name')}>
          <input {...f.bind('name')} autoComplete="name" />
        </Field>
        <Field label="Mobile" err={f.err('tel')}>
          <input {...f.bind('tel')} type="tel" autoComplete="tel" />
        </Field>
      </div>
      <Field label="Postcode" err={f.err('post')}>
        <input {...f.bind('post')} autoComplete="postal-code" className={s.post} />
      </Field>
      <Field label="Anything we should know?" hint="The make of the boiler helps, and where we can park.">
        <textarea {...f.bind('note')} />
      </Field>
      <button type="submit" className={s.btn}>
        Book the visit
      </button>
    </form>
  )
}

export function Site() {
  const now = useNow()
  const [fault, setFault] = useState('')
  const f = FAULTS.find((x) => x.id === fault)
  const o = openNow(now, HOURS)
  return (
    <div className={root}>
      <Intro slug="heating" name="Thornley Heating" className={s.intro}>
        <span className={s.fins} />
        <span className={s.introName}>Thornley Heating</span>
      </Intro>
      <div className={frame}>
        <Top fault={fault} setFault={setFault} line={o.text ? `${o.text}.` : ''} />

        <div className={s.advice} aria-live="polite" data-stop={f?.stop}>
          {f ? (
            <>
              <h2>{f.title}</h2>
              <ol>
                {f.now.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
              <div>
                {f.price && <p className={s.big}>{f.price}</p>}
                <p>{f.soon}</p>
                {!f.stop && <a href="#book">Pick a day</a>}
              </div>
            </>
          ) : (
            <p className={s.hint}>Tap the one that sounds like yours. We’ll tell you what to do in the next five minutes, and what it costs.</p>
          )}
        </div>

        <section className={s.prices} id="prices">
          <div className={s.priceText}>
            <h2>What it costs</h2>
            <dl>
              <dt>Boiler service</dt>
              <dd>£70</dd>
              <dt>Boiler repair</dt>
              <dd>from £85</dd>
              <dt>Landlord gas safety check</dt>
              <dd>£65</dd>
              <dt>Radiator moved or swapped</dt>
              <dd>from £120</dd>
              <dt>Power flush</dt>
              <dd>from £340</dd>
              <dt>New boiler, fitted</dt>
              <dd>from £1,900</dd>
            </dl>
            <p>VAT’s included. If a part costs more than we said, we ring you before we order it. No call-out charge if we can’t help.</p>
          </div>
          <Photo n="iron" alt="An old cast-iron radiator under a window in a tiled room" className={s.iron} />
          <Photo n="flame" alt="Blue gas flames on a hob ring" className={s.flame} />
        </section>

        <section className={s.book} id="book">
          <div>
            <h2>Book a visit</h2>
            <p>You get a two-hour window, and a text when the van sets off.</p>
            <Photo n="chair" alt="A ginger cat stretched out on a chair in front of a radiator" />
          </div>
          <Book key={fault === 'gas' ? 'gas' : 'ok'} now={now} fault={fault} />
        </section>

        <section className={s.us} id="us">
          <Photo n="pipes" alt="A plant room wall of copper pipes, valves and gauges" />
          <Photo n="tank" alt="An engineer tightening a pipe on top of a hot water tank" />
          <div>
            <h2>Who turns up</h2>
            <p>Two engineers and an apprentice, in a grey van. We take our boots off, we put dust sheets down, and we take the old boiler away with us.</p>
            <p>We cover Wakefield, Ossett, Horbury and Normanton. Monday to Friday 8am to 6pm, Saturday until 1pm.</p>
          </div>
        </section>

        <footer className={s.foot}>
          <p className={s.footName}>Thornley Heating</p>
          <p>Unit 3, Calder Yard, Wakefield. 01632 960362</p>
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
        <Top still line="Open until 6pm." />
      </div>
    </div>
  )
}
