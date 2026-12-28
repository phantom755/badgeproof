import { openSync } from 'fontkit'
import { fileURLToPath } from 'node:url'
import { fileHash } from './local-model.mjs'

const path = fileURLToPath(new URL('./AtkinsonHyperlegible-Bold.ttf', import.meta.url))
export const fontDigest = '5a3b0c8cc8ca545155150b4512a1fa248298df121c50d6557e651e61fbdab92f'
if (await fileHash(path) !== fontDigest) throw Error('Unexpected proof font')
const face = openSync(path)
const units = pt => pt * 25.4 / (72 * face.unitsPerEm)
const round = x => Number(x.toFixed(5))
export const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

function shape(text) {
  const run = face.layout(text)
  const left = Math.min(0, run.bbox.minX)
  const right = Math.max(run.advanceWidth, run.bbox.maxX)
  return { text, run, left, width: right - left, height: run.bbox.maxY - run.bbox.minY }
}

// Height and width include ink overhang. Only the displayed outlines use NFC.
export function fit(original) {
  const text = original.normalize('NFC')
  if (!text.trim() || /^[+-]/.test(text) || text !== text.trim() || / {2}|[\p{Cc}\p{Cf}]/u.test(text)) return { error: 'Spacing needs review' }
  const missing = [...new Set([...text].filter(c => !face.hasGlyphForCodePoint(c.codePointAt(0))))]
  if (missing.length) return { error: 'Missing glyph ' + missing.map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')).join(', ') }
  if (!/^[\p{Script=Latin} .’'·-]+$/u.test(text) || !/\p{Script=Latin}/u.test(text)) return { error: 'Check lettering' }
  const words = text.split(' ')
  const choices = [[shape(text)]]
  for (let at = 1; at < words.length; at++) {
    choices.push([shape(words.slice(0, at).join(' ')), shape(words.slice(at).join(' '))])
  }
  const fits = []
  for (const lines of choices) {
    if (lines.some(l => !Number.isFinite(l.width) || !l.width || l.run.glyphs.some(g => !g.id))) continue
    const maxWidth = Math.max(...lines.map(l => l.width))
    const totalInk = lines.reduce((sum, l) => sum + l.height, 0)
    for (let pt = 32; pt >= 15; pt--) {
      const scale = units(pt)
      const height = totalInk * scale + (lines.length - 1) * 2.5
      const width = maxWidth * scale
      if (width > 78 || height > 27) continue
      const score = pt - (lines.length - 1) * 5 - width / 1000
      fits.push({ lines, pt, scale, height, width, score })
      break
    }
  }
  const best = fits.sort((a, b) => b.score - a.score)[0]
  if (!best) return { error: 'Too wide at 15 pt' }
  let top = 28 - best.height / 2
  const lines = best.lines.map(l => {
    const output = {
      text: l.text, x: 45 - l.width * best.scale / 2 - l.left * best.scale,
      baseline: top + l.run.bbox.maxY * best.scale,
      mm: round(l.width * best.scale),
    }
    top += 2.5 + l.height * best.scale
    return output
  })
  return { lines, pt: best.pt, width: round(best.width), height: round(best.height) }
}

function outline(line, pt) {
  const run = face.layout(line.text)
  let x = 0, y = 0
  const glyphs = run.glyphs.map((glyph, i) => {
    const p = run.positions[i]
    const pos = round(x + p.xOffset) + ' ' + round(y + p.yOffset)
    x += p.xAdvance
    y += p.yAdvance
    return glyph.path.commands.length ? '<path transform="translate(' + pos + ')" d="' + glyph.path.toSVG() + '"/>' : ''
  })
  return '<g transform="translate(' + round(line.x) + ' ' + round(line.baseline) + ') scale(' + units(pt) + ' ' + (-units(pt)) + ')">' + glyphs.join('') + '</g>'
}

// A 90 × 58 mm insert. No textLength trick or browser fallback for the name.
export function badge(row) {
  const { layout, label, member, role } = row
  if (row.route !== 'Proof' || !layout?.lines || layout.lines.map(l => l.text).join(' ') !== label.normalize('NFC')) {
    throw Error('Missing a checked proof')
  }
  const top = Array.from({length: 7}, (_, i) =>
    '<path d="M' + (62 + 3*i) + ' 0l-6 10h2L' + (64 + 3*i) + ' 0Z"/>').join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" style="color-scheme:only light" viewBox="0 0 90 58" role="img" aria-label="${esc(label + ' · ' + member)}">
  <rect width="90" height="58" fill="white"/>
  <path d="M0 0h90v10H0z" fill="#17332e"/>
  <g fill="#bded95">${top}</g>
  <g font-family="Arial,sans-serif" font-weight="700">
    <path fill="#bded95" d="M5 7V3h2v1H6v1h1v1H6v1zm3 0V3h1v3h2v1z"/>
    <text x="13.5" y="6.36" font-size="3.6" letter-spacing=".22" fill="#fffefa">FIELD LAB</text>
    <text x="37" y="6.2" font-size="2.8" fill="#d0dfd8">OPEN DAY</text>
    <g fill="#132920">${layout.lines.map(l => outline(l, layout.pt)).join('')}</g>
    <path d="M5 45H85" stroke="#afc4b8" stroke-width=".28"/>
    <text x="5" y="52.6" fill="#21473b" font-size="3.8">${esc(role)}</text>
    <text x="85" y="52.6" fill="#21473b" text-anchor="end" font-size="3.4" letter-spacing=".35">${esc(member)}</text>
  </g></svg>`
}
