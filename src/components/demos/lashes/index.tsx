'use client'

import { Bodoni_Moda, Figtree } from 'next/font/google'
import { useState } from 'react'
import { A, base, DayPick, Done, Field, FOOT, frame, H1, Intro, need, nextDays, niceDay, photos, Pick, pseudo, Still, useForm, useNow } from '../_kit'
import { ALL, DEPOSIT, HOURS, LOOKS, MENU, TIMES } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Kestrel Lash Studio: three real eyes, letterboxed one above the other, from
   bare to volume. The difference is the whole advert. */

const serif = Bodoni_Moda({ style: ['normal', 'italic'], subsets: ['latin'], variable: '--kl-serif', preload: false })
const body = Figtree({ subsets: ['latin'], variable: '--kl-body', preload: false })
const root = `${base} ${s.root} ${serif.variable} ${body.variable}`
const { Photo, credits } = photos('lashes', MAP)
const NAV = [
  ['#prices', 'Prices'],
  ['#book', 'Book'],
  ['#first', 'First time?'],
]
const ALTS = { light: 'A woman in the sun with her eyes closed and nothing on her lashes', eye: 'A brown eye with long separate lashes', lash: 'A hazel eye with a full dark lash line' }

function Top({ still }: { still?: boolean }) {
  return (
    <div className={s.hero} id={still ? undefined : 'top'}>
      <div className={s.side}>
        <nav aria-label="Kestrel Lash Studio">
          {NAV.map(([h, l]) => (
            <A key={h} still={still} href={h}>
              {l}
            </A>
          ))}
        </nav>
        <H1 still={still} className={s.h1}>
          Kestrel
          <span>Lash Studio</span>
        </H1>
        <p>I come to you, anywhere from Winchester to Fareham, with a bed, a lamp and a playlist. You lie down. I do the rest.</p>
        <A still={still} href="#book" className={s.cta}>
          Find a time
        </A>
      </div>
      <div className={s.eyes}>
        {still ? (
          <Still slug="lashes" className={s.stack} />
        ) : (
          LOOKS.map((l) => <Photo key={l.photo} n={l.photo} eager alt={ALTS[l.photo]} />)
        )}
        <ul>
          {LOOKS.map((l) => (
            <li key={l.name}>
              <b>{l.name}</b>
              <span>{l.line}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export function Site() {
  const now = useNow()
  const [tab, setTab] = useState('sets')
  const f = useForm({ what: 'classic', day: '', time: '', before: '', name: '', tel: '', post: '' }, (v) => ({
    day: v.day ? '' : 'Pick a day.',
    time: v.time ? '' : 'Pick a time.',
    before: v.before ? '' : 'Tell us either way. It changes the date.',
    name: need.name(v.name),
    tel: need.mobile(v.tel),
    post: /^(so|po)\d/i.test(v.post.trim()) ? '' : 'I cover SO and PO postcodes. Try SO23 9AB.',
  }))
  const { v, set } = f
  const it = ALL.find((x) => x.id === v.what) ?? ALL[0]
  const group = MENU.find((m) => m.id === tab) ?? MENU[0]
  const first = v.before === 'no'
  const days = nextDays(now, 7, HOURS, first ? 3 : 1)

  return (
    <div className={root}>
      <Intro slug="lashes" name="Kestrel Lash Studio" className={s.intro}>
        <span className={s.lid}>
          <Photo n="lash" alt="" eager />
        </span>
        <span className={s.introName}>Kestrel</span>
      </Intro>
      <div className={frame}>
        <Top />

        <section className={s.prices} id="prices">
          <div className={s.chair}>
            <Photo n="chair" alt="A woman lying back with her eyes closed while her lashes are combed through" />
          </div>
          <div className={s.list}>
            <h2>Prices</h2>
            <div className={s.tabs} role="group" aria-label="Kind of treatment">
              {MENU.map((m) => (
                <button key={m.id} type="button" aria-pressed={tab === m.id} onClick={() => setTab(m.id)}>
                  {m.tab}
                </button>
              ))}
            </div>
            <ul aria-live="polite">
              {group.items.map((x) => (
                <li key={x.id}>
                  <b>{x.name}</b>
                  <strong>£{x.price}</strong>
                  <span>
                    {x.time}. {x.note}.
                  </span>
                  <a href="#book" onClick={() => set({ what: x.id })}>
                    Book this
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={s.book} id="book">
          <div className={s.bookIn}>
            <h2>Find a time</h2>
            {f.sent ? (
              <Done title={`See you ${niceDay(v.day)}`} again="Book something else" onAgain={f.again}>
                <p>
                  {it.name}, {v.time}, at your place in {v.post.trim().toUpperCase()}. £{DEPOSIT} deposit now, £{it.price - DEPOSIT} on the day.
                  {first && ' I’ll post a patch test through your door first, with a card that says what to do.'} I’ll text {v.tel.trim()} the night before.
                </p>
              </Done>
            ) : (
              <form {...f.form} className={s.form}>
                <Field label="What are we doing?">
                  <select {...f.bind('what')}>
                    {MENU.map((m) => (
                      <optgroup key={m.id} label={m.tab}>
                        {m.items.map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}, £{x.price}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </Field>
                <Pick
                  legend="Have I done your lashes or brows before?"
                  name="before"
                  value={v.before}
                  onPick={(before) => set({ before, day: '', time: '' })}
                  err={f.err('before')}
                  options={[
                    { v: 'yes', l: 'Yes' },
                    { v: 'no', l: 'No, first time' },
                  ]}
                />
                {first && <p className={s.patch}>Then you’ll need a patch test 48 hours before, so the days below start a little later. It’s free.</p>}
                <DayPick days={days} value={v.day} onPick={(day) => set({ day, time: '' })} err={f.err('day')} />
                <Pick legend="Time" name="time" value={v.time} onPick={(time) => set({ time })} err={f.err('time')} options={TIMES.map((t) => ({ v: t, l: t, off: v.day !== '' && pseudo(v.day + t + 'k') < 0.42 }))} />
                <div className={s.three}>
                  <Field label="Name" err={f.err('name')}>
                    <input {...f.bind('name')} autoComplete="name" />
                  </Field>
                  <Field label="Mobile" err={f.err('tel')}>
                    <input {...f.bind('tel')} type="tel" autoComplete="tel" />
                  </Field>
                  <Field label="Postcode" err={f.err('post')}>
                    <input {...f.bind('post')} autoComplete="postal-code" />
                  </Field>
                </div>
                <div className={s.pay}>
                  <p aria-live="polite">
                    {it.name} is £{it.price}. <b>£{DEPOSIT} holds it</b>, and comes off the price.
                  </p>
                  <button type="submit" className={s.cta}>
                    Hold my time
                  </button>
                </div>
              </form>
            )}
          </div>
          <Photo n="treat" alt="Close up of tweezers placing a single lash extension" />
        </section>

        <section className={s.first} id="first">
          <h2>First time?</h2>
          <div className={s.qa}>
            <div>
              <h3>Does it hurt?</h3>
              <p>No. Half my clients fall asleep. Tell me if anything stings and I’ll stop straight away.</p>
            </div>
            <div>
              <h3>What do I do before you come?</h3>
              <p>Take your eye make-up off and leave your contact lenses out. I need a plug socket and a space about the size of a sofa.</p>
            </div>
            <div>
              <h3>How long do they last?</h3>
              <p>Yours fall out every six to eight weeks and take mine with them. An infill every two or three weeks keeps them full.</p>
            </div>
            <div>
              <h3>What if I have to cancel?</h3>
              <p>Tell me the day before and your deposit moves to the new date.</p>
            </div>
          </div>
          <Photo n="room" alt="A bright studio with a round mirror and shelves of bottles" />
          <Photo n="brow" alt="A brow being filled in with a fine brush" />
        </section>

        <footer className={s.foot}>
          <p className={s.footName}>Kestrel</p>
          <p>Kestrel Lash Studio, mobile across Hampshire. Monday to Saturday, late on Thursdays. 01632 960913</p>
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
