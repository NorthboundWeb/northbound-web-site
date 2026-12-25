'use client'
/* eslint-disable @next/next/no-img-element -- photos are already sized and compressed in public/demos/bakery */

import { Hanken_Grotesk, Libre_Caslon_Display, Libre_Caslon_Text } from 'next/font/google'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DAYS, dayError, firstCakeDay, MENU, MORNING, niceDay, openLine, SIZES, SPONGES, VELVET_EXTRA } from './data'
import styles from './styles.module.css'

/* Honeycomb Bakehouse: the sign on the bakery door and the price list on the
   wall. Real photographs, custard yellow, one old bookish typeface. */

const display = Libre_Caslon_Display({ weight: '400', subsets: ['latin'], variable: '--hb-display', preload: false })
const text = Libre_Caslon_Text({ weight: '400', style: ['normal', 'italic'], subsets: ['latin'], variable: '--hb-text', preload: false })
const sans = Hanken_Grotesk({ subsets: ['latin'], variable: '--hb-sans', preload: false })
const fonts = `${display.variable} ${text.variable} ${sans.variable}`

const SEEN = 'hb-in'
const photo = (name: string) => `/demos/bakery/${name}.webp`
const LINKS = [
  { id: 'morning', label: 'The morning' },
  { id: 'prices', label: 'Prices' },
  { id: 'cakes', label: 'Birthday cakes' },
  { id: 'visit', label: 'Find us' },
]
const PHONE = '01632 960457'

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Photographs behind the name. Shown once a visit; a click, key or scroll lets you in. */
function Intro() {
  const box = useRef<HTMLButtonElement>(null)

  useBeforePaint(() => {
    const el = box.current
    if (!el) return
    let seen = false
    try {
      seen = sessionStorage.getItem(SEEN) !== null
    } catch {}
    if (seen) {
      el.hidden = true
      return
    }
    let timer = 0
    const enter = () => {
      if (el.dataset.out) return
      el.dataset.out = '1'
      try {
        sessionStorage.setItem(SEEN, '1')
      } catch {}
      timer = window.setTimeout(() => (el.hidden = true), 850)
    }
    const key = (e: KeyboardEvent) => {
      if (['Escape', 'ArrowDown', 'PageDown'].includes(e.key)) enter()
    }
    el.addEventListener('click', enter)
    window.addEventListener('keydown', key)
    window.addEventListener('scroll', enter, { passive: true })
    return () => {
      clearTimeout(timer)
      el.removeEventListener('click', enter)
      window.removeEventListener('keydown', key)
      window.removeEventListener('scroll', enter)
    }
  }, [])

  return (
    <button ref={box} type="button" className={styles.intro} aria-label="Come in to Honeycomb Bakehouse">
      <img className={styles.introPhoto} src={photo('window')} alt="" />
      <img className={styles.introPhoto} src={photo('hands')} alt="" />
      <img className={styles.introPhoto} src={photo('loaves')} alt="" />
      <span className={styles.introMark}>
        <b>Honeycomb</b>
        <i>Bakehouse</i>
      </span>
      <span className={styles.introEnter}>Tap anywhere to come in</span>
      <span className={styles.introCredit}>
        <img src="/brand/mark.png" alt="" />A Northbound Web creation
      </span>
    </button>
  )
}

function Hours() {
  return (
    <dl className={styles.hours}>
      <dt>Tuesday to Friday</dt>
      <dd>7am to 3pm</dd>
      <dt>Saturday</dt>
      <dd>8am to 2pm</dd>
      <dt>Sunday, Monday</dt>
      <dd>Closed</dd>
    </dl>
  )
}

function CakeOrder({ first }: { first: string }) {
  const [size, setSize] = useState(SIZES[0].id)
  const [sponge, setSponge] = useState(SPONGES[0])
  const [msg, setMsg] = useState('')
  const [day, setDay] = useState('')
  const [who, setWho] = useState('')
  const [tel, setTel] = useState('')
  const [errs, setErrs] = useState({ day: '', who: '', tel: '' })
  const [sent, setSent] = useState(false)
  const form = useRef<HTMLFormElement>(null)

  const s = SIZES.find((x) => x.id === size) ?? SIZES[0]
  const total = s.price + (sponge === 'Red velvet' ? VELVET_EXTRA : 0)
  const dayOk = day !== '' && dayError(day, first) === ''

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const next = {
      day: dayError(day, first),
      who: who.trim() ? '' : 'Tell us who is collecting.',
      tel: tel.replace(/\D/g, '').length >= 10 ? '' : 'Add a mobile number so we can text you.',
    }
    setErrs(next)
    const bad = (['day', 'who', 'tel'] as const).find((k) => next[k])
    if (bad) form.current?.querySelector<HTMLInputElement>(`[name="${bad}"]`)?.focus()
    else setSent(true)
  }

  function again() {
    setMsg('')
    setDay('')
    setWho('')
    setTel('')
    setSent(false)
  }

  if (sent) {
    return (
      <div className={styles.slip} role="status">
        <h3 className={styles.doneTitle}>Order sent</h3>
        <p>
          Thanks, {who.trim()}. We will text {tel.trim()} today to confirm your {s.label} {sponge.toLowerCase()} cake for {niceDay(day)}.
        </p>
        <p className={styles.fine}>Demo only: nothing has been sent.</p>
        <button type="button" className={styles.again} onClick={again}>
          Start another order
        </button>
      </div>
    )
  }

  return (
    <form ref={form} className={styles.slip} onSubmit={submit} noValidate>
      <div className={styles.slipHead}>
        <span>Cake order</span>
        <small>No. 0148</small>
      </div>
      <fieldset>
        <legend>Size</legend>
        {SIZES.map((x) => (
          <label key={x.id} className={styles.opt}>
            <input type="radio" name="size" value={x.id} checked={size === x.id} onChange={() => setSize(x.id)} />
            <span>
              {x.label}, serves {x.serves}
            </span>
            <b>£{x.price}</b>
          </label>
        ))}
      </fieldset>
      <label className={styles.field}>
        Sponge
        <select value={sponge} onChange={(e) => setSponge(e.target.value)}>
          {SPONGES.map((x) => (
            <option key={x} value={x}>
              {x === 'Red velvet' ? `Red velvet (£${VELVET_EXTRA} extra)` : x}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        Piped on top
        <input value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={28} placeholder="Happy birthday Amy" autoComplete="off" />
      </label>
      <label className={styles.field}>
        Collect on
        <input
          type="date"
          name="day"
          min={first}
          value={day}
          aria-invalid={errs.day !== ''}
          onChange={(e) => {
            setDay(e.target.value)
            setErrs({ ...errs, day: dayError(e.target.value, first) })
          }}
        />
        <span className={styles.err}>{errs.day}</span>
      </label>
      <div className={styles.two}>
        <label className={styles.field}>
          Your name
          <input name="who" autoComplete="name" value={who} aria-invalid={errs.who !== ''} onChange={(e) => setWho(e.target.value)} />
          <span className={styles.err}>{errs.who}</span>
        </label>
        <label className={styles.field}>
          Mobile number
          <input name="tel" type="tel" autoComplete="tel" value={tel} aria-invalid={errs.tel !== ''} onChange={(e) => setTel(e.target.value)} />
          <span className={styles.err}>{errs.tel}</span>
        </label>
      </div>
      <p className={styles.sum} aria-live="polite">
        {s.id === '8' ? 'An' : 'A'} {s.label} {sponge.toLowerCase()} cake, serving {s.serves}
        {msg.trim() && `, with “${msg.trim()}” piped on top`}
        {dayOk && `, ready to collect on ${niceDay(day)}`}. <b>£{total}</b>, paid when you collect.
      </p>
      <button type="submit" className={styles.send}>
        Send the order
      </button>
      <p className={styles.fine}>You pay when you collect. Our kitchen uses wheat, milk, eggs and nuts, so we can’t promise anything is free from them.</p>
    </form>
  )
}

export function Site() {
  const [now, setNow] = useState<{ open: boolean; text: string } | null>(null)
  const [first, setFirst] = useState('')

  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setNow(openLine(d))
      setFirst(firstCakeDay(d))
    }
    const start = setTimeout(tick, 0)
    const every = setInterval(tick, 60_000)
    return () => {
      clearTimeout(start)
      clearInterval(every)
    }
  }, [])

  return (
    <div className={`${styles.root} ${fonts}`}>
      <noscript>
        <style>{`.${styles.intro}{display:none!important}`}</style>
      </noscript>
      <Intro />
      <div className={styles.frame}>
        <header className={styles.head}>
          <div className={`${styles.wrap} ${styles.headIn}`}>
            <a className={styles.logo} href="#top">
              Honeycomb Bakehouse
            </a>
            <nav className={styles.nav} aria-label="Honeycomb Bakehouse">
              {LINKS.map((l) => (
                <a key={l.id} href={`#${l.id}`}>
                  {l.label}
                </a>
              ))}
            </nav>
            <span className={styles.tel}>{PHONE}</span>
          </div>
        </header>

        <section className={styles.hero} id="top">
          <div className={styles.heroPic}>
            <img src={photo('window')} width={1031} height={1600} alt="The bakery window, with loaves and doughnuts on the shelves and a jug of dried flowers" />
          </div>
          <div className={styles.heroTop}>
            <h1>Honeycomb Bakehouse</h1>
            <p className={styles.lede}>
              Sourdough, pastries and birthday cakes, baked overnight on Bakers Lane in Andover. We start at four. When it’s gone, it’s gone.
            </p>
          </div>
          <div className={styles.heroBot}>
            <Hours />
            <p className={styles.now}>
              {now?.open && <b>Open now, </b>}
              {now?.text}
            </p>
            <div className={styles.acts}>
              <a href="#prices">What’s on the counter</a>
              <a href="#cakes">Order a birthday cake</a>
            </div>
          </div>
        </section>

        <section className={styles.band} id="morning">
          <div className={styles.wrap}>
            <div className={styles.secHead}>
              <h2>The morning</h2>
              <p>Everything on the counter is made here, in this order, on every day we’re open.</p>
            </div>
            <ol className={styles.reel}>
              {MORNING.map((m) => (
                <li key={m.img}>
                  <img loading="lazy" src={photo(m.img)} width={m.w} height={m.h} alt={m.alt} />
                  <time>{m.time}</time>
                  <p>{m.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={`${styles.band} ${styles.prices}`} id="prices">
          <div className={styles.wrap}>
            <div className={styles.secHead}>
              <h2>On the counter</h2>
              <p>A normal week’s prices. The blackboard by the till has the day’s extras.</p>
            </div>
            <div className={styles.menu}>
              {MENU.map((g) => (
                <div key={g.title}>
                  <h3>{g.title}</h3>
                  <ul>
                    {g.items.map((x) => (
                      <li key={x.name}>
                        <span>{x.name}</span>
                        <b>{x.price}</b>
                        {x.note && <i>{x.note}</i>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className={styles.note}>Sourdough often sells out by 11 on Saturdays. Ring before 10 and we’ll put a loaf aside for you.</p>
          </div>
        </section>

        <section className={`${styles.band} ${styles.cakes}`} id="cakes">
          <div className={`${styles.wrap} ${styles.cakeGrid}`}>
            <div className={styles.cakeText}>
              <h2>Birthday cakes</h2>
              <p>Made to order with three days’ notice, and collected from the shop. Choose the size and the sponge, tell us what to pipe on top, and we’ll text you to confirm.</p>
            </div>
            <figure className={styles.cakePic}>
              <img loading="lazy" src={photo('cake')} width={900} height={1358} alt="Candles being lit on a birthday cake" />
              <figcaption>Eight inch, with piped buttercream, strawberries and blueberries.</figcaption>
            </figure>
            <div className={styles.cakeForm}>
              <CakeOrder first={first} />
            </div>
          </div>
        </section>

        <section className={styles.band} id="visit">
          <div className={styles.wrap}>
            <div className={styles.secHead}>
              <h2>Find us</h2>
            </div>
            <div className={styles.visit}>
              <div>
                <p className={styles.addr}>1 Bakers Lane, Andover</p>
                <p>On the corner, with a bench outside.</p>
                <dl className={styles.facts}>
                  <dt>Parking</dt>
                  <dd>Free for 30 minutes on the street outside</dd>
                  <dt>Dogs</dt>
                  <dd>Welcome inside, and there’s a water bowl by the door</dd>
                  <dt>Paying</dt>
                  <dd>Card or cash</dd>
                  <dt>Phone</dt>
                  <dd>{PHONE}</dd>
                </dl>
              </div>
              <Hours />
            </div>
          </div>
        </section>

        <footer className={styles.foot}>
          <div className={styles.wrap}>
            <p className={styles.footName}>Honeycomb Bakehouse</p>
            <p>
              1 Bakers Lane, Andover. Open {DAYS[2]} to {DAYS[6]}. Birthday cakes need three days’ notice.
            </p>
            <p className={styles.credits}>
              Concept site by Northbound Web. This business is made up. Photographs by Pinar Kucuk, Tetiana Padurets, Maria Orlova, Sitraka, Siebe Warmoeskerken and Aneta Pawlik on Unsplash.
            </p>
          </div>
        </footer>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

/** Static first screen for the home-page wall: 1280 × 800, no hooks. */
export function Shot() {
  return (
    <div className={`${styles.root} ${styles.shot} ${fonts}`} aria-hidden="true">
      <div className={styles.frame}>
        <div className={styles.head}>
          <div className={`${styles.wrap} ${styles.headIn}`}>
            <span className={styles.logo}>Honeycomb Bakehouse</span>
            <span className={styles.nav}>
              {LINKS.map((l) => (
                <span key={l.id}>{l.label}</span>
              ))}
            </span>
            <span className={styles.tel}>{PHONE}</span>
          </div>
        </div>
        <div className={styles.hero}>
          <div className={styles.heroPic}>
            <img src={photo('shot')} width={680} height={1055} alt="" loading="lazy" draggable={false} />
          </div>
          <div className={styles.heroTop}>
            <p className={styles.h1}>Honeycomb Bakehouse</p>
            <p className={styles.lede}>
              Sourdough, pastries and birthday cakes, baked overnight on Bakers Lane in Andover. We start at four. When it’s gone, it’s gone.
            </p>
          </div>
          <div className={styles.heroBot}>
            <Hours />
            <div className={styles.acts}>
              <span>What’s on the counter</span>
              <span>Order a birthday cake</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
