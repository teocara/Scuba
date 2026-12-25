// The built-in voices: eSpeak turns text into sounds, and a neural model
// (from Piper, one for each language) speaks them. Runs in the browser, in a worker if possible.
// The other files here come from `npm run voice`.


async function download(name, onBytes) {
  const url = new URL(name, import.meta.url).href
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${name}: ${response.status}`)
  if (!response.body) return new Uint8Array(await response.arrayBuffer())
  const chunks = []
  let size = 0
  const reader = response.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    size += value.length
    onBytes(value.length)
  }
  const bytes = new Uint8Array(size)
  let at = 0
  for (const chunk of chunks) {
    bytes.set(chunk, at)
    at += chunk.length
  }
  return bytes
}

const VOICES = {
  sv: { file: 'lisa', espeak: 'sv' },
  da: { file: 'talesyntese', espeak: 'da' },
  en: { file: 'cori', espeak: 'en' },
}

let last = Promise.resolve()
/** One at a time: the runtime can't do two things at once. */
const inTurn = (work) => {
  const result = last.then(work)
  last = result.catch(() => {})
  return result
}

let shared = null
const loadShared = (onBytes) => {
  shared ??= (async () => {
    const [ort, espeak, runtime] = await Promise.all([
      import('./ort.js'),
      import('./espeak-ng.js').then((module) => module.default()),
      download('ort.wasm', onBytes),
    ])
    ort.env.wasm.numThreads = 1
    ort.env.wasm.wasmBinary = runtime
    return { ort, speaker: new espeak.eSpeakNGWorker() }
  })()
  shared.catch(() => (shared = null))
  return shared
}

const loaded = {}
/** Phones have little memory, so keep one language to learn, plus English. */
function dropOthers() {
  for (const language of Object.keys(loaded)) {
    if (language === 'en') continue
    const old = loaded[language]
    delete loaded[language]
    old.then(({ session }) => inTurn(() => session.release())).catch(() => {})
  }
}

/** `onProgress` gets the share downloaded, from 0 to 1. */
export function load(language, onProgress) {
  if (!loaded[language] && language !== 'en') dropOthers()
  loaded[language] ??= (async () => {
    const { file } = VOICES[language]
    const total = 19.4e6 + (shared ? 0 : 14.8e6)
    let got = 0
    const onBytes = (n) => onProgress(Math.min(1, (got += n) / total))
    const [{ ort, speaker }, config, model] = await Promise.all([
      loadShared(onBytes),
      download(`${file}.json`, onBytes).then((bytes) => JSON.parse(new TextDecoder().decode(bytes))),
      download(`${file}.onnx`, onBytes),
    ])
    const session = await inTurn(() => ort.InferenceSession.create(model, { executionProviders: ['wasm'] }))
    return { ort, session, speaker, ids: config.phoneme_id_map }
  })()
  const mine = loaded[language]
  mine.catch(() => {
    if (loaded[language] === mine) delete loaded[language]
  })
  return mine
}

/** eSpeak drops punctuation, but the model needs it for its melody. */
function toSounds(speaker, text) {
  let sounds = ''
  for (const [, words, marks] of text.matchAll(/([\s\S]+?)([,.;:!?…–—]+(?=\s|$)|$)\s*/g)) {
    const said = speaker.synthesize_ipa(words.trim()).ipa.replace(/[_\n]/g, '').trim()
    if (said) sounds += said + (/[?!]/.exec(marks)?.[0] ?? marks[0]?.replace('…', '.').replace(/[–—]/, ',') ?? '') + ' '
  }
  return sounds.trim().normalize('NFD')
}

/** Returns samples at 22,050 Hz. */
export async function speak(language, text, rate) {
  const { ort, session, speaker, ids } = await load(language, () => {})
  speaker.set_voice(VOICES[language].espeak)
  const sounds = toSounds(speaker, text)
  if (!sounds) return new Float32Array(0)
  const input = [...ids['^'], ...ids['_']]
  for (const sound of sounds) if (ids[sound]) input.push(...ids[sound], ...ids['_'])
  input.push(...ids['$'])
  const whole = (numbers) => new ort.Tensor('int64', BigInt64Array.from(numbers, BigInt), numbers === input ? [1, input.length] : [1])
  const result = await inTurn(() => session.run({
    input: whole(input),
    input_lengths: whole([input.length]),
    scales: new ort.Tensor('float32', [0.667, 1 / rate, 0.8], [3]),
  }))
  // The voices were recorded at different volumes, so bring them level.
  const samples = Float32Array.from(Object.values(result)[0].data)
  const peak = samples.reduce((most, x) => Math.max(most, Math.abs(x)), 0.01)
  return samples.map((x) => (x * 0.7) / peak)
}
