import { readFile } from 'node:fs/promises'
import { badge } from './layout.mjs'
import { pack, cutSheet } from './sheet.mjs'

const local = name => readFile(new URL(name, import.meta.url), 'utf8')

export async function render(queue, trace, workbook) {
  const rows = queue.map((r, i) => ({
    ...r, svg: r.route === 'Proof' ? badge(r) : null, pair: trace.runs[i].pair,
  }))
  const data = JSON.stringify({
    rows, workbook, mode: trace.mode, model: trace.model, harness: trace.harness, host: trace.runtime?.hardware,
    started: trace.started, hashes: trace.hashes, invalidControl: trace.invalidControl,
  }).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="color-scheme" content="only light"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'"/>
<title>Badgeproof · Field Lab</title>
<style>${await local('desk.css')}</style>
</head>
<body>
<header><div class="wrap bar">
 <h1><svg viewBox="0 0 42 42" width="36" height="36" aria-hidden="true">
 <rect x="3" y="8" width="33" height="26" rx="4" fill="none" stroke="#c2ed99" stroke-width="2" transform="rotate(-12 19 21)"/>
 <rect x="9" y="11" width="31" height="24" rx="4" fill="#c2ed99"/><path d="M20 15h9 M15 22h19 M15 27h12" stroke="#17332e" stroke-linecap="round" stroke-width="2.5"/></svg>Badgeproof</h1>
 <span class="event">Field Lab &nbsp; / &nbsp; Open Day</span>
 <div class="push"></div>
 <button id="details">Run details</button>
 <button id="sheet" disabled>Sheet · 0 &nbsp; ↗</button>
</div></header>
<main class="wrap">
 <aside>
 <div class="row head"><h2>Inbox <span id="total"></span></h2><button id="follow">Save holds ↓</button></div>
 <nav id="filters" aria-label="Filter queue"></nav>
 <div class="search"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/></svg>
 <input type="search" id="search" placeholder="Find a name, ticket or ID" aria-label="Search tickets"/></div>
 <div id="queue" aria-label="Tickets" role="group"></div>
 </aside>
 <article id="record" aria-label="Ticket detail" aria-live="polite"></article>
</main>
<footer class="wrap row"><span>Local review · No printer connection</span><span>Selections last until this page closes or reloads.</span></footer>
<dialog id="modal" aria-labelledby="modalTitle"><div class="row"><h2 id="modalTitle"></h2><button id="close" aria-label="Close dialog">✕</button></div><div id="panel"></div></dialog>
<script type="application/json" id="batch">${data}</script>
<script>'use strict'
${pack.toString()}
${cutSheet.toString()}
${await local('desk.js')}
</script></body></html>`
}
