import { ordered, spans } from './reading.mjs'
import { fit } from './layout.mjs'

const same = (a, b) => a?.normalize('NFC') === b?.normalize('NFC')

// The model can point into the note. It cannot supply new letters.
export function resolveRead(note, printed, answer, pass) {
  if (!answer?.value || answer.stop !== 'stop') return { action: 'invalid', reason: 'Incomplete model reply' }
  const { action, choice } = answer.value
  const picked = ordered(note, pass)['ABCD'.indexOf(choice)]
  if (action === 'ask') return { action, reason: 'Model requests confirmation' }
  if (choice !== '-' && !picked) return { action: 'invalid', reason: 'Option outside this note' }
  if (action === 'keep') {
    if (picked && !same(picked.label, printed)) return { action: 'invalid', reason: 'Keep conflicts with selection' }
    return { action }
  }
  if (action !== 'change' || !picked) return { action: 'invalid', reason: 'No exact quoted name selected' }
  if (same(picked.label, printed)) return { action: 'keep' }
  return { action, ...picked }
}

export function decide({ note, record, messages }, pair) {
  const { ticket, member, message } = note
  const printed = record?.printed || 'No roster match'
  const readings = pair.map((ans, i) => resolveRead(message, record?.printed, ans, i))
  const [first, second] = readings
  const base = {
    ticket, member, printed, role: record?.role || 'Unknown', message, source: note._source,
    rosterRow: record?._source || '-', seen: note.revision, current: record?.revision || '-',
    readings, messages,
  }
  const hold = reason => ({ ...base, route: 'Hold', reason })
  if (!record) return hold('Registration ID missing from roster')
  if (note.revision !== record.revision) return hold(Number(note.revision.slice(1)) < Number(record.revision.slice(1)) ? 'Newer roster revision' : 'Roster revision mismatch')
  if (messages > 1) return hold('Multiple notes for one member')
  if ((message.match(/\bB\d{3,10}\b/gi) || []).some(id => id.toUpperCase() !== member)) return hold('Another ID in the note')
  const labels = spans(message)
  if (labels.length > 4 || labels.length * 2 !== (message.match(/["“”]/g) || []).length) return hold('Check quotation marks')
  const wording = message.replace(/“[^”]*”|"[^"]*"/gu, ' ')
  if (/\b(?:if|unless|either|otherwise|perhaps|maybe|might|or|undecided|not sure|need to check)\b/i.test(wording)) {
    return hold('Conditional or undecided wording')
  }
  if (readings.length !== 2 || !first || !second) return hold('Two readings required')
  if (first.reason || second.reason) return hold(first.reason || second.reason)
  if (first.action !== second.action || first.label !== second.label) return hold('Readings disagree')
  if (first.action === 'keep') {
    const explicit = /\b(?:keep|leave|do not change|no changes?|don’t change|don't change|(?:is|looks|are) (?:fine|correct|good)|as (?:it is|printed))\b/i.test(wording)
    if (!explicit && !labels.some(s => same(s.label, printed))) return hold('No clear confirmation of current name')
    return { ...base, route: 'Keep', reason: 'No reprint requested' }
  }
  if (first.action !== 'change' || !first.label || message.slice(first.start, first.end) !== first.label) return hold('Source mismatch')
  if (/(?:\b(?:not|avoid|reject|never|instead of|do not print|don’t print|don't print)|\bno longer want)\s*[“"]$/iu.test(message.slice(0, first.start))) {
    return hold('Choice follows a rejection')
  }
  const layout = fit(first.label)
  if (layout.error) return hold(layout.error)
  if (!/^[a-z][a-z .&-]{0,13}$/i.test(record.role)) return hold('Check role line')
  return {
    ...base, route: 'Proof', reason: 'Check spelling before export',
    label: first.label, start: first.start, end: first.end, layout,
  }
}

const printable = x => /^[\s]*[=+@-]/.test(x) && x !== '-' ? "'" + x : x
export function sheets(rows) {
  const ledger = rows.map((r, i) => ({
    Seq: i + 1, Ticket: r.ticket, Member: r.member, Route: r.route,
    'On current badge': printable(r.printed), 'Name to proof': r.label || '-',
    'Operator check': r.reason, 'Size in points': r.layout?.pt || '-', Lines: r.layout?.lines.length || '-',
  }))
  const evidence = rows.map((r, i) => ({
    Seq: i + 1, Ticket: r.ticket, 'Member ID': r.member, 'Note source': r.source, 'Roster source': r.rosterRow,
    'Proof seen': r.seen, 'Roster now': r.current, 'Original attendee message': printable(r.message),
    'First model reading': r.readings[0]?.label || r.readings[0]?.action || '-',
    'Reversed options': r.readings[1]?.label || r.readings[1]?.action || '-',
  }))
  return { ledger, evidence }
}

export function toTSV(rows) {
  return [Object.keys(rows[0]), ...rows.map(Object.values)].map(row =>
    row.map(v => '"' + String(v).replaceAll('"','""') + '"').join('\t')).join('\n') + '\n'
}
