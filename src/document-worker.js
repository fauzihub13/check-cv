import { parentPort, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import WordExtractor from 'word-extractor';
import yauzl from 'yauzl';

const { format, content } = workerData;
const buffer = Buffer.from(content);
const require = createRequire(import.meta.url);

function validateWordArchive() {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (error, zip) => {
      if (error) return reject(error);
      let size = 0;
      let document = false;
      zip.on('error', reject);
      zip.on('entry', entry => {
        size += entry.uncompressedSize;
        if (size > 20 * 1024 * 1024 || zip.entryCount > 500 || entry.isEncrypted()) {
          zip.close();
          reject(new Error('Invalid archive'));
          return;
        }
        if (entry.fileName === 'word/document.xml') document = true;
        zip.readEntry();
      });
      zip.on('end', () => document ? resolve() : reject(new Error('Missing Word document')));
      zip.readEntry();
    });
  });
}

async function extractPdf() {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const root = dirname(require.resolve('pdfjs-dist/package.json'));
  const task = getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
    standardFontDataUrl: join(root, 'standard_fonts') + '/',
    cMapUrl: join(root, 'cmaps') + '/',
    cMapPacked: true
  });
  try {
    const document = await task.promise;
    if (document.numPages > 30) throw new Error('Too many pages');
    const pages = [];
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const { items } = await page.getTextContent();
      pages.push(items.map(item => item.str === undefined ? '' : item.str + (item.hasEOL ? '\n' : ' ')).join(''));
      page.cleanup();
    }
    return pages.join('\n');
  } finally {
    await task.destroy();
  }
}

try {
  let text;
  if (format === 'pdf') text = await extractPdf();
  else {
    if (format === 'docx') await validateWordArchive();
    const document = await new WordExtractor().extract(buffer);
    text = [document.getHeaders({ includeFooters: false }), document.getBody(), document.getFooters()].join('\n');
  }
  text = text.replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  parentPort.postMessage(text.slice(0, 60_000));
} catch {
  parentPort.postMessage(null);
}
