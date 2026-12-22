import { useState } from 'react'
import { Fields } from '../Fields'
import { nativeOptions } from '../lib/native'
import { LANGUAGES, languageOf, LEVELS, SCENES, type LevelId } from '../lib/options'
import { Speaker } from '../lib/speech'
import { loadPhrases, savePhrases, type Settings } from '../lib/store'
import { PhraseList } from '../PhraseList'

interface Props {
  settings: Settings
  onChange: (update: Partial<Settings>) => void
  onStart: () => void
  onEditKey: () => void
}

interface PickProps {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}

/** A select that sits in a sentence: the visible word sets the width. */
function Pick({ label, value, options, onChange }: PickProps) {
  return (
    <span className="pick">
      <span aria-hidden="true">{options.find((o) => o.value === value)?.label}</span>
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  )
}

function Unsaid({ code }: { code: string }) {
  // Read once, so a phrase stays on screen after it has been said.
  const [phrases] = useState(() =>
    loadPhrases()
      .filter((p) => p.language === code)
      .slice(0, 5),
  )
  if (!phrases.length) return null
  return (
    <section className="block">
      <h2>From earlier conversations</h2>
      <PhraseList
        phrases={phrases}
        language={languageOf(code)}
        onSaid={(id) => savePhrases(loadPhrases().filter((p) => p.id !== id))}
      />
    </section>
  )
}

export function Home({ settings, onChange, onStart, onEditKey }: Props) {
  const language = languageOf(settings.language)

  return (
    <Fields
      share={0.66}
      partner={
        <>
          <header>
            <span className="wordmark">Vivavoce</span>
            <button type="button" className="quiet" onClick={onEditKey}>
              API key
            </button>
          </header>
          <h1 className="hello">
            <button
              type="button"
              lang={language.speech}
              aria-label={`Hear “${language.hello}”`}
              onClick={() => {
                speechSynthesis.cancel()
                new Speaker(language.speech).say(language.hello, 0.9)
              }}
            >
              {language.hello}
            </button>
          </h1>
          <p className="sentence">
            I want to speak{' '}
            <Pick
              label="Language to practise"
              value={language.code}
              options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))}
              onChange={(code) => onChange({ language: code })}
            />
            . I’m{' '}
            <Pick
              label="Your level"
              value={settings.level}
              options={LEVELS.map((l) => ({ value: l.id, label: l.label }))}
              onChange={(level) => onChange({ level: level as LevelId })}
            />
            , and today I’d like to{' '}
            <Pick
              label="Situation"
              value={settings.scene}
              options={SCENES.map((s) => ({ value: s.id, label: s.label }))}
              onChange={(scene) => onChange({ scene })}
            />
            . Explain things in{' '}
            <Pick
              label="Language for explanations"
              value={settings.native}
              options={nativeOptions(settings.native)}
              onChange={(native) => onChange({ native })}
            />
            .
          </p>
        </>
      }
      learner={
        <>
          <div className="start">
            <button type="button" className="primary big" onClick={onStart}>
              Start talking
            </button>
            <p>
              {language.partner} speaks first. Then just answer out loud. There’s nothing to type.
            </p>
          </div>
          <Unsaid key={language.code} code={language.code} />
        </>
      }
    />
  )
}
