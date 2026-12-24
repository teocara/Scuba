/**
 * Splits streamed text into sentences that are safe to speak now, and the
 * unfinished remainder. The last segment is always held back, because more
 * text may still be on its way.
 */
export function takeSentences(buffer: string, locale: string): { ready: string[]; rest: string } {
  const segments = [...new Intl.Segmenter(locale, { granularity: 'sentence' }).segment(buffer)].map((s) => s.segment)
  const rest = segments.pop() ?? ''
  return { ready: segments.map((s) => s.trim()).filter(Boolean), rest }
}

export interface Word {
  text: string
  /** False for spaces and punctuation, which are shown but not scored. */
  scored: boolean
  heard: boolean
}

const fold = (word: string) => word.toLowerCase().normalize('NFC')

function segmentWords(text: string, locale: string) {
  return [...new Intl.Segmenter(locale, { granularity: 'word' }).segment(text)]
}

/** Marks which words of `target` appear, in order, in what was heard. */
export function compareSpeech(target: string, heard: string, locale: string): { words: Word[]; score: number } {
  const words: Word[] = segmentWords(target, locale).map((s) => ({
    text: s.segment,
    scored: Boolean(s.isWordLike),
    heard: false,
  }))
  const a = words.filter((w) => w.scored)
  const b = segmentWords(heard, locale)
    .filter((s) => s.isWordLike)
    .map((s) => fold(s.segment))

  // Longest common subsequence, so one extra or missing word doesn't shift the rest.
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] =
        fold(a[i].text) === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (fold(a[i].text) === b[j]) {
      a[i].heard = true
      i++
      j++
    } else if (table[i + 1][j] >= table[i][j + 1]) i++
    else j++
  }
  return { words, score: a.length ? table[0][0] / a.length : 0 }
}

export interface Passage {
  text: string
  /** In the learner's own language, not the one being learned. */
  native: boolean
}

/** The partner puts [[explanations]] in the learner's language in double brackets. */
export function passages(text: string): Passage[] {
  const parts = text.split(/(\[\[[\s\S]*?(?:\]\]|$))/)
  return parts
    .map((part) => ({ text: part.replace(/\[\[?|\]\]?/g, '').trim(), native: part.startsWith('[[') }))
    .filter((part) => /[\p{L}\p{N}]/u.test(part.text))
}

export const plain = (text: string) =>
  passages(text)
    .map((part) => part.text)
    .join(' ')

/** False while an explanation is still arriving. */
export const isWhole = (text: string) => text.split('[[').length === text.split(']]').length
