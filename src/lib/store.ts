import type { LevelId } from './options'

export interface Settings {
  language: string
  native: string
  level: LevelId
  scene: string
  /** Null until the learner chooses: beginners then start with words shown. */
  showWords: boolean | null
  /** Quicker replies from a simpler model. Only used on a Claude plan. */
  fast: boolean
  /** Speak through the phone keyboard's microphone, not the browser's. */
  keyboard: boolean
  /** The microphone opens by itself when it's the learner's turn. */
  handsFree: boolean
  /** The chosen voice for each language, by language code. */
  voices: Record<string, string>
}

export interface SavedPhrase {
  id: string
  language: string
  text: string
  meaning: string
}

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(`vivavoce.${key}`)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(`vivavoce.${key}`, JSON.stringify(value))
  } catch {
    // Storage is full or blocked. The app still works for this visit.
  }
}

export function loadSettings(): Settings {
  const defaults: Settings = {
    language: 'sv',
    native: 'en',
    level: 'beginner',
    scene: 'surprise',
    showWords: null,
    fast: false,
    keyboard: false,
    handsFree: true,
    voices: {},
  }
  return { ...defaults, ...read<Partial<Settings>>('settings', {}) }
}
export const saveSettings = (settings: Settings) => write('settings', settings)

export const loadKey = () => read('key', '')
export const saveKey = (key: string) => write('key', key)

/** How the last few conversations in a language began. */
export const loadOpenings = (language: string) => read<Record<string, string[]>>('openings', {})[language] ?? []
export const saveOpening = (language: string, line: string) =>
  write('openings', {
    ...read<Record<string, string[]>>('openings', {}),
    [language]: [line, ...loadOpenings(language)].slice(0, 5),
  })

/** Phrases from past conversations that the learner hasn't yet said aloud. */
export const loadPhrases = () => read<SavedPhrase[]>('phrases', [])
export const savePhrases = (phrases: SavedPhrase[]) => write('phrases', phrases.slice(0, 60))
