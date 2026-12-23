// Puts the built-in Swedish voice in public/voice. Run once with `npm run voice`.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const NAME = 'vits-piper-sv_SE-lisa-medium-int8'
const URL = `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/${NAME}.tar.bz2`
const SHA256 = '8197eb923bd25b7801e594733fe4945f4cc86d7148339e696a3eb8758fc7162a'
const out = 'public/voice'

// The runtime for the model.
const ort = 'node_modules/onnxruntime-web/dist'
copyFileSync(`${ort}/ort.wasm.bundle.min.mjs`, `${out}/ort.js`)
copyFileSync(`${ort}/ort-wasm-simd-threaded.wasm`, `${out}/ort.wasm`)

// eSpeak turns text into sounds. Keep only its Swedish, 0.7 of 24 MB.
const espeak = 'node_modules/@echogarden/espeak-ng-emscripten/espeak-ng'
const data = readFileSync(`${espeak}.data`)
const parts = []
const files = []
let at = 0
const code = readFileSync(`${espeak}.js`, 'utf8')
for (const [, name, start, end] of code.matchAll(/\{filename:"([^"]+)",start:(\d+),end:(\d+)\}/g)) {
  if (!/\/(phontab|phonindex|phondata|intonations|sv_dict|lang\/gmq\/sv)$/.test(name)) continue
  const part = data.subarray(Number(start), Number(end))
  parts.push(part)
  files.push(`{filename:"${name}",start:${at},end:${(at += part.length)}}`)
}
if (files.length !== 6) throw new Error('eSpeak’s files have changed')
const trimmed = code.replace(
  /loadPackage\(\{files:\[.*?\],remote_package_size:\d+\}/,
  `loadPackage({files:[${files}],remote_package_size:${at}}`,
)
writeFileSync(`${out}/espeak-ng.js`, trimmed)
writeFileSync(`${out}/espeak-ng.data`, Buffer.concat(parts))

if (!existsSync(`${out}/lisa.onnx`)) {
  const response = await fetch(URL)
  if (!response.ok) throw new Error(`Couldn’t download the voice: ${response.status}`)
  const archive = Buffer.from(await response.arrayBuffer())
  if (createHash('sha256').update(archive).digest('hex') !== SHA256) throw new Error('The voice isn’t the expected file')
  const folder = mkdtempSync(join(tmpdir(), 'voice-'))
  writeFileSync(join(folder, 'voice.tar.bz2'), archive)
  execFileSync('tar', ['xjf', 'voice.tar.bz2'], { cwd: folder })
  copyFileSync(join(folder, NAME, 'sv_SE-lisa-medium.onnx'), `${out}/lisa.onnx`)
  copyFileSync(join(folder, NAME, 'sv_SE-lisa-medium.onnx.json'), `${out}/lisa.json`)
  rmSync(folder, { recursive: true })
}
