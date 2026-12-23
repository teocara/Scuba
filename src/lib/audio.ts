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

/** Lets the browser open the microphone again. */
export const allowMicrophone = () => setType('auto')

/** What the browser reports, for finding out why nothing is heard. */
export const soundMode = () => session?.type ?? 'standard'

let context: AudioContext | null = null

/** Two short notes, to tell silent speech from a silent phone. Call from a click. */
export async function playTone() {
  preferSpeaker()
  context ??= new AudioContext()
  await context.resume()
  const now = context.currentTime
  for (const [i, frequency] of [523, 784].entries()) {
    const from = now + 0.05 + i * 0.35
    const note = context.createOscillator()
    const volume = context.createGain()
    note.frequency.value = frequency
    volume.gain.setValueAtTime(0, from)
    volume.gain.linearRampToValueAtTime(0.4, from + 0.03)
    volume.gain.linearRampToValueAtTime(0, from + 0.33)
    note.connect(volume).connect(context.destination)
    note.start(from)
    note.stop(from + 0.35)
  }
}
