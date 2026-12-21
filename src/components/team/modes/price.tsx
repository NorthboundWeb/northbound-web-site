'use client'

import { useState } from 'react'
import { gbp, priceMessage } from '@/lib/team/copy'
import { CopyButton, useTeam, waLink } from '../ui'

type Care = 'none' | 'monthly' | 'yearly'

/** Pick a website and how it's looked after, see what they pay, send them the price. */
export function PriceMode() {
  const { kit, viewer, ask } = useTeam()
  const [slug, setSlug] = useState(kit.packages[0]?.slug ?? 'pro')
  const [care, setCare] = useState<Care>('none')
  const p = kit.packages.find((x) => x.slug === slug) ?? kit.packages[0]
  const m = kit.management
  const paidCare: Care = p.variable ? 'none' : care
  const message = priceMessage(kit, { pkg: p.slug, care: paidCare })
  const seller = viewer.me.role !== 'admin'

  return (
    <div className="tk-stack">
      <div className="tk-opts" role="radiogroup" aria-label="Website">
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
              {gbp(k.price)}
            </span>
          </label>
        ))}
      </div>

      {p.variable ? (
        <section className="tk-box">
          <h2 className="tk-h">Che prices this one</h2>
          <p className="tk-p">
            {p.name} builds start from {gbp(p.price)}. He agrees the price with the customer before any work is charged.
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
            <h2 className="tk-h">Looked after?</h2>
            <div className="tk-opts" role="radiogroup" aria-label="Having it looked after">
              <label className="tk-opt">
                <input type="radio" name="tk-care" checked={care === 'none'} onChange={() => setCare('none')} />
                <span className="tk-opt-t">
                  <b>No, just the website</b>
                </span>
                <span className="tk-opt-p">{gbp(0)}</span>
              </label>
              <label className="tk-opt">
                <input type="radio" name="tk-care" checked={care === 'monthly'} onChange={() => setCare('monthly')} />
                <span className="tk-opt-t">
                  <b>Monthly</b>
                  <small>Hosting, upkeep and up to 2 hours of changes.{p.freeMonth ? ' First month free.' : ''}</small>
                </span>
                <span className="tk-opt-p">
                  {gbp(m.monthly)}
                  <small>a month</small>
                </span>
              </label>
              <label className="tk-opt">
                <input type="radio" name="tk-care" checked={care === 'yearly'} onChange={() => setCare('yearly')} />
                <span className="tk-opt-t">
                  <b>Yearly</b>
                  <small>The same, paid up front.</small>
                </span>
                <span className="tk-opt-p">
                  {gbp(m.yearly)}
                  <small>a year</small>
                </span>
              </label>
            </div>
          </div>

          <section className="tk-sum" aria-live="polite">
            <p>
              <span>They pay</span>
              <b>{gbp(p.price)}</b>
              <i>once, if they like their free model</i>
            </p>
            {care !== 'none' && (
              <p>
                <span>Then</span>
                <b>{gbp(care === 'monthly' ? m.monthly : m.yearly)}</b>
                <i>
                  {care === 'monthly' ? 'a month' : 'a year'}
                  {care === 'monthly' && p.freeMonth ? ', first month free' : ''}
                </i>
              </p>
            )}
          </section>
          {care === 'monthly' && p.freeMonth && <p className="note">{kit.freeMonthTerms}</p>}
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
