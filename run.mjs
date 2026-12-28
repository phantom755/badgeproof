import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { collect } from './collect.mjs'
import { deliver } from './deliver.mjs'

const [inputDir = '.', out = 'local/batch-' + Date.now(), replay] = process.argv.slice(2)
await mkdir('local', { recursive: true })
await collect(resolve(inputDir), resolve(out), deliver, replay)
console.log('Review files written to', out)
