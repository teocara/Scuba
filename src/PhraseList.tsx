import { useEffect, useRef, useState } from 'react'
import type { Language } from './lib/options'
import { listen, type Listening } from './lib/speech'
import type { SavedPhrase } from './lib/store'
import { compareSpeech } from './lib/text'
import { createVoice, type Voice } from './lib/voice'

const PASS = 0.8

interface Props {
  phrases: SavedPhrase[]
  language: Language
  onSaid: (id: string) => void
}

/** Phrases to hear and then say aloud. Words that weren't caught are marked. */
export function PhraseList({ phrases, language, onSaid }: Props) {
  const [active, setActive] = useState<string | null>(null)
  const [heard, setHeard] = useState<Record<string, string>>({})
  const [problem, setProblem] = useState('')
  const listening = useRef<Listening | null>(null)
  const speaker = useRef<Voice | null>(null)

  const quiet = () => {
    listening.current?.cancel()
    listening.current = null
    speaker.current?.cancel()
    setActive(null)
  }

  useEffect(
    () => () => {
      listening.current?.cancel()
      speaker.current?.cancel()
    },
    [],
  )

  const hear = (phrase: SavedPhrase) => {
    quiet()
    speaker.current = createVoice(language.speech)
    speaker.current.say(phrase.text, 0.8)
  }

  const say = (phrase: SavedPhrase) => {
    if (active === phrase.id) {
      listening.current?.finish()
      return
    }
    quiet()
    setProblem('')
    setActive(phrase.id)
    listening.current = listen({
      tag: language.speech,
      pauseMs: 1500,
      onHeard: () => {},
      onDone: (text) => {
        setActive(null)
        if (!text) return
        setHeard((all) => ({ ...all, [phrase.id]: text }))
        if (compareSpeech(phrase.text, text, language.speech).score >= PASS) onSaid(phrase.id)
      },
      onError: () => {
        setActive(null)
        setProblem('Couldn’t listen. Check that the microphone is allowed for this site and that you’re online.')
      },
    })
  }

  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      <ul className="phrases">
        {phrases.map((phrase) => {
          const attempt = heard[phrase.id]
          const result = attempt === undefined ? null : compareSpeech(phrase.text, attempt, language.speech)
          const passed = result !== null && result.score >= PASS
          return (
            <li key={phrase.id}>
              <div>
                <p className="phrase" lang={language.speech}>
                  {result
                    ? result.words.map((word, i) =>
                        word.scored && !word.heard ? <mark key={i}>{word.text}</mark> : <span key={i}>{word.text}</span>,
                      )
                    : phrase.text}
                </p>
                <p className="meaning" dir="auto">
                  {phrase.meaning}
                </p>
                <p className="result" role="status">
                  {result &&
                    (result.score === 1
                      ? 'Every word came through.'
                      : passed
                        ? 'Clear enough to be understood.'
                        : 'The underlined words didn’t come through. Listen, then try again.')}
                </p>
              </div>
              <div className="row">
                <button type="button" className="quiet" onClick={() => hear(phrase)} aria-label={`Hear “${phrase.text}”`}>
                  Hear it
                </button>
                <button
                  type="button"
                  className={active === phrase.id ? 'primary' : 'quiet'}
                  onClick={() => say(phrase)}
                  aria-label={active === phrase.id ? 'Listening. Tap when done' : `Say “${phrase.text}”`}
                >
                  {active === phrase.id ? 'Listening…' : 'Say it'}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
