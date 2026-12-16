import { extname } from 'node:path';
import { Worker } from 'node:worker_threads';
import { normalizeText, textQuality } from './text-quality.js';
import { popplerPageCount, popplerText, recognizePages } from './ocr.js';

export const MAX_FILE = 5 * 1024 * 1024;

const signature = {
  pdf: Buffer.from('%PDF-'),
  doc: Buffer.from('d0cf11e0a1b11ae1', 'hex'),
  docx: Buffer.from('504b0304', 'hex')
};
let active = 0;

export class DocumentError extends Error {
  constructor(message, status = 422) {
    super(message);
    this.status = status;
  }
}

async function extract(format, buffer, signal) {
  if (active >= 3) throw new DocumentError('Server sedang sibuk. Coba beberapa saat lagi.', 503);
  active++;
  try {
    const result = await new Promise(resolve => {
      const worker = new Worker(new URL('./document-worker.js', import.meta.url), {
        workerData: { format, content: buffer },
        resourceLimits: { maxOldGenerationSizeMb: 128 }
      });
      const stop = () => void worker.terminate();
      const timer = setTimeout(stop, 8_000);
      signal.addEventListener('abort', stop, { once: true });
      worker.once('message', resolve);
      worker.once('error', () => resolve(null));
      worker.once('exit', () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', stop);
        resolve(null);
      });
    });
    if (!result && format === 'pdf' && !signal.aborted) {
      const count = await popplerPageCount(buffer, signal).catch(() => 0);
      if (count) return { method: 'poppler', pages: Array.from({ length: count }, () => ({ text: '', visual: true })) };
    }
    return result;
  } finally {
    active--;
  }
}

function measure(value, stats) {
  const { words, chars, damaged } = textQuality(value);
  Object.assign(stats, { words, chars, damaged });
}

async function recoverPdf(buffer, pages, stats, signal) {
  const combined = () => normalizeText(pages.map(page => page.text).join('\n'));
  stats.pages = pages.length;
  measure(combined(), stats);
  if (!pages.some(page => textQuality(page.text).weak)) return combined();

  let alternative = [];
  try {
    alternative = await popplerText(buffer, signal);
    stats.poppler = 'tried';
  } catch (error) {
    signal.throwIfAborted();
    stats.poppler = error.code === 'ENOENT' ? 'missing' : 'failed';
  }
  const pending = [];
  for (const [index, page] of pages.entries()) {
    const quality = textQuality(page.text);
    if (!quality.weak) continue;
    const candidate = alternative[index] ?? '';
    const other = textQuality(candidate);
    if (candidate && !other.damaged && (quality.damaged || other.words > quality.words)) {
      page.text = candidate;
      stats.method = 'poppler';
    }
    const current = textQuality(page.text);
    if (current.damaged || (current.weak && page.visual)) pending.push(index + 1);
  }
  measure(combined(), stats);
  if (!pending.length) return combined();
  stats.ocrPages = pending.length;
  if (pending.length > 5) {
    throw new DocumentError('Lebih dari 5 halaman memerlukan OCR. Ekspor ulang CV sebagai PDF dengan teks yang bisa disalin.');
  }
  let results;
  try {
    results = await recognizePages(buffer, pending, signal);
  } catch (error) {
    signal.throwIfAborted();
    if (error.cause === 'busy') throw new DocumentError('Antrean OCR penuh. Coba lagi beberapa saat.', 503);
    if (error.name === 'TimeoutError') throw new DocumentError('OCR melebihi 45 detik. Coba unggah PDF yang lebih sederhana.', 504);
    if (error.code === 'ENOENT') throw new DocumentError('OCR belum tersedia di server. Unggah PDF dengan teks yang bisa disalin.', 503);
    throw new DocumentError('OCR gagal membaca PDF. Periksa kualitas hasil pindai atau ekspor ulang file.');
  }
  stats.confidence = Math.min(...results.map(result => result.confidence));
  for (const [index, result] of results.entries()) {
    const page = pages[pending[index] - 1];
    if (!result.text) {
      throw new DocumentError('OCR tidak dapat membaca halaman ' + pending[index] + ' dengan jelas. Unggah hasil pindai yang lebih tajam atau PDF dengan teks yang bisa disalin.');
    }
    if (textQuality(page.text).damaged || textQuality(result.text).words > textQuality(page.text).words) {
      page.text = result.text;
      stats.method = 'ocr';
    }
  }
  return combined();
}

export async function readCV(file, stats = {}, signal = new AbortController().signal) {
  if (!file) throw new DocumentError('Pilih file CV terlebih dahulu.', 400);
  const format = extname(file.originalname).slice(1).toLowerCase();
  const prefix = Object.hasOwn(signature, format) ? signature[format] : null;
  if (!prefix || !file.buffer.subarray(0, prefix.length).equals(prefix)) {
    throw new DocumentError('File harus berupa dokumen PDF, DOC, atau DOCX yang valid.');
  }
  signal.throwIfAborted();
  const result = await extract(format, file.buffer, signal);
  signal.throwIfAborted();
  if (result?.tooManyPages) throw new DocumentError('PDF melebihi batas 30 halaman. Unggah dokumen yang lebih pendek.');
  if (!result) throw new DocumentError('Dokumen gagal dibaca. Periksa apakah file rusak, terkunci, atau melebihi 30 halaman.');
  stats.method = result.method;
  const value = result.pages ? await recoverPdf(file.buffer, result.pages, stats, signal) : result.text;
  measure(value, stats);
  if (!stats.chars) throw new DocumentError('Tidak ada teks CV yang terbaca. Jika dokumen berisi gambar, unggah hasil pindai sebagai PDF.');
  if (stats.damaged) throw new DocumentError('Teks CV terbaca sebagai karakter rusak atau terpisah. Ekspor ulang file dari dokumen asli.');
  if (stats.words < 12) throw new DocumentError('Teks CV terlalu sedikit. Pastikan setidaknya 12 kata bisa dibaca.');
  return value;
}
