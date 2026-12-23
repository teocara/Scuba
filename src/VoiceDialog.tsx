import { useEffect, useRef, useState } from 'react'
import type { Language } from './lib/options'
import { playTone, soundMode } from './lib/audio'
import { useVoiceProgress } from './lib/useVoiceProgress'
import { createVoice, voiceChoices, type Voice } from './lib/voice'
import { usePlan } from './lib/usePlan'

interface Props {
  language: Language
  /** Empty when the app picks. */
  current: string
  onChoose: (id: string) => void
  onClose: () => void
}

/** Try the voices for a language and keep one. */
export function VoiceDialog({ language, current, onChoose, onClose }: Props) {
  const { sound } = usePlan()
  const loading = useVoiceProgress()
  const ref = useRef<HTMLDialogElement>(null)
  const voice = useRef<Voice | null>(null)
  const [, setLoaded] = useState(0)
  const [failed, setFailed] = useState(false)
  const [reports, setReports] = useState<string[]>([])
  const report = (text: string) => setReports((all) => [...all, text].slice(-4))

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    // The device's voices can arrive late.
    const loaded = () => setLoaded((n) => n + 1)
    window.speechSynthesis?.addEventListener?.('voiceschanged', loaded)
    return () => {
      voice.current?.cancel()
      window.speechSynthesis?.removeEventListener?.('voiceschanged', loaded)
    }
  }, [])

  const choices = voiceChoices(language.speech)
  const selected = choices.some((c) => c.id === current) ? current : ''

  const choose = (id: string) => {
    onChoose(id)
    voice.current?.cancel()
    voice.current = createVoice(language.speech, id)
    setFailed(false)
    setReports([])
    voice.current.onReport = report
    voice.current.onSilenced = () => setFailed(true)
    voice.current.say(language.sample, 0.95)
  }

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="voice-title">
      <h2 id="voice-title">{language.partner}’s voice</h2>
      {choices.length ? (
        <p>Tap a voice to hear it. The last one you tap is the one {language.partner} will use.</p>
      ) : (
        <p>There’s no {language.name} voice here yet. Add one in your device’s speech settings, then reload this page.</p>
      )}
      {sound.drawn && !sound.on && (
        <p className="fine">To hear Claude’s voices, close this and tap the sound button at the top first.</p>
      )}
      <fieldset>
        <legend className="visually-hidden">Voice</legend>
        {[{ id: '', label: 'Best available', note: undefined }, ...choices].map((c) => (
          <label key={c.id} className="voice">
            <input
              type="radio"
              name="voice"
              checked={selected === c.id}
              onChange={() => choose(c.id)}
              onClick={() => selected === c.id && choose(c.id)}
            />
            <span>
              {c.label}
              {c.note && <small>{c.note}</small>}
            </span>
          </label>
        ))}
      </fieldset>
      {failed && (
        <p className="problem" role="alert">
          The browser couldn’t play that voice. Try another one.
        </p>
      )}
      <button
        type="button"
        className="quiet"
        onClick={() => {
          voice.current?.cancel()
          setReports([])
          playTone().then(
            () => report('Test sound played: two short notes.'),
            (error: unknown) => report(`Test sound failed: ${String(error)}.`),
          )
        }}
      >
        Play a test sound
      </button>
      {loading !== null && (
        <p role="status">Getting the voice ready: {Math.round(loading * 100)}%. This happens once.</p>
      )}
      {reports.length > 0 && (
        <p className="fine" role="status">
          {reports.join(' ')} Sound mode: {soundMode()}.
        </p>
      )}
      <p className="fine">
        No sound at all? Turn the volume up while a voice should be playing. On an iPhone, also turn off silent mode.
      </p>
      <p className="fine">
        The most natural free voices are in Microsoft Edge on a computer. Look for “Natural” in the name.
      </p>
      <button type="button" className="primary" onClick={() => ref.current?.close()}>
        Done
      </button>
    </dialog>
  )
}
