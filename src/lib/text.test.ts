import { describe, expect, it } from 'vitest'
import { compareSpeech, takeSentences } from './text'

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
