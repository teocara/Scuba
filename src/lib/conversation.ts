import { listen, NEEDS_TAP, type ListenError, type Listening, type MicState } from './speech'
import { speechTag } from './options'
import { isWhole, passages, plain, takeSentences, takeUnderstood } from './text'
import { explain, OPENING, REQUESTS, type Help, type Message, type Problem, type Setup, type Turn, type Tutor } from './tutor'
import { createVoice, type Silence, type Voice } from './voice'

export type Phase = 'thinking' | 'speaking' | 'listening' | 'waiting' | 'ended'

export interface Snapshot {
  phase: Phase
  mode: TurnMode
  /** What the partner is saying, or said last. Explanations are in [[brackets]]. */
  line: string
  /** What the learner is saying, or said last. */
  heard: string
  /** The learner is asking in their own language. */
  asking: boolean
  turns: Turn[]
  spokenMs: number
  help: Help | 'loading' | null
  /** Null when the microphone is off. */
  mic: MicState | null
  problem: Problem | null
  /** The partner's reply failed, so there is one to come. */
  owed: boolean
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
    mode: 'auto',
    line: '',
    heard: '',
    asking: false,
    owed: false,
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
  /** Turns in a row in which the microphone opened by itself and nobody spoke. */
  private quiet = 0
  /** Times the microphone failed when it opened by itself, until it has worked. */
  private autoFailures = 0
  private autoWorks = false
  private listening: Listening | null = null
  /** Length of the history before the learner's last turn. */
  private beforeTurn = 0
  private pending: AbortController | null = null
  /** Goes up whenever the floor changes hands, so late events can be ignored. */
  private step = 0
  /** The partner's reply so far, while it is still arriving. */
  private partial = ''
  private onPulse: () => void = () => {}

  constructor(tutor: Tutor, setup: Setup, mode: TurnMode) {
    this.snapshot = { ...this.snapshot, mode }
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
    this.pending?.abort()
    this.pending = null
    this.speaker.cancel()
    if (this.partial) this.commitPartner(this.partial, this.partial)
    return this.step
  }

  private commitPartner(line: string, content: Message['content']) {
    this.partial = ''
    this.history.push({ role: 'assistant', content })
    this.set({ line, turns: [...this.snapshot.turns, { who: 'partner', text: plain(line) }] })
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

  /** Says a line, with each language in its own voice. */
  private speak(line: string, rate: number) {
    for (const { text, native } of passages(line)) {
      if (native) this.speaker.say(text, 1, speechTag(this.setup.nativeCode))
      else this.speaker.say(text, rate)
    }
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
      this.quiet = 0
      this.learnerTurn()
    }
  }

  /** Listens for one question in the learner's own language. */
  ask = () => {
    this.quiet = 0
    this.learnerTurn({ asking: true })
  }

  /** Something the learner wants from the partner, without having to say it. */
  wish = (what: keyof typeof REQUESTS) => {
    this.takeFloor()
    this.history.push({ role: 'user', content: REQUESTS[what] })
    void this.partnerTurn()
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
  private async passTurn() {
    if (this.snapshot.mode !== 'auto') {
      this.set({ phase: 'waiting' })
      return
    }
    if (NEEDS_TAP) {
      // Phones need a moment to turn from playing to recording.
      const { step } = this
      await new Promise((resolve) => setTimeout(resolve, 300))
      if (step !== this.step) return
    }
    this.learnerTurn({ tapped: false })
  }

  setMode(mode: TurnMode) {
    const { phase } = this.snapshot
    if (phase === 'listening') this.takeFloor()
    this.quiet = 0
    this.autoFailures = 0
    this.set({ mode, problem: null, unheard: false, ...(phase === 'listening' ? { phase: 'waiting', mic: null } : {}) })
    // Switched on by a tap while waiting, so carry on from there.
    if (mode === 'auto' && phase === 'waiting' && !this.snapshot.owed) this.learnerTurn()
  }

  private heardTurn(text: string, spokenMs: number, asking = false, others: string[] = []) {
    this.beforeTurn = this.history.length
    const guesses = others.length ? `\n(Other guesses: ${others.map((guess) => `“${guess}”`).join(', ')})` : ''
    this.history.push({ role: 'user', content: text + guesses })
    this.set({
      heard: text,
      mic: null,
      turns: [...this.snapshot.turns, { who: 'learner', text, ...(asking ? { native: true } : {}) }],
      spokenMs: this.snapshot.spokenMs + (asking ? 0 : spokenMs),
    })
    void this.partnerTurn()
  }

  /** The learner was misheard: forget their last turn and the reply to it, and listen again. */
  sayAgain = () => {
    this.takeFloor()
    const { turns } = this.snapshot
    const last = turns.findLastIndex((turn) => turn.who === 'learner')
    if (last < 0) return
    const asking = Boolean(turns[last].native)
    this.history.length = this.beforeTurn
    this.set({ turns: turns.slice(0, last), line: turns[last - 1]?.text ?? '', help: null })
    this.quiet = 0
    if (this.snapshot.mode === 'keyboard') this.set({ phase: 'waiting', heard: '' })
    else this.learnerTurn({ asking })
  }

  /** The partner made out something other than what was recognised. */
  private correctHeard(text: string) {
    const { turns } = this.snapshot
    if (turns.at(-1)?.who !== 'learner') return
    this.set({ heard: text, turns: [...turns.slice(0, -1), { ...turns.at(-1)!, text }] })
  }

  repeatSlower = async () => {
    const step = this.takeFloor()
    this.set({ phase: 'speaking', heard: '', problem: null })
    this.speak(this.snapshot.line, this.setup.level.rate * 0.75)
    await this.speaker.finished()
    if (step === this.step) void this.passTurn()
  }

  getHelp = async () => {
    const step = this.takeFloor()
    const request = (this.pending = new AbortController())
    this.set({ phase: 'waiting', help: 'loading', heard: '', problem: null })
    try {
      const help = await this.tutor.help(this.snapshot.turns, request.signal)
      if (step !== this.step) return
      this.set({ help })
      void this.sayHelp()
    } catch (error) {
      if (step === this.step) this.set({ help: null, problem: explain(error) })
    }
  }

  /** Models the suggested reply. The learner then says it in their own time. */
  sayHelp = async () => {
    const { help } = this.snapshot
    if (!help || help === 'loading') return
    const step = this.takeFloor()
    this.set({ phase: 'waiting' })
    this.speaker.say(help.suggestion, this.setup.level.rate * 0.85)
    await this.speaker.finished()
    if (step === this.step && this.snapshot.mode === 'auto') void this.passTurn()
  }

  private learnerTurn({ tapped = true, asking = false } = {}) {
    const step = this.takeFloor()
    // Keep a finished suggestion on screen while the learner tries it.
    const help = this.snapshot.help === 'loading' ? null : this.snapshot.help
    this.set({ phase: 'listening', heard: '', asking, problem: null, unheard: false, help })
    this.listening = listen({
      tag: asking ? speechTag(this.setup.nativeCode) : this.setup.language.speech,
      tapped,
      pauseMs: this.setup.level.pauseMs,
      onState: (mic) => {
        if (step === this.step) this.set({ mic })
      },
      onHeard: (heard) => {
        if (step !== this.step) return
        this.onPulse()
        this.set({ heard })
      },
      onDone: (text, spokenMs, trace, others) => {
        if (step !== this.step) return
        if (text) {
          this.quiet = 0
          if (!tapped) {
            this.autoWorks = true
            this.autoFailures = 0
          }
          this.heardTurn(text, spokenMs, asking, others)
          return
        }
        const { mic } = this.snapshot
        if (!tapped) {
          // On a phone, a microphone that is on may still be deaf until it has picked something up.
          if (mic === 'voice') this.autoWorks = true
          if (this.autoWorks || (mic === 'on' && !NEEDS_TAP)) this.stayOpen()
          else this.autoFailed()
          return
        }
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
            } Tap Talk to try again${NEEDS_TAP ? '. Each try may listen in a slightly different way' : ''}. (Details: ${trace})`,
          },
        })
      },
      onError: (error, code) => {
        if (step !== this.step) return
        // Phones may refuse a microphone that wasn't opened by a tap.
        if (!tapped && NEEDS_TAP && (error === 'blocked' || error === 'failed')) {
          this.autoFailed()
          return
        }
        this.set({
          phase: 'waiting',
          mic: null,
          unheard: true,
          problem: { text: `${LISTEN_PROBLEMS[error]} (Browser message: ${code})` },
        })
      },
    })
  }

  /** Nobody spoke. Give them more time, but don't listen to an empty room for ever. */
  private stayOpen() {
    this.quiet++
    if (this.quiet < 4) this.learnerTurn({ tapped: false })
    else this.set({ phase: 'waiting', mic: null })
  }

  /** The microphone didn't open by itself, or opened deaf. */
  private autoFailed() {
    this.autoFailures++
    const giveUp = this.autoFailures > 1 && !this.autoWorks
    this.set({
      phase: 'waiting',
      mic: null,
      ...(giveUp
        ? {
            mode: 'tap',
            problem: { text: 'Your browser needs a tap before it listens, so tap Talk when it’s your turn. After that, just pause to finish.' },
          }
        : {}),
    })
  }

  private async partnerTurn() {
    const step = this.takeFloor()
    const request = (this.pending = new AbortController())
    const { language, level } = this.setup
    this.set({ phase: 'thinking', line: '', help: null, problem: null, owed: false })
    this.speaker.onStart = () => {
      // A voice is playing, so any earlier silence is over.
      if (this.snapshot.silence) this.set({ silence: null })
      if (step === this.step && this.snapshot.phase === 'thinking') this.set({ phase: 'speaking' })
    }

    let received = ''
    let buffer = ''
    let begun = false
    let opened = false
    try {
      const onText = (delta: string) => {
        if (step !== this.step) return
        received += delta
        const { ready, understood, rest } = takeUnderstood(received)
        if (!ready) return
        if (opened) buffer += delta
        else {
          opened = true
          buffer = rest
          if (understood) this.correctHeard(understood)
        }
        this.partial = rest.trim()
        this.set({ line: this.partial })
        if (begun) return
        // Speak the first sentence at once, to keep the wait short. The rest
        // follows in one go, because a voice sounds choppy sentence by sentence.
        const next = takeSentences(buffer, language.speech)
        const first = next.ready.join(' ')
        if (!first || !isWhole(first)) return
        begun = true
        buffer = next.rest
        this.speak(first, level.rate)
      }
      const { line, content } = await this.tutor.reply(this.history, onText, request.signal)
      if (step !== this.step) return

      // Curly brackets that were never closed.
      const whole = opened ? line : line.replace(/[{}]/g, '').trim()
      this.speak(opened ? buffer : whole, level.rate)

      this.commitPartner(takeUnderstood(whole).rest, content)
    } catch (error) {
      if (step !== this.step) return
      this.partial = '' // The retry will replace it.
      this.takeFloor()
      this.set({ phase: 'waiting', line: '', problem: explain(error), owed: true })
      return
    }

    await this.speaker.finished()
    if (step === this.step) void this.passTurn()
  }
}
