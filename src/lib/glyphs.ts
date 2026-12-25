/**
 * Text as the pieces that roll: one per letter. Scripts whose letters join up
 * (Arabic, Hindi, Bengali and so on) would fall apart, so those roll a word at a time.
 */
const JOINED = /[\u0590-\u109f]/

export function glyphs(text: string): string[] {
  if (JOINED.test(text)) return text.split(/(\s+)/).filter(Boolean)
  return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment)
}
