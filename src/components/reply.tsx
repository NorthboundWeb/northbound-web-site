'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import Link from '@/components/turn-link'
import { messageOf, partsOf, sendHref, setBrief, useBrief } from '@/lib/brief'
import { useT } from './lang-provider'
import { Ring } from './pen'
import './reply.css'

/** The end of every page is the visitor's side of it: their message to Che, already written from what they have circled. */
export function Reply() {
  const t = useT()
  const brief = useBrief()
  const [edit, setEdit] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)
  const text = messageOf(brief)

  // The writing box is always exactly as tall as the message.
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = '0'
    el.style.height = `${el.scrollHeight}px`
  }, [text, edit])

  return (
    <section className="re" id="message">
      <div className="pg">
        <h2>{t('Here’s your message to me')}</h2>
        {edit ? (
          <textarea ref={box} className="say" aria-label={t('Your message')} value={text} autoFocus onFocus={(e) => e.target.setSelectionRange(text.length, text.length)} onChange={(e) => setBrief({ text: e.target.value })} />
        ) : (
          <p className="say">
            {brief.text === null
              ? partsOf(brief).map((x, i) =>
                  x.hit && x.s.length < 24 ? (
                    <span key={i} className="re-hit">
                      {x.s}
                      <Ring />
                    </span>
                  ) : (
                    <span key={i}>{x.s}</span>
                  )
                )
              : text}
          </p>
        )}
        <div className="re-go">
          <a className="btn" href={sendHref(brief)} target="_blank" rel="noopener noreferrer">
            {t('Send on WhatsApp')}
          </a>
          <button type="button" className="go" onClick={() => setEdit(!edit)}>
            {edit ? t('Done') : t('Change the words')}
          </button>
          <Link href="/start" className="go">
            {t('Send photos and details instead')}
          </Link>
        </div>
        <p className="more">{t('This opens WhatsApp with the message typed out. Nothing goes anywhere until you press send there, and I won’t ring you.')}</p>
      </div>
    </section>
  )
}
