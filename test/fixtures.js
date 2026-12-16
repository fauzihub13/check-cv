import { zipSync, strToU8 } from 'fflate';

export const lines = [
  'Rina Putri', 'rina@example.com',
  'Pengalaman', 'Membuat dashboard visualisasi data dengan SQL, Python, Excel dan Tableau.',
  'Meningkatkan efisiensi laporan hingga 25% melalui otomasi data.',
  'Pendidikan', 'S1 Statistika, Universitas Contoh',
  'Keahlian', 'SQL, Python, Excel, Tableau'
];
export const job = 'Dicari analis data untuk membuat dashboard Tableau dengan SQL, Python, dan Power BI.';

export function pdf(content = lines) {
  const stream = 'BT /F1 12 Tf 52 780 Td 16 TL ' + content.map(line => '(' + line + ') Tj T*').join('\n') + ' ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + Buffer.byteLength(stream) + ' >>\nstream\n' + stream + '\nendstream'
  ];
  return pdfObjects(objects);
}

export function pdfObjects(objects) {
  let file = '%PDF-1.4\n';
  const offsets = objects.map((value, index) => {
    const offset = Buffer.byteLength(file);
    file += (index + 1) + ' 0 obj\n' + value + '\nendobj\n';
    return offset;
  });
  const xref = Buffer.byteLength(file);
  file += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
  file += offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('');
  file += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Buffer.from(file);
}

export function docx() {
  const body = lines.map(line => '<w:p><w:r><w:t>' + line + '</w:t></w:r></w:p>').join('');
  return Buffer.from(zipSync({
    '[Content_Types].xml': strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels': strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml': strToU8('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '</w:body></w:document>')
  }));
}
