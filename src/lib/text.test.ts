import { describe, expect, it } from 'vitest'
import { compareSpeech, takeSentences, isWhole, passages, plain, takeUnderstood } from './text'

describe('takeSentences', () => {
  it('holds back the last segment until more text arrives', () => {
    expect(takeSentences('¡Hola! ¿Qué tal', 'es')).toEqual({ ready: ['¡Hola!'], rest: '¿Qué tal' })
    expect(takeSentences('Hola.', 'es')).toEqual({ ready: [], rest: 'Hola.' })
  })

  it('splits Japanese, which has no spaces', () => {
    expect(takeSentences('こんにちは。元気ですか？はい', 'ja').ready).toEqual(['こんにちは。', '元気ですか？'])
  })

  it('handles an empty buffer', () => {
    expect(takeSentences('', 'es')).toEqual({ ready: [], rest: '' })
  })
})

describe('compareSpeech', () => {
  it('ignores case and punctuation', () => {
    expect(compareSpeech('¿Me trae la cuenta?', 'me trae la cuenta', 'es').score).toBe(1)
  })

  it('marks only the missed word', () => {
    const { words, score } = compareSpeech('Me trae la cuenta', 'me trae una cuenta', 'es')
    expect(words.filter((w) => w.scored && !w.heard).map((w) => w.text)).toEqual(['la'])
    expect(score).toBe(0.75)
  })

  it('treats accents as meaningful', () => {
    expect(compareSpeech('sí', 'si', 'es').score).toBe(0)
  })

  it('keeps the original text intact and scores silence as zero', () => {
    const { words, score } = compareSpeech('Ciao, come va?', '', 'it')
    expect(words.map((w) => w.text).join('')).toBe('Ciao, come va?')
    expect(score).toBe(0)
  })
})

describe('explanations', () => {
  const line = 'Bra! [[“The bill” is]] notan. [[You could say:]] Kan jag få notan?'
  it('separates the languages', () => {
    expect(passages(line)).toEqual([
      { text: 'Bra!', native: false },
      { text: '“The bill” is', native: true },
      { text: 'notan.', native: false },
      { text: 'You could say:', native: true },
      { text: 'Kan jag få notan?', native: false },
    ])
    expect(plain(line)).toBe('Bra! “The bill” is notan. You could say: Kan jag få notan?')
  })
  it('copes with an unfinished one', () => {
    expect(isWhole('Bra! [[It means')).toBe(false)
    expect(isWhole(line)).toBe(true)
    expect(passages('Bra! [[It means').at(-1)).toEqual({ text: 'It means', native: true })
  })
  it('drops stray punctuation', () => {
    expect(passages('[[It means yes]].')).toEqual([{ text: 'It means yes', native: true }])
  })
})

describe('takeUnderstood', () => {
  it('waits for the whole of it', () => {
    expect(takeUnderstood('').ready).toBe(false)
    expect(takeUnderstood('{').ready).toBe(false)
    expect(takeUnderstood('{{Jag vill ha').ready).toBe(false)
  })
  it('separates it from the reply', () => {
    expect(takeUnderstood('{{Jag vill ha te.}} Gärna!')).toEqual({ ready: true, understood: 'Jag vill ha te.', rest: 'Gärna!' })
    expect(takeUnderstood('Hej!')).toEqual({ ready: true, understood: '', rest: 'Hej!' })
  })
})
