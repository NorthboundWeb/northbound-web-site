'use client'

import { useState } from 'react'
import { Ring } from './pen'

/** Words in a sentence that can be circled. The loop is a new one every time, even on the same words. */
export function Pick({ on, ring = on, lit, onPick, children, ...rest }: { on: boolean; /** Where the pen is, when that is not only on what has been chosen. */ ring?: boolean; lit?: boolean; onPick: () => void; children: React.ReactNode } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>) {
  const [take, setTake] = useState(0)
  return (
    <button
      {...rest}
      type="button"
      className="pick"
      aria-pressed={on}
      data-lit={lit || ring || undefined}
      onClick={() => {
        setTake(take + 1)
        onPick()
      }}
    >
      {children}
      <Ring on={ring} take={take} />
    </button>
  )
}
