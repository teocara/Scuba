// Browser speech in and out. Recognition isn't in TypeScript's DOM types yet.

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

function recognitionClass(): (new () => Recognition) | undefined {
  const w = window as unknown as Record<string, new () => Recognition>
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export const canConverse = () => Boolean(recognitionClass()) && 'speechSynthesis' in window

/* ---------- Speaking ---------- */

function findVoice(tag: string): SpeechSynthesisVoice | undefined {
  const norm = (s: string) => s.replace('_', '-').toLowerCase()
  const wanted = norm(tag)
  const sameLanguage = speechSynthesis.getVoices().filter((v) => norm(v.lang).split('-')[0] === wanted.split('-')[0])
  const rank = (v: SpeechSynthesisVoice) =>
    (norm(v.lang) === wanted ? 4 : 0) + (/natural|premium|enhanced|google|siri/i.test(v.name) ? 2 : 0) + (v.default ? 1 : 0)
  return sameLanguage.sort((a, b) => rank(b) - rank(a))[0]
}

/** Voices load late in some browsers, so wait briefly before giving up. */
export async function hasVoice(tag: string): Promise<boolean> {
  for (let i = 0; i < 10; i++) {
    if (speechSynthesis.getVoices().length) break
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  return Boolean(findVoice(tag))
}

/** iOS only allows speech after a tap has triggered some. Call from a click. */
export function unlockSpeech() {
  speechSynthesis.cancel()
  speechSynthesis.speak(new SpeechSynthesisUtterance(''))
}

export class Speaker {
  private queue: { text: string; rate: number }[] = []
  private current: SpeechSynthesisUtterance | null = null
  private waiting: (() => void)[] = []
  private watchdog = 0
  private tag: string
  /** Called when a word starts, so the screen can move with the voice. */
  onPulse: () => void = () => {}
  onStart: () => void = () => {}

  constructor(tag: string) {
    this.tag = tag
  }

  say(text: string, rate: number) {
    this.queue.push({ text, rate })
    if (!this.current) this.next()
  }

  /** Resolves when everything queued has been spoken or cancelled. */
  finished(): Promise<void> {
    if (!this.current && !this.queue.length) return Promise.resolve()
    return new Promise((resolve) => this.waiting.push(resolve))
  }

  cancel() {
    this.queue = []
    this.current = null
    clearTimeout(this.watchdog)
    speechSynthesis.cancel()
    this.settle()
  }

  private settle() {
    for (const resolve of this.waiting.splice(0)) resolve()
  }

  private next() {
    const item = this.queue.shift()
    if (!item) {
      this.current = null
      this.settle()
      return
    }
    const utterance = new SpeechSynthesisUtterance(item.text)
    utterance.lang = this.tag
    utterance.rate = item.rate
    const voice = findVoice(this.tag)
    if (voice) utterance.voice = voice

    const done = () => {
      if (this.current !== utterance) return
      clearTimeout(this.watchdog)
      this.next()
    }
    utterance.onstart = () => {
      if (this.current !== utterance) return
      this.onStart()
      this.onPulse()
    }
    utterance.onboundary = () => this.onPulse()
    utterance.onend = done
    utterance.onerror = done

    // Holding the utterance also stops Chrome from collecting it mid-sentence.
    this.current = utterance
    // Some browsers drop the end event. Don't leave the learner waiting for it.
    this.watchdog = window.setTimeout(() => {
      if (this.current !== utterance) return
      speechSynthesis.cancel()
      done()
    }, 6000 + (item.text.length * 220) / item.rate)
    speechSynthesis.speak(utterance)
  }
}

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
