import type { LevelId } from './options'

export interface Settings {
  language: string
  native: string
  level: LevelId
  scene: string
  /** Null until the learner chooses: beginners then start with words shown. */
  showWords: boolean | null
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
  const device = navigator.language.slice(0, 2)
  const defaults: Settings = {
    language: device === 'es' ? 'en' : 'es',
    native: device,
    level: 'beginner',
    scene: 'cafe',
    showWords: null,
  }
  return { ...defaults, ...read<Partial<Settings>>('settings', {}) }
}
export const saveSettings = (settings: Settings) => write('settings', settings)

export const loadKey = () => read('key', '')
export const saveKey = (key: string) => write('key', key)

/** Phrases from past conversations that the learner hasn't yet said aloud. */
export const loadPhrases = () => read<SavedPhrase[]>('phrases', [])
export const savePhrases = (phrases: SavedPhrase[]) => write('phrases', phrases.slice(0, 60))
