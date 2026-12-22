// Voices for the partner: the device's own, or a Claude voice where one is offered.
import { plan, type Tts, type TtsError } from './plan'

export interface Voice {
  /** Called when there is sound, so the screen can move with the voice. */
  onPulse: () => void
  onStart: () => void
  /** Called if speech gets switched off, so the words can be shown instead. */
  onSilenced: () => void
  available(): Promise<boolean>
  /** Queues text to be spoken after anything already queued. */
  say(text: string, rate: number): void
  /** Resolves when everything queued has been spoken or cancelled. */
  finished(): Promise<void>
  cancel(): void
}

function findVoice(tag: string): SpeechSynthesisVoice | undefined {
  const norm = (s: string) => s.replace('_', '-').toLowerCase()
  const wanted = norm(tag)
  const sameLanguage = speechSynthesis.getVoices().filter((v) => norm(v.lang).split('-')[0] === wanted.split('-')[0])
  const rank = (v: SpeechSynthesisVoice) =>
    (norm(v.lang) === wanted ? 4 : 0) + (/natural|premium|enhanced|google|siri/i.test(v.name) ? 2 : 0) + (v.default ? 1 : 0)
  return sameLanguage.sort((a, b) => rank(b) - rank(a))[0]
}

/** iOS only allows speech after a tap has triggered some. Call from a click. */
export function unlockSpeech() {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  speechSynthesis.speak(new SpeechSynthesisUtterance(''))
}

class BrowserVoice implements Voice {
  private queue: { text: string; rate: number }[] = []
  private current: SpeechSynthesisUtterance | null = null
  private waiting: (() => void)[] = []
  private watchdog = 0
  private tag: string
  /** Called when a word starts, so the screen can move with the voice. */
  onPulse: () => void = () => {}
  onStart: () => void = () => {}
  onSilenced: () => void = () => {}

  constructor(tag: string) {
    this.tag = tag
  }

  /** Voices load late in some browsers, so wait briefly before giving up. */
  async available() {
    if (!('speechSynthesis' in window)) return false
    for (let i = 0; i < 10; i++) {
      if (speechSynthesis.getVoices().length) break
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    return Boolean(findVoice(this.tag))
  }

  say(text: string, rate: number) {
    if (!('speechSynthesis' in window)) return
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
    if ('speechSynthesis' in window) speechSynthesis.cancel()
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

/** The voice being heard. The platform reports sound for the page as a whole. */
let playing: ClaudeVoice | null = null
let watched = false

const hearFrom = (voice: ClaudeVoice) => {
  playing = voice
}

function watch(tts: Tts) {
  if (watched) return
  watched = true
  let last = 0
  tts.onLine(() => {
    playing?.onStart()
    playing?.onPulse()
  })
  tts.onPosition(() => {
    if (Date.now() - last < 300) return
    last = Date.now()
    playing?.onPulse()
  })
}

class ClaudeVoice implements Voice {
  private tts: Tts
  private tag: string
  /** Takes over if the Claude voice fails or runs out. */
  private backup: BrowserVoice | null = null
  private silenced = false
  private pending = 0
  private round = 0
  private fresh = true
  private waiting: (() => void)[] = []
  onPulse: () => void = () => {}
  onStart: () => void = () => {}
  onSilenced: () => void = () => {}

  constructor(tts: Tts, tag: string) {
    this.tts = tts
    this.tag = tag
    watch(tts)
  }

  available() {
    return Promise.resolve(true)
  }

  say(text: string, rate: number) {
    if (this.silenced) return
    if (this.backup) {
      this.backup.say(text, rate)
      return
    }
    hearFrom(this)
    const round = this.round
    const line = [{ text, rate, language: this.tag }]
    // The first line replaces anything still playing. The rest join it.
    const spoken = this.fresh ? this.tts.speak(line) : this.tts.add(line)
    this.fresh = false
    this.pending++
    spoken
      .catch((error: TtsError) => {
        if (round !== this.round || error.code === 'stopped') return
        if (error.code === 'not_granted') {
          // They turned reading aloud off. Respect that in every voice.
          this.silenced = true
          this.onSilenced()
          return
        }
        this.useBackup().say(text, rate)
      })
      .finally(() => {
        if (round !== this.round) return
        this.pending--
        if (!this.pending) this.settle()
      })
  }

  async finished() {
    if (this.pending) await new Promise<void>((resolve) => this.waiting.push(resolve))
    await this.backup?.finished()
  }

  cancel() {
    this.round++
    this.fresh = true
    if (this.pending) this.tts.stop().catch(() => {})
    this.pending = 0
    this.backup?.cancel()
    this.settle()
  }

  private settle() {
    for (const resolve of this.waiting.splice(0)) resolve()
  }

  private useBackup() {
    if (!this.backup) {
      this.backup = new BrowserVoice(this.tag)
      this.backup.onStart = () => this.onStart()
      this.backup.onPulse = () => this.onPulse()
      void this.backup.available().then((found) => {
        if (!found) this.onSilenced()
      })
    }
    return this.backup
  }
}

/** A Claude voice only if it speaks this language, so the accent is right. */
export function createVoice(tag: string): Voice {
  const { tts, ttsLanguages } = plan
  return tts && ttsLanguages.includes(tag.split('-')[0]) ? new ClaudeVoice(tts, tag) : new BrowserVoice(tag)
}
