'use client'

import { useState } from 'react'
import { gbp, priceMessage } from '@/lib/team/copy'
import { CopyButton, useTeam, waLink } from '../ui'

type Pay = 'monthly' | 'yearly'

/** Pick a plan and how it is paid, see what they pay, send them the price. */
export function PriceMode() {
  const { kit, viewer, ask } = useTeam()
  const [slug, setSlug] = useState(kit.packages[0]?.slug ?? 'pro')
  const [pay, setPay] = useState<Pay>('monthly')
  const p = kit.packages.find((x) => x.slug === slug) ?? kit.packages[0]
  const message = priceMessage(kit, { pkg: p.slug, pay })
  const seller = viewer.me.role !== 'admin'

  return (
    <div className="tk-stack">
      <div className="tk-opts" role="radiogroup" aria-label="Plan">
        {kit.packages.map((k) => (
          <label key={k.slug} className="tk-opt">
            <input type="radio" name="tk-pkg" checked={k.slug === p.slug} onChange={() => setSlug(k.slug)} />
            <span className="tk-opt-t">
              <b>
                {k.name}
                {k.badge && <em>{k.badge}</em>}
              </b>
              <small>{k.highlights[0]}</small>
            </span>
            <span className="tk-opt-p">
              {k.variable && <small>from</small>}
              {gbp(k.monthly)}
              <small>a month</small>
            </span>
          </label>
        ))}
      </div>

      {p.setup === null || p.yearly === null ? (
        <section className="tk-box">
          <h2 className="tk-h">Che prices this one</h2>
          <p className="tk-p">
            {p.name} starts from {gbp(p.monthly)} a month. He quotes the setup and monthly price before anything starts.
          </p>
          {seller && (
            <div className="tk-row">
              <button type="button" className="btn small solid" onClick={() => ask('price')}>
                Ask Che for a price
              </button>
            </div>
          )}
        </section>
      ) : (
        <>
          <div>
            <h2 className="tk-h">How do they pay?</h2>
            <div className="tk-opts" role="radiogroup" aria-label="How they pay">
              <label className="tk-opt">
                <input type="radio" name="tk-pay" checked={pay === 'monthly'} onChange={() => setPay('monthly')} />
                <span className="tk-opt-t">
                  <b>Monthly</b>
                  <small>Taken on the 1st.</small>
                </span>
                <span className="tk-opt-p">
                  {gbp(p.monthly)}
                  <small>a month</small>
                </span>
              </label>
              <label className="tk-opt">
                <input type="radio" name="tk-pay" checked={pay === 'yearly'} onChange={() => setPay('yearly')} />
                <span className="tk-opt-t">
                  <b>Yearly</b>
                  <small>Paid up front, a bit cheaper.</small>
                </span>
                <span className="tk-opt-p">
                  {gbp(p.yearly)}
                  <small>a year</small>
                </span>
              </label>
            </div>
          </div>

          <section className="tk-sum" aria-live="polite">
            <p>
              <span>To start</span>
              <b>{gbp(p.setup)}</b>
              <i>setup, before we build</i>
            </p>
            <p>
              <span>Then</span>
              <b>{gbp(pay === 'monthly' ? p.monthly : p.yearly)}</b>
              <i>{pay === 'monthly' ? 'a month' : 'a year, up front'}</i>
            </p>
          </section>
        </>
      )}

      <div className="tk-row">
        <a className="btn solid" href={waLink(message)} target="_blank" rel="noopener noreferrer">
          Send on WhatsApp
        </a>
        <CopyButton text={message} className="btn">
          Copy
        </CopyButton>
      </div>
    </div>
  )
}
