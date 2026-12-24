// How the page shares the phone's sound. Only Safari's engine has this, and on
// an iPhone every browser uses it.

interface AudioSession {
  type: string
}

const session = (navigator as Navigator & { audioSession?: AudioSession }).audioSession

function setType(type: string) {
  try {
    if (session && session.type !== type) session.type = type
  } catch {
    // Not allowed here. Sound still works, subject to silent mode.
  }
}

/** Sound like a video's, which silent mode doesn't mute. Blocks the microphone. */
export const preferSpeaker = () => setType('playback')

/**
 * Lets the browser open the microphone again. Reports differ on what iPhones
 * need: a session for both directions, or silence from the page meanwhile.
 */
export function allowMicrophone(way: 'both' | 'alone') {
  setType(way === 'both' ? 'play-and-record' : 'auto')
  if (way === 'alone') void context?.suspend().catch(() => {})
}

/** What the browser reports, for finding out why nothing is heard. */
export const soundMode = () => session?.type ?? 'standard'

let context: AudioContext | null = null

/** A phone only lets it make sound after resume() was called in a tap. */
export const audioContext = () => (context ??= new AudioContext())

const moving = async (audio: AudioContext) => {
  void audio.resume().catch(() => {})
  const from = audio.currentTime
  for (let i = 0; i < 12; i++) {
    await new Promise((resolve) => setTimeout(resolve, 50))
    if (audio.state === 'running' && audio.currentTime > from) return true
  }
  return false
}

/** Rejects if the browser won't let the page make a sound now. */
export async function runningContext(): Promise<AudioContext> {
  if (await moving(audioContext())) return audioContext()
  // The microphone can leave it stuck. A new one often works.
  void context?.close().catch(() => {})
  context = null
  if (await moving(audioContext())) return audioContext()
  throw new Error('sound is waiting for a tap')
}

/** Two short notes, to tell silent speech from a silent phone. Call from a click. */
export async function playTone() {
  preferSpeaker()
  void audioContext().resume().catch(() => {})
  const audio = await runningContext()
  const now = audio.currentTime
  for (const [i, frequency] of [523, 784].entries()) {
    const from = now + 0.05 + i * 0.35
    const note = audio.createOscillator()
    const volume = audio.createGain()
    note.frequency.value = frequency
    volume.gain.setValueAtTime(0, from)
    volume.gain.linearRampToValueAtTime(0.4, from + 0.03)
    volume.gain.linearRampToValueAtTime(0, from + 0.33)
    note.connect(volume).connect(audio.destination)
    note.start(from)
    note.stop(from + 0.35)
  }
}
