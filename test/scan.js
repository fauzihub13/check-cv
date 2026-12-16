import { spawnSync } from 'node:child_process';
import { createCanvas } from '@napi-rs/canvas';
import { deflateSync } from 'node:zlib';
import { lines, pdfObjects } from './fixtures.js';

export function scannedPdf(count = 1, mixed = false) {
  const width = 1200, height = 1500;
  const ctx = createCanvas(width, height).getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'black';
  ctx.font = '28px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 60, 100 + 55 * i, 1080));
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const gray = Buffer.alloc(width * height);
  for (let i = 0; i < gray.length; i++) gray[i] = pixels[i * 4];
  const image = deflateSync(gray).toString('hex') + '>';
  const draw = 'q 600 0 0 750 0 0 cm /Img Do Q';
  const native = 'BT /F1 12 Tf 50 500 Td (Halaman teks asli satu dua tiga empat lima enam tujuh delapan sembilan) Tj ET';
  const pages = Array.from({ length: count + Number(mixed) }, (_, i) =>
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 750] /Resources << /XObject << /Img 3 0 R >> /Font << /F1 6 0 R >> >> /Contents ' +
    (mixed && !i ? 5 : 4) + ' 0 R >>');
  return pdfObjects([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [' + pages.map((_, i) => (i + 7) + ' 0 R').join(' ') + '] /Count ' + pages.length + ' >>',
    '<< /Type /XObject /Subtype /Image /Width 1200 /Height 1500 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter [/ASCIIHexDecode /FlateDecode] /Length ' + image.length + ' >>\nstream\n' + image + '\nendstream',
    ...[draw, native].map(value => '<< /Length ' + value.length + ' >>\nstream\n' + value + '\nendstream'),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ...pages
  ]);
}

const native = spawnSync('tesseract', ['--list-langs'], { encoding: 'utf8' });
export const installed = native.stdout?.includes('ind') && native.stdout.includes('eng') &&
  !spawnSync('pdftoppm', ['-v']).error && !spawnSync('pdftotext', ['-v']).error;
