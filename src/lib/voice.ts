// Voices for the partner: the device's own, or a Claude voice where one is offered.
import { audioContext, preferSpeaker } from './audio'
import { BuiltInVoice, builtInName } from './built-in'
import { languageOf } from './options'
import { loadSettings } from './store'
import { isApplePhone } from './speech'
import { plan, watchPlan, type Tts, type TtsError } from './plan'

/** Why nothing is heard: no voice for the language, sound switched off, or no voice would play. */
export type Silence = 'none' | 'off' | 'failed'

export interface Voice {
  /** Called when there is sound, so the screen can move with the voice. */
  onPulse: () => void
  onStart: () => void
  /** Called when a voice begins or ends, with its name. For the sound check. */
  onReport?: (report: string) => void
  /** Called if speech gets switched off, so the words can be shown instead. */
  onSilenced: (why: Silence) => void
  available(): Promise<boolean>
  /** Queues text to be spoken after anything already queued. `tag` is for text in another language. */
  say(text: string, rate: number, tag?: string): void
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

/** Safari drops speech that starts this soon after a cancel, with no error. */
const SETTLE_MS = 120
let hushedAt = -SETTLE_MS
let soon = 0

function hush() {
  clearTimeout(soon)
  if (!('speechSynthesis' in window) || !(speechSynthesis.speaking || speechSynthesis.pending)) return
  speechSynthesis.cancel()
  hushedAt = performance.now()
}

/** At once if possible, to stay within the tap that asked for it. */
function speakSoon(utterance: SpeechSynthesisUtterance) {
  const wait = hushedAt + SETTLE_MS - performance.now()
  const speak = () => {
    preferSpeaker()
    speechSynthesis.speak(utterance)
  }
  clearTimeout(soon)
  if (wait <= 0) speak()
  else soon = window.setTimeout(speak, wait)
}

/** iOS only allows speech after a tap has triggered some. Call from a click. */
export function unlockSpeech(tag: string) {
  preferSpeaker()
  void audioContext().resume().catch(() => {})
  // On iPhones even this can leave the microphone deaf, and it isn't needed
  // where the page has its own voice.
  if (!('speechSynthesis' in window) || prefersBuiltIn(tag)) return
  hush()
  speakSoon(new SpeechSynthesisUtterance(''))
}

/** How long a voice may take to make a sound before another gets a try. */
const START_MS = 3000

interface Line {
  text: string
  rate: number
  tag: string
}

class BrowserVoice implements Voice {
  /** Voices that turned out not to play. */
  private failures = 0
  private queue: Line[] = []
  private current: SpeechSynthesisUtterance | null = null
  private waiting: (() => void)[] = []
  private watchdog = 0
  private tag: string
  private uri?: string
  /** Called when a word starts, so the screen can move with the voice. */
  onPulse: () => void = () => {}
  onReport?: (report: string) => void
  onStart: () => void = () => {}
  onSilenced: (why: Silence) => void = () => {}

  constructor(tag: string, uri?: string) {
    this.tag = tag
    this.uri = uri
  }

  /** Voices load late in some browsers, so wait briefly before giving up. */
  async available() {
    if (!('speechSynthesis' in window)) return false
    for (let i = 0; i < 10; i++) {
      if (speechSynthesis.getVoices().length) break
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    return deviceVoices(this.tag).length > 0
  }

  say(text: string, rate: number, tag = this.tag) {
    if (!('speechSynthesis' in window)) return
    this.queue.push({ text, rate, tag })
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
    hush()
    this.settle()
  }

  private settle() {
    for (const resolve of this.waiting.splice(0)) resolve()
  }

  /** Voices to try, in order. The last leaves the choice to the browser. */
  private candidates(tag: string): (SpeechSynthesisVoice | undefined)[] {
    const voices = deviceVoices(tag)
    const chosen = voices.find((v) => v.voiceURI === this.uri)
    return [...new Set([chosen, ...voices].filter(Boolean).slice(0, 3)), undefined]
  }

  private next() {
    const item = this.queue.shift()
    if (item) {
      this.attempt(item, this.candidates(item.tag).slice(item.tag === this.tag ? this.failures : 0))
      return
    }
    this.current = null
    this.settle()
  }

  /**
   * Speaks with the first voice. Browsers list voices that can't play, and
   * report it with an error or not at all, so move on if no sound starts.
   */
  private attempt(item: Line, [voice, ...others]: (SpeechSynthesisVoice | undefined)[]) {
    const utterance = new SpeechSynthesisUtterance(item.text)
    utterance.lang = voice ? voice.lang.replace('_', '-') : item.tag
    utterance.rate = item.rate
    if (voice) utterance.voice = voice
    let started = false

    const done = () => {
      if (this.current !== utterance) return
      clearTimeout(this.watchdog)
      this.next()
    }
    const failed = (code = 'never started') => {
      if (this.current !== utterance) return
      clearTimeout(this.watchdog)
      this.onReport?.(`${voice?.name ?? 'The default voice'} didn’t play: ${code}.`)
      if (others.length) {
        if (item.tag === this.tag) this.failures++
        this.current = null
        hush()
        this.attempt(item, others)
        return
      }
      // Try every voice again next time: a tap may be all that was missing.
      this.failures = 0
      this.queue = []
      this.current = null
      hush()
      this.onSilenced('failed')
      this.settle()
    }
    const begin = () => {
      if (started || this.current !== utterance) return
      started = true
      clearTimeout(this.watchdog)
      this.onReport?.(`${voice?.name ?? 'The default voice'} is playing.`)
      // Some browsers drop the end event. Don't leave the learner waiting for it.
      this.watchdog = window.setTimeout(
        () => {
          if (this.current !== utterance) return
          hush()
          done()
        },
        6000 + (item.text.length * 220) / item.rate,
      )
      this.onStart()
    }
    utterance.onstart = () => {
      begin()
      this.onPulse()
    }
    utterance.onboundary = () => {
      begin()
      this.onPulse()
    }
    utterance.onend = () => (started ? done() : failed('ended at once'))
    utterance.onerror = (event) => (started ? done() : failed(event.error))

    // Holding the utterance also stops Chrome from collecting it mid-sentence.
    this.current = utterance
    this.watchdog = window.setTimeout(() => failed(), START_MS)
    speakSoon(utterance)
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
    playing?.heard()
  })
  tts.onPosition(() => {
    if (Date.now() - last < 300) return
    last = Date.now()
    playing?.onPulse()
  })
}

const CLAUDE_START_MS = 6000

class ClaudeVoice implements Voice {
  private tts: Tts
  private tag: string
  private name?: string
  /** Takes over if the Claude voice fails or runs out. */
  private backup: Voice | null = null
  private meanwhile: Voice | null = null
  private silenced = false
  private pending = 0
  private round = 0
  private fresh = true
  private startTimer = 0
  private waiting: (() => void)[] = []
  onPulse: () => void = () => {}
  onStart: () => void = () => {}
  onSilenced: (why: Silence) => void = () => {}

  constructor(tts: Tts, tag: string, name?: string) {
    this.tts = tts
    this.name = name
    this.tag = tag
    watch(tts)
  }

  available() {
    return Promise.resolve(true)
  }

  say(text: string, rate: number, tag = this.tag) {
    if (this.silenced) return
    if (this.backup) {
      this.backup.say(text, rate, tag)
      return
    }
    if (!plan.sound.on) {
      // Off since the page loaded: let the device speak meanwhile. Switched
      // off by the learner: stay quiet and show the words.
      if (soundWasOn) this.onSilenced('off')
      else this.interim().say(text, rate, tag)
      return
    }
    hearFrom(this)
    const round = this.round
    const line = [{ text, rate, language: tag, ...(this.name ? { voice: this.name } : {}) }]
    // The first line replaces anything still playing. The rest join it.
    const spoken = this.fresh ? this.tts.speak(line) : this.tts.add(line)
    if (this.fresh) {
      // Where claude.ai is waiting for its sound button to be tapped, or the
      // voice is stuck, stop. That rejects the lines, and the device says them.
      this.startTimer = window.setTimeout(() => this.tts.stop().catch(() => {}), CLAUDE_START_MS)
    }
    this.fresh = false
    this.pending++
    spoken
      .catch((error: TtsError) => {
        if (round !== this.round) return
        clearTimeout(this.startTimer)
        // They pressed stop, so this turn is over. Anything else that stops a
        // voice is not their doing, and they still need to hear the line.
        if (error.code === 'stopped' && error.reason === 'viewer_stopped') return
        if (error.code === 'not_granted') {
          // They turned reading aloud off. Respect that in every voice.
          this.silenced = true
          this.onSilenced('off')
          return
        }
        this.useBackup().say(text, rate, tag)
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

  /** Sound has begun. */
  heard() {
    clearTimeout(this.startTimer)
    this.onStart()
    this.onPulse()
  }

  cancel() {
    this.round++
    clearTimeout(this.startTimer)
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
      this.meanwhile = localVoice(this.tag)
      this.meanwhile.onStart = () => this.onStart()
      this.meanwhile.onPulse = () => this.onPulse()
      this.meanwhile.onSilenced = (why) => this.onSilenced(why)
      void this.meanwhile.available().then((found) => {
        if (!found) this.onSilenced('none')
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

const BUILT_IN = 'built-in'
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
  const name = builtInName(languageCode(tag))
  const own = name ? [{ id: BUILT_IN, label: name, note: 'Built in' }] : []
  const device = (prefersBuiltIn(tag) ? [] : deviceVoices(tag)).map((v) => ({
    id: DEVICE + v.voiceURI,
    label: v.name,
    note: quality(v) >= 3 ? 'High quality' : undefined,
  }))
  return sure ? [...claude, ...own, ...device] : [...own, ...device, ...claude]
}

export const isClaudeVoice = (id = '') => id.startsWith(CLAUDE)

/**
 * iPhones may keep the browser's own speech silent and report that it played,
 * so there the built-in voice stands in for all of the device's. Elsewhere it's
 * for when the device has nothing better than a basic voice.
 */
const prefersBuiltIn = (tag: string) => Boolean(builtInName(languageCode(tag))) && isApplePhone

/** A voice that needs nobody's permission. */
function localVoice(tag: string, choice = ''): Voice {
  const poor = !deviceVoices(tag).some((v) => quality(v) >= 2)
  if (builtInName(languageCode(tag)) && (choice === BUILT_IN || isApplePhone || (!choice && poor))) return new BuiltInVoice(tag)
  return new BrowserVoice(tag, choice.startsWith(DEVICE) ? choice.slice(DEVICE.length) : undefined)
}

/** Whether the voice in use is the built-in one, which has to be downloaded. */
export const usesBuiltIn = (tag: string) => createVoice(tag) instanceof BuiltInVoice

/** Safari, Firefox and iPhones keep Claude's voices off until a button is tapped. */
const PLAYS_UNASKED = /chrom(e|ium)\//i.test(navigator.userAgent)

/**
 * The chosen voice, or the best one. Claude's are only picked unasked if they
 * speak the language, because a learner copies the accent they hear, and if
 * they play without an extra tap.
 */
export function createVoice(tag: string, choice = loadSettings().voices[languageCode(tag)] ?? ''): Voice {
  if (plan.tts && (choice.startsWith(CLAUDE) || (!choice && PLAYS_UNASKED && claudeSpeaks(tag)))) {
    return new ClaudeVoice(plan.tts, tag, choice.slice(CLAUDE.length) || undefined)
  }
  return localVoice(tag, choice)
}
