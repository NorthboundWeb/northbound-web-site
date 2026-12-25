'use client'
/* eslint-disable @next/next/no-img-element -- previews of the visitor's own photos, straight from their device */

import { Archivo } from 'next/font/google'
import { useEffect, useRef, useState } from 'react'
import { A, base, Done, Field, FOOT, frame, H1, Intro, need, openNow, photos, Pick, Still, useForm, useNow } from '../_kit'
import { CERTS, HOURS, JOBS, range } from './data'
import { MAP } from './photos'
import s from './styles.module.css'

/* Brightline Electrical: two bulbs hanging from the top of the page, and a
   switch that really turns them off. */

const face = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--bl', preload: false })
const root = `${base} ${s.root} ${face.variable}`
const { Photo, credits } = photos('electrician', MAP)
const NAV = [
  ['#price', 'Get a price'],
  ['#work', 'What we do'],
  ['#certs', 'Certificates'],
]
const gbp = (n: number) => `£${n.toLocaleString('en-GB')}`

function Top({ still, on = true, flip, line }: { still?: boolean; on?: boolean; flip?: () => void; line?: string }) {
  return (
    <div className={s.hero} data-off={!on || undefined} id={still ? undefined : 'top'}>
      <div className={s.bulbs}>{still ? <Still slug="electrician" /> : <Photo n="bulbs" eager alt="Two filament bulbs glowing on bright yellow cords" />}</div>
      <div className={s.dark} />
      <div className={s.bar}>
        <nav aria-label="Brightline Electrical">
          {NAV.map(([h, l]) => (
            <A key={h} still={still} href={h}>
              {l}
            </A>
          ))}
        </nav>
      </div>
      <div className={s.words}>
        <H1 still={still} className={s.h1}>
          Bright
          <br />
          line
        </H1>
        <p>
          Electrician in Leicester. Fuse boards, sockets, car chargers and landlord certificates. {line}
        </p>
      </div>
      {flip ? (
        <button type="button" role="switch" aria-checked={on} aria-label="Hero lights" className={s.switch} onClick={flip}>
          <span />
        </button>
      ) : (
        <span className={s.switch}>
          <span />
        </span>
      )}
    </div>
  )
}

function Quote() {
  const [job, setJob] = useState('fault')
  const [pics, setPics] = useState<string[]>([])
  const kept = useRef<string[]>([])
  const f = useForm({ name: '', tel: '', note: '' }, (v) => ({ name: need.name(v.name), tel: need.mobile(v.tel) }))
  const r = range(job, pics.length)
  const name = JOBS.find((x) => x.id === job)?.name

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
        title="Got it"
        again="Price another job"
        onAgain={() => {
          setPics([])
          f.again()
        }}
      >
        <p>
          {name}, {pics.length ? `with ${pics.length} photo${pics.length > 1 ? 's' : ''}` : 'no photos yet'}. Somewhere from {gbp(r.from)} to {gbp(r.to)}. We’ll text {f.v.tel.trim()} a fixed price before 6 tonight.
        </p>
      </Done>
    )
  }
  return (
    <form {...f.form} className={s.quote}>
      <div className={s.ask}>
        <Pick kind="jobs" legend="What needs doing?" name="job" value={job} onPick={setJob} options={JOBS.map((j) => ({ v: j.id, l: j.name }))} />
        <div>
          <p data-k="label">Show us</p>
          <div className={s.pics}>
            {pics.map((u, i) => (
              <figure key={u}>
                <img src={u} alt={`Your photo ${i + 1}`} />
                <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPics(pics.filter((x) => x !== u))}>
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
                <span>{pics.length ? 'Add another' : 'Add a photo of the fuse box'}</span>
              </label>
            )}
          </div>
          <p data-k="hint">Each photo narrows the price. They stay on your phone in this demo.</p>
        </div>
      </div>
      <div className={s.answer}>
        <p className={s.range} aria-live="polite">
          {gbp(r.from)} <i>to</i> {gbp(r.to)}
        </p>
        <p>{r.how}.</p>
        <Field label="Your name" err={f.err('name')}>
          <input {...f.bind('name')} autoComplete="name" />
        </Field>
        <Field label="Mobile" err={f.err('tel')}>
          <input {...f.bind('tel')} type="tel" autoComplete="tel" />
        </Field>
        <button type="submit" className={s.btn}>
          Send it over
        </button>
      </div>
    </form>
  )
}

function Certs() {
  const [ref, setRef] = useState('')
  const [asked, setAsked] = useState('')
  const c = CERTS[asked]
  return (
    <div className={s.certBox}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setAsked(ref.trim().toUpperCase())
        }}
      >
        <Field label="Certificate number" hint="Try BL-2041 or BL-2103.">
          <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="BL-0000" autoComplete="off" />
        </Field>
        <button type="submit" className={s.btn}>
          Find it
        </button>
      </form>
      <div aria-live="polite">
        {c && (
          <dl className={s.cert} data-bad={c.result !== 'Satisfactory' || undefined}>
            <dt>Address</dt>
            <dd>{c.place}</dd>
            <dt>Tested</dt>
            <dd>{c.done}</dd>
            <dt>Result</dt>
            <dd>{c.result}</dd>
            <dt>Next one due</dt>
            <dd>{c.next}</dd>
            <dt>Notes</dt>
            <dd>{c.note}</dd>
          </dl>
        )}
        {asked && !c && <p>We can’t find {asked}. The number is at the top right of the first page.</p>}
      </div>
    </div>
  )
}

export function Site() {
  const now = useNow()
  const [on, setOn] = useState(true)
  const o = openNow(now, HOURS)
  return (
    <div className={root}>
      <Intro slug="electrician" name="Brightline Electrical" className={s.intro} ms={2600}>
        <Photo n="strip" alt="" eager />
        <span className={s.introName}>Brightline</span>
      </Intro>
      <div className={frame}>
        <Top on={on} flip={() => setOn(!on)} line={o.text ? `${o.text}.` : ''} />

        <section className={s.price} id="price">
          <h2>Get a price without waiting in</h2>
          <Quote />
        </section>

        <section className={s.work} id="work">
          <figure className={s.w1}>
            <Photo n="tangle" alt="An old open board with a tangle of loose coloured wires" />
            <figcaption>What we often find</figcaption>
          </figure>
          <figure className={s.w2}>
            <Photo n="board" alt="A new fuse board with a neat row of breakers and tidy blue cables" />
            <figcaption>What we leave behind</figcaption>
          </figure>
          <div className={s.w3}>
            <h2>Neat behind the cover, too</h2>
            <p>Every circuit gets a label you can read. We photograph the inside of the board before we close it up and send you the picture, so the next electrician isn’t guessing.</p>
          </div>
          <figure className={s.w4}>
            <Photo n="ev" alt="Someone in a yellow scarf plugging in a car next to a brick wall" />
            <figcaption>
              <b>Car chargers from £795.</b> We check your board and your supply first, from photos.
            </figcaption>
          </figure>
          <figure className={s.w5}>
            <Photo n="loft" alt="Three filament bulbs hanging from a dark ceiling" />
            <figcaption>
              <b>Lights and sockets from £90 a room.</b> Holes filled and sanded before we go.
            </figcaption>
          </figure>
          <figure className={s.w6}>
            <Photo n="tester" alt="A clamp meter, tape and test leads laid out on a stone floor" />
            <figcaption>
              <b>Fault finding, £75 for the first hour.</b> Then £35 for each half hour.
            </figcaption>
          </figure>
        </section>

        <section className={s.certs} id="certs">
          <Photo n="socket" alt="A black double socket on a white block wall" />
          <div>
            <h2>Landlord certificates</h2>
            <p>An electrical safety report is £120 for a flat and £160 for a house. Rented homes need one every five years. We keep yours here, so you can look it up when the agent asks.</p>
            <Certs />
          </div>
        </section>

        <footer className={s.foot}>
          <p className={s.footName}>Brightline</p>
          <p>Brightline Electrical, 5 Friday Street, Leicester. Monday to Friday, 7.30am to 5.30pm. 01632 960581</p>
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
        <Top still line="Open until 5.30pm." />
      </div>
    </div>
  )
}
