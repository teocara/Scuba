import { createElement, useEffect, useRef, useState } from 'react'
import { Fields } from '../Fields'
import { nativeOptions } from '../lib/native'
import { LANGUAGES, languageOf, LEVELS, SCENES, type LevelId } from '../lib/options'
import { ON_PLAN } from '../lib/plan'
import { loadPhrases, savePhrases, type Settings } from '../lib/store'
import { createVoice, isClaudeVoice, type Voice } from '../lib/voice'
import { PhraseList } from '../PhraseList'
import { SoundSwitch } from '../SoundSwitch'

interface Props {
  settings: Settings
  onChange: (update: Partial<Settings>) => void
  onStart: () => void
  starting: boolean
  problem: string
  onUseKeyboard?: () => void
  onEditKey: () => void
  onEditVoice: () => void
}

interface PickProps {
  label: string
  value: string
  options: { value: string; label: string; group?: string }[]
  onChange: (value: string) => void
}

/** A select that sits in a sentence: the visible word sets the width. */
function Pick({ label, value, options, onChange }: PickProps) {
  return (
    <span className="pick">
      <span aria-hidden="true">{options.find((o) => o.value === value)?.label}</span>
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {[...new Set(options.map((o) => o.group))].map((group) => {
          const items = options
            .filter((o) => o.group === group)
            .map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))
          return group ? (
            <optgroup key={group} label={group}>
              {items}
            </optgroup>
          ) : (
            items
          )
        })}
      </select>
    </span>
  )
}

function Unsaid({ code, keyboard }: { code: string; keyboard: boolean }) {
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
        keyboard={keyboard}
        language={languageOf(code)}
        onSaid={(id) => savePhrases(loadPhrases().filter((p) => p.id !== id))}
      />
    </section>
  )
}

export function Home({ settings, onChange, onStart, starting, problem, onUseKeyboard, onEditKey, onEditVoice }: Props) {
  const language = languageOf(settings.language)
  const greeting = useRef<Voice | null>(null)
  useEffect(() => () => greeting.current?.cancel(), [])

  return (
    <Fields
      share={0.66}
      partner={
        <>
          <header>
            <span className="wordmark">Vivavoce</span>
            <div className="row">
              {isClaudeVoice(settings.voices[settings.language]) && <SoundSwitch />}
              <button type="button" className="quiet" onClick={onEditVoice}>
                Voice
              </button>
              {/* claude.ai shows this and runs it, for people who may share. */}
              {ON_PLAN &&
                createElement(
                  'claude-share',
                  { hidden: true },
                  <button type="button" className="quiet">
                    Share
                  </button>,
                )}
            {!ON_PLAN && (
              <button type="button" className="quiet" onClick={onEditKey}>
                API key
              </button>
            )}
            </div>
          </header>
          <h1 className="hello">
            <button
              type="button"
              lang={language.speech}
              aria-label={`Hear “${language.hello}”`}
              onClick={() => {
                greeting.current?.cancel()
                greeting.current = createVoice(language.speech)
                greeting.current.say(language.hello, 0.9)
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
              options={SCENES.map((s) => ({ value: s.id, label: s.label, group: s.group }))}
              onChange={(scene) => onChange({ scene })}
            />
            . Explain things in{' '}
            <Pick
              label="Language for explanations"
              value={settings.native}
              options={nativeOptions(settings.native)}
              onChange={(native) => onChange({ native })}
            />
            {ON_PLAN && (
              <>
                {' '}
                and give me{' '}
                <Pick
                  label="Replies"
                  value={settings.fast ? 'fast' : 'better'}
                  options={[
                    { value: 'better', label: 'better replies' },
                    { value: 'fast', label: 'faster replies' },
                  ]}
                  onChange={(value) => onChange({ fast: value === 'fast' })}
                />
              </>
            )}
            .
          </p>
        </>
      }
      learner={
        <>
          <div className="start">
            <button type="button" className="primary big" onClick={onStart} disabled={starting}>
              Start talking
            </button>
            <p>
              {language.partner} speaks first. Then just answer out loud. You can ask about any word on the way:{' '}
              <span lang={language.speech}>“{language.ask}”</span>
            </p>
          </div>
          {problem && (
            <div className="problem" role="alert">
              <p>{problem}</p>
              {onUseKeyboard && (
                <button type="button" className="quiet" onClick={onUseKeyboard}>
                  Use keyboard microphone
                </button>
              )}
            </div>
          )}
          <Unsaid key={language.code} code={language.code} keyboard={settings.keyboard} />
        </>
      }
    />
  )
}
