const headers = ['Transaction ID', 'Date', 'Cost Center Code', 'Account Code', 'Direction', 'Counterparty', 'Memo', 'Amount (USD)', 'Approval', 'Doc Vault Reference'];
const utf8 = new TextEncoder();
const xml = v => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const crc = bytes => {
  let c = -1;
  for (const byte of bytes) { c ^= byte; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
  return ~c;
};

function zip(files) {
  const parts = [], directory = [];
  const buffer = size => new DataView(new ArrayBuffer(size));
  const w = (view, offset, value) => view.setUint16(offset, value, true);
  const d = (view, offset, value) => view.setUint32(offset, value, true);
  let position = 0, size = 0;
  for (const [path, content] of Object.entries(files)) {
    const name = utf8.encode(path), bytes = utf8.encode(content), checksum = crc(bytes);
    const local = buffer(30), central = buffer(46);
    d(local, 0, 0x04034b50); w(local, 4, 20); w(local, 12, 33); d(local, 14, checksum); d(local, 18, bytes.length); d(local, 22, bytes.length); w(local, 26, name.length);
    d(central, 0, 0x02014b50); w(central, 4, 20); w(central, 6, 20); w(central, 14, 33); d(central, 16, checksum); d(central, 20, bytes.length); d(central, 24, bytes.length); w(central, 28, name.length); d(central, 42, position);
    parts.push(local.buffer, name, bytes); directory.push(central.buffer, name);
    position += 30 + name.length + bytes.length; size += 46 + name.length;
  }
  const end = buffer(22), count = directory.length / 2;
  d(end, 0, 0x06054b50); w(end, 8, count); w(end, 10, count); d(end, 12, size); d(end, 16, position);
  return new Blob([...parts, ...directory, end.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function workbook(rows) {
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const doc = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const rel = 'http://schemas.openxmlformats.org/package/2006/relationships';
  return zip({
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels': `<Relationships xmlns="${rel}"><Relationship Id="rId1" Type="${doc}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook xmlns="${main}" xmlns:r="${doc}"><sheets><sheet name="General Ledger" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${rel}"><Relationship Id="rId1" Type="${doc}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${main}"><sheetData>${rows.map((row, i) => `<row r="${i + 1}">${row.map((v, j) => { const cell = `<c r="${String.fromCharCode(65 + j)}${i + 1}"`; return typeof v === 'number' ? `${cell}><v>${v}</v></c>` : `${cell} t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:J${rows.length}"/></worksheet>`,
  });
}

export function downloadLedgerAudit(items, format, demo = false) {
  const rows = [headers, ...items];
  const csvCell = v => { const s = String(v ?? ''); return `"${(typeof v !== 'number' && /^(?:\s*[=+@-]|[\t\r\n])/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
  const blob = format === 'xlsx' ? workbook(rows) : new Blob(['\ufeff', rows.map(row => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = `${demo ? 'ggt-demo-' : ''}ledger-audit.${format}`; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}