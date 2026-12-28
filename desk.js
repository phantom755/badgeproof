const $ = id => document.getElementById(id)
const batch = JSON.parse($('batch').textContent)
const { rows, workbook } = batch
const approved = new Set()
const h = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const count = route => rows.filter(r => r.route === route).length
const norm = s => s.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase()
// Isolate true print colors from browser styles that recolor inline SVG.
const picture = (svg, alt) => '<img src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '" alt="' + h(alt) + '">'
const tag = route => '<span class="tag ' + route + '">' + route + '</span>'
let filter = 'All', active = rows[0].ticket, skip = 0, page = 0

function download(filename, data, type) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}

function nextStep(r) {
  if (r.route === 'Keep') return 'Compare the note with the current badge. No new insert will be made.'
  if (r.reason.startsWith('Missing glyph')) return 'Find a font that covers the requested characters. Have the attendee check the result. Never substitute boxes.'
  if (r.reason.startsWith('Too wide')) return 'Ask how to break the name across lines. Never shorten it without permission.'
  if (r.messages > 1) return 'Compare the related tickets below. Request one confirmed spelling against the latest proof.'
  if (r.seen !== r.current || /ID/.test(r.reason)) return 'Check the registration and latest proof before asking the attendee to resubmit.'
  return 'Ask the attendee for the exact badge name in quotation marks. Send a new proof before cutting.'
}

function visible() {
  const query = norm($('search').value.trim())
  return rows.filter(r => (filter === 'All' || r.route === filter) &&
    norm([r.ticket, r.printed, r.member, r.label, r.message, r.reason].join(' ')).includes(query))
}
function switchTo(id) {
  active = id
  refresh()
  $('record').scrollIntoView({ block: 'nearest' })
}
function refresh() {
  const list = visible()
  if (!list.some(r => r.ticket === active)) active = list[0]?.ticket
  $('filters').innerHTML = ['All','Proof','Hold','Keep'].map(f =>
    `<button aria-pressed="${filter === f}" data-filter="${f}">${f} <span>${f === 'All' ? rows.length : count(f)}</span></button>`).join('')
  $('total').textContent = list.length + (list.length === rows.length ? '' : ' / ' + rows.length)
  $('queue').innerHTML = list.map(r => `<button class="ticket ${r.route}" aria-current="${r.ticket === active}" data-ticket="${r.ticket}">
    <span class="short">${r.ticket}</span><span class="names"><b>${h(r.printed)}</b><small>${r.member} · ${h(r.role)}</small></span>
    ${approved.has(r.ticket) ? '<span class="added">✓ On sheet</span>' : tag(r.route)}</button>`).join('') || '<p class="empty">No matching tickets.</p>'
  $('sheet').textContent = 'Sheet · ' + approved.size + '  ↗'
  $('sheet').disabled = approved.size === 0
  const r = list.find(row => row.ticket === active)
  if (!r) {
    $('record').innerHTML = '<h2>No matching ticket</h2><p>Clear the search or choose another filter.</p>'
    return
  }
  const i = list.indexOf(r)
  const isProof = r.route === 'Proof'
  const q = r.message
  const highlighted = isProof ? h(q.slice(0,r.start)) + '<mark>' + h(q.slice(r.start,r.end)) + '</mark>' + h(q.slice(r.end)) : h(q)
  const related = rows.filter(t => t.member === r.member && t.ticket !== active)
  const actions = r.readings.map((a,k) => {
    const choice = r.pair[k].value?.choice
    const result = a.label || ({ keep: 'Keep current', ask: 'Ask attendee', invalid: 'Check request' })[a.action]
    return `<div class="reading"><span>${k === 0 ? 'Original order' : 'Reversed order'}</span>
      <b>${choice && choice !== '-' ? h(choice) + ' · ' : ''}${h(result)}</b></div>`
  }).join('')
  const proof = isProof ? `<div class="stage"><div class="paper">${picture(r.svg, r.label + ' · ' + r.member)}</div></div>
    <div class="row specs"><span>90 × 58 mm</span><span>${r.layout.pt} pt · ${r.layout.lines.length === 1 ? '1 line' : '2 lines'}</span>
    <span>${r.layout.width.toFixed(1)} / 78 mm</span></div>` :
    `<div class="stop ${r.route}"><div class="stamp">${r.route === 'Hold' ? 'Ⅱ' : '✓'}</div>
    <strong>${h(r.reason)}</strong><p>${h(nextStep(r))}</p>
    ${related.map(t => `<button data-related="${t.ticket}">See ${t.ticket} →</button>`).join('')}</div>`
  $('record').innerHTML = `<div class="row">
    <div class="crumb">${r.ticket} &nbsp; / &nbsp; ${r.member} ${tag(r.route)}</div>
    <div class="pager"><button aria-label="Previous ticket" data-select="${list[i-1]?.ticket || ''}" ${i ? '' : 'disabled'}>←</button>
    <span>${i+1} / ${list.length}</span><button aria-label="Next ticket" data-select="${list[i+1]?.ticket || ''}" ${i+1 < list.length ? '' : 'disabled'}>→</button></div>
    </div>
    <h2>${h(r.label || r.printed)}</h2>
    <div class="sub">${isProof ? 'Currently printed as <b>' + h(r.printed) + '</b> &nbsp; · &nbsp; ' : ''}${h(r.role)} &nbsp; · &nbsp; Proof ${h(r.seen)} / roster ${h(r.current)}</div>
    <div class="workbench">
     <section><div class="section-title">${isProof ? 'Insert preview' : 'Review decision'}</div>${proof}</section>
     <section class="evidence">
     <div class="section-title">Attendee note</div>
     <blockquote>${highlighted}</blockquote>
     <div class="source">${h(r.source)} &nbsp; / &nbsp; ${h(r.rosterRow)}</div>
     <div class="section-title label">Local Spark readings</div>
     ${actions}
     <button class="link" id="inspect">Inspect model replies ↗</button>
     </section>
    </div>
    <div class="decision row"><div><b>${isProof ? (approved.has(active) ? 'Included on this sheet' : 'Check the spelling and the ID') : 'No insert created'}</b>
    <p>${isProof ? 'Only add this proof after checking the source.' : 'This ticket cannot be added to the cut sheet.'}</p></div>
    ${isProof ? `<button class="primary" id="approve">${approved.has(active) ? 'Remove from sheet' : 'Add to sheet +'}</button>` :
       (list[i+1] ? `<button class="secondary" data-select="${list[i+1].ticket}">Next ticket →</button>` : '')}</div>`
  $('inspect').onclick = () => {
    const readings = r.pair.map((p,k) => `<h3>${k ? 'Reversed' : 'Original'} order</h3><pre>${h(p.raw)}</pre>
    <p>${h(p.stop || 'Incomplete')} · ${p.ms == null ? 'replay' : h(p.ms) + ' ms'}${p.usage ? ' · ' + h(p.usage.join(' in / ')) + ' out' : ''}</p>`).join('')
    show(r.ticket + ' · Spark replies', `<p>${highlighted}</p>${readings}<p>Letters point to quoted spans in each order. A dash means no selection. The model cannot type a new name.</p>`)
  }
  if (isProof) $('approve').onclick = () => {
    if (approved.has(active)) approved.delete(active)
    else approved.add(active)
    refresh()
    $('approve').focus({ preventScroll: true })
  }
}

$('filters').onclick = e => {
  const f = e.target.closest('[data-filter]')?.dataset.filter
  if (f) { filter = f; refresh(); $('queue').scrollTop = 0; $('filters').querySelector('[aria-pressed=true]').focus() }
}
$('queue').onclick = e => {
  const target = e.target.closest('[data-ticket]')?.dataset.ticket
  if (target) { switchTo(target); $('queue').querySelector('[aria-current=true]')?.focus({ preventScroll: true }) }
}
$('record').onclick = e => {
  const { related, select } = e.target.dataset
  if (related) { filter = 'All'; $('search').value = '' }
  if (select || related) {
    switchTo(select || related)
    $('queue').querySelector('[aria-current=true]')?.scrollIntoView({ block:'nearest' })
  }
}
$('search').oninput = () => { refresh(); $('queue').scrollTop = 0 }
$('close').onclick = () => $('modal').close()
function show(title, body, wide = false) {
  $('modal').classList.toggle('wide', wide)
  $('modalTitle').textContent = title
  $('panel').innerHTML = body
  if (!$('modal').open) $('modal').showModal()
}

function showSheet() {
  const pages = pack(rows, approved, skip)
  if (!pages.length) return
  page = Math.min(page, pages.length - 1)
  const svg = cutSheet(pages[page], page + 1, pages.length)
  show('Reviewed inserts', `<div class="composer"><div class="mini">${picture(svg, 'Page ' + (page + 1) + ' · ' + pages[page].filter(Boolean).map(r => r.ticket).join(', '))}</div><section>
    <h3>${approved.size} selected · ${pages.length} A4 ${pages.length === 1 ? 'page' : 'pages'}</h3>
    <p>Skip used positions on the first sheet. Inserts follow inbox order, left to right.</p>
    <label>First available position <select id="slot">${Array.from({length:8}, (_, i) => '<option value="' + i + '" ' + (skip === i ? 'selected' : '') + '>' + (i + 1) + '</option>').join('')}</select></label>
    <p>${pages[page].filter(Boolean).map(r => r.ticket).join(' · ')}</p>
    <div class="pager"><button id="back" aria-label="Previous page" ${page ? '' : 'disabled'}>←</button>
    Page ${page+1} / ${pages.length} <button id="forward" aria-label="Next page" ${page + 1 < pages.length ? '' : 'disabled'}>→</button></div>
    <p>Save each page separately. Use actual size on A4 and measure the 50 mm line before cutting.</p>
    <button class="primary" id="save">Save page ${page+1} as SVG ↓</button>
  </section></div>`, true)
  $('slot').onchange = () => { skip = Number($('slot').value); page = 0; showSheet(); $('slot').focus() }
  $('back').onclick = () => { page--; showSheet() }
  $('forward').onclick = () => { page++; showSheet() }
  $('save').onclick = () => download('field-lab-' + (page+1) + '.svg', svg, 'image/svg+xml')
}
$('sheet').onclick = () => { page = 0; showSheet() }
$('follow').disabled = !count('Hold')
$('follow').onclick = () => {
  const header = 'ticket\tmember\tissue\tnext_action'
  const tasks = rows.filter(r => r.route === 'Hold').map(r => [r.ticket, r.member, r.reason, nextStep(r)].join('\t'))
  download('follow-up.tsv', [header,...tasks].join('\n') + '\n', 'text/tab-separated-values;charset=utf-8')
}
$('details').onclick = () => {
  show('Run details', `<h3>${batch.mode === 'local-inference' ? 'Local Spark inference' : 'Replay of recorded replies'}</h3>
  <p>${h(batch.started)}<br>${h(batch.host || 'Recorded data')}<br>${h(batch.model.repository)}</p>
  <div class="source">Model revision · ${h(batch.model.revision)}</div>
  <h3>SparkACEHarness</h3><div class="source">Commit · ${h(batch.harness)}</div>
  <p>Read roster and tickets → verify two readings → build workbook → reopen both sheets.</p>
  <h3>Workbook checked</h3><p>${rows.length} rows per sheet · ${workbook.formulas} formulas<br>
  ${Object.entries(workbook.counts).map(([k,v]) => h(k) + ' ' + h(v)).join(' · ')}</p>
  <div class="source">review.xlsx SHA-256 · ${h(workbook.sha256)}</div>
  <h3>Deliberate failures</h3><p>Bad option rejected · ${h(batch.invalidControl)}<br>
  Damaged copy rejected · ${h(workbook.damagedControl)}</p>`)
}
refresh()
