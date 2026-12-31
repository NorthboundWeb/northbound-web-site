import { Lit } from './mark'

/** Words that can be chosen, by switching them on. */
export function Pick({ on, onPick, children, ...rest }: { on: boolean; onPick: () => void; children: React.ReactNode } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>) {
  return (
    <button {...rest} type="button" className="pick" aria-pressed={on} onClick={onPick}>
      {children}
      <Lit on={on} />
    </button>
  )
}
