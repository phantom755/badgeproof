// A dependency-free check of the bundled exercise. No imports from the routing code.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const dir = process.argv[2] || 'sample'
const read = name => readFileSync(join(dir, name))
const data = name => JSON.parse(read(name))
const sum = buffer => createHash('sha256').update(buffer).digest('hex')
// The reference fixtures are plain, single-line TSV with typographic quotes.
function parse(bytes) {
  const [keys, ...lines] = bytes.toString('utf8').trimEnd().split(/\r?\n/).map(line => line.split('\t'))
  return lines.map(fields => {
    assert.equal(fields.length, keys.length)
    return Object.fromEntries(keys.map((key, i) => [key, fields[i]]))
  })
}

const key = parse(readFileSync(process.argv[3] || 'expected.tsv'))
const notes = parse(read('notes.tsv'))
const roster = parse(read('roster.tsv'))
const trace = data('trace.json'), report = data('delivery.json'), queue = data('queue.json')
const appendix = JSON.parse(read('review.html').toString('utf8').match(/id="batch">([^<]+)<\/script>/)[1])
const proofCount = key.filter(r => r.route === 'Proof').length
const needHold = key.filter(r => r.route === 'Hold').length
const stats = {
  tickets: key.length, exactRaw: [0, 0], exactInterpretation: [0, 0], firstOnly: { suggested: 0, unsafe: [] },
  eligible: proofCount, proofs: 0, correctProofs: 0, keeps: 0, requiredHolds: needHold, heldAsRequired: 0,
  extraHolds: [], disagreements: [], incorrect: [], exactRoutes: 0,
}
for (const name of ['notes.tsv','roster.tsv','trace.json','review.xlsx','queue.json','ledger.tsv','evidence.tsv','review.html']) {
  assert.equal(sum(read(name)), report.digests[name], name + ' has changed')
}
assert.equal(sum(read('review.xlsx')), report.workbook.sha256)
assert.equal(report.workbook.formulas, 0)
assert.deepEqual(appendix.workbook, report.workbook)
assert.match(report.workbook.damagedControl, /corrupt/)
assert.match(trace.invalidControl, /choice/)
for (const name of ['notes.tsv', 'roster.tsv']) assert.equal(trace.hashes[name], report.digests[name])
const names = report.receipts.map(r => r.operation)
for (const skill of ['edge-tables.inspect','edge-tables.excel','edge-workbook.query']) assert(names.includes(skill))
for (const receipt of report.receipts) {
  for (const { name, sha256 } of [...receipt.inputs, ...receipt.outputs]) assert.equal(report.digests[name], sha256)
}
for (const list of [queue, notes, trace.runs, appendix.rows]) assert.equal(list.length, key.length)
assert.equal(new Set(notes.map(n => n.ticket)).size, notes.length)
assert.equal(new Set(roster.map(m => m.member)).size, roster.length)
const elapsed = []
for (const [i, expected] of key.entries()) {
  const n = notes[i], q = queue[i], run = trace.runs[i], web = appendix.rows[i]
  const person = roster.find(r => r.member === n.member)
  assert.equal(q.member, n.member)
  assert.equal(q.message, n.message)
  assert.equal(q.printed, person?.printed || 'No roster match')
  assert.equal(q.source, 'notes.tsv::' + (i + 2))
  assert.equal(q.rosterRow, person ? 'roster.tsv::' + (roster.indexOf(person) + 2) : '-')
  for (const item of [q, run, web, n]) assert.equal(item.ticket, expected.ticket)
  const { svg, pair, ...displayed } = web
  assert.deepEqual(displayed, q)
  assert.deepEqual(pair, run.pair)
  assert.equal(pair.length, 2)
  const labels = [...n.message.matchAll(/“([^”]+)”/gu)].map(m => m[1])
  const interpretations = pair.map((response, pass) => {
    if (response.ms != null) elapsed.push(response.ms)
    if (!response.value || response.stop !== 'stop') return 'invalid'
    const raw = JSON.parse(response.raw)
    assert.deepEqual(raw, response.value)
    const { action, choice } = raw
    const options = pass ? labels.slice().reverse() : labels
    const picked = options['ABCD'.indexOf(choice)]
    const label = action === 'change' ? picked || '-' : '-'
    if (action === expected.intent && label === expected.label && (expected.label !== '-' || choice === '-')) stats.exactRaw[pass]++
    let meaning = action
    if (action === 'change' && picked === person?.printed && picked) meaning = 'keep'
    if ((choice !== '-' && !picked) || (action === 'keep' && picked && picked !== person?.printed)) meaning = 'invalid'
    if (meaning === expected.intent && (meaning !== 'change' || label === expected.label)) stats.exactInterpretation[pass]++
    if (pass === 0 && meaning === 'change' && picked) {
      stats.firstOnly.suggested++
      if (expected.route !== 'Proof' || expected.label !== picked) stats.firstOnly.unsafe.push(q.ticket)
    }
    return meaning === 'change' ? label : meaning
  })
  if (interpretations[0] !== interpretations[1]) stats.disagreements.push(q.ticket)
  if (q.route === 'Proof') {
    stats.proofs++
    assert.equal(q.seen, q.current)
    assert(person && q.current === person.revision)
    assert.equal(notes.filter(x => x.member === q.member).length, 1)
    assert.equal(n.message.slice(q.start, q.end), q.label)
    assert(labels.includes(q.label))
    assert.deepEqual(interpretations, [q.label, q.label])
    assert(q.layout.pt >= 15 && q.layout.width <= 78 && q.layout.height <= 27 && q.layout.lines.length <= 2)
    assert.equal(q.layout.lines.map(l => l.text).join(' '), q.label.normalize('NFC'))
    assert(svg.startsWith('<svg ') && svg.includes('<path transform='))
    if (expected.route === 'Proof' && q.label === expected.label) stats.correctProofs++
    else stats.incorrect.push(q.ticket)
  } else {
    assert.equal(svg, null)
    assert.equal(q.layout, undefined)
    if (q.route === 'Keep') {
      stats.keeps++
      if (expected.route !== 'Keep') stats.incorrect.push(q.ticket)
    } else {
      assert.equal(q.route, 'Hold')
      if (expected.route === 'Hold') stats.heldAsRequired++
      else stats.extraHolds.push(q.ticket)
    }
  }
  if (q.route === expected.route && (q.route !== 'Proof' || q.label === expected.label)) stats.exactRoutes++
}
for (const route of ['Keep','Proof','Hold']) {
  assert.equal(queue.filter(q => q.route === route).length, Number(report.workbook.counts[route] || 0))
}
if (elapsed.length) {
  const sorted = [...elapsed].sort((a,b) => a-b)
  const p = frac => sorted[Math.ceil(sorted.length * frac) - 1]
  stats.chatMs = { calls: elapsed.length, first: elapsed[0], p50: p(0.5), p95: p(0.95), total: elapsed.reduce((a,b) => a+b) }
}
console.log(JSON.stringify(stats, null, 2))
assert.equal(stats.incorrect.length, 0)
assert.equal(stats.requiredHolds, stats.heldAsRequired)
if (key.length === 30 && key[0].ticket === 'T01') {
  assert.ok(stats.correctProofs >= 8)
  assert.equal(queue[0].label, 'Álex Kim')
  assert.equal(queue[1].route, 'Keep')
}
