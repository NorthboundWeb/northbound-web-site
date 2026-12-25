import type { CSSProperties } from 'react'
import { glyphs } from '@/lib/glyphs'

/** A menu label that rolls over, letter by letter, to a blue copy of itself when it is on (or under the mouse). */
export function RollLabel({ text, on }: { text: string; on?: boolean }) {
  const letters = glyphs(text).map((g, i) => (
    <i key={i} style={{ '--j': i } as CSSProperties}>
      {g.trim() ? g : '\u00a0'}
    </i>
  ))
  return (
    <>
      <span className="sr">{text}</span>
      <span className={`rl${on ? ' is-on' : ''}`} aria-hidden="true">
        <span>{letters}</span>
        <span>{letters}</span>
      </span>
    </>
  )
}
