import { useEffect, useRef } from 'react'
import { soundDrawn } from './lib/plan'
import { usePlan } from './lib/usePlan'

/**
 * Room for the sound switch that claude.ai draws on phones, where Claude's
 * voices stay off until it is tapped. Takes no space elsewhere.
 */
export function SoundSwitch() {
  const { tts, sound } = usePlan()
  const slot = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!tts?.soundButton || !slot.current) return
    tts.soundButton(slot.current).then(soundDrawn, () => {})
    return () => void tts.soundButton?.(null).catch(() => {})
  }, [tts])

  return (
    <span className={sound.drawn ? 'sound drawn' : 'sound'}>
      {sound.drawn && !sound.on && <span>Tap for Claude’s voice</span>}
      <span ref={slot} className="slot" />
    </span>
  )
}
