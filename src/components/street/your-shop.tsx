'use client'

import { useBrief } from '@/lib/brief'
import type { Light } from '@/lib/day'
import { TRADES, YOURS } from '@/lib/models'
import { PAINTS } from '@/lib/street'
import { useT } from '../lang-provider'
import { Building } from './shop'

/** The empty shop. Once it has a name (lib/brief.ts) the lights are on, the sign is painted and there is a website in the window. */
export function YourShop({ lights, sizes, eager }: { lights: Light[]; sizes: string; eager?: boolean }) {
  const t = useT()
  const b = useBrief()
  const name = b.name.trim()
  const paint = PAINTS.find((p) => p.id === b.paint) ?? PAINTS[0]
  const trade = TRADES.find((x) => x.slug === b.trade)
  const [line, button] = trade ? YOURS[trade.slug] : (['Open for business', 'Get in touch'] as const)
  // Expanded capitals and small letters come out about .72 of their size wide.
  const size = Math.min(4.3, 80 / (Math.max(4, name.length) * 0.72))
  return (
    <div className="ys" style={{ '--paint': paint.c, '--paint-ink': paint.ink } as React.CSSProperties}>
      <Building slug="yours" lights={lights} sizes={sizes} eager={eager} />
      <div className="bd-sign ys-name ys-ghost" style={{ zIndex: 3 }} data-on={name ? undefined : ''} aria-hidden="true">
        {t('Your name here')}
      </div>
      <div className="ys-in" style={{ zIndex: 4 }} data-on={name ? '' : undefined} aria-hidden="true">
        {name && <Building slug="yours-on" lights={lights} sizes={sizes} />}
        <div className="bd-sign ys-paint" />
        <div className="bd-sign ys-name" style={{ fontSize: `${size.toFixed(2)}cqw` }}>
          {name}
        </div>
        <div className="bd-win ys-web">
          <i>
            <b>{name}</b>
            <u>
              <span>{t('Prices')}</span>
              <span>{t('Find us')}</span>
            </u>
          </i>
          <strong>{t(line)}</strong>
          <em>{t(button)}</em>
        </div>
      </div>
    </div>
  )
}
