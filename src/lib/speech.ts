// Speech recognition, done by the browser. It isn't in TypeScript's DOM types yet.

import { allowMicrophone } from './audio'

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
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
  /** Opened by a tap, not by itself. */
  tapped: boolean
  /** Silence after speech that ends the turn. */
  pauseMs: number
  onState?: (state: MicState) => void
  onHeard: (text: string) => void
  /**
   * `text` is empty if nothing was said. `spokenMs` is time spent talking.
   * `others` are the recognizer's other guesses at the same words.
   */
  onDone: (text: string, spokenMs: number, trace: string, others: string[]) => void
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
/** A microphone that hasn't come on by now won't. */
const NEVER_ON_MS = 5000

interface Way {
  sound: 'both' | 'alone'
  continuous: boolean
}

/**
 * Ways to listen on an iPhone, where some versions go deaf without an error.
 * A turn that hears nothing moves on to the next, and one that works is kept.
 */
const APPLE_WAYS: Way[] = [
  { sound: 'both', continuous: true },
  { sound: 'alone', continuous: false },
  { sound: 'both', continuous: false },
  { sound: 'alone', continuous: true },
]
const WAY_KEY = 'vivavoce.listening'
const HEARD_KEY = 'vivavoce.microphone'

const recall = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const remember = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    // It's only a head start for next time.
  }
}

let misses = 0
let wayIndex = Number(recall(WAY_KEY)) || 0
// Android repeats earlier results in continuous mode, so there we use short
// sessions and stitch them together.
const currentWay = (): Way =>
  isApplePhone ? APPLE_WAYS[wayIndex % APPLE_WAYS.length] : { sound: 'alone', continuous: !isAndroid }

/**
 * The session the browser still has open, if any. Only one can run at a time,
 * and one started before the last has closed fails or hears nothing.
 */
let open: Recognition | null = null
let whenClosed: (() => void) | null = null

/** Starts a session: at once if possible, to stay within the tap that asked for it. */
function begin(recognition: Recognition, onRefused: () => void, way: Way) {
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
    allowMicrophone(way.sound)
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

/** The whole of what was said, with one part at a time swapped for another guess. */
function otherGuesses(results: SpeechRecognitionResultList, glue: string): string[] {
  const parts = Array.from(results, (result) => Array.from(result, (guess) => guess.transcript.trim()).filter(Boolean))
  const best = parts.map((guesses) => guesses[0] ?? '')
  const all = parts.flatMap((guesses, i) =>
    guesses.slice(1).map((guess) => best.map((part, j) => (i === j ? guess : part)).filter(Boolean).join(glue)),
  )
  return [...new Set(all)].slice(0, 6)
}

export function listen({ tag, tapped, pauseMs, onState, onHeard, onDone, onError }: ListenOptions): Listening {
  const Recognizer = recognitionClass()
  const glue = /^(ja|zh)/.test(tag) ? '' : ' '

  let committed = ''
  let session = ''
  let others: string[] = []
  let closed = false
  let finishing = false
  let firstHeard = 0
  let lastHeard = 0
  let failure = ''
  let timer = window.setTimeout(() => deliver(), NOTHING_SAID_MS)
  let recognition: Recognition | null = null
  const way = currentWay()
  // What the browser reported and when, to tell apart the ways this fails.
  const began = Date.now()
  const seen: string[] = []
  const note = (event: string) => {
    if (seen.length < 8) seen.push(`${event} ${((Date.now() - began) / 1000).toFixed(1)}s`)
  }
  const trace = () => `way ${(wayIndex % APPLE_WAYS.length) + 1}: ${seen.join(', ') || 'no response'}`
  const cameOn = () => {
    clearTimeout(neverOn)
    remember(HEARD_KEY, '1')
  }
  const neverOn = isApplePhone ? window.setTimeout(() => deliver(), tapped ? NEVER_ON_MS : 3000) : 0

  const text = () => [committed, session].filter(Boolean).join(glue).trim()

  const close = () => {
    closed = true
    clearTimeout(timer)
    clearTimeout(neverOn)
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
    const details = trace()
    if (isApplePhone) {
      if (text()) {
        misses = 0
        remember(WAY_KEY, String(wayIndex % APPLE_WAYS.length))
      } else if (tapped && (recall(WAY_KEY) === null || ++misses > 1)) {
        // Silence says little about a way that has worked, so give it a second chance.
        misses = 0
        wayIndex++
      }
    }
    onDone(text(), firstHeard ? lastHeard - firstHeard + 400 : 0, details, others.filter((guess) => guess !== text()))
  }
  const finish = () => {
    if (closed || finishing) return
    finishing = true
    clearTimeout(timer)
    // stop() lets the recognizer settle its last words, then fires onend.
    // iPhones may send the first words only now.
    timer = window.setTimeout(deliver, isApplePhone ? (text() ? 2000 : 3500) : 1200)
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
    r.continuous = way.continuous
    r.onstart = () => note('start')
    r.interimResults = true
    r.maxAlternatives = 5
    r.onaudiostart = () => {
      note('audio')
      cameOn()
      if (!closed && !text()) onState?.('on')
    }
    r.onspeechstart = () => {
      note('voice')
      cameOn()
      if (!closed) onState?.('voice')
    }
    r.onresult = (event) => {
      if (closed) return
      note('words')
      cameOn()
      session = Array.from(event.results, (result) => result[0].transcript.trim())
        .filter(Boolean)
        .join(glue)
      if (!session) return
      others = otherGuesses(event.results, glue).map((guess) => [committed, guess].filter(Boolean).join(glue))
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
      note(event.error)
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
    begin(r, () => fail('blocked', 'refused to start'), way)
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
  // On iPhones only the first session after loading the page may hear anything,
  // so don't spend it once the microphone is known to be allowed.
  if (isApplePhone && recall(HEARD_KEY)) return Promise.resolve(null)
  return new Promise((resolve) => {
    const recognition = new (recognitionClass()!)()
    let result: ListenError | null = null
    recognition.lang = tag
    recognition.onstart = () => {
      remember(HEARD_KEY, '1')
      recognition.abort()
    }
    recognition.onerror = (event) => {
      result = ERRORS[event.error] ?? null
    }
    recognition.onend = () => resolve(result)
    begin(recognition, () => resolve('blocked'), currentWay())
  })
}
