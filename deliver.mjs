import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileHash } from './local-model.mjs'
import { render } from './render.mjs'
import { fontDigest } from './layout.mjs'
import { decide, sheets, toTSV } from './policy.mjs'
import { json } from './collect.mjs'

export async function deliver({ rows, trace, workspace, skills }) {
  const queue = rows.map((r, i) => {
    if (r.note.ticket !== trace.runs[i].ticket) throw Error('Ticket mapping lost')
    return decide(r, trace.runs[i].pair)
  })
  const { ledger, evidence } = sheets(queue)
  const save = (name, data) => writeFile(join(workspace, name), data, { flag: 'wx' })
  await save('ledger.tsv', toTSV(ledger))
  await save('evidence.tsv', toTSV(evidence))
  const workbook = await skills.deliver(ledger, evidence)
  await save('queue.json', json(queue))
  await save('review.html', await render(queue, trace, workbook))
  const files = ['review.html','roster.tsv','notes.tsv','ledger.tsv','evidence.tsv','review.xlsx','queue.json','trace.json']
  const digests = {}
  for (const file of files) digests[file] = await fileHash(join(workspace, file))
  console.log(queue.length + ' tickets', workbook.counts, workbook.sheets)
  return { workbook, fontDigest, digests }
}
