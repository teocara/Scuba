import { useEffect, useState } from 'react'
import { Fields } from '../Fields'
import { loadPhrases, savePhrases, type SavedPhrase } from '../lib/store'
import { explain, type Problem, type Review, type Setup, type Turn, type Tutor } from '../lib/tutor'
import { PhraseList } from '../PhraseList'

interface Props {
  tutor: Tutor
  setup: Setup
  turns: Turn[]
  spokenMs: number
  keyboard: boolean
  onAgain: () => void
  onHome: () => void
}

function duration(ms: number) {
  const seconds = Math.max(1, Math.round(ms / 1000))
  if (seconds < 90) return `${seconds} ${seconds === 1 ? 'second' : 'seconds'}`
  return `${Math.round(seconds / 60)} minutes`
}

export function ReviewScreen({ tutor, setup, turns, spokenMs, keyboard, onAgain, onHome }: Props) {
  const [review, setReview] = useState<Review | null>(null)
  const [phrases, setPhrases] = useState<SavedPhrase[]>([])
  const [problem, setProblem] = useState<Problem | null>(null)
  const [attempt, setAttempt] = useState(0)
  const { language } = setup

  useEffect(() => {
    const request = new AbortController()
    tutor
      .review(turns, request.signal)
      .then((result) => {
        if (request.signal.aborted) return
        const known = loadPhrases()
        const fresh = result.phrases.map((p) => ({ ...p, id: crypto.randomUUID(), language: language.code }))
        savePhrases([...fresh, ...known.filter((k) => !fresh.some((f) => f.text === k.text))])
        setPhrases(fresh)
        setReview(result)
      })
      .catch((error: unknown) => {
        if (!request.signal.aborted) setProblem(explain(error))
      })
    return () => request.abort()
  }, [tutor, turns, language.code, attempt])

  return (
    <Fields
      share={0.55}
      partner={
        <>
          <header>
            <span className="wordmark">Vivavoce</span>
            <button type="button" className="quiet" onClick={onHome}>
              Back to start
            </button>
          </header>
          <h1 className="spoke">
            {spokenMs ? `You spoke ${language.name} for ${duration(spokenMs)}` : `You had a conversation in ${language.name}`}
          </h1>
          {!review && !problem && <p className="lede">Looking back over what you said…</p>}
          {problem && (
            <div className="problem" role="alert">
              <p>{problem.text}</p>
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  setProblem(null)
                  setAttempt((n) => n + 1)
                }}
              >
                Try again
              </button>
            </div>
          )}
          {review && (
            <>
              <p className="lede" dir="auto">
                {review.wentWell}
              </p>
              {review.corrections.length > 0 && (
                <section className="block">
                  <h2>Worth fixing</h2>
                  <ul className="corrections">
                    {review.corrections.map((c, i) => (
                      <li key={i}>
                        <p lang={language.speech}>
                          <span className="visually-hidden">You said: </span>
                          <s>{c.said}</s>
                        </p>
                        <p className="phrase" lang={language.speech}>
                          <span className="visually-hidden">Better: </span>
                          {c.better}
                        </p>
                        <p dir="auto">{c.why}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </>
      }
      learner={
        <>
          {phrases.length > 0 && (
            <section className="block">
              <h2>Now say these out loud</h2>
              <PhraseList
                phrases={phrases}
                keyboard={keyboard}
                language={language}
                onSaid={(id) => savePhrases(loadPhrases().filter((p) => p.id !== id))}
              />
              <p className="fine">
                The ones you skip will be waiting on the start screen, and {language.partner} will try to bring them up
                next time.
              </p>
            </section>
          )}
          <button type="button" className="primary big" onClick={onAgain}>
            Talk again
          </button>
        </>
      }
    />
  )
}
