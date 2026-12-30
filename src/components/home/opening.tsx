'use client'

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { preload } from 'react-dom'
import Link from '@/components/turn-link'
import { setBrief, useBrief } from '@/lib/brief'
import { ROUND, TRADES } from '@/lib/models'
import { demoBySlug } from '@/lib/showcase'
import { useT } from '../lang-provider'
import { hole, Sketch } from '../pen'
import { Pick } from '../pick'
import { Still, stillSet } from '../still'

/**
 * The first thing on the site: one long sentence of who Che builds for. The pen
 * goes round a trade and that trade's model website opens up beside it, through
 * a hole the shape of the loop. Left alone it tries a few trades by itself; the
 * moment someone touches it, it is theirs.
 */
const STAGE = '(min-width: 1000px) 40vw, 100vw'
const EVERY = 4200
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

const fetched = new Set<string>()
function warm(slug: string) {
  if (slug === 'own' || fetched.has(slug)) return
  fetched.add(slug)
  preload(`/sites/${slug}-phone-720.webp`, { as: 'image', type: 'image/avif', imageSrcSet: stillSet(slug, 'phone', 'avif'), imageSizes: STAGE })
}

export function Opening() {
  const t = useT()
  const brief = useBrief()
  /** Where the pen is while nobody has chosen. */
  const [idle, setIdle] = useState<string>(ROUND[0])
  /** A trade under the mouse. */
  const [peek, setPeek] = useState('')
  const [theirs, setTheirs] = useState(false)
  /** The curtain has lifted, so there is someone to draw for. */
  const [up, setUp] = useState(false)
  const words = useRef<HTMLHeadingElement>(null)
  /** Resting on a word opens its website. Brushing past on the way somewhere else does not. */
  const rest = useRef(0)
  const at = peek || brief.trade || idle
  const demo = demoBySlug(at)

  useEffect(() => {
    const root = document.documentElement
    const look = () => root.dataset.nbIntro === 'seen'
    let timer = 0
    const go = () => (timer = window.setTimeout(() => setUp(true), 250))
    if (look()) {
      go()
      return () => clearTimeout(timer)
    }
    const watch = new MutationObserver(() => {
      if (!look()) return
      watch.disconnect()
      go()
    })
    watch.observe(root, { attributes: true, attributeFilter: ['data-nb-intro'] })
    return () => {
      watch.disconnect()
      clearTimeout(timer)
    }
  }, [])

  // Its own round of the trades. It waits while the tab is away, the menu is open or the sentence is off the screen.
  const moving = up && !theirs && !brief.trade
  useEffect(() => {
    if (!moving || calm()) return
    const next = ROUND[(ROUND.indexOf(idle as (typeof ROUND)[number]) + 1) % ROUND.length]
    warm(next)
    const timer = setInterval(() => {
      const box = words.current?.getBoundingClientRect()
      if (document.hidden || !box || box.bottom < 120 || document.querySelector('.dk[data-open]')) return
      setIdle(next)
    }, EVERY)
    return () => clearInterval(timer)
  }, [moving, idle])

  const wordOf = useCallback((slug: string) => words.current?.querySelector<HTMLElement>(`[data-word="${slug}"]`) ?? null, [])

  const word = (slug: string, text: string) => (
    <Pick
      data-word={slug}
      on={brief.trade === slug}
      ring={up && at === slug}
      onPointerDown={() => warm(slug)}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return
        warm(slug)
        clearTimeout(rest.current)
        rest.current = window.setTimeout(() => {
          setTheirs(true)
          setPeek(slug)
          setIdle(slug)
        }, 120)
      }}
      onPointerLeave={() => clearTimeout(rest.current)}
      onPick={() => {
        clearTimeout(rest.current)
        setTheirs(true)
        setPeek('')
        setIdle(slug)
        setBrief({ trade: slug })
        // Straight to typing, where that does not bring a keyboard up over the page.
        if (slug === 'own' && matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(() => document.getElementById('op-own')?.focus({ preventScroll: true }), 850)
      }}
    >
      {text}
    </Pick>
  )

  return (
    <section className="op">
      <h1 ref={words} className="say op-say" onPointerLeave={() => setPeek('')} onPointerEnter={() => ROUND.forEach(warm)}>
        {t('I build websites for')}{' '}
        {TRADES.map((x) => (
          <Fragment key={x.slug}>
            <span className="nw">{word(x.slug, t(x.who))},</span>{' '}
          </Fragment>
        ))}
        {t('and')} <span className="nw">{word('own', t('you'))}.</span>
      </h1>

      <div className="op-stage" data-window={demo?.slug} data-noswipe>
        <Pile at={at} wordOf={wordOf}>
          {(slug) =>
            slug === 'own' ? (
              <form className="op-own" onSubmit={(e) => e.preventDefault()}>
                <label htmlFor="op-own">{t('What do you do?')}</label>
                <input
                  id="op-own"
                  type="text"
                  autoComplete="off"
                  maxLength={80}
                  placeholder={t('Mobile hairdresser')}
                  value={brief.own}
                  onChange={(e) => setBrief({ trade: 'own', own: e.target.value })}
                  style={{ '--n': Math.max(18, brief.own.length + 1) } as React.CSSProperties}
                />
                <Sketch photo={t('Your photos')} button={t('Book me')} />
                <p>{t('Yours would be designed from scratch, the same as these were.')}</p>
              </form>
            ) : (
              <Still name={slug} sizes={STAGE} eager />
            )
          }
        </Pile>
        {demo && <Link href={`/demos/${demo.slug}`} className="op-open" aria-label={t('Open {name}', { name: demo.name })} tabIndex={-1} />}
      </div>

      <p className="op-cap more" aria-live={theirs || brief.trade ? 'polite' : 'off'}>
        {demo ? (
          <>
            {t('{name} is made up. Its website works.', { name: demo.name })}{' '}
            <Link href={`/demos/${demo.slug}`} className="go">
              {t('Open it')}
            </Link>
          </>
        ) : (
          t('Tell me in your own words and I’ll take it from there.')
        )}
      </p>
    </section>
  )
}

/** Pictures dropped one on top of another, each opening through a hole that starts beside its word. */
function Pile({ at, wordOf, children }: { at: string; wordOf: (slug: string) => HTMLElement | null; children: (slug: string) => React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [pile, setPile] = useState([{ at, n: 0 }])
  if (pile[pile.length - 1].at !== at) setPile([...pile, { at, n: pile[pile.length - 1].n + 1 }])
  const settled = useCallback((n: number) => setPile((p) => p.filter((x) => x.n >= n)), [])
  return (
    <div ref={box} className="op-pile">
      {pile.map((l) => (
        <Sheet key={l.n} first={l.n === 0} n={l.n} from={() => wordOf(l.at)} box={box} settled={settled}>
          {children(l.at)}
        </Sheet>
      ))}
    </div>
  )
}

function Sheet({ first, n, from, box, settled, children }: { first: boolean; n: number; from: () => HTMLElement | null; box: React.RefObject<HTMLDivElement | null>; settled: (n: number) => void; children: React.ReactNode }) {
  const pic = useRef<HTMLDivElement>(null)
  const ink = useRef<HTMLElement>(null)
  const start = useRef(from)
  useLayoutEffect(() => {
    const el = pic.current
    const edge = ink.current
    if (first || !el || !edge) return
    let gone = false
    const img = el.querySelector('img')
    const ready = img ? Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve()
    ready.then(async () => {
      if (gone || !box.current) return
      if (calm()) {
        el.style.clipPath = 'none'
        return settled(n)
      }
      const b = box.current.getBoundingClientRect()
      const o = start.current()?.getBoundingClientRect()
      const x = clamp(o ? o.left + o.width / 2 - b.left : b.width / 2, 0, b.width)
      const y = clamp(o ? o.top + o.height / 2 - b.top : 0, 0, b.height)
      const far = Math.max(...[0, b.width].flatMap((cx) => [0, b.height].map((cy) => Math.hypot(cx - x, cy - y)))) * 1.2
      const seed = Math.random() * 900
      const run = { duration: 780, easing: 'cubic-bezier(.6, 0, .2, 1)', fill: 'both' as const }
      edge.animate({ clipPath: [hole(x, y, 5, seed), hole(x, y, far + 5, seed)] }, run)
      const a = el.animate({ clipPath: [hole(x, y, 0, seed), hole(x, y, far, seed)] }, run)
      await a.finished
      if (gone) return
      el.style.clipPath = 'none'
      el.getAnimations().forEach((k) => k.cancel())
      settled(n)
    }).catch(() => {})
    return () => {
      gone = true
    }
  }, [first, n, box, settled])
  return (
    <div className="op-sheet">
      <i ref={ink} className="op-ink" />
      <div ref={pic} className="op-pic" style={first ? undefined : { clipPath: 'circle(0)' }}>
        {children}
      </div>
    </div>
  )
}
