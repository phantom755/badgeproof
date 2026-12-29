// Only saved files from the public, artificial example enter the walkthrough.
// Stop before drawing if a caption's underlying observation changes.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const path = name => fileURLToPath(new URL('../' + name, import.meta.url))
export const read = name => readFileSync(path(name))
const json = name => JSON.parse(read(name))
const check = (name, hash) => assert.equal(createHash('sha256').update(read(name)).digest('hex'),hash,name)
const equal = assert.deepEqual
const paths = {
  'sample/conflict.jpg': 'c23306429be9eff199630a5891018120d118df36e724ece4e5b0194e9ba3caa4',
  'walkthrough/longname.jpg': 'f74df22f758fad4b718713109706477aaf169e96b50aa6094d1dc2bea7aa987e',
  'sample/cut.svg': 'e8c0c9cf734a1e3ad443a1add889723024f01d809e20564e9bb18b15011c5340',
  'sample/proof.jpg': '88c7bb1b56027841fe450f229040382ea8dbfe30ffed49a346975bcd9f893bec',
  'sample/sheet.jpg': '3b99a71a43beea6e120a401771dc933c3e5cad782c96692cf1a3725787130a9e',
  'sample/checks.jpg': '0f660e10367cff2b9928f129144800debe0601ef9895b71d434af504e70c051c',
  'sample/readings.jpg': '7fdffb22124bad6b8be6edeeb9aab6a5b13baf81f39c6615b0dc0bdb18e7790d'
}
for (const [file, hash] of Object.entries(paths)) check(file,hash)
function batch(folder, size, right) {
  const queue = json(folder + '/queue.json')
  const trace = json(folder + '/trace.json')
  const delivery = json(folder + '/delivery.json')
  for (const [file, hash] of Object.entries(delivery.digests)) {
    if (['trace.json','queue.json','review.xlsx','notes.tsv','roster.tsv','review.html'].includes(file)) {
      check(folder + '/' + file, hash)
    }
  }
  const key = read((size===30?'':'challenge/')+'expected.tsv').toString().trim().split(/\r?\n/).slice(1)
  equal([queue.length,key.length,trace.runs.length],[size,size,size])
  const checks = queue.map((row,i) => {
    const [ticket,,label,route] = key[i].split('\t')
    equal(row.ticket,ticket)
    equal(trace.runs[i].ticket,ticket)
    if (row.route==='Proof') equal(row.label,label)
    if (row.route!==route) equal(row.route,'Hold')
    return row.route===route
  })
  equal(checks.filter(Boolean).length,right)
  return {queue,trace,delivery,checks}
}
export const base = batch('sample',30,26)
export const extra = batch('challenge',14,10)
export const {queue,delivery,trace} = base
export const [host, speaker] = queue
export const ella = queue[14]
export const jin = queue[18]
equal([host.member,host.printed,host.route,host.label,host.role],['B101','Alex Kim','Proof','Álex Kim','Host'])
equal([speaker.member,speaker.printed,speaker.route,speaker.role],['B102','Alex Kim','Keep','Speaker'])
equal([host.message,speaker.message],[
  'My ticket says “Alex Kim”. For the badge, use “Álex Kim” please.',
  'Please keep “Alex Kim” on my badge. The suggestion “Álex Kim” is for somebody else.'
])
equal(trace.runs[0].pair.map(p => [p.value.action,p.value.choice,p.ms]),[
  ['change','B',8594],['change','A',191]
])
equal(host.readings.map(r => host.message.slice(r.start,r.end)),[host.label,host.label])
equal([ella.ticket,ella.member,ella.route,ella.layout.pt,ella.layout.lines.length,ella.layout.width.toFixed(1)],
  ['T15','B114','Proof',30,2,'77.9'])
equal([jin.route,jin.reason,jin.readings.map(r=>r.label)],['Hold','Readings disagree',['Jin Sun-Wu','Jin S.']])
equal(trace.runs[18].pair.map(x=>x.value.choice),['B','B'])
equal(delivery.receipts.map(r=>r.operation),[
  'edge-tables.inspect','edge-tables.inspect','edge-tables.excel',
  'edge-workbook.query','edge-tables.inspect','edge-tables.inspect'
])
equal(delivery.receipts.slice(-2).map(r=>r.parameters.sheet),['Queue','Source'])
equal(delivery.workbook.counts,{Hold:15,Keep:6,Proof:9})
equal(delivery.workbook.formulas,0)
assert.match(trace.invalidControl,/schema/)
assert.match(delivery.workbook.damagedControl,/corrupt/)
const cut = read('sample/cut.svg').toString()
equal(Array.from(cut.matchAll(/<g id="(T\d+)" transform="translate\(([^)]+)\)"/g),x=>x[1]),['T01','T15'])
assert.match(cut,/id="T01" transform="translate\(107.5 88\)"/)
assert.match(cut,/50 mm/)
equal(trace.model.repository,'XHToken/Spark-X2.6-1.7B-GGUF')
equal(trace.model.revision,'547ea7e236a6021ff027eab8e393f1bc38b6de81')
equal(trace.harness,'c0a82c0daec68be692b8feb52cf0c1d5a4240a30')
export const pairs = []
for(const pack of [base,extra]){
  const other=json('portability/radeon-'+pack.queue.length+'-trace.json')
  equal(pack.trace.model,other.model)
  assert.match(pack.trace.runtime.hardware,/Arc.*B580/)
  assert.match(other.runtime.hardware,/7900 XTX/)
  for(const [i,run] of pack.trace.runs.entries()){
    equal(run.ticket,other.runs[i].ticket)
    run.pair.forEach((p,n)=>pairs.push({ticket:run.ticket,n,same:p.raw===other.runs[i].pair[n].raw}))
  }
}
equal(pairs.length,88)
equal(pairs.filter(x=>!x.same),[{ticket:'T208',n:0,same:false}])
const alt=json('portability/radeon-14-queue.json')[7]
equal([extra.queue[7].route,alt.route,extra.queue[7].reason,alt.reason],[
  'Hold','Hold','No exact quoted name selected','Missing glyph U+674E, U+8587'
])
equal([...queue,...extra.queue].filter(x=>x.route==='Proof').length,12)
equal(extra.queue[7].message,'For the badge change me to “李薇”.')
equal([queue[2].member,queue[2].route,queue[2].label],['B103','Proof','Tomás Vidal'])
for (const [filename,cols] of [['ledger.tsv',9],['evidence.tsv',10]]) {
  const lines = read('sample/'+filename).toString().trimEnd().split(/\r?\n/)
  equal(lines.length,31)
  for (const row of lines) equal(row.split('\t').length,cols)
}
