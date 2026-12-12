import { extname } from 'node:path';
import { Worker } from 'node:worker_threads';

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

export async function readCV(file) {
  if (!file) throw new DocumentError('Pilih file CV terlebih dahulu.', 400);
  const format = extname(file.originalname).slice(1).toLowerCase();
  const prefix = Object.hasOwn(signature, format) ? signature[format] : null;
  if (!prefix || !file.buffer.subarray(0, prefix.length).equals(prefix)) {
    throw new DocumentError('File harus berupa dokumen PDF, DOC, atau DOCX yang valid.');
  }
  if (active >= 3) throw new DocumentError('Server sedang sibuk. Coba beberapa saat lagi.', 503);
  active++;
  try {
    const text = await new Promise(resolve => {
      const worker = new Worker(new URL('./document-worker.js', import.meta.url), {
        workerData: { format, content: file.buffer },
        resourceLimits: { maxOldGenerationSizeMb: 128 }
      });
      const timer = setTimeout(() => void worker.terminate(), 8_000);
      worker.once('message', resolve);
      worker.once('error', () => resolve(null));
      worker.once('exit', () => {
        clearTimeout(timer);
        resolve(null);
      });
    });
    if (text === null) throw new DocumentError('Dokumen gagal dibaca. Periksa apakah file rusak, terkunci, atau melebihi 30 halaman.');
    if ((text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0) < 12) {
      throw new DocumentError('Teks CV terlalu sedikit atau tidak terbaca. Unggah dokumen dengan teks yang dapat disalin.');
    }
    return text;
  } finally {
    active--;
  }
}
