// Voices for the partner: the device's own, or a Claude voice where one is offered.
import { languageOf } from './options'
import { loadSettings } from './store'
import { plan, watchPlan, type Tts, type TtsError } from './plan'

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

const norm = (tag: string) => tag.replace('_', '-').toLowerCase()

/** Higher is more natural. Browsers only hint at quality, in names and ids. */
function quality(voice: SpeechSynthesisVoice) {
  const label = `${voice.name} ${voice.voiceURI}`
  if (/natural|neural|premium/i.test(label)) return 4
  if (/enhanced|siri|network/i.test(label)) return 3
  if (/google|online/i.test(label)) return 2
  if (/espeak|eloquence|compact/i.test(label)) return 0
  return 1
}

/** The device's voices for a language, best first. */
export function deviceVoices(tag: string): SpeechSynthesisVoice[] {
  if (!('speechSynthesis' in window)) return []
  const wanted = norm(tag)
  const rank = (v: SpeechSynthesisVoice) => (norm(v.lang) === wanted ? 10 : 0) + quality(v) + (v.default ? 0.5 : 0)
  return speechSynthesis
    .getVoices()
    .filter((v) => norm(v.lang).split('-')[0] === wanted.split('-')[0])
    .sort((a, b) => rank(b) - rank(a))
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
  private uri?: string
  /** Called when a word starts, so the screen can move with the voice. */
  onPulse: () => void = () => {}
  onStart: () => void = () => {}
  onSilenced: () => void = () => {}

  constructor(tag: string, uri?: string) {
    this.tag = tag
    this.uri = uri
  }

  private voice() {
    const voices = deviceVoices(this.tag)
    return voices.find((v) => v.voiceURI === this.uri) ?? voices[0]
  }

  /** Voices load late in some browsers, so wait briefly before giving up. */
  async available() {
    if (!('speechSynthesis' in window)) return false
    for (let i = 0; i < 10; i++) {
      if (speechSynthesis.getVoices().length) break
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    return Boolean(this.voice())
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
    const voice = this.voice()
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

let soundWasOn = false
watchPlan(() => {
  if (plan.sound.drawn && plan.sound.on) soundWasOn = true
})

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
  private name?: string
  /** Takes over if the Claude voice fails or runs out. */
  private backup: BrowserVoice | null = null
  private meanwhile: BrowserVoice | null = null
  private silenced = false
  private pending = 0
  private round = 0
  private fresh = true
  private waiting: (() => void)[] = []
  onPulse: () => void = () => {}
  onStart: () => void = () => {}
  onSilenced: () => void = () => {}

  constructor(tts: Tts, tag: string, name?: string) {
    this.tts = tts
    this.name = name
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
    if (!plan.sound.on) {
      // Off since the page loaded: let the device speak meanwhile. Switched
      // off by the learner: stay quiet and show the words.
      if (soundWasOn) this.onSilenced()
      else this.interim().say(text, rate)
      return
    }
    hearFrom(this)
    const round = this.round
    const line = [{ text, rate, language: this.tag, ...(this.name ? { voice: this.name } : {}) }]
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
    await (this.backup ?? this.meanwhile)?.finished()
  }

  cancel() {
    this.round++
    this.fresh = true
    if (this.pending) this.tts.stop().catch(() => {})
    this.pending = 0
    this.backup?.cancel()
    this.meanwhile?.cancel()
    this.settle()
  }

  private settle() {
    for (const resolve of this.waiting.splice(0)) resolve()
  }

  /** The device's voice, until sound is switched on for Claude's. */
  private interim() {
    if (!this.meanwhile) {
      this.meanwhile = new BrowserVoice(this.tag)
      this.meanwhile.onStart = () => this.onStart()
      this.meanwhile.onPulse = () => this.onPulse()
      void this.meanwhile.available().then((found) => {
        if (!found) this.onSilenced()
      })
    }
    return this.meanwhile
  }

  private useBackup() {
    this.backup ??= this.interim()
    return this.backup
  }
}

const languageCode = (tag: string) => tag.split('-')[0]

export interface VoiceChoice {
  id: string
  label: string
  note?: string
}

const CLAUDE = 'claude:'
const DEVICE = 'device:'

/** Whether Claude's voices are known to speak this language. */
export const claudeSpeaks = (tag: string) => Boolean(plan.tts) && plan.ttsLanguages.includes(languageCode(tag))

/** Every voice on offer for a language, best guess first. */
export function voiceChoices(tag: string): VoiceChoice[] {
  const language = languageOf(languageCode(tag)).name
  const sure = claudeSpeaks(tag)
  const claude = (plan.tts ? plan.ttsVoices : []).map((name) => ({
    id: CLAUDE + name,
    label: `Claude, ${name}`,
    note: sure ? undefined : `May have an accent in ${language}`,
  }))
  const device = deviceVoices(tag).map((v) => ({
    id: DEVICE + v.voiceURI,
    label: v.name,
    note: quality(v) >= 3 ? 'High quality' : undefined,
  }))
  return sure ? [...claude, ...device] : [...device, ...claude]
}

/**
 * The chosen voice, or the best one. Claude's are only picked unasked if they
 * speak the language, because a learner copies the accent they hear.
 */
export function createVoice(tag: string, choice = loadSettings().voices[languageCode(tag)] ?? ''): Voice {
  if (plan.tts && (choice.startsWith(CLAUDE) || (!choice && claudeSpeaks(tag)))) {
    return new ClaudeVoice(plan.tts, tag, choice.slice(CLAUDE.length) || undefined)
  }
  return new BrowserVoice(tag, choice.startsWith(DEVICE) ? choice.slice(DEVICE.length) : undefined)
}
