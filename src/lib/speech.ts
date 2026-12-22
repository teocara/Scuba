// Speech recognition, done by the browser. It isn't in TypeScript's DOM types yet.

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onstart: (() => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

function recognitionClass(): (new () => Recognition) | undefined {
  const w = window as unknown as Record<string, new () => Recognition>
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export const canListen = () => Boolean(recognitionClass())

/* ---------- Listening ---------- */

export type ListenError = 'blocked' | 'offline' | 'unsupported-language' | 'no-microphone'

export interface ListenOptions {
  tag: string
  /** Silence after speech that ends the turn. */
  pauseMs: number
  onHeard: (text: string) => void
  /** `text` is empty if nothing was said. `spokenMs` is time spent talking. */
  onDone: (text: string, spokenMs: number) => void
  onError: (error: ListenError) => void
}

export interface Listening {
  /** End the turn now and deliver what was said. */
  finish(): void
  /** Stop without delivering anything. */
  cancel(): void
}

const ERRORS: Record<string, ListenError> = {
  'not-allowed': 'blocked',
  'service-not-allowed': 'blocked',
  network: 'offline',
  'language-not-supported': 'unsupported-language',
  'audio-capture': 'no-microphone',
}

const NOTHING_SAID_MS = 15_000

export function listen({ tag, pauseMs, onHeard, onDone, onError }: ListenOptions): Listening {
  const Recognizer = recognitionClass()!
  // Android repeats earlier results in continuous mode, so there we use short
  // sessions and stitch them together.
  const continuous = !/android/i.test(navigator.userAgent)
  const glue = /^(ja|zh)/.test(tag) ? '' : ' '

  let committed = ''
  let session = ''
  let closed = false
  let finishing = false
  let firstHeard = 0
  let lastHeard = 0
  let timer = window.setTimeout(() => deliver(), NOTHING_SAID_MS)
  let recognition: Recognition | null = null

  const text = () => [committed, session].filter(Boolean).join(glue).trim()

  const close = () => {
    closed = true
    clearTimeout(timer)
    recognition?.abort()
  }
  const deliver = () => {
    if (closed) return
    close()
    onDone(text(), firstHeard ? lastHeard - firstHeard + 400 : 0)
  }
  const finish = () => {
    if (closed || finishing) return
    finishing = true
    clearTimeout(timer)
    // stop() lets the recognizer settle its last words, then fires onend.
    timer = window.setTimeout(deliver, 1200)
    recognition?.stop()
  }

  const open = () => {
    const r = new Recognizer()
    recognition = r
    r.lang = tag
    r.continuous = continuous
    r.interimResults = true
    r.onresult = (event) => {
      if (closed) return
      session = Array.from(event.results, (result) => result[0].transcript.trim())
        .filter(Boolean)
        .join(glue)
      if (!session) return
      lastHeard = Date.now()
      firstHeard ||= lastHeard
      onHeard(text())
      if (!finishing) {
        clearTimeout(timer)
        timer = window.setTimeout(finish, pauseMs)
      }
    }
    r.onerror = (event) => {
      if (closed) return
      const error = ERRORS[event.error]
      if (error) {
        close()
        onError(error)
      } else if (event.error === 'no-speech' && !text()) {
        deliver()
      }
    }
    r.onend = () => {
      if (closed) return
      committed = text()
      session = ''
      if (finishing) deliver()
      else open()
    }
    try {
      r.start()
    } catch {
      close()
      onError('blocked')
    }
  }
  open()

  return { finish, cancel: close }
}

/**
 * Opens the microphone for a moment, so that any permission question comes
 * before the conversation and not in the middle of it. Call from a click.
 */
export function checkMicrophone(tag: string): Promise<ListenError | null> {
  return new Promise((resolve) => {
    const recognition = new (recognitionClass()!)()
    let result: ListenError | null = null
    recognition.lang = tag
    recognition.onstart = () => recognition.abort()
    recognition.onerror = (event) => {
      result = ERRORS[event.error] ?? null
    }
    recognition.onend = () => resolve(result)
    try {
      recognition.start()
    } catch {
      resolve('blocked')
    }
  })
}
