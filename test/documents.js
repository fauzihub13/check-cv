import { test } from 'node:test';
import assert from 'node:assert/strict';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { readCV } from '../src/documents.js';
import { enqueueOcr, popplerText } from '../src/ocr.js';
import { normalizeText, textQuality } from '../src/text-quality.js';
import { scannedPdf, installed } from './scan.js';
import { docx, lines, pdf, pdfObjects } from './fixtures.js';

function readPdf(buffer, stats) {
  return readCV({ originalname: 'test.pdf', buffer }, stats);
}

test('normal PDF uses native text, short and empty files report counts', async () => {
  const stats = {};
  assert.match(await readPdf(pdf(), stats), /Tableau/);
  assert.equal(stats.method, 'pdfjs');
  assert.equal(stats.ocrPages, undefined);
  assert.equal(stats.poppler, undefined);
  await assert.rejects(readPdf(pdf([Array(11).fill('abc').join(' ')]), stats), /12 kata/);
  assert.equal(stats.words, 11);
  await assert.rejects(readPdf(pdf([]), stats), /Tidak ada teks/);
  assert.equal(stats.words, 0);
  assert.ok(textQuality('A b c d e f g h i j k l m n').damaged);
  assert.ok(textQuality('x'.repeat(200)).damaged);
  assert.ok(textQuality('Teks rusak ��������').damaged);
  assert.equal(normalizeText([...lines, ...lines].join('\n')), lines.join('\n'));
});

test('PDF form text is included without OCR', async () => {
  const value = lines.join(' ');
  const file = pdfObjects([
    '<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [4 0 R] >> >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Annots [4 0 R] >>',
    '<< /Type /Annot /Subtype /Widget /Rect [20 200 590 750] /P 3 0 R /T (cv) /FT /Tx /Ff 4096 /V (' + value + ') /F 4 >>'
  ]);
  const stats = {};
  assert.match(await readPdf(file, stats), /Tableau/);
  assert.equal(stats.ocrPages, undefined);
});

test('DOCX reads DrawingML and VML text boxes without duplicate fallback', async () => {
  for (const drawing of [false, true]) {
    const files = unzipSync(docx());
    const key = 'word/document.xml';
    files[key] = strToU8(strFromU8(files[key]).replace(/<w:body>(.*)<\/w:body>/s, (_, body) => {
      const box = '<w:txbxContent>' + body + '</w:txbxContent>';
      const vml = '<w:pict><v:shape><v:textbox>' + box + '</v:textbox></v:shape></w:pict>';
      const alternate = '<mc:AlternateContent><mc:Choice><w:drawing><wps:txbx>' + box +
        '</wps:txbx></w:drawing></mc:Choice><mc:Fallback>' + vml + '</mc:Fallback></mc:AlternateContent>';
      return '<w:body><w:p><w:r>' + (drawing ? alternate : vml) + '</w:r></w:p></w:body>';
    }));
    const value = await readCV({ originalname: 'boxes.docx', buffer: Buffer.from(zipSync(files)) });
    assert.equal(value.match(/Rina Putri/g)?.length, 1);
    assert.match(value, /Pendidikan/);
  }
});

test('rejects PDFs requiring six OCR pages before rasterization', async () => {
  await assert.rejects(readPdf(scannedPdf(6)), /5 halaman/);
  await assert.rejects(readPdf(scannedPdf(31)), /30 halaman/);
});

test('OCR queue allows one active job, five waiting, and cancellation', async () => {
  const controller = new AbortController();
  let release;
  const first = enqueueOcr(() => new Promise(resolve => { release = resolve; }), controller.signal);
  const waiting = Array.from({ length: 5 }, () => enqueueOcr(async () => assert.fail(), controller.signal));
  assert.throws(() => enqueueOcr(async () => {}, controller.signal), /Queue full/);
  controller.abort();
  await Promise.all(waiting.map(task => assert.rejects(task, { name: 'AbortError' })));
  release();
  await first;
});

test('native PDF works without installed tools and scan reports missing OCR', async t => {
  const path = process.env.PATH;
  t.after(() => { process.env.PATH = path; });
  process.env.PATH = '/missing-tools';
  assert.match(await readPdf(pdf()), /Tableau/);
  await assert.rejects(readPdf(scannedPdf()), { status: 503 });
});

test('Poppler and Indonesian/English OCR handle a mixed PDF in order', { skip: !installed }, async () => {
  const buffer = scannedPdf(1, true);
  const pages = await popplerText(buffer, new AbortController().signal);
  assert.match(pages[0], /Halaman teks asli/);
  assert.equal(pages[1], '');
  const stats = {};
  const value = await readPdf(buffer, stats);
  assert.match(value, /Halaman teks asli.*Pendidikan/s);
  assert.equal(stats.method, 'ocr');
  assert.equal(stats.ocrPages, 1);
  assert.ok(stats.confidence > 45);
});
