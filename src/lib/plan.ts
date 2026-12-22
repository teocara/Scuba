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
}

interface TtsLine {
  text: string
  rate: number
  language: string
}

export interface Tts {
  speak(lines: TtsLine[]): Promise<unknown>
  add(lines: TtsLine[]): Promise<unknown>
  stop(): Promise<void>
  languages?(): Promise<string[]>
  onLine(handler: () => void): void
  onPosition(handler: () => void): void
}

declare global {
  interface Window {
    claude?: { use(name: string): Promise<unknown> }
  }
}

/** True in the build made for claude.ai. */
export const ON_PLAN = import.meta.env.MODE === 'artifact'

export const plan: { tts: Tts | null; ttsLanguages: string[] } = { tts: null, ttsLanguages: [] }

const capability = async (name: string) => (ON_PLAN && window.claude ? window.claude.use(name) : null)

/** Resolves to null where this view can't ask Claude. */
export const sampleReady = capability('sample') as Promise<Sample | null>

export const ttsReady = (capability('tts') as Promise<Tts | null>)
  .then(async (tts) => {
    plan.ttsLanguages = (await tts?.languages?.()) ?? []
    plan.tts = tts
  })
  .catch(() => {})
