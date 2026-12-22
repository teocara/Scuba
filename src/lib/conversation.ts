import { hasVoice, listen, Speaker, type ListenError, type Listening } from './speech'
import { takeSentences } from './text'
import { explain, OPENING, replayable, Tutor, type Help, type History, type Problem, type Setup, type Turn } from './tutor'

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
  problem: Problem | null
  noVoice: boolean
}

const LISTEN_PROBLEMS: Record<ListenError, string> = {
  blocked: 'The microphone is blocked. Allow it for this site in your browser settings, then tap Talk.',
  offline: 'Your browser’s speech recognition needs a connection. Check yours, then tap Talk.',
  'unsupported-language': 'This browser can’t recognise that language. Try Chrome, or pick another language.',
  'no-microphone': 'No microphone found. Connect one, then tap Talk.',
}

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
    problem: null,
    noVoice: false,
  }
  private subscribers = new Set<() => void>()
  private history: History = [OPENING]
  private speaker: Speaker
  private tutor: Tutor
  private setup: Setup
  private listening: Listening | null = null
  private request: AbortController | null = null
  /** Goes up whenever the floor changes hands, so late events can be ignored. */
  private step = 0
  /** The partner's reply so far, while it is still arriving. */
  private partial = ''
  private onPulse: () => void = () => {}

  constructor(tutor: Tutor, setup: Setup) {
    this.tutor = tutor
    this.setup = setup
    this.speaker = new Speaker(setup.language.speech)
    this.speaker.onPulse = () => this.onPulse()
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

  private commitPartner(line: string, content: string | ReturnType<typeof replayable>) {
    this.partial = ''
    this.history.push({ role: 'assistant', content })
    this.set({ line, turns: [...this.snapshot.turns, { who: 'partner', text: line }] })
  }

  start() {
    void hasVoice(this.setup.language.speech).then((found) => this.set({ noVoice: !found }))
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

  /** Try the partner's reply again after an error. */
  retry = () => void this.partnerTurn()

  repeatSlower = async () => {
    const step = this.takeFloor()
    this.set({ phase: 'speaking', heard: '', problem: null })
    this.speaker.say(this.snapshot.line, this.setup.level.rate * 0.75)
    await this.speaker.finished()
    if (step === this.step) this.learnerTurn()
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
    this.set({ phase: 'listening', heard: '', problem: null, help })
    this.listening = listen({
      tag: this.setup.language.speech,
      pauseMs: this.setup.level.pauseMs,
      onHeard: (heard) => {
        if (step !== this.step) return
        this.onPulse()
        this.set({ heard })
      },
      onDone: (text, spokenMs) => {
        if (step !== this.step) return
        if (!text) {
          this.set({ phase: 'waiting' })
          return
        }
        this.history.push({ role: 'user', content: text })
        this.set({
          heard: text,
          turns: [...this.snapshot.turns, { who: 'learner', text }],
          spokenMs: this.snapshot.spokenMs + spokenMs,
        })
        void this.partnerTurn()
      },
      onError: (error) => {
        if (step === this.step) this.set({ phase: 'waiting', problem: { text: LISTEN_PROBLEMS[error] } })
      },
    })
  }

  private async partnerTurn() {
    const step = this.takeFloor()
    const request = (this.request = new AbortController())
    const { language, level } = this.setup
    this.set({ phase: 'thinking', line: '', help: null, problem: null })
    this.speaker.onStart = () => {
      if (step === this.step && this.snapshot.phase === 'thinking') this.set({ phase: 'speaking' })
    }

    let received = ''
    let buffer = ''
    try {
      const stream = this.tutor.reply(this.history, request.signal)
      stream.on('text', (delta) => {
        if (step !== this.step) return
        received += delta
        this.partial = received.trim()
        this.set({ line: this.partial })
        // Speak each sentence as soon as it's complete, to keep the wait short.
        const { ready, rest } = takeSentences(buffer + delta, language.speech)
        buffer = rest
        for (const sentence of ready) this.speaker.say(sentence, level.rate)
      })
      const message = await stream.finalMessage()
      if (step !== this.step) return

      const line = message.content
        .map((b) => (b.type === 'text' ? b.text : ''))
        .join('')
        .trim()
      if (message.stop_reason === 'refusal' || !line) throw new Error('Empty reply')
      if (buffer.trim()) this.speaker.say(buffer.trim(), level.rate)

      this.commitPartner(line, replayable(message.content))
    } catch (error) {
      if (step !== this.step) return
      this.partial = '' // The retry will replace it.
      this.takeFloor()
      this.set({ phase: 'waiting', line: '', problem: explain(error) })
      return
    }

    await this.speaker.finished()
    if (step === this.step) this.learnerTurn()
  }
}
