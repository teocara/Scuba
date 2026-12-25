// A voice that runs in the page itself. iPhones can keep the browser's own
// speech silent, while sound the page makes gets through.
import { audioContext, preferSpeaker, runningContext } from './audio'
import type { Silence, Voice } from './voice'

interface Engine {
  load(language: string, onProgress: (share: number) => void): Promise<unknown>
  speak(language: string, text: string, rate: number): Promise<Float32Array>
}

const SAMPLE_RATE = 22_050
/** Give up on a download that has stood still this long. */
const STALLED_MS = 45_000

/** Languages with a built-in voice, and its name. */
const VOICES: Record<string, string> = { sv: 'Lisa', da: 'Mikkel' }
export const builtInName = (code: string): string | undefined => VOICES[code]

// How the download is going, for the screen: null when there's nothing to show.
let progress: number | null = null
const watchers = new Set<() => void>()
export const watchProgress = (callback: () => void) => {
  watchers.add(callback)
  return () => watchers.delete(callback)
}
export const getProgress = () => progress
const setProgress = (share: number | null) => {
  progress = share
  for (const callback of watchers) callback()
}

const address = (file: string) => new URL(`voice/${file}`, document.baseURI).href

function workerEngine(): Engine {
  const worker = new Worker(address('worker.js'), { type: 'module' })
  interface Call {
    resolve: (samples: Float32Array) => void
    reject: (error: Error) => void
    onProgress?: (share: number) => void
  }
  const calls = new Map<number, Call>()
  let next = 0
  worker.onmessage = ({ data }: MessageEvent<{ id: number; share?: number; error?: string; samples?: Float32Array }>) => {
    const call = calls.get(data.id)
    if (!call) return
    if (data.share !== undefined) {
      call.onProgress?.(data.share)
      return
    }
    calls.delete(data.id)
    if (data.error) call.reject(new Error(data.error))
    else call.resolve(data.samples ?? new Float32Array(0))
  }
  worker.onerror = (event) => {
    for (const call of calls.values()) call.reject(new Error(event.message || 'the worker didn’t start'))
    calls.clear()
  }
  const ask = (message: object, onProgress?: Call['onProgress']) =>
    new Promise<Float32Array>((resolve, reject) => {
      const id = next++
      calls.set(id, { resolve, reject, onProgress })
      worker.postMessage({ id, ...message })
    })
  return {
    load: (language, onProgress) => ask({ language }, onProgress),
    speak: (language, text, rate) => ask({ language, text, rate }),
  }
}

async function ready(engine: Engine, language: string) {
  let timer = 0
  try {
    await Promise.race([
      engine.load(language, (share) => {
        if (newest === language) setProgress(share)
        wait()
      }),
      new Promise((_, reject) => {
        stalled = () => reject(new Error('the download stopped'))
        wait()
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
  return engine

  function wait() {
    clearTimeout(timer)
    timer = window.setTimeout(() => stalled(), STALLED_MS)
  }
}
let stalled = () => {}

let engine: Engine | null = null
let onPage = false
const prepared: Partial<Record<string, Promise<Engine>>> = {}
/** The language asked for last: the one whose progress is shown. */
let newest = ''

/** Gets the voice for a language ready. Safe to call often. */
export function prepareVoice(language: string): Promise<Engine> {
  const known = prepared[language]
  if (known) return known
  newest = language
  // The engine keeps one language at a time.
  for (const other of Object.keys(prepared)) delete prepared[other]
  const mine = (async () => {
    setProgress(0)
    try {
      try {
        engine ??= workerEngine()
        return await ready(engine, language)
      } catch (error) {
        if (onPage) throw error
        // Some browsers won't run it in a worker. It works here too, less smoothly.
        engine = (await import(/* @vite-ignore */ address('engine.js'))) as Engine
        onPage = true
        return await ready(engine, language)
      }
    } finally {
      if (newest === language) setProgress(null)
    }
  })()
  prepared[language] = mine
  mine.catch(() => {
    if (prepared[language] === mine) delete prepared[language]
  })
  return mine
}

let english: Promise<unknown> | null = null
/** Gets the voice for explanations in English, after the one for `language`. */
export function prepareEnglish(language: string): Promise<unknown> {
  const both = prepareVoice(language).then((voice) => (english ??= voice.load('en', () => {})))
  both.catch(() => (english = null))
  return both
}

/** How long an explanation may wait for its voice before it is only shown. */
const ENGLISH_WAIT_MS = 10_000
const giveUp = (ms: number) => new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))

const sentences = (text: string) => text.match(/[\s\S]+?(?:[.!?…]+["”’)]*(?=\s|$)|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? []

export class BuiltInVoice implements Voice {
  private language: string
  private round = 0
  private pending = 0
  private last: Promise<void> = Promise.resolve()
  private source: AudioBufferSourceNode | null = null
  private endPlaying: (() => void) | null = null
  private waiting: (() => void)[] = []
  onPulse: () => void = () => {}
  onStart: () => void = () => {}
  onReport?: (report: string) => void
  onSilenced: (why: Silence) => void = () => {}

  constructor(tag: string) {
    this.language = tag.split('-')[0]
  }

  available() {
    return Promise.resolve(true)
  }

  say(text: string, rate: number, tag = this.language) {
    const language = tag.split('-')[0]
    // Other languages are only shown on the screen.
    if (language !== this.language && language !== 'en') return
    preferSpeaker()
    // Within the tap, if there was one, so that the phone allows the sound.
    void audioContext().resume().catch(() => {})
    const round = this.round
    for (const sentence of sentences(text)) {
      this.pending++
      const samples = prepareVoice(this.language).then((voice) => {
        if (round !== this.round) return null
        const spoken = voice.speak(language, sentence, rate)
        // Without its voice, an explanation can still be read.
        return language === 'en' ? Promise.race([spoken.catch(() => null), giveUp(ENGLISH_WAIT_MS)]) : spoken
      })
      // Handled below. This stops a warning while earlier sentences play.
      samples.catch(() => {})
      this.last = this.last
        .then(async () => {
          const sound = await samples
          if (sound?.length && round === this.round) await this.play(sound, round)
        })
        .catch((error: unknown) => {
          if (round !== this.round) return
          this.onReport?.(`The built-in voice didn’t play: ${error instanceof Error ? error.message : String(error)}.`)
          this.onSilenced('failed')
        })
        .finally(() => {
          if (round !== this.round) return
          this.pending--
          if (!this.pending) this.settle()
        })
    }
  }

  private async play(samples: Float32Array, round: number) {
    preferSpeaker()
    const context = await runningContext()
    if (round !== this.round) return
    const buffer = context.createBuffer(1, samples.length, SAMPLE_RATE)
    buffer.getChannelData(0).set(samples)
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(context.destination)
    this.source = source
    this.onStart()
    this.onReport?.('The built-in voice is playing.')
    this.onPulse()
    const pulse = window.setInterval(() => this.onPulse(), 280)
    await new Promise<void>((resolve) => {
      this.endPlaying = resolve
      source.onended = () => resolve()
      source.start()
      // In case the phone interrupts the sound and never reports its end.
      window.setTimeout(resolve, buffer.duration * 1000 + 1500)
    })
    clearInterval(pulse)
    if (this.source === source) this.source = null
  }

  finished(): Promise<void> {
    if (!this.pending) return Promise.resolve()
    return new Promise((resolve) => this.waiting.push(resolve))
  }

  cancel() {
    this.round++
    this.pending = 0
    this.last = Promise.resolve()
    try {
      this.source?.stop()
    } catch {
      // It had already ended.
    }
    this.source = null
    this.endPlaying?.()
    this.settle()
  }

  private settle() {
    for (const resolve of this.waiting.splice(0)) resolve()
  }
}
