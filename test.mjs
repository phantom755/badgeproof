import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { indexInputs } from './collect.mjs'
import { decide, resolveRead, sheets, toTSV } from './policy.mjs'
import { fit, badge } from './layout.mjs'
import { render } from './render.mjs'
import { spans, request } from './reading.mjs'
import { cutSheet, pack } from './sheet.mjs'

const read = file => readFileSync('sample/' + file, 'utf8')
const json = name => JSON.parse(read(name + '.json'))
const rows = json('queue'), trace = json('trace')
const printed = 'Ari Ray'
const record = { member: 'B001', revision: 'r1', printed, role: 'Host', _source: 'roster.tsv::2' }
const note = { ticket:'T01', member:'B001', revision:'r1', message:'For the badge use “Ari Rei”.', _source:'notes.tsv::2' }
const item = { note, record, messages:1 }
const reply = (choice = 'A', action = 'change') => ({ stop: 'stop', value:{ action, choice } })
const pair = [reply(), reply()]
const proposal = message => decide({ ...item, note:{ ...note, message } }, pair)
const covered = rows.map(r => r.route === 'Proof' ? { ...r, svg: badge(r) } : r)

test('an exact note span maps onto the right badge', () => {
  const q = decide(item, pair)
  assert.equal(q.label, 'Ari Rei')
  assert.equal(q.message.slice(q.start, q.end), q.label)
  assert.equal(q.member, 'B001')
})
test('no lookup by printed name', () => {
  const other = { ...record, member:'B002' }
  assert.equal(indexInputs([other,record], [note])[0].record, record)
  assert.equal(decide(indexInputs([other], [note])[0], pair).route, 'Hold')
})
test('disputed member and stale or future proof are held', () => {
  assert.equal(proposal('Change badge B999 to “Ari Rei”.').route, 'Hold')
  for (const revision of ['r0','r2']) assert.equal(decide({ ...item, note:{...note,revision} },pair).route, 'Hold')
})
test('two competing messages are held, repeated source keys are rejected', () => {
  const both = indexInputs([record], [note,{...note,ticket:'T02'}])
  for (const row of both) assert.equal(decide(row, pair).route, 'Hold')
  assert.throws(() => indexInputs([record,record], [note]))
  assert.throws(() => indexInputs([record], [note,note]))
})
test('reversing options preserves letter-to-source provenance', () => {
  const s = '📌 Not “Ari Ray”. Print "Ari Rei".'
  assert.equal(spans(s).length,2)
  assert.equal(resolveRead(s, printed, reply('B'), 0).start, resolveRead(s, printed, reply('A'), 1).start)
  assert.equal(JSON.parse(request(s, printed, 1).messages[1].content).options.A, 'Ari Rei')
  assert.equal(decide({ ...item, note:{...note,message:s} }, [reply('B'),reply('A')]).label, 'Ari Rei')
  assert.equal(proposal(s).route, 'Hold')
})
test('no scope for an invented name, rejected option or incomplete answer', () => {
  for (const invalid of [reply('C'),reply('-'),{ ...reply(),stop:'length' },{ error:'invalid' }]) {
    assert.equal(decide(item, [invalid,reply()]).route, 'Hold')
  }
  assert.equal(decide(item,[reply()]).route,'Hold')
  assert.equal(proposal('Do not print “Ari Rei”.').route,'Hold')
  assert.equal(proposal('Please use Ari Rei.').route,'Hold')
})
test('inconsistent or unfinished quotes and conditional changes cannot leave the desk', () => {
  for (const message of ['Print “Ari Rei” if possible.', 'Use “Ari Rei” or the other spelling.', '“Ari Rei” “Open', '“Ari Rei” “B” “C” “D” “E”']) {
    assert.equal(proposal(message).route, 'Hold')
  }
})
test('source normalization never rewrites a quoted sequence', () => {
  const label = 'Te\u0301o Rae'
  const q = proposal('Please use “' + label + '”.')
  assert.equal(q.label, label)
  assert.equal(q.layout.lines[0].text,'Téo Rae')
})
test('actual glyphs determine fit, not a character count', () => {
  assert.equal(fit('i'.repeat(20)).pt,32)
  assert.match(fit('W'.repeat(20)).error,/wide/)
  assert.match(fit('罗梅').error,/7F57/)
  assert.equal(fit('Ella Madeleine Norwood-Banks').lines.length,2)
  for (const label of ['Ari  Rei','Ari\u200bRei','-Ari','<tag>']) assert.ok(fit(label).error)
})
test('missing glyphs and oversized names never get outlines', () => {
  for (const r of rows.filter(r => r.route !== 'Proof')) assert.throws(() => badge(r))
})
test('the UI and two TSV exports rebuild exactly from the submitted evidence', async () => {
  const { ledger, evidence } = sheets(rows)
  assert.equal(toTSV(ledger),read('ledger.tsv'))
  assert.equal(toTSV(evidence),read('evidence.tsv'))
  assert.equal(await render(rows,trace,json('delivery').workbook),read('review.html'))
})
test('hostile markup stays data and spreadsheet expression prefixes are escaped', async () => {
  const evil = { ...rows[0], message:'=</script><script>oops()</script>', route:'Hold', label:undefined }
  const html = await render([evil],trace,json('delivery').workbook)
  assert.ok(!html.includes('<script>oops()'))
  assert.equal(sheets([evil]).evidence[0]['Original attendee message'][0],"'")
})
test('no selection yields no sheet, even with used positions', () => {
  assert.deepEqual(pack(covered, new Set(), 6),[])
  assert.throws(() => pack(covered,new Set(),8))
  assert.throws(() => cutSheet([null],1,1))
  assert.throws(() => cutSheet([covered.find(r => r.route === 'Hold')],1,1))
})
test('every subset of the nine proposals, all eight offsets, and all held tickets', () => {
  const proposals = covered.filter(r => r.route === 'Proof')
  const held = covered.filter(r => r.route !== 'Proof').map(r => r.ticket)
  for (let mask=0;mask<(1<<proposals.length);mask++) {
    const expected = proposals.filter((_,i) => mask & (1<<i))
    for (let skip=0;skip<8;skip++) {
      const pages = pack(covered,new Set([...held,...expected.map(r=>r.ticket)]),skip)
      assert.deepEqual(pages.flat().filter(Boolean),expected)
      assert.ok(pages.every(p => p.length <= 8))
      if (expected.length) assert.equal(pages[0][skip],expected[0])
    }
  }
})
test('restarting the pinned runtime reproduced the raw replies and decisions', () => {
  const repeat = json('repeat'), receipt = json('repeat-delivery')
  assert.notEqual(repeat.started, trace.started)
  assert.deepEqual(repeat.runtime.flags, trace.runtime.flags)
  assert.deepEqual(repeat.hashes, trace.hashes)
  assert.deepEqual(repeat.model, trace.model)
  const replies = t => t.runs.flatMap(r => r.pair.map(p => p.raw))
  assert.deepEqual(replies(repeat), replies(trace))
  assert.equal(receipt.digests['trace.json'],createHash('sha256').update(read('repeat.json')).digest('hex'))
  for (const file of ['ledger.tsv','evidence.tsv','queue.json']) {
    assert.equal(receipt.digests[file], json('delivery').digests[file])
  }
})
test('demo SVG is identical to the preview inspected in the browser', () => {
  const [slots] = pack(covered,new Set(['T01','T15','T19']),3)
  const svg = cutSheet(slots,1,1)
  assert.equal(svg,read('cut.svg'))
  assert.equal(createHash('sha256').update(svg).digest('hex'),'e8c0c9cf734a1e3ad443a1add889723024f01d809e20564e9bb18b15011c5340')
})
