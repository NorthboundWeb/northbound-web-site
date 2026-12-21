'use client'

import { useMemo, useState } from 'react'
import { RULES, answers, script } from '@/lib/team/copy'
import { MODES } from '@/lib/team/types'
import { CopyButton, useTeam, waLink } from '../ui'

const TABS = [
  ['say', 'Say'],
  ['answers', 'Answers'],
  ['sites', 'Sites'],
] as const
type Tab = (typeof TABS)[number][0]

/** What to say, what to say back, and sites to put in their hand. */
export function PitchMode() {
  const { kit, go } = useTeam()
  const [tab, setTab] = useState<Tab>('say')
  const [open, setOpen] = useState<number | null>(null)
  const qa = useMemo(() => answers(kit), [kit])
  const line = script(kit)
  const c = kit.contact
  const startMsg = `Here’s the link to start the free model of your website: ${c.startHost}. It takes a couple of minutes and goes straight to Che. The model is free. You only pay if you want the final site.`

  return (
    <>
      <div className="tk-seg" role="group" aria-label="Pitch sections">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'say' && (
        <div className="tk-stack tk-in">
          <section className="tk-box">
            <p className="tk-say">“{line}”</p>
            <div className="tk-row">
              <CopyButton text={line} />
            </div>
          </section>
          <ul className="tk-rules">
            {RULES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'answers' && (
        <div className="tk-qa tk-in">
          {qa.map((item, i) => (
            <div key={item.q} className="tk-q" data-open={open === i}>
              <button type="button" aria-expanded={open === i} aria-controls={`tk-a-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                <span>{item.q}</span>
                <i aria-hidden="true" />
              </button>
              <div className="tk-a" id={`tk-a-${i}`} role="region" aria-label={item.q}>
                <div>
                  <p>{item.a}</p>
                  {item.mode && (
                    <button type="button" className="btn small" onClick={() => go(item.mode as (typeof MODES)[number]['id'])}>
                      Open {MODES.find((m) => m.id === item.mode)?.label}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'sites' && (
        <div className="tk-stack tk-in">
          <section className="tk-real">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/team/levels-phone.jpg" alt="The Levels Bricklaying website on a phone" width={390} height={844} loading="lazy" />
            <div>
              <p className="tk-tag">A real client</p>
              <h2 className="tk-h big">Levels Bricklaying</h2>
              <a className="btn solid" href="https://levelsbricklaying.site" target="_blank" rel="noopener noreferrer">
                Open the site
              </a>
            </div>
          </section>

          <section>
            <h2 className="tk-h">Concept sites</h2>
            <p className="tk-p tk-lead">Made-up businesses that show what we build. Each page says so.</p>
            <ul className="tk-demos">
              {kit.demos.map((d) => (
                <li key={d.slug}>
                  <a href={`${c.siteUrl}/demos/${d.slug}`} target="_blank" rel="noopener noreferrer">
                    <i style={{ background: d.accent }} aria-hidden="true" />
                    <span>
                      <b>{d.trade}</b>
                      <small>{d.name}</small>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="tk-box">
            <h2 className="tk-h">They’d rather start it themselves?</h2>
            <p className="tk-p">Send them our start page. It asks about the business and sends it to Che.</p>
            <div className="tk-row">
              <a className="btn small solid" href={waLink(startMsg)} target="_blank" rel="noopener noreferrer">
                Send the link
              </a>
              <CopyButton text={c.startUrl}>Copy link</CopyButton>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
