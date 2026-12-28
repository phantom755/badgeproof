// Compare saved, local runs. No network, model, npm packages or inference code.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const read = name => readFileSync(new URL(name, import.meta.url))
const digest = name => createHash('sha256').update(read(name)).digest('hex')
const json = name => JSON.parse(read(name))

function load(dir, n, device, files, queueFile = '../' + dir + '/queue.json') {
  const [traceFile, recordFile] = files
  const trace = json(traceFile), receipt = json(recordFile), queue = json(queueFile)
  const runtime = trace.runtime
  assert.equal(trace.mode, 'local-inference')
  assert.equal(trace.runs.length, n)
  assert.equal(queue.length, n)
  assert.equal(new Set(queue.map(q => q.ticket)).size, n)
  assert.equal(digest(traceFile), receipt.digests['trace.json'])
  assert.equal(digest(queueFile), receipt.digests['queue.json'])
  assert.equal(digest('../AtkinsonHyperlegible-Bold.ttf'), receipt.fontDigest)
  assert.equal(receipt.workbook.sha256, receipt.digests['review.xlsx'])
  for (const name of ['roster.tsv', 'notes.tsv']) {
    assert.equal(digest('../' + dir + '/' + name), trace.hashes[name])
    assert.equal(trace.hashes[name], receipt.digests[name])
  }
  const flags = [...runtime.flags]
  const pos = flags.indexOf('--device')
  assert.ok(pos >= 0)
  const adapter = flags[pos + 1]
  assert.ok(runtime.hardware.startsWith(adapter + ':'))
  assert.ok(runtime.hardware.includes(device))
  assert.ok(runtime.load.some(row => row.device === adapter && row.model > 0))
  flags[pos + 1] = '<selected adapter>'
  const config = [trace.harness, trace.model, trace.profile, trace.node, trace.platform,
    trace.arch, runtime.version, runtime.binarySha256, flags]
  const replies = trace.runs.flatMap(({ ticket, pair }, i) => {
    assert.equal(ticket, queue[i].ticket)
    assert.equal(pair.length, 2)
    return pair.map(({ raw }, j) => {
      assert.equal(typeof raw, 'string')
      return { ticket, pass: j + 1, raw }
    })
  })
  return { config, replies, queue }
}

function record(name) {
  return [name + '-trace.json', name + '-delivery.json']
}

function compare(a, b, expected) {
  assert.deepEqual(a.config, b.config)
  assert.equal(a.replies.length, b.replies.length)
  const differences = []
  for (const [i, { ticket, pass, raw }] of a.replies.entries()) {
    const other = b.replies[i]
    assert.equal(ticket, other.ticket)
    assert.equal(pass, other.pass)
    if (raw !== other.raw) differences.push({ ticket, pass, before: raw, after: other.raw })
  }
  assert.deepEqual(differences, expected)
  for (const [i, q] of a.queue.entries()) {
    const other = b.queue[i]
    if (!differences.some(d => d.ticket === q.ticket)) {
      assert.deepEqual(q, other)
      continue
    }
    const { readings, reason, ...rest } = q
    const { readings: changed, reason: newReason, ...result } = other
    assert.deepEqual(rest, result)
    assert.equal(q.route, 'Hold')
    assert.ok(!('label' in rest) && !('layout' in rest))
    assert.equal(readings[0].action, 'invalid')
    assert.deepEqual(changed[0], changed[1])
    assert.deepEqual(readings[1], changed[1])
    assert.equal(changed[1].label, '李薇')
    assert.equal(reason, 'No exact quoted name selected')
    assert.equal(newReason, 'Missing glyph U+674E, U+8587')
    console.log(q.ticket, reason, '→', newReason)
  }
  console.log(a.replies.length - differences.length, '/', a.replies.length,
    'identical replies and', a.queue.length, 'identical routing decisions')
}

const sample = load('sample', 30, 'Arc', ['../sample/trace.json', '../sample/delivery.json'])
const sampleRepeat = load('sample', 30, 'Arc', ['../sample/repeat.json', '../sample/repeat-delivery.json'])
const sampleRadeon = load('sample', 30, '7900 XTX', record('radeon-30'))
const fresh = load('challenge', 14, 'Arc', ['../challenge/trace.json', '../challenge/delivery.json'])
const freshRepeat = load('challenge', 14, 'Arc', record('arc-14-repeat'))
const freshRadeon = load('challenge', 14, '7900 XTX', record('radeon-14'), 'radeon-14-queue.json')
const freshRadeonRepeat = load('challenge', 14, '7900 XTX', record('radeon-14-repeat'), 'radeon-14-queue.json')

console.log('Same device, separate launches (Arc 30, Arc 14, Radeon 14)')
compare(sample, sampleRepeat, [])
compare(fresh, freshRepeat, [])
compare(freshRadeon, freshRadeonRepeat, [])
console.log('Arc → Radeon (30, 14)')
compare(sample, sampleRadeon, [])
compare(fresh, freshRadeon, [{
  ticket: 'T208', pass: 1,
  before: '{"action":"change","choice":"-"}',
  after: '{"action":"change","choice":"A"}'
}])
