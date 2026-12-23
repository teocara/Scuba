// Speech recognition, done by the browser. It isn't in TypeScript's DOM types yet.

import { allowMicrophone } from './audio'

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onstart: (() => void) | null
  onaudiostart: (() => void) | null
  onspeechstart: (() => void) | null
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

const isAndroid = /android/i.test(navigator.userAgent)
export const isApplePhone =
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (/mac/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/** Phone browsers often hear nothing unless a tap opened the microphone. */
export const NEEDS_TAP = isAndroid || isApplePhone

export type ListenError = 'blocked' | 'offline' | 'unsupported-language' | 'no-microphone' | 'failed'

/** How far the microphone has got: waiting for it, it's on, or a voice is coming in. */
export type MicState = 'opening' | 'on' | 'voice'

export interface ListenOptions {
  tag: string
  /** Silence after speech that ends the turn. */
  pauseMs: number
  onState?: (state: MicState) => void
  onHeard: (text: string) => void
  /** `text` is empty if nothing was said. `spokenMs` is time spent talking. */
  onDone: (text: string, spokenMs: number) => void
  /** `code` is the browser's own name for what went wrong. */
  onError: (error: ListenError, code: string) => void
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

/**
 * The session the browser still has open, if any. Only one can run at a time,
 * and one started before the last has closed fails or hears nothing.
 */
let open: Recognition | null = null
let whenClosed: (() => void) | null = null

/** Starts a session: at once if possible, to stay within the tap that asked for it. */
function begin(recognition: Recognition, onRefused: () => void) {
  const { onend } = recognition
  recognition.onend = () => {
    if (open === recognition) {
      open = null
      const next = whenClosed
      whenClosed = null
      next?.()
    }
    onend?.()
  }
  const start = () => {
    allowMicrophone()
    open = recognition
    try {
      recognition.start()
    } catch {
      open = null
      onRefused()
    }
  }
  if (!open) {
    start()
    return
  }
  const previous = open
  whenClosed = start
  previous.abort()
  // In case the browser never reports the end.
  setTimeout(() => {
    if (open === previous && whenClosed === start) {
      whenClosed = null
      start()
    }
  }, 1000)
}

export function listen({ tag, pauseMs, onState, onHeard, onDone, onError }: ListenOptions): Listening {
  const Recognizer = recognitionClass()
  const glue = /^(ja|zh)/.test(tag) ? '' : ' '

  let committed = ''
  let session = ''
  let closed = false
  let finishing = false
  let firstHeard = 0
  let lastHeard = 0
  let failure = ''
  let timer = window.setTimeout(() => deliver(), NOTHING_SAID_MS)
  let recognition: Recognition | null = null

  const text = () => [committed, session].filter(Boolean).join(glue).trim()

  const close = () => {
    closed = true
    clearTimeout(timer)
    if (recognition && whenClosed && open !== recognition) whenClosed = null
    recognition?.abort()
  }
  const fail = (error: ListenError, code: string) => {
    if (closed) return
    close()
    onError(error, code)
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

  const openSession = () => {
    if (!Recognizer) {
      fail('failed', 'no speech recognition')
      return
    }
    const r = new Recognizer()
    recognition = r
    failure = ''
    r.lang = tag
    // Android repeats earlier results in continuous mode, so there we use short
    // sessions and stitch them together.
    r.continuous = !isAndroid
    r.interimResults = true
    r.onaudiostart = () => {
      if (!closed && !text()) onState?.('on')
    }
    r.onspeechstart = () => {
      if (!closed) onState?.('voice')
    }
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
      failure = event.error
      const error = ERRORS[event.error]
      if (error && !text()) fail(error, event.error)
    }
    r.onend = () => {
      if (closed) return
      committed = text()
      session = ''
      if (finishing) deliver()
      else if (committed) {
        // The browser stopped by itself, but the learner may only be pausing.
        // On iPhones a session can't be reopened without another tap.
        if (failure || isApplePhone) deliver()
        else openSession()
      } else if (failure && failure !== 'no-speech') fail('failed', failure)
      else deliver()
    }
    begin(r, () => fail('blocked', 'refused to start'))
  }
  onState?.('opening')
  openSession()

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
    begin(recognition, () => resolve('blocked'))
  })
}
