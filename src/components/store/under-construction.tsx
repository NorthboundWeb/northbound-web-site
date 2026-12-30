'use client'

import Link from '@/components/turn-link'
import { useActionState, useState } from 'react'
import { unlockStore, type UnlockState } from '@/app/store/actions'
import { useT } from '../lang-provider'

/** What visitors without the admin code see at /store. Plain on purpose. */
export function UnderConstruction() {
  const t = useT()
  const [showCode, setShowCode] = useState(false)
  const [state, action, pending] = useActionState<UnlockState, FormData>(unlockStore, { status: 'idle', message: '' })

  return (
    <section className="pg head st-uc" aria-labelledby="st-uc-h">
      <h1 id="st-uc-h" className="say">
        {t('The store isn’t open yet.')}
      </h1>
      <p className="more">
        {t('Everything else on the site works as normal. You can')}{' '}
        <Link className="go" href="/services">
          {t('see the plans')}
        </Link>{' '}
        {t('or')}{' '}
        <Link className="go" href="/start">
          {t('start a project')}
        </Link>{' '}
        {t('today.')}
      </p>

      <div className="st-uc-code">
        {!showCode ? (
          <button type="button" className="st-uc-link" onClick={() => setShowCode(true)}>
            {t('Have a code?')}
          </button>
        ) : (
          <form action={action} className="st-uc-form" noValidate>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="sr" aria-hidden="true" />
            <label htmlFor="st-code" className="sr">
              {t('Admin code')}
            </label>
            <input id="st-code" name="code" type="password" autoComplete="off" autoFocus placeholder={t('Admin code')} />
            <button type="submit" className="btn dark" disabled={pending}>
              {pending ? t('Checking…') : t('Unlock')}
            </button>
            {state.status === 'error' && (
              <p className="st-uc-err" role="alert">
                {state.message}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  )
}
