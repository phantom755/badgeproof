// Re-create the exact two synthetic selections demonstrated in the walkthrough.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { badge } from './layout.mjs'
import { pack, cutSheet } from './sheet.mjs'
const root = process.argv[2] || 'sample'
const rows = JSON.parse(readFileSync(join(root, 'queue.json'), 'utf8'))
const proof = rows.map(r => r.route === 'Proof' ? { ...r, svg: badge(r) } : r)
const pages = pack(proof, new Set(['T01','T15']), 3)
if (pages.length !== 1 || pages[0].filter(Boolean).length !== 2) throw Error('Both example proofs required')
const page = cutSheet(pages[0], 1, 1)
if (process.argv[3]) writeFileSync(process.argv[3], page, { flag: 'wx' })
else process.stdout.write(page)
