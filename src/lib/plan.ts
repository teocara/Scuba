// Features a page gets when it runs as a Claude artifact. There, Claude answers
// on the viewer's own plan, so no API key is involved.

export interface SampleError {
  code: string
  reason?: string
}

interface SampleOptions {
  onText?: (update: { text: string; delta: string }) => void
  signal?: AbortSignal
  modelTier?: 'default' | 'quick'
  cache?: boolean
}

type SampleInput = { role: 'user' | 'assistant'; content: string }[]

/** Asks Claude. Rejects with a SampleError. */
export interface Sample {
  (input: SampleInput, options?: SampleOptions): Promise<{ text: string; truncated: boolean }>
  json(input: SampleInput, options?: SampleOptions): Promise<unknown>
}

export interface TtsError {
  code: string
  reason?: string
}

interface TtsLine {
  text: string
  rate: number
  language: string
  voice?: string
}

export interface Tts {
  speak(lines: TtsLine[]): Promise<unknown>
  add(lines: TtsLine[]): Promise<unknown>
  stop(): Promise<void>
  languages?(): Promise<string[]>
  onLine(handler: () => void): void
  onPosition(handler: () => void): void
  voices?(): Promise<string[]>
  /** On phones the platform draws its own sound switch. Resolves true there. */
  soundButton?(slot: Element | null): Promise<boolean>
  onSound?(handler: (sound: { drawn: boolean; on: boolean }) => void): void
}

declare global {
  interface Window {
    claude?: { use(name: string): Promise<unknown> }
  }
}

/** True in the build made for claude.ai. */
export const ON_PLAN = import.meta.env.MODE === 'artifact'

export interface Plan {
  tts: Tts | null
  ttsLanguages: string[]
  ttsVoices: string[]
  /** `drawn`: sound stays off until the viewer taps the platform's switch. */
  sound: { drawn: boolean; on: boolean }
}

export let plan: Plan = { tts: null, ttsLanguages: [], ttsVoices: [], sound: { drawn: false, on: true } }

const watchers = new Set<() => void>()
export const watchPlan = (callback: () => void) => {
  watchers.add(callback)
  return () => watchers.delete(callback)
}
const update = (change: Partial<Plan>) => {
  plan = { ...plan, ...change }
  for (const callback of watchers) callback()
}
/** Called with what `soundButton` resolves to, before the switch reports itself. */
export const soundDrawn = (drawn: boolean) => {
  if (drawn && !plan.sound.drawn) update({ sound: { drawn: true, on: false } })
}

const capability = async (name: string) => (ON_PLAN && window.claude ? window.claude.use(name) : null)

/** Resolves to null where this view can't ask Claude. */
export const sampleReady = capability('sample') as Promise<Sample | null>

export const ttsReady = (capability('tts') as Promise<Tts | null>)
  .then(async (tts) => {
    if (!tts) return
    const [ttsLanguages, ttsVoices] = await Promise.all([
      tts.languages?.().catch(() => []) ?? [],
      tts.voices?.().catch(() => []) ?? [],
    ])
    update({ tts, ttsLanguages, ttsVoices })
    tts.onSound?.(({ drawn, on }) => update({ sound: { drawn, on: on || !drawn } }))
  })
  .catch(() => {})
