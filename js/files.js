// Makes real report files in the browser: PDF, CSV and XLSX, without a library.
const text = new TextEncoder(), latin = s => Uint8Array.from(s, c => c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 45);
export const csv = rows => text.encode('\ufeff' + rows.map(r => r.map(v => /[",\n]/.test(v) ? `"${String(v).replaceAll('"', '""')}"` : v).join(',')).join('\r\n') + '\r\n');

/** A4 pages with a title, paragraphs, bar charts and tables. */
export function pdf({ title, sub, parts }) {
  const pages = []; let out, y; const esc = s => String(s).replace(/[–—]/g, '-').replace(/[\\()]/g, '\\$&'), num = n => n.toFixed(1), put = (s, x, size = 10, bold = false, c = '.06 .09 .16') => out.push(`BT /F${bold ? 2 : 1} ${size} Tf ${c} rg ${num(x)} ${num(y)} Td (${esc(s)}) Tj ET`);
  const page = () => { out = []; pages.push(out); y = 790; }, room = h => { if (y - h < 50) page(); };
  page(); out.push('.05 .65 .91 rg 0 828 595 14 re f'); y = 780; put(title, 48, 20, true); y -= 18; put(sub, 48, 10, false, '.39 .45 .55'); y -= 34;
  for (const p of parts) {
    if (p.heading) { room(60); put(p.heading, 48, 13, true); y -= 20; }
    for (const line of p.lines ?? []) { room(16); put(line, 48); y -= 16; }
    if (p.bars) { room(140); const max = Math.max(...p.bars.map(b => b.value)), w = 499 / p.bars.length; y -= 110; p.bars.forEach((b, i) => { out.push(`.05 .65 .91 rg ${num(48 + i * w)} ${num(y)} ${num(w * .72)} ${num(b.value / max * 104)} re f`); }); y -= 11; p.bars.forEach((b, i) => b.label && put(b.label, 48 + i * w, 7, false, '.39 .45 .55')); y -= 18; }
    if (p.table) for (const [i, row] of p.table.entries()) { room(18); row.forEach((c, j) => put(c, 48 + j * 499 / row.length, 10, i === 0)); out.push(`.88 .91 .95 RG .5 w 48 ${num(y - 5)} m 547 ${num(y - 5)} l S`); y -= 18; }
    y -= 12;
  }
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}]>>`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>'];
  pages.forEach((p, i) => { const s = p.join('\n'); objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${6 + i * 2} 0 R>>`, `<</Length ${latin(s).length}>>\nstream\n${s}\nendstream`); });
  let file = '%PDF-1.4\n'; const at = objs.map((o, i) => { const p = file.length; file += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; }), x = file.length;
  return latin(file + `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
}

const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
export const crc32 = b => { let c = ~0; for (const x of b) c = table[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
function zip(files) {
  const parts = [], list = []; let at = 0;
  for (const [name, body] of files) {
    const n = text.encode(name), b = text.encode(body), head = (sig, extra) => { const d = new DataView(new ArrayBuffer(extra ? 46 : 30)); let o = 0; const u2 = v => { d.setUint16(o, v, true); o += 2; }, u4 = v => { d.setUint32(o, v, true); o += 4; }; u4(sig); if (extra) u2(20); u2(20); u2(0x800); u2(0); u2(0); u2(0x5c7b); u4(crc32(b)); u4(b.length); u4(b.length); u2(n.length); u2(0); if (extra) { u2(0); u2(0); u2(0); u4(0); u4(at); } return new Uint8Array(d.buffer); };
    list.push(head(0x02014b50, true), n); const h = head(0x04034b50, false); parts.push(h, n, b); at += h.length + n.length + b.length;
  }
  const size = list.reduce((s, x) => s + x.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  const all = [...parts, ...list, new Uint8Array(end.buffer)], out = new Uint8Array(at + size + 22); let o = 0; for (const p of all) { out.set(p, o); o += p.length; } return out;
}
const col = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26), xml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function xlsx(sheets) {
  const ns = 'http://schemas.openxmlformats.org/', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  return zip([['[Content_Types].xml', `${H}<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${ct}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${H}<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${ns}package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ns}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, `${H}<worksheet xmlns="${ns}spreadsheetml/2006/main"><cols><col min="1" max="30" width="14" customWidth="1"/></cols><sheetData>${s.rows.map((r, y) => `<row r="${y + 1}">${r.map((v, x) => typeof v === 'number' ? `<c r="${col(x)}${y + 1}"><v>${v}</v></c>` : `<c r="${col(x)}${y + 1}" t="inlineStr"><is><t>${xml(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`])]);
}
