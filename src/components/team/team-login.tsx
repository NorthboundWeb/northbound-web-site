'use client'

import { useActionState, useState } from 'react'
import { signIn, type SignInState } from '@/app/team/actions'
import { useStored } from './ui'

/** What to tell whoever lands here before the kit is fully set up. */
export type LoginHint = 'ready' | 'first' | 'nocode' | 'shortcode' | 'nodb' | 'dberror'

const HINTS: Record<Exclude<LoginHint, 'ready'>, string> = {
  first: 'First time here? Che: sign in with your name and the setup code you put in Vercel. That makes your account.',
  nocode: 'Nearly ready. Che: add TEAM_CODE in Vercel (12 characters or more) and redeploy, then sign in here with your name and that code.',
  shortcode: 'Nearly ready. Che: the TEAM_CODE in Vercel is too short to be safe. Make it 12 characters or more, redeploy, then sign in here with your name and that code.',
  nodb: 'Nearly ready. The team area needs its database connected. Che: the steps are in TEAM-SETUP.md.',
  dberror: 'The team area can’t reach its database right now. Try again in a minute.',
}

export function TeamLogin({ hint }: { hint: LoginHint }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, { message: '' })
  const [show, setShow] = useState(false)
  // The name is remembered on this phone, so next time it is only the code to type.
  const [remembered, setRemembered] = useStored<string>('nb-team-name', '')
  const [typed, setTyped] = useState<string | null>(null)
  const name = typed ?? remembered
  const blocked = hint === 'nodb' || hint === 'dberror'
  return (
    <div className="tk tk-login" data-noswipe>
      <main id="main" className="tk-login-in step-in">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="tk-login-mark" src="/brand/mark.png" alt="Northbound Web" width={92} height={40} />
        <h1 className="tk-login-h">Sales Kit</h1>
        <p className="tk-login-sub">Sign in with your name and your code.</p>
        {!blocked && (
          <form action={action} className="tk-login-form" onSubmit={() => setRemembered(name.trim())}>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="tk-hp" aria-hidden="true" />
            <div className="field">
              <label htmlFor="tk-name">Your name</label>
              <input id="tk-name" name="name" type="text" autoComplete="username" autoCapitalize="words" required maxLength={40} placeholder="e.g. Lola" value={name} onChange={(e) => setTyped(e.target.value)} aria-invalid={!!state.message} />
            </div>
            <div className="field">
              <label htmlFor="tk-code">Your code</label>
              <div className="tk-codebox">
                <input id="tk-code" name="code" type={show ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} required maxLength={64} aria-invalid={!!state.message} aria-describedby={state.message ? 'tk-login-err' : undefined} />
                <button type="button" className="tk-eye" aria-pressed={show} onClick={() => setShow((v) => !v)}>
                  {show ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <button type="submit" className="btn solid tk-login-btn" disabled={pending}>
              {pending ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}
        {state.message && (
          <p id="tk-login-err" className="err" role="alert">
            {state.message}
          </p>
        )}
        <p className="tk-login-note">{hint === 'ready' ? 'First time? Use the starter code Che sent you. You can change it to your own once you’re in.' : HINTS[hint]}</p>
        <p className="tk-credit">A Northbound Web creation</p>
      </main>
    </div>
  )
}
