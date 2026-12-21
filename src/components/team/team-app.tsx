'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { changeCode, loadClients, signOutAction, viewAsAction } from '@/app/team/actions'
import type { Kit } from '@/lib/team/kit'
import { MODES, MODE_COLOUR, isMode, type ChatKind, type Client, type Member, type ModeId, type Viewer } from '@/lib/team/types'
import { ChatStore } from './chat-store'
import { ChatMode } from './modes/chat'
import { CheckMode } from './modes/check'
import { ClientsMode } from './modes/clients'
import { PitchMode } from './modes/pitch'
import { PriceMode } from './modes/price'
import { ModeIcon, Sheet, TeamCtx, useHydrated, useStored, useTeam, type RequestDraft, type TeamState } from './ui'

/**
 * The team Sales Kit: five modes behind one tab bar.
 *
 * Switching mode is meant to be impossible to miss: the header changes colour
 * with a wipe from the side of the tab you pressed, the big title swaps, the
 * page slides in from the same side and the tab pill glides across. All of it
 * finishes in under half a second, and none of it runs for people who have
 * asked their phone for less motion.
 *
 * Every mode stays mounted while you switch, so a half-typed client or a
 * finished website check is still there when you come back.
 */
export function TeamApp({ viewer, kit, initialClients, initialMembers, initialUnread }: { viewer: Viewer; kit: Kit; initialClients: Client[]; initialMembers: Member[]; initialUnread: number }) {
  const [storedMode, setStoredMode] = useStored<string>('nb-team-mode', 'pitch')
  const mode: ModeId = isMode(storedMode) ? storedMode : 'pitch'
  const [from, setFrom] = useState<ModeId | null>(null)
  const [clients, setClients] = useState(initialClients)
  const [members, setMembers] = useState(initialMembers)
  const [openClient, setOpenClient] = useState<string | null>(null)
  const [focusN, setFocusN] = useState(0)
  const [request, setRequest] = useState<RequestDraft | null>(null)
  const [toastMsg, setToastMsg] = useState<{ text: string; n: number } | null>(null)
  const [meOpen, setMeOpen] = useState(false)
  const [switching, setSwitching] = useState('')
  const [codeSet, setCodeSet] = useState(false)
  // "Keep this code for now" lasts for this sign-in. After signing in again (a new starter code, say) the offer comes back.
  const [keptFor, setKeptFor] = useStored<string>(`nb-team-keepcode:${viewer.me.id}`, '')
  const keptCode = keptFor === viewer.me.since
  const keepCode = () => setKeptFor(viewer.me.since)
  const [, startTransition] = useTransition()
  const hydrated = useHydrated()
  const runCheck = useRef<((url: string, clientId?: string) => void) | null>(null)
  const lastLoad = useRef(0)
  const isOwner = viewer.me.role === 'admin'
  const ownerHome = isOwner && !viewer.viewingAs
  // A seller has one conversation (with the owner). The owner has one per team member: the one whose page he is on, or his pick.
  const [chat] = useState(() => new ChatStore(isOwner, isOwner ? (viewer.viewingAs ? viewer.page.id : null) : viewer.me.id, initialUnread))
  const unread = useSyncExternalStore(
    chat.subscribe,
    () => chat.get().unread,
    () => initialUnread,
  )

  const toast = useCallback((text: string) => setToastMsg((t) => ({ text, n: (t?.n ?? 0) + 1 })), [])

  useEffect(() => {
    if (!toastMsg) return
    const id = setTimeout(() => setToastMsg(null), 2800)
    return () => clearTimeout(id)
  }, [toastMsg])

  useEffect(() => {
    chat.listen({ incoming: (who) => toast(`New message from ${who}`), clients: setClients, notice: toast })
    chat.start()
    return () => chat.stop()
  }, [chat, toast])

  useEffect(() => {
    chat.setShowing(mode === 'chat')
  }, [chat, mode])

  // With the kit left open in another tab, the tab's title shows how many messages are waiting.
  useEffect(() => {
    const bare = (t: string) => t.replace(/^\(\d+\+?\) /, '')
    const apply = () => {
      const want = (unread > 0 ? `(${unread > 9 ? '9+' : unread}) ` : '') + bare(document.title)
      if (document.title !== want) document.title = want
    }
    apply()
    // The page's own title can be written after this runs (it is streamed in), so keep the count on it.
    const watch = new MutationObserver(apply)
    watch.observe(document.head, { childList: true, subtree: true, characterData: true })
    return () => {
      watch.disconnect()
      const plain = bare(document.title)
      if (document.title !== plain) document.title = plain
    }
  }, [unread])

  // Pick up clients added on another phone when you come back to the kit.
  useEffect(() => {
    lastLoad.current = Date.now()
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || Date.now() - lastLoad.current < 45_000) return
      lastLoad.current = Date.now()
      loadClients()
        .then((r) => {
          if (r.ok) setClients(r.clients)
        })
        .catch(() => {})
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  const go = useCallback(
    (next: ModeId, opts?: { checkUrl?: string; clientId?: string }) => {
      if (next !== mode) {
        setFrom(mode)
        setStoredMode(next)
      }
      // Every mode opens at its top. Tapping Chat while you're already on it takes you to the newest message instead.
      window.scrollTo({ top: next === 'chat' && mode === 'chat' ? document.documentElement.scrollHeight : 0 })
      if (opts?.checkUrl) runCheck.current?.(opts.checkUrl, opts.clientId)
    },
    [mode, setStoredMode],
  )

  const showClient = useCallback(
    (id: string) => {
      setOpenClient(id)
      setFocusN((n) => n + 1)
      go('clients')
      // A client saved since this page loaded (a request that has just come in) won't be in the list yet.
      if (!clients.some((c) => c.id === id)) {
        loadClients()
          .then((r) => {
            if (r.ok) setClients(r.clients)
          })
          .catch(() => {})
      }
    },
    [clients, go],
  )

  const ask = useCallback(
    (kind: Exclude<ChatKind, 'text'>, clientId?: string) => {
      setRequest({ kind, clientId: clientId ?? null })
      go('chat')
    },
    [go],
  )

  const openPage = useCallback(
    (memberId: string | null, name?: string) => {
      setSwitching(memberId ? `Opening ${name ?? 'their'}’s page…` : 'Back to your page…')
      startTransition(async () => {
        const r = await viewAsAction(memberId)
        if (r && !r.ok) {
          setSwitching('')
          toast(r.message)
        }
      })
    },
    [toast],
  )

  const state = useMemo<TeamState>(
    () => ({ viewer, kit, ownerHome, clients, setClients, members, setMembers, openClient, setOpenClient, showClient, go, chat, request, setRequest, ask, toast, openPage }),
    [viewer, kit, ownerHome, clients, members, openClient, showClient, go, chat, request, ask, toast, openPage],
  )

  const idx = MODES.findIndex((m) => m.id === mode)
  const info = MODES[idx]
  const dir = from ? (idx > MODES.findIndex((m) => m.id === from) ? 1 : -1) : 0
  const colour = MODE_COLOUR[mode]
  const askForCode = hydrated && viewer.me.firstCode && !viewer.viewingAs && !codeSet && !keptCode
  const style = { '--mode': colour.deep, '--mode-soft': colour.soft, '--dx': `${dir * 28}px`, '--i': idx } as React.CSSProperties
  const purpose =
    mode === 'clients' && ownerHome
      ? 'Everyone’s clients, and your team.'
      : mode === 'clients' && viewer.viewingAs
        ? `Everyone ${viewer.page.name} has spoken to.`
        : mode === 'chat' && ownerHome
          ? 'Requests and messages from your team.'
          : mode === 'chat' && viewer.viewingAs
            ? `You and ${viewer.page.name}.`
            : info.purpose

  return (
    <TeamCtx.Provider value={state}>
      {/* data-noswipe: the site's swipe-right-to-go-back would take a seller off the kit mid-pitch. */}
      <div className="tk" data-mode={mode} data-noswipe style={style}>
        <div className="tk-head">
          {viewer.viewingAs && (
            <div className="tk-as" role="status">
              <span>
                You’re on <b>{viewer.page.name}’s</b> page
              </span>
              <button type="button" onClick={() => openPage(null)}>
                Back to mine
              </button>
            </div>
          )}

          <header className="tk-top">
            {from && <span key={`old-top-${mode}`} className={`tk-old ${dir > 0 ? 'to-left' : 'to-right'}`} style={{ background: MODE_COLOUR[from].deep }} aria-hidden="true" />}
            <div className="tk-top-in">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="tk-mark" src="/brand/mark.png" alt="Northbound Web" width={46} height={20} />
              <span className="tk-where" key={mode}>
                <ModeIcon mode={mode} size={18} />
                {info.label}
              </span>
              <button type="button" className="tk-me" aria-label={`Your account, ${viewer.me.name}`} onClick={() => setMeOpen(true)}>
                {viewer.me.name.charAt(0).toUpperCase()}
              </button>
            </div>
          </header>
        </div>

        <section className="tk-band" aria-label={info.label}>
          {from && <span key={`old-${mode}`} className={`tk-old ${dir > 0 ? 'to-left' : 'to-right'}`} style={{ background: MODE_COLOUR[from].deep }} aria-hidden="true" />}
          <div className={`tk-band-in ${from ? 'swap' : ''}`} key={mode}>
            <h1>
              <ModeIcon mode={mode} size={36} />
              {info.label}
            </h1>
            <p>{purpose}</p>
          </div>
        </section>
        {from && <span key={`flash-${mode}`} className="tk-flash" aria-hidden="true" />}

        <main id="main" className="tk-main">
          <div className="tk-panel" role="tabpanel" id="tk-panel-pitch" aria-labelledby="tk-tab-pitch" hidden={mode !== 'pitch'}>
            <PitchMode />
          </div>
          <div className="tk-panel" role="tabpanel" id="tk-panel-check" aria-labelledby="tk-tab-check" hidden={mode !== 'check'}>
            <CheckMode runRef={runCheck} />
          </div>
          <div className="tk-panel" role="tabpanel" id="tk-panel-price" aria-labelledby="tk-tab-price" hidden={mode !== 'price'}>
            <PriceMode />
          </div>
          <div className="tk-panel" role="tabpanel" id="tk-panel-clients" aria-labelledby="tk-tab-clients" hidden={mode !== 'clients'}>
            {/* The key resets the filters when another mode asks for one client's card, so it can't be filtered out of sight. */}
            <ClientsMode key={focusN} />
          </div>
          <div className="tk-panel" role="tabpanel" id="tk-panel-chat" aria-labelledby="tk-tab-chat" hidden={mode !== 'chat'}>
            <ChatMode showing={mode === 'chat'} />
          </div>
          <p className="tk-credit">A Northbound Web creation</p>
        </main>

        <nav className="tk-tabs" role="tablist" aria-label="Sales Kit modes">
          <span className="tk-tabs-pill" aria-hidden="true" />
          {MODES.map((m, i) => (
            <button
              key={m.id}
              id={`tk-tab-${m.id}`}
              type="button"
              role="tab"
              className="tk-tab"
              aria-selected={m.id === mode}
              aria-controls={`tk-panel-${m.id}`}
              tabIndex={m.id === mode ? 0 : -1}
              onClick={() => go(m.id)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
                e.preventDefault()
                const next = MODES[(i + (e.key === 'ArrowRight' ? 1 : MODES.length - 1)) % MODES.length]
                go(next.id)
                document.getElementById(`tk-tab-${next.id}`)?.focus()
              }}
            >
              <ModeIcon mode={m.id} />
              <span>{m.label}</span>
              {m.id === 'chat' && unread > 0 && (
                <b className="tk-badge" key={unread}>
                  <span className="tk-vh">, </span>
                  {unread > 9 ? '9+' : unread}
                  <span className="tk-vh"> unread</span>
                </b>
              )}
            </button>
          ))}
        </nav>

        <div className={`tk-toast ${toastMsg ? 'on' : ''}`} role="status" aria-live="polite">
          {toastMsg?.text}
        </div>

        {meOpen && (
          <MeSheet
            canChange={!viewer.viewingAs}
            onClose={() => setMeOpen(false)}
            onCodeSet={() => {
              setCodeSet(true)
              setMeOpen(false)
              toast('Your code is set. Only you know it.')
            }}
          />
        )}

        {askForCode && !meOpen && (
          <Sheet title="Make the code your own" onClose={keepCode}>
            <p className="tk-sheet-p">
              {isOwner
                ? 'You signed in with the setup code. Set your own so only you know it. The setup code still works as a spare key if you ever forget yours.'
                : 'You signed in with the starter code Che gave you. Set your own and only you will know it. Che can’t see it.'}
            </p>
            <CodeForm
              onDone={() => {
                setCodeSet(true)
                toast('Your code is set. Only you know it.')
              }}
            />
            <button type="button" className="tk-link" onClick={keepCode}>
              Keep this code for now
            </button>
          </Sheet>
        )}

        {switching && (
          <div className="tk-switching" role="status">
            <span>{switching}</span>
          </div>
        )}
      </div>
    </TeamCtx.Provider>
  )
}

/** One box and one button: type a new code, save it. */
function CodeForm({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  return (
    <form
      className="tk-codeform"
      onSubmit={(e) => {
        e.preventDefault()
        setErr('')
        start(async () => {
          const r = await changeCode(code)
          if (r.ok) {
            setCode('')
            onDone()
          } else setErr(r.message)
        })
      }}
    >
      <div className="field">
        <label htmlFor="tk-newcode">Your new code</label>
        <div className="tk-codebox">
          <input
            id="tk-newcode"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            minLength={6}
            maxLength={64}
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-invalid={!!err}
            aria-describedby="tk-newcode-note"
          />
          <button type="button" className="tk-eye" aria-pressed={show} onClick={() => setShow((v) => !v)}>
            {show ? 'Hide' : 'Show'}
          </button>
        </div>
        <p id="tk-newcode-note" className={err ? 'err' : 'note'} role={err ? 'alert' : undefined}>
          {err || 'At least 6 characters. Pick something you’ll remember.'}
        </p>
      </div>
      <button type="submit" className="btn solid" disabled={pending || code.trim().length < 6}>
        {pending ? 'Saving…' : 'Set my code'}
      </button>
    </form>
  )
}

function MeSheet({ canChange, onClose, onCodeSet }: { canChange: boolean; onClose: () => void; onCodeSet: () => void }) {
  const { viewer } = useTeam()
  return (
    <Sheet title={viewer.me.name} onClose={onClose}>
      {canChange ? (
        <>
          <h3 className="tk-sheet-h">Change your code</h3>
          <CodeForm onDone={onCodeSet} />
        </>
      ) : (
        <p className="tk-sheet-p">You’re looking at {viewer.page.name}’s page. Go back to your own page to change your code.</p>
      )}
      <form action={signOutAction} className="tk-signout">
        <button type="submit" className="btn">
          Sign out
        </button>
      </form>
    </Sheet>
  )
}
