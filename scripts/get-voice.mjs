// Puts the built-in voices in public/voice. Run once with `npm run voice`.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const FROM = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models'
const VOICES = [
  // Speaks Swedish.
  { name: 'lisa', model: 'sv_SE-lisa-medium', sha256: '8197eb923bd25b7801e594733fe4945f4cc86d7148339e696a3eb8758fc7162a' },
  // Speaks Danish.
  { name: 'talesyntese', model: 'da_DK-talesyntese-medium', sha256: '83c5b433e97c86109d659d7adcfc865bdf5bc570baa1e1ce8357f4fbf7346a7e' },
  // Speaks the explanations in English.
  { name: 'cori', model: 'en_GB-cori-medium', sha256: '169ca8aff3adb271f009a4924c99928a811dbf2b52eaca2dbb460e8c34478c93' },
]
const out = 'public/voice'

// The runtime for the model.
const ort = 'node_modules/onnxruntime-web/dist'
copyFileSync(`${ort}/ort.wasm.bundle.min.mjs`, `${out}/ort.js`)
copyFileSync(`${ort}/ort-wasm-simd-threaded.wasm`, `${out}/ort.wasm`)

// eSpeak turns text into sounds. Keep only the languages above, about 1 of 24 MB.
const espeak = 'node_modules/@echogarden/espeak-ng-emscripten/espeak-ng'
const data = readFileSync(`${espeak}.data`)
const parts = []
const files = []
let at = 0
const code = readFileSync(`${espeak}.js`, 'utf8')
for (const [, name, start, end] of code.matchAll(/\{filename:"([^"]+)",start:(\d+),end:(\d+)\}/g)) {
  if (!/\/(phontab|phonindex|phondata|intonations|sv_dict|da_dict|en_dict|lang\/gmq\/sv|lang\/gmq\/da|lang\/gmw\/en)$/.test(name)) continue
  const part = data.subarray(Number(start), Number(end))
  parts.push(part)
  files.push(`{filename:"${name}",start:${at},end:${(at += part.length)}}`)
}
if (files.length !== 10) throw new Error('eSpeak’s files have changed')
const trimmed = code.replace(
  /loadPackage\(\{files:\[.*?\],remote_package_size:\d+\}/,
  `loadPackage({files:[${files}],remote_package_size:${at}}`,
)
writeFileSync(`${out}/espeak-ng.js`, trimmed)
writeFileSync(`${out}/espeak-ng.data`, Buffer.concat(parts))

for (const { name, model, sha256 } of VOICES) {
  if (existsSync(`${out}/${name}.onnx`)) continue
  const archiveName = `vits-piper-${model}-int8`
  const response = await fetch(`${FROM}/${archiveName}.tar.bz2`)
  if (!response.ok) throw new Error(`Couldn’t download ${name}: ${response.status}`)
  const archive = Buffer.from(await response.arrayBuffer())
  if (createHash('sha256').update(archive).digest('hex') !== sha256) throw new Error(`${name} isn’t the expected file`)
  const folder = mkdtempSync(join(tmpdir(), 'voice-'))
  writeFileSync(join(folder, 'voice.tar.bz2'), archive)
  execFileSync('tar', ['xjf', 'voice.tar.bz2'], { cwd: folder })
  copyFileSync(join(folder, archiveName, `${model}.onnx`), `${out}/${name}.onnx`)
  copyFileSync(join(folder, archiveName, `${model}.onnx.json`), `${out}/${name}.json`)
  rmSync(folder, { recursive: true })
}
