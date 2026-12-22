import { useId, useState } from 'react'
import type { Language } from './lib/options'

/** Takes speech through the phone keyboard's own microphone. */
export function SpeakField({ language, onSend }: { language: Language; onSend: (text: string) => void }) {
  const [text, setText] = useState('')
  const id = useId()
  return (
    <form
      className="speak-field"
      onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim()) return
        onSend(text.trim())
        setText('')
      }}
    >
      <label htmlFor={id}>Your reply</label>
      <textarea
        id={id}
        lang={language.speech}
        rows={2}
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-describedby={`${id}-hint`}
      />
      <button type="submit" className="primary" disabled={!text.trim()}>
        Send
      </button>
      <p id={`${id}-hint`} className="fine">
        Tap the box, switch to a {language.name} keyboard, then tap the keyboard’s microphone and speak.
      </p>
    </form>
  )
}
