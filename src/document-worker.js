import { parentPort, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { text } from 'node:stream/consumers';
import WordExtractor from 'word-extractor';
import { SaxesParser } from 'saxes';
import yauzl from 'yauzl';
import { normalizeText, textQuality } from './text-quality.js';

const { format, content } = workerData;
const buffer = Buffer.from(content);
const require = createRequire(import.meta.url);

// DrawingML and legacy VML can describe the same text box in AlternateContent.
function wordXml(xml) {
  const parser = new SaxesParser();
  const parts = [];
  let skip = 0;
  let reading = false;
  let boxes = false;
  parser.on('doctype', () => { throw new Error('Unexpected DTD'); });
  parser.on('opentag', ({ name }) => {
    if (skip || ['mc:Fallback', 'w:del', 'w:moveFrom'].includes(name)) {
      skip++;
      return;
    }
    if (name === 'w:txbxContent') boxes = true;
    if (name === 'w:t' || name === 'a:t') reading = true;
    if (['w:tab', 'w:br', 'w:cr'].includes(name)) parts.push(' ');
  });
  parser.on('text', value => { if (reading && !skip) parts.push(value); });
  parser.on('closetag', ({ name }) => {
    if (skip) { skip--; return; }
    if (name === 'w:t' || name === 'a:t') reading = false;
    if (name === 'w:p' || name === 'a:p') parts.push('\n');
  });
  parser.write(xml).close();
  return { value: parts.join(''), boxes };
}

function readWordArchive() {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (error, zip) => {
      if (error) return reject(error);
      let size = 0;
      const parts = new Map();
      zip.on('error', reject);
      zip.on('entry', entry => {
        size += entry.uncompressedSize;
        if (size > 20 * 1024 * 1024 || zip.entryCount > 500 || entry.isEncrypted()) {
          zip.close();
          reject(new Error('Invalid archive'));
          return;
        }
        if (!/^word\/(document|header\d*|footer\d*)\.xml$/.test(entry.fileName)) {
          zip.readEntry();
          return;
        }
        zip.openReadStream(entry, async (err, stream) => {
          if (err) return reject(err);
          try {
            parts.set(entry.fileName, wordXml(await text(stream)));
            zip.readEntry();
          } catch (error) {
            zip.close();
            reject(error);
          }
        });
      });
      zip.on('end', () => parts.has('word/document.xml') ? resolve(parts) : reject(new Error('Missing Word document')));
      zip.readEntry();
    });
  });
}

async function extractWord() {
  const parts = format === 'docx' ? await readWordArchive() : null;
  let value = '';
  try {
    const doc = await new WordExtractor().extract(buffer);
    value = normalizeText([doc.getHeaders({ includeFooters: false }), doc.getBody(), doc.getTextboxes(), doc.getFooters()].join('\n'));
  } catch (error) {
    if (!parts) throw error;
  }
  if (parts && (textQuality(value).weak || [...parts.values()].some(part => part.boxes))) {
    const xml = normalizeText([...parts.values()].map(part => part.value).join('\n'));
    if (xml && !textQuality(xml).damaged && (textQuality(value).weak || xml.length >= value.length)) {
      return { method: 'xml', text: xml };
    }
  }
  return { method: 'word', text: value };
}

async function extractPdf() {
  const { getDocument, OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const root = dirname(require.resolve('pdfjs-dist/package.json'));
  const task = getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
    standardFontDataUrl: join(root, 'standard_fonts') + '/',
    cMapUrl: join(root, 'cmaps') + '/',
    cMapPacked: true,
    maxImageSize: 16_000_000,
    verbosity: 0
  });
  try {
    const document = await task.promise;
    if (document.numPages > 30) return { tooManyPages: true };
    const pages = [];
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      try {
        const { items } = await page.getTextContent();
        let value = normalizeText(items.map(item => item.str === undefined ? '' : item.str + (item.hasEOL ? '\n' : ' ')).join(''));
        if (value.length < 60000) {
          const fields = await page.getAnnotations({ intent: 'display' }).catch(() => []);
          const values = fields.filter(f => f.fieldType === 'Tx' && !f.password && typeof f.fieldValue === 'string')
            .map(f => f.fieldValue.trim()).filter(v => v && !value.includes(v));
          value = normalizeText([value, ...new Set(values)].join('\n'));
        }
        const quality = textQuality(value);
        let visual = false;
        if (quality.weak) {
          const { fnArray, argsArray } = await page.getOperatorList();
          visual = fnArray.some((op, index) => {
            if (op === OPS.paintImageXObject) {
              const [, width, height] = argsArray[index];
              return !value || (width >= 400 && height >= 400);
            }
            return op === OPS.paintInlineImageXObject || op === OPS.paintImageMaskXObject;
          })
            || fnArray.filter(op => op === OPS.constructPath).length >= 10;
        }
        pages.push({ text: value, visual });
      } catch {
        pages.push({ text: '', visual: true });
      } finally {
        page.cleanup();
      }
    }
    return { method: 'pdfjs', pages };
  } finally {
    await task.destroy();
  }
}

try {
  parentPort.postMessage(format === 'pdf' ? await extractPdf() : await extractWord());
} catch {
  parentPort.postMessage(null);
}
