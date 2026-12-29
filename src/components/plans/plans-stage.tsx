'use client'

import { useEffect, useRef } from 'react'

/**
 * Everything that moves on the plan comparison. It works on the server-drawn
 * markup from plans.tsx: the sun springs to the chosen plan (or is dragged),
 * its reflection trails down the table, and pressing a feature (or resting the
 * mouse on it for two seconds) lets its explanation fly out of the words.
 * One explanation is open at a time and the page is never scrolled under you.
 */
type Props = { summaries: string[][]; names: string[]; links: string[][]; children: React.ReactNode }

export function PlansStage({ summaries, names, links, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const off = new AbortController()
    const signal = off.signal
    const $ = <E extends Element = HTMLElement>(s: string, el: ParentNode = root) => el.querySelector(s) as E
    const $$ = <E extends Element = HTMLElement>(s: string, el: ParentNode = root) => [...el.querySelectorAll(s)] as E[]
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
    const out = (t: number) => 1 - (1 - t) ** 3

    const table = $('.pl-tb')
    const heads = $$<HTMLButtonElement>('.pl-hd button')
    const sky = $('.pl-sky')
    const track = $('.pl-sky .pl-track')
    const sun = $('.pl-sun')
    const disc = $('.pl-disc')
    const glow = $('.pl-glow')
    const lights = $$('.pl-sky-glow, .pl-water')
    const glints = $$('.pl-t.pl-r')

    /* pos is where the sun stands: 0 Pro, 1 Ultimate, 2 Custom, and anything between */
    let pos = 1, vel = 0, goal = 1, cur = 2, born = 0, last = 0, raf = 0
    let drag: { x: number; from: number; w: number; at: number; moved: boolean } | null = null
    const lag = glints.map(() => 1)
    const height = (p: number) => Math.min(0.9, 0.56 + 0.14 * p)
    const place = (el: HTMLElement, p: number, extra = '') => {
      el.style.transform = `translateX(${((p - 1) * 100).toFixed(2)}%)${extra}`
    }

    function step(now: number) {
      const dt = clamp((now - last) / 1000, 0.001, 0.032)
      last = now
      if (!drag) {
        if (calm) {
          pos = goal
          vel = 0
        } else {
          vel += (190 * (goal - pos) - 26 * vel) * dt
          pos += vel * dt
        }
      }
      const up = calm ? 1 : out(clamp((now - born) / 2600, 0, 1))
      let busy = !!drag || up < 1 || Math.abs(goal - pos) > 0.0005 || Math.abs(vel) > 0.003
      place(sun, pos)
      place(glow, pos)
      lights.forEach((el) => place(el, pos))
      glow.style.opacity = String(up)
      disc.style.transform = `translateY(${((1 - height(pos) * up) * 100).toFixed(2)}%)`
      let lead = pos
      glints.forEach((el, i) => {
        lag[i] += (lead - lag[i]) * (calm ? 1 : 1 - Math.exp(-dt / 0.022))
        const behind = Math.abs(lead - lag[i])
        const grown = calm ? 1 : out(clamp((now - born - 1300 - i * 75) / 700, 0, 1))
        place(el, lag[i], ` scaleX(${(grown * (1 + Math.min(0.55, behind * 3))).toFixed(3)})`)
        if (grown < 1 || behind > 0.0005) busy = true
        lead = lag[i]
      })
      raf = busy ? requestAnimationFrame(step) : 0
    }
    const run = () => {
      if (!raf && born) {
        last = performance.now()
        raf = requestAnimationFrame(step)
      }
    }

    const fade = (el: HTMLElement, text: () => string) => {
      if (calm || !el.animate) {
        el.textContent = text()
        return
      }
      el.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(5px)' }], { duration: 110, fill: 'forwards' }).onfinish = () => {
        el.textContent = text()
        el.animate([{ opacity: 0, filter: 'blur(5px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 200, fill: 'forwards' })
      }
    }

    /* paying monthly (0) or annually (1) */
    let annual = 0
    const say = () => {
      fade($('.pl-sum'), () => summaries[cur - 1][annual])
      fade($('.pl-fsum'), () => summaries[cur - 1][annual])
      $<HTMLAnchorElement>('.pl-go').href = links[cur - 1][annual]
    }
    const bill = $('.pl-bill')
    $$<HTMLButtonElement>('button', bill).forEach((b, i, all) => {
      b.addEventListener(
        'click',
        () => {
          if (i === annual) return
          annual = i
          root.classList.toggle('pl-annual', i === 1)
          all.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)))
          say()
        },
        { signal },
      )
    })

    function choose(n: number) {
      const changed = n !== cur
      cur = n
      goal = n - 1
      table.dataset.s = String(n)
      heads.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === n)))
      if (changed) {
        fade($('.pl-who'), () => names[cur - 1])
        say()
      }
      if (!calm) $('strong', heads[n - 1]).animate?.([{ scale: 1 }, { scale: 1.07 }, { scale: 1 }], { duration: 300, easing: 'ease-out' })
      run()
    }
    table.addEventListener(
      'click',
      (e) => {
        const c = (e.target as Element).closest('.pl-c')
        if (c) choose(c.classList.contains('pl-c1') ? 1 : c.classList.contains('pl-c2') ? 2 : 3)
      },
      { signal },
    )

    /* or drag the sun */
    const band = (o: number) => 0.34 * (1 - 1 / (o * 1.7 + 1))
    sky.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button > 0 || !born) return
        drag = { x: e.clientX, from: pos, w: track.clientWidth / 3, at: e.timeStamp, moved: false }
        vel = 0
        sky.setPointerCapture(e.pointerId)
        run()
      },
      { signal },
    )
    sky.addEventListener(
      'pointermove',
      (e) => {
        if (!drag) return
        const by = (e.clientX - drag.x) / drag.w
        if (Math.abs(by) > 0.05) drag.moved = true
        let p = drag.from + by
        if (p < 0) p = -band(-p)
        else if (p > 2) p = 2 + band(p - 2)
        const dt = Math.max(8, e.timeStamp - drag.at) / 1000
        vel = clamp(vel * 0.5 + ((p - pos) / dt) * 0.5, -7, 7)
        pos = p
        drag.at = e.timeStamp
        const n = Math.round(clamp(p, 0, 2)) + 1
        if (n !== cur) choose(n)
      },
      { signal },
    )
    const drop = (e: PointerEvent) => {
      if (!drag) return
      const tapped = !drag.moved && e.type === 'pointerup'
      drag = null
      if (tapped) {
        const r = track.getBoundingClientRect()
        choose(clamp(Math.floor(((e.clientX - r.left) / r.width) * 3), 0, 2) + 1)
      } else {
        goal = cur - 1
        run()
      }
    }
    sky.addEventListener('pointerup', drop, { signal })
    sky.addEventListener('pointercancel', drop, { signal })

    /* what a feature means: one at a time, and the page stays where it is */
    const folds: ((pressed: HTMLElement) => void)[] = []
    const timers: ReturnType<typeof setTimeout>[] = []
    const anchorBefore = document.documentElement.style.overflowAnchor
    document.documentElement.style.overflowAnchor = 'none'
    /* never let the page get shorter than what is on screen, or the browser would shift the view */
    const keepRoom = () => {
      document.body.style.minHeight = `${Math.ceil(scrollY + innerHeight)}px`
    }

    $$('.pl-f').forEach((f, index) => {
      const q = $('.pl-q', f)
      const tx = $('.pl-tx', f)
      const zone = f.querySelector<HTMLElement>('.pl-lb') ?? f
      const words = $$('.pl-p i', f)
      let byHover = false
      const stop = () => {
        clearTimeout(timers[index])
        f.classList.remove('pl-wait')
      }
      const open = () => f.classList.contains('pl-on')
      const hide = () => {
        f.classList.remove('pl-on')
        q.setAttribute('aria-expanded', 'false')
        byHover = false
      }
      /* one that is wholly above the screen is folded at once and the scroll matched, so nothing you can see changes */
      const fold = (pressed: HTMLElement) => {
        if (!open()) return
        if ($('.pl-p', f).getBoundingClientRect().bottom > 0) return hide()
        const top = pressed.getBoundingClientRect().top
        f.classList.add('pl-now')
        hide()
        scrollBy({ top: pressed.getBoundingClientRect().top - top, behavior: 'instant' })
        requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('pl-now')))
      }
      folds.push(fold)
      const show = (hover: boolean) => {
        keepRoom()
        folds.forEach((other) => {
          if (other !== fold) other(q)
        })
        words.forEach((w, k) => {
          w.style.setProperty('--x', `${Math.round((tx.offsetWidth * 0.85 * k) / words.length - w.offsetLeft)}px`)
          w.style.setProperty('--y', `${Math.round(-w.offsetTop - 30)}px`)
          w.style.setProperty('--w', `${k * 11}ms`)
        })
        void f.offsetHeight
        byHover = hover
        f.classList.add('pl-on')
        q.setAttribute('aria-expanded', 'true')
      }
      q.addEventListener(
        'pointerenter',
        (e) => {
          if (e.pointerType !== 'mouse' || open()) return
          f.classList.add('pl-wait')
          timers[index] = setTimeout(() => {
            stop()
            show(true)
          }, 2000)
        },
        { signal },
      )
      q.addEventListener('pointerleave', stop, { signal })
      zone.addEventListener(
        'pointerleave',
        () => {
          if (open() && byHover) hide()
        },
        { signal },
      )
      q.addEventListener(
        'click',
        () => {
          stop()
          if (!open()) show(false)
          else if (byHover) byHover = false
          else {
            keepRoom()
            hide()
          }
        },
        { signal },
      )
      f.addEventListener(
        'keydown',
        (e) => {
          if (e.key === 'Escape' && open()) hide()
        },
        { signal },
      )
    })

    /* the message button: small until pressed */
    const float = $('.pl-float')
    const fbtn = $<HTMLButtonElement>('.pl-fbtn')
    const setFloat = (open: boolean) => {
      float.classList.toggle('pl-open', open)
      fbtn.setAttribute('aria-expanded', String(open))
    }
    fbtn.addEventListener('click', () => setFloat(!float.classList.contains('pl-open')), { signal })
    /* pressing elsewhere closes it, but choosing a plan just changes what it says */
    document.addEventListener(
      'click',
      (e) => {
        const t = e.target as Element
        if (!t.closest('.pl-float, .pl-tb, .pl-sky')) setFloat(false)
      },
      { signal },
    )
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') setFloat(false)
      },
      { signal },
    )

    /* the little sun beside Work system comes up when you reach it */
    const small = $('.pl-sunny')
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        small.classList.add('pl-up')
        seen.disconnect()
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    seen.observe(small.parentElement as Element)

    /* the sunrise starts when the site's opening curtain has lifted */
    root.classList.add('pl-ready')
    const rise = () => {
      born = performance.now()
      root.classList.add('pl-risen')
      run()
    }
    const first = document.documentElement.dataset.nbIntro !== 'seen'
    const start = setTimeout(rise, first && !calm ? 4300 : 150)

    return () => {
      off.abort()
      seen.disconnect()
      clearTimeout(start)
      timers.forEach(clearTimeout)
      cancelAnimationFrame(raf)
      raf = 0
      document.documentElement.style.overflowAnchor = anchorBefore
      document.body.style.minHeight = ''
    }
  }, [summaries, names, links])

  return (
    <div className="pl" ref={ref}>
      {children}
    </div>
  )
}
