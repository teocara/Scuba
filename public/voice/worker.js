import { load, speak } from './engine.js'

self.onmessage = async ({ data: { id, language, text, rate } }) => {
  try {
    if (text === undefined) {
      await load(language, (share) => self.postMessage({ id, share }))
      self.postMessage({ id })
    } else {
      const samples = await speak(language, text, rate)
      self.postMessage({ id, samples }, [samples.buffer])
    }
  } catch (error) {
    self.postMessage({ id, error: String(error?.message ?? error) })
  }
}
