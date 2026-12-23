import { useSyncExternalStore } from 'react'
import { getProgress, watchProgress } from './built-in'

/** The share of the built-in voice downloaded, or null when it's not loading. */
export const useVoiceProgress = () => useSyncExternalStore(watchProgress, getProgress)
