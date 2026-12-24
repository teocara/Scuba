import { listen, NEEDS_TAP, type ListenError, type Listening, type MicState } from './speech'
import { takeSentences } from './text'
import { explain, OPENING, type Help, type Message, type Problem, type Setup, type Turn, type Tutor } from './tutor'
import { createVoice, type Silence, type Voice } from './voice'

export type Phase = 'thinking' | 'speaking' | 'listening' | 'waiting' | 'ended'

export interface Snapshot {
  phase: Phase
  /** What the partner is saying, or said last. */
  line: string
  /** What the learner is saying, or said last. */
  heard: string
  turns: Turn[]
  spokenMs: number
  help: Help | 'loading' | null
  /** Null when the microphone is off. */
  mic: MicState | null
  problem: Problem | null
  /** The microphone let the learner down, so offer another way to speak. */
  unheard: boolean
  /** Set when the partner can't be heard. */
  silence: Silence | null
}

const LISTEN_PROBLEMS: Record<ListenError, string> = {
  blocked:
    'The browser won’t let this page listen. Allow the microphone for this site. On an iPhone, also turn on Dictation in Settings, under General, Keyboard.',
  offline: 'Your browser’s speech recognition needs a connection. Check yours, then tap Talk.',
  'unsupported-language': 'This browser can’t recognise that language. Try Chrome, or pick another language.',
  'no-microphone': 'No microphone found. Connect one, then tap Talk.',
  failed: 'The browser’s speech recognition stopped. Tap Talk to try again.',
}

/**
 * How the learner's turn begins: by itself, with a tap, or through the
 * keyboard's own microphone.
 */
export type TurnMode = 'auto' | 'tap' | 'keyboard'

/**
 * One spoken conversation. The turns alternate on their own: the partner
 * speaks, the microphone opens, a pause ends the learner's turn, and so on.
 */
export class Conversation {
  private snapshot: Snapshot = {
    phase: 'thinking',
    line: '',
    heard: '',
    turns: [],
    spokenMs: 0,
    help: null,
    mic: null,
    problem: null,
    unheard: false,
    silence: null,
  }
  private subscribers = new Set<() => void>()
  private history: Message[] = [OPENING]
  private speaker: Voice
  private tutor: Tutor
  private setup: Setup
  mode: TurnMode
  private listening: Listening | null = null
  private request: AbortController | null = null
  /** Goes up whenever the floor changes hands, so late events can be ignored. */
  private step = 0
  /** The partner's reply so far, while it is still arriving. */
  private partial = ''
  private onPulse: () => void = () => {}

  constructor(tutor: Tutor, setup: Setup, mode: TurnMode) {
    this.mode = mode
    this.tutor = tutor
    this.setup = setup
    this.speaker = createVoice(setup.language.speech)
    this.connectVoice()
  }

  subscribe = (callback: () => void) => {
    this.subscribers.add(callback)
    return () => this.subscribers.delete(callback)
  }
  /** Calls back on each sign of a voice, from either side. */
  watchVoices(callback: () => void) {
    this.onPulse = callback
    return () => {
      this.onPulse = () => {}
    }
  }
  getSnapshot = () => this.snapshot

  private set(change: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...change }
    for (const callback of this.subscribers) callback()
  }

  /** Silences both sides and returns the id of the new step. */
  private takeFloor() {
    this.step++
    this.listening?.cancel()
    this.listening = null
    this.request?.abort()
    this.request = null
    this.speaker.cancel()
    if (this.partial) this.commitPartner(this.partial, this.partial)
    return this.step
  }

  private commitPartner(line: string, content: Message['content']) {
    this.partial = ''
    this.history.push({ role: 'assistant', content })
    this.set({ line, turns: [...this.snapshot.turns, { who: 'partner', text: line }] })
  }

  private connectVoice() {
    const { speaker } = this
    speaker.onPulse = () => this.onPulse()
    speaker.onSilenced = (silence) => {
      if (speaker === this.speaker) this.set({ silence })
    }
    speaker.onStart = () => {
      // A voice is playing, so any earlier silence is over.
      if (speaker === this.speaker && this.snapshot.silence) this.set({ silence: null })
    }
    void speaker.available().then((found) => {
      if (!found) speaker.onSilenced('none')
    })
  }

  /** Switches to the voice now chosen in the settings. */
  changeVoice() {
    this.takeFloor()
    this.speaker = createVoice(this.setup.language.speech)
    this.set({ silence: null, phase: 'waiting' })
    this.connectVoice()
  }

  start() {
    void this.partnerTurn()
  }

  end() {
    this.takeFloor()
    this.set({ phase: 'ended' })
  }

  /** The main button: talk, or finish talking, or cut in. */
  talk = () => {
    if (this.snapshot.phase === 'listening') {
      this.listening?.finish()
    } else if (this.snapshot.phase !== 'thinking') {
      this.learnerTurn()
    }
  }

  /** Stops the partner without opening the microphone. */
  hush = () => {
    this.takeFloor()
    this.set({ phase: 'waiting' })
  }

  /** Try the partner's reply again after an error. */
  retry = () => void this.partnerTurn()

  /** Something said through the keyboard's microphone. */
  sayText = (text: string) => {
    this.takeFloor()
    this.heardTurn(text, 0)
  }

  /** The partner has finished. */
  private passTurn() {
    if (this.mode === 'auto') this.learnerTurn()
    else this.set({ phase: 'waiting' })
  }

  setMode(mode: TurnMode) {
    this.mode = mode
    if (this.snapshot.phase === 'listening') {
      this.takeFloor()
      this.set({ phase: 'waiting', mic: null })
    }
    this.set({ problem: null, unheard: false })
  }

  private heardTurn(text: string, spokenMs: number) {
    this.history.push({ role: 'user', content: text })
    this.set({
      heard: text,
      mic: null,
      turns: [...this.snapshot.turns, { who: 'learner', text }],
      spokenMs: this.snapshot.spokenMs + spokenMs,
    })
    void this.partnerTurn()
  }

  repeatSlower = async () => {
    const step = this.takeFloor()
    this.set({ phase: 'speaking', heard: '', problem: null })
    this.speaker.say(this.snapshot.line, this.setup.level.rate * 0.75)
    await this.speaker.finished()
    if (step === this.step) this.passTurn()
  }

  getHelp = async () => {
    const step = this.takeFloor()
    const request = (this.request = new AbortController())
    this.set({ phase: 'waiting', help: 'loading', heard: '', problem: null })
    try {
      const help = await this.tutor.help(this.snapshot.turns, request.signal)
      if (step !== this.step) return
      this.set({ help })
      this.sayHelp()
    } catch (error) {
      if (step === this.step) this.set({ help: null, problem: explain(error) })
    }
  }

  /** Models the suggested reply. The learner then says it in their own time. */
  sayHelp = () => {
    const { help } = this.snapshot
    if (!help || help === 'loading') return
    this.takeFloor()
    this.set({ phase: 'waiting' })
    this.speaker.say(help.suggestion, this.setup.level.rate * 0.85)
  }

  private learnerTurn() {
    const step = this.takeFloor()
    // Keep a finished suggestion on screen while the learner tries it.
    const help = this.snapshot.help === 'loading' ? null : this.snapshot.help
    this.set({ phase: 'listening', heard: '', problem: null, unheard: false, help })
    this.listening = listen({
      tag: this.setup.language.speech,
      pauseMs: this.setup.level.pauseMs,
      onState: (mic) => {
        if (step === this.step) this.set({ mic })
      },
      onHeard: (heard) => {
        if (step !== this.step) return
        this.onPulse()
        this.set({ heard })
      },
      onDone: (text, spokenMs, trace) => {
        if (step !== this.step) return
        if (!text) {
          const { mic } = this.snapshot
          this.set({
            phase: 'waiting',
            mic: null,
            unheard: true,
            problem: {
              text: `${
                mic === 'voice'
                  ? 'The microphone picked up a voice, but the browser couldn’t make out any words.'
                  : mic === 'on'
                    ? 'The microphone was on, but no voice came through.'
                    : 'The microphone never came on.'
              } Tap Talk to try again${NEEDS_TAP ? '. Each try listens in a slightly different way' : ''}. (Details: ${trace})`,
            },
          })
          return
        }
        this.heardTurn(text, spokenMs)
      },
      onError: (error, code) => {
        if (step !== this.step) return
        this.set({
          phase: 'waiting',
          mic: null,
          unheard: true,
          problem: { text: `${LISTEN_PROBLEMS[error]} (Browser message: ${code})` },
        })
      },
    })
  }

  private async partnerTurn() {
    const step = this.takeFloor()
    const request = (this.request = new AbortController())
    const { language, level } = this.setup
    this.set({ phase: 'thinking', line: '', help: null, problem: null })
    this.speaker.onStart = () => {
      // A voice is playing, so any earlier silence is over.
      if (this.snapshot.silence) this.set({ silence: null })
      if (step === this.step && this.snapshot.phase === 'thinking') this.set({ phase: 'speaking' })
    }

    let received = ''
    let buffer = ''
    let begun = false
    try {
      const onText = (delta: string) => {
        if (step !== this.step) return
        received += delta
        this.partial = received.trim()
        this.set({ line: this.partial })
        buffer += delta
        if (begun) return
        // Speak the first sentence at once, to keep the wait short. The rest
        // follows in one go, because a voice sounds choppy sentence by sentence.
        const { ready, rest } = takeSentences(buffer, language.speech)
        if (!ready.length) return
        begun = true
        buffer = rest
        this.speaker.say(ready.join(' '), level.rate)
      }
      const { line, content } = await this.tutor.reply(this.history, onText, request.signal)
      if (step !== this.step) return

      if (buffer.trim()) this.speaker.say(buffer.trim(), level.rate)

      this.commitPartner(line, content)
    } catch (error) {
      if (step !== this.step) return
      this.partial = '' // The retry will replace it.
      this.takeFloor()
      this.set({ phase: 'waiting', line: '', problem: explain(error) })
      return
    }

    await this.speaker.finished()
    if (step === this.step) this.passTurn()
  }
}
