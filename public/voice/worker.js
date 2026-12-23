import { load, speak } from './engine.js'

let last = Promise.resolve()
self.onmessage = ({ data: { id, text, rate } }) => {
  // One at a time: the model can't run twice at once.
  last = last.then(async () => {
    try {
      if (text === undefined) {
        await load((share) => self.postMessage({ id, share }))
        self.postMessage({ id })
      } else {
        const samples = await speak(text, rate)
        self.postMessage({ id, samples }, [samples.buffer])
      }
    } catch (error) {
      self.postMessage({ id, error: String(error?.message ?? error) })
    }
  })
}
