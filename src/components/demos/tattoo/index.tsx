'use client'
/* eslint-disable @next/next/no-img-element -- previews of the visitor's own pictures, straight from their device */

import { IM_Fell_English, Karla } from 'next/font/google'
import { useEffect, useRef, useState } from 'react'
import { A, base, Done, Field, FOOT, frame, H1, Intro, need, photos, Pick, Still, useForm } from '../_kit'
import { ARTISTS, SIZES, STYLES, WORK } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Black Fern: a machine working on one side, old printing type next to
   it, and the rest laid out like pages from a sketchbook. */

const fell = IM_Fell_English({ weight: '400', style: ['normal', 'italic'], subsets: ['latin'], variable: '--bf-fell', preload: false })
const body = Karla({ subsets: ['latin'], variable: '--bf-body', preload: false })
const root = `${base} ${s.root} ${fell.variable} ${body.variable}`
const { Photo, credits } = photos('tattoo', MAP)
const NAV = [
  ['#work', 'Work'],
  ['#idea', 'Tell us your idea'],
  ['#after', 'Looking after it'],
  ['#find', 'Find us'],
]

function Top({ still }: { still?: boolean }) {
  return (
    <div className={s.hero} id={still ? undefined : 'top'}>
      <div className={s.pic}>{still ? <Still slug="tattoo" /> : <Photo n="line" eager alt="A tattooist in black gloves pulling a line with a coil machine" />}</div>
      <H1 still={still} className={s.h1}>
        Black
        <br />
        Fern
      </H1>
      <div className={s.words}>
        <p>Three tattooists, up the stairs, in Manchester. Bring an idea, a drawing or a bad photo of something you saw once.</p>
        <nav aria-label="Black Fern Tattoo">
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

function Idea({ style, setStyle }: { style: string; setStyle: (v: string) => void }) {
  const [size, setSize] = useState('palm')
  const [pics, setPics] = useState<string[]>([])
  const kept = useRef<string[]>([])
  const f = useForm({ idea: '', where: '', name: '', tel: '', age: '' }, (v) => ({
    idea: v.idea.trim().length > 5 ? '' : 'Give us a sentence. Anything helps.',
    where: v.where.trim() ? '' : 'Where on you?',
    name: need.name(v.name),
    tel: need.mobile(v.tel),
    age: v.age ? '' : 'We can’t tattoo anyone under 18, so we have to ask.',
  }))
  const z = SIZES.find((x) => x.id === size) ?? SIZES[1]
  const who = ARTISTS[style] ?? ARTISTS.line

  useEffect(
    () => () => {
      kept.current.forEach((u) => URL.revokeObjectURL(u))
    },
    [],
  )
  function add(files: FileList | null) {
    if (!files) return
    const urls = [...files].filter((x) => x.type.startsWith('image/')).slice(0, 4 - pics.length).map((x) => URL.createObjectURL(x))
    kept.current.push(...urls)
    setPics([...pics, ...urls])
  }

  if (f.sent) {
    return (
      <Done
        title={`${who.name} will have a look`}
        again="Send another idea"
        onAgain={() => {
          setPics([])
          f.again()
        }}
      >
        <p>
          “{f.v.idea.trim()}”, on your {f.v.where.trim().toLowerCase()}, about the size of {z.name.toLowerCase()}
          {pics.length > 0 && `, with ${pics.length} picture${pics.length > 1 ? 's' : ''}`}. We’ll text {f.v.tel.trim()} within three days with a price and a date. If you like both, a £{z.dep} deposit holds it.
        </p>
      </Done>
    )
  }
  return (
    <form {...f.form} className={s.form}>
      <Field label="What are you thinking?" err={f.err('idea')}>
        <textarea {...f.bind('idea')} placeholder="A fern, sort of like the one on the sign, but going round my wrist" />
      </Field>
      <div>
        <p data-k="label">Pictures, if you’ve got any</p>
        <div className={s.pins}>
          {pics.map((u, i) => (
            <figure key={u}>
              <img src={u} alt={`Your picture ${i + 1}`} />
              <button type="button" aria-label={`Take picture ${i + 1} off`} onClick={() => setPics(pics.filter((x) => x !== u))}>
                ×
              </button>
            </figure>
          ))}
          {pics.length < 4 && (
            <label className={s.add}>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  add(e.target.files)
                  e.target.value = ''
                }}
              />
              <span>Pin one here</span>
            </label>
          )}
        </div>
      </div>
      <Pick legend="How big?" name="size" value={size} onPick={setSize} options={SIZES.map((x) => ({ v: x.id, l: x.name }))} />
      <Pick legend="Whose style?" name="style" value={style in ARTISTS ? style : 'line'} onPick={setStyle} options={Object.entries(ARTISTS).map(([v, a]) => ({ v, l: `${a.name}, ${STYLES.find((x) => x.v === v)?.l.toString().toLowerCase()}` }))} />
      <div className={s.three}>
        <Field label="Where on you?" err={f.err('where')}>
          <input {...f.bind('where')} autoComplete="off" placeholder="Left forearm" />
        </Field>
        <Field label="Name" err={f.err('name')}>
          <input {...f.bind('name')} autoComplete="name" />
        </Field>
        <Field label="Mobile" err={f.err('tel')}>
          <input {...f.bind('tel')} type="tel" autoComplete="tel" />
        </Field>
      </div>
      <label className={s.age}>
        <input type="checkbox" name="age" checked={f.v.age !== ''} onChange={(e) => f.set({ age: e.target.checked ? 'yes' : '' })} />
        I’m 18 or over, and I’ll bring ID
      </label>
      {f.err('age') && <small data-k="err">{f.err('age')}</small>}
      <div className={s.end}>
        <p aria-live="polite">
          The size of {z.name.toLowerCase()} is usually from <b>£{z.price}</b> and takes {z.time}. Nothing to pay until you’ve seen the price.
        </p>
        <button type="submit" className={s.btn}>
          Send it to {who.name}
        </button>
      </div>
    </form>
  )
}

export function Site() {
  const [show, setShow] = useState('all')
  const list = WORK.filter((w) => show === 'all' || w.style === show)
  return (
    <div className={root}>
      <Intro slug="tattoo" name="Black Fern Tattoo" className={s.intro}>
        <Photo n="flash" alt="" eager />
        <span className={s.ink} />
        <span className={s.introName}>Black Fern</span>
      </Intro>
      <div className={frame}>
        <Top />

        <section className={s.work} id="work">
          <div className={s.workHead}>
            <h2>Work</h2>
            <Pick hide legend="Show" name="show" options={STYLES} value={show} onPick={setShow} />
          </div>
          {show !== 'all' && (
            <p className={s.artist}>
              <b>{ARTISTS[show].name}.</b> {ARTISTS[show].about}
            </p>
          )}
          <ul className={s.wall}>
            {list.map((w) => (
              <li key={w.n}>
                <Photo n={w.n} alt={w.alt} />
                <p>
                  <i>{w.by}</i> {w.what}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.idea} id="idea">
          <div className={s.ideaHead}>
            <h2>Tell us your idea</h2>
            <p>We draw it for you, you change your mind twice, and then we do it. The drawing’s part of the price.</p>
            <Photo n="draw" alt="An artist in a red beanie drawing at a desk covered in pens" />
          </div>
          <Idea style={show} setStyle={setShow} />
        </section>

        <section className={s.after} id="after">
          <h2>Looking after it</h2>
          <ol>
            <li>
              <h3>That night</h3>
              <p>Leave the film on. It’ll look like it’s full of ink soup. That’s normal.</p>
            </li>
            <li>
              <h3>Days two to four</h3>
              <p>Film off in a warm shower. Wash with plain soap, pat it dry, thin cream twice a day.</p>
            </li>
            <li>
              <h3>Two weeks</h3>
              <p>It’ll itch and flake. Don’t pick. No swimming, no sunbeds, no gym on that arm.</p>
            </li>
            <li>
              <h3>Six weeks</h3>
              <p>Come back up and show us. If a line’s dropped out, we touch it up for nothing.</p>
            </li>
          </ol>
          <p>If it’s hot, swollen or you feel ill, don’t message us, see a pharmacist or call 111.</p>
        </section>

        <section className={s.find} id="find">
          <h2>Up the stairs, second door</h2>
          <p>38a Tib Lane, Manchester, over the record shop. Tuesday to Saturday, 11am to 7pm. Walk in on a Saturday if you want something small off the wall, from £60. 01632 960690</p>
        </section>

        <footer className={s.foot}>
          <p>Black Fern Tattoo, 38a Tib Lane, Manchester. Over 18s only.</p>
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
