// Pure packing functions are also embedded in the single-file desk.
export function pack(rows, approved, skip = 0) {
  if (!Number.isInteger(skip) || skip < 0 || skip > 7) throw Error('Invalid first slot')
  const selected = rows.filter(r => r.route === 'Proof' && r.svg && approved.has(r.ticket))
  if (!selected.length) return []
  if (new Set(selected.map(r => r.member)).size !== selected.length) throw Error('Repeated member')
  const slots = [...Array(skip).fill(null), ...selected]
  const pages = []
  for (let start = 0; start < slots.length; start += 8) pages.push(slots.slice(start, start + 8))
  return pages
}

export function cutSheet(slots, page, total) {
  if (slots.length > 8 || !slots.some(Boolean)) throw Error('Empty or oversized page')
  const body = slots.map((r, i) => {
    if (!r) return ''
    if (r.route !== 'Proof' || !r.svg || !/^T\d+$/.test(r.ticket)) throw Error('Unproved insert')
    const x = 12.5 + (i % 2) * 95
    const y = 25 + Math.floor(i / 2) * 63
    const marks = 'M-2 0h1.7 M0 -2v1.7 M90.3 0H92 M90 -2v1.7 M-2 58h1.7 M0 58.3V60 M90.3 58H92 M90 58.3V60'
    const insert = r.svg.replace('<svg ', '<svg width="90" height="58" ')
    return '<g id="' + r.ticket + '" transform="translate(' + x + ' ' + y + ')"><path d="' + marks +
      '" fill="none" stroke="#46544e" stroke-width=".16"/>' + insert + '</g>'
  }).join('')
  return '<svg style="color-scheme:only light" width="210mm" height="297mm" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg">' +
    '<title>Field Lab · reviewed inserts</title><rect width="210" height="297" fill="white"/>' +
    '<g font-family="Arial,sans-serif" font-size="3.5" fill="#344d44"><text x="12.5" y="14">FIELD LAB / 90 × 58 mm</text>' +
    '<text text-anchor="end" x="197.5" y="14">PAGE ' + page + ' / ' + total + '</text>' +
    '<text x="12.5" y="285">A4 at actual size · Measure this line before cutting</text>' +
    '<path stroke="#17332e" stroke-width=".28" d="M125 284h50 M125 282v4 M175 282v4"/>' +
    '<text x="179" y="285">50 mm</text></g>' + body + '</svg>'
}
