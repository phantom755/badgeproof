import { mkdir, readFile, realpath, writeFile, lstat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { dataDir, decisionTool, gateway, open, pin, tables } from './ace.mjs'
import { fileHash, model, profile, startModel } from './local-model.mjs'
import { readLocal } from './reading.mjs'

export const json = data => JSON.stringify(data, null, 2) + '\n'

export function indexInputs(roster, notes) {
  const members = new Map(), seen = new Set(), frequency = new Map()
  for (const [rows, columns, limits] of [
    [roster, 'member revision printed role _source', { printed: 100, role: 32 }],
    [notes, 'ticket member revision message _source', { ticket: 20, message: 700 }],
  ]) {
    for (const row of rows) {
      if (Object.keys(row).join(' ') !== columns || !/^B[0-9]{3,10}$/.test(row.member) || !/^r\d+$/.test(row.revision)) {
        throw Error('Invalid columns, ID or revision at ' + row._source)
      }
      for (const [key, max] of Object.entries(limits)) {
        const value = row[key]
        if (typeof value !== 'string' || !value.trim() || value.length > max || /[\p{Cc}\p{Cf}]/u.test(value)) {
          throw Error('Check ' + key + ' at ' + row._source)
        }
      }
    }
  }
  for (const row of roster) {
    if (members.has(row.member)) throw Error('Repeated member ' + row.member)
    members.set(row.member, row)
  }
  for (const row of notes) {
    if (!/^T[0-9]{1,12}$/.test(row.ticket) || seen.has(row.ticket)) throw Error('Invalid or repeated ticket')
    seen.add(row.ticket)
    frequency.set(row.member, (frequency.get(row.member) || 0) + 1)
  }
  return notes.map(note => ({ note, record: members.get(note.member) ?? null, messages: frequency.get(note.member) }))
}

export async function collect(inputDir, out, deliver, replayPath) {
  const controller = new AbortController()
  const { signal } = controller
  const cancel = () => controller.abort(new Error('Cancelled'))
  process.once('SIGINT', cancel)
  const started = new Date().toISOString()
  const engine = await open()
  let tool, server, relay
  try {
    if (await engine.python.ready() !== true) throw Error('Run node prepare.mjs before working offline')
    const inputs = ['roster.tsv','notes.tsv']
    const sources = inputs.map(name => resolve(inputDir, name))
    for (const file of sources) {
      const info = await lstat(file)
      if (!info.isFile() || info.size > 2_000_000) throw Error('Expected a small regular file: ' + file)
    }
    await mkdir(out, { recursive: false })
    const { workspace } = await engine.createConversation({ workspace: await realpath(out) })
    const attached = await engine.attach(workspace, sources)
    if (attached.join() !== inputs.join()) throw Error('Expected a new workspace')
    const skills = await tables(engine, workspace, signal)
    const hashes = Object.fromEntries(await Promise.all(inputs.map(async name => [name, await fileHash(join(workspace, name))])))
    const rows = indexInputs(await skills.read(inputs[0]), await skills.read(inputs[1]))
    tool = await decisionTool(signal)
    const invalidControl = await tool.check({ action: 'change', choice: 'Z' })
    if (!invalidControl.error) throw Error('Bad choice passed the Harness schema')
    const replay = replayPath && JSON.parse(await readFile(replayPath, 'utf8'))
    if (replay) {
      if (replay.harness !== pin || replay.runs.length !== rows.length ||
          inputs.some(name => replay.hashes[name] !== hashes[name])) throw Error('Recording and input disagree')
    } else {
      server = await startModel(dataDir)
      console.log(server.runtime.version, server.runtime.hardware)
      relay = await gateway(engine, server, workspace, signal)
    }
    const runs = []
    for (const { note, record } of rows) {
      const pair = []
      for (const pass of [0, 1]) {
        signal.throwIfAborted()
        if (!replay) pair.push(await readLocal(relay, tool, note.message, record?.printed || null, pass, signal))
        else {
          const saved = replay.runs[runs.length]
          if (saved.ticket !== note.ticket || saved.pair.length !== 2) throw Error('Wrong ticket in recording')
          const { raw, stop } = saved.pair[pass]
          let args
          try { args = JSON.parse(raw) } catch { args = {} }
          const checked = await tool.check(args)
          pair.push({ raw, stop, ...(stop === 'stop' ? checked : { error: 'Incomplete reply' }) })
        }
      }
      console.log(note.ticket, ...pair.map(p => p.value ? p.value.action + '/' + p.value.choice : 'invalid'))
      runs.push({ ticket: note.ticket, pair })
    }
    const runtime = server?.runtime || null
    await relay?.close()
    relay = null
    await server?.close()
    server = null
    const trace = { started, node: process.version, platform: process.platform, arch: process.arch,
      mode: replay ? 'recorded-replies' : 'local-inference', harness: pin, model, profile, runtime,
      hashes, invalidControl: invalidControl.error, runs }
    await writeFile(join(workspace, 'trace.json'), json(trace))
    const delivery = await deliver({ rows, trace, workspace, skills })
    for (const name of inputs) {
      if (hashes[name] !== await fileHash(join(workspace, name))) throw Error('Input changed during review')
    }
    await writeFile(join(workspace, 'delivery.json'), json({
      receipts: skills.receipts, ...delivery, completed: new Date().toISOString(),
    }))
  } finally {
    await relay?.close()
    await server?.close()
    await tool?.close()
    await engine.close()
    process.off('SIGINT', cancel)
  }
}
