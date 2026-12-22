import { useEffect, useRef, useState } from 'react'

interface Props {
  current: string
  saveLabel: string
  onSave: (key: string) => void
  onClose: () => void
}

export function KeyDialog({ current, saveLabel, onSave, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [key, setKey] = useState('')

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="key-title">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (key.trim()) onSave(key.trim())
        }}
      >
        <h2 id="key-title">{current ? 'Change your API key' : 'Connect your Anthropic account'}</h2>
        <p>
          Your conversation partner is Claude, and conversations are billed to your account. Create a key in the{' '}
          <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">
            Claude Console
          </a>{' '}
          and set a spending limit there.
        </p>
        <label htmlFor="api-key">API key</label>
        <input
          id="api-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder={current ? `Saved key ending in ${current.slice(-4)}` : 'sk-ant-…'}
          value={key}
          onChange={(event) => setKey(event.target.value)}
        />
        <p className="fine">
          The key is stored unencrypted in this browser and sent only to Anthropic. Don’t save it on a shared computer.
        </p>
        <div className="row">
          <button type="submit" className="primary" disabled={!key.trim()}>
            {saveLabel}
          </button>
          <button type="button" className="quiet" onClick={() => ref.current?.close()}>
            Cancel
          </button>
          {current && (
            <button type="button" className="quiet" onClick={() => onSave('')}>
              Remove key
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
