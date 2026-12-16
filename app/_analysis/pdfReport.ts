import type { Report, RoastState } from './types';

type RGB = [number, number, number];
type FontKey = 'F1' | 'F2' | 'F3' | 'F4'; // F1=Helvetica, F2=Helvetica-Bold, F3=Courier, F4=Courier-Bold

type PdfPalette = {
  bg: RGB;
  surface: RGB;
  surfaceAlt: RGB;
  ink: RGB;
  muted: RGB;
  line: RGB;
  border: RGB;
  borderStrong: RGB;
  primary: RGB;
  primaryInk: RGB;
  primarySoft: RGB;
  primaryLine: RGB;
  primarySignal: RGB;
  danger: RGB;
  dangerSoft: RGB;
  dangerLine: RGB;
  warn: RGB;
  warnSoft: RGB;
  warnLine: RGB;
  markBg: RGB;
  markLine: RGB;
  white: RGB;
};

function hex(code: string): RGB {
  const n = parseInt(code.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const LIGHT_PALETTE: PdfPalette = {
  bg: hex('#f5f6f4'),
  surface: hex('#ffffff'),
  surfaceAlt: hex('#edf1ee'),
  ink: hex('#0b110e'),
  muted: hex('#4d5752'),
  line: hex('#dce1dd'),
  border: hex('#c8d0ca'),
  borderStrong: hex('#9aa69e'),
  primary: hex('#087a46'),
  primaryInk: hex('#055e35'),
  primarySoft: hex('#e8f5ee'),
  primaryLine: hex('#a8d8be'),
  primarySignal: hex('#087a46'),
  danger: hex('#b31645'),
  dangerSoft: hex('#fff0f4'),
  dangerLine: hex('#f0b8c9'),
  warn: hex('#7c4f00'),
  warnSoft: hex('#fef6dc'),
  warnLine: hex('#e8cd7a'),
  markBg: hex('#fff0a8'),
  markLine: hex('#c79a00'),
  white: hex('#ffffff'),
};

const DARK_PALETTE: PdfPalette = {
  bg: hex('#0a0d0b'),
  surface: hex('#111613'),
  surfaceAlt: hex('#171f1a'),
  ink: hex('#edf2ef'),
  muted: hex('#97a89f'),
  line: hex('#1f2a23'),
  border: hex('#2c3b32'),
  borderStrong: hex('#43594c'),
  primary: hex('#087a46'),
  primaryInk: hex('#38d98f'),
  primarySoft: hex('#0f2419'),
  primaryLine: hex('#1f603f'),
  primarySignal: hex('#2dd485'),
  danger: hex('#ff7499'),
  dangerSoft: hex('#29121a'),
  dangerLine: hex('#6c2940'),
  warn: hex('#f3c356'),
  warnSoft: hex('#261e0c'),
  warnLine: hex('#664e1a'),
  markBg: hex('#463708'),
  markLine: hex('#e5b726'),
  white: hex('#ffffff'),
};

// Standard WinAnsi mapping for common non-ASCII characters in Indonesian text.
const WIN_ANSI_EXTRA: Record<number, number> = {
  0x2013: 0x96, // en dash
  0x2014: 0x97, // em dash
  0x2018: 0x91, // left single quote
  0x2019: 0x92, // right single quote
  0x201c: 0x93, // left double quote
  0x201d: 0x94, // right double quote
  0x2022: 0x95, // bullet
  0x2026: 0x85, // ellipsis
  0x00b7: 0xb7, // middle dot
};

function sanitizePdfText(input: string): string {
  return input
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/[★☆⭐]/g, '*')
    .replace(/[✓✔]/g, 'OK')
    .replace(/[✕✖✗]/g, 'X')
    .replace(/[→➔➜]/g, '->')
    .replace(/[←]/g, '<-')
    .replace(/[\u00a0\u2000-\u200b]/g, ' ');
}

function encodeWinAnsiPdfLiteral(raw: string): string {
  const clean = sanitizePdfText(raw);
  let out = '(';
  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i);
    let byte: number;
    if (code >= 0x20 && code <= 0x7e) {
      byte = code;
    } else if (code >= 0xa0 && code <= 0xff) {
      byte = code;
    } else if (WIN_ANSI_EXTRA[code] !== undefined) {
      byte = WIN_ANSI_EXTRA[code];
    } else {
      byte = 0x3f; // '?'
    }
    if (byte === 0x28 || byte === 0x29 || byte === 0x5c) {
      out += '\\' + String.fromCharCode(byte);
    } else if (byte >= 0x20 && byte <= 0x7e) {
      out += String.fromCharCode(byte);
    } else {
      out += '\\' + byte.toString(8).padStart(3, '0');
    }
  }
  return out + ')';
}

// Helvetica approximate glyph width ratios (slightly conservative to prevent edge clipping).
const NARROW_CHARS = new Set('ijlI!|.,:;\'"`()[]{}tf r'.split(''));
const WIDE_CHARS = new Set('mwMW@%&QGODHNU'.split(''));

function measureText(text: string, font: FontKey, size: number): number {
  const clean = sanitizePdfText(text);
  if (font === 'F3' || font === 'F4') {
    return clean.length * size * 0.6;
  }
  const boldFactor = font === 'F2' ? 1.05 : 1.0;
  let width = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === ' ') width += 0.29;
    else if (NARROW_CHARS.has(ch)) width += 0.34;
    else if (WIDE_CHARS.has(ch)) width += 0.80;
    else if (ch >= 'A' && ch <= 'Z') width += 0.68;
    else if (ch >= '0' && ch <= '9') width += 0.57;
    else width += 0.54;
  }
  return width * size * boldFactor;
}

function wrapText(text: string, maxWidth: number, font: FontKey, size: number): string[] {
  const paragraphs = sanitizePdfText(text).split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? current + ' ' + word : word;
      if (measureText(candidate, font, size) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) lines.push(current);
      if (measureText(word, font, size) <= maxWidth) {
        current = word;
      } else {
        // Hard-break unusually long tokens (e.g. long URLs).
        let chunk = '';
        for (const ch of word) {
          if (measureText(chunk + ch, font, size) > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length ? lines : [''];
}

function n(v: number): string {
  return Number(v.toFixed(2)).toString();
}

function rgbFill(c: RGB): string {
  return `${n(c[0])} ${n(c[1])} ${n(c[2])} rg`;
}

function rgbStroke(c: RGB): string {
  return `${n(c[0])} ${n(c[1])} ${n(c[2])} RG`;
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 36;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const TOP_START = 60;
const BOTTOM_LIMIT = PAGE_H - 48;

class PdfDoc {
  private pages: string[][] = [];
  private ops: string[] = [];
  private y = TOP_START;
  private palette: PdfPalette;
  private timestamp: string;

  constructor(palette: PdfPalette, timestamp: string) {
    this.palette = palette;
    this.timestamp = timestamp;
    this.newPage();
  }

  get cursorY(): number {
    return this.y;
  }

  set cursorY(next: number) {
    this.y = next;
  }

  private py(topY: number): number {
    return PAGE_H - topY;
  }

  newPage() {
    this.ops = [];
    this.pages.push(this.ops);
    // Page background + crisp 3pt emerald top accent bar
    this.fillRect(0, 0, PAGE_W, PAGE_H, this.palette.bg);
    this.fillRect(0, 0, PAGE_W, 3.5, this.palette.primary);

    // Compact page header rail on continuation pages (page 2+)
    if (this.pages.length > 1) {
      this.fillRect(MARGIN_X, 20, CONTENT_W, 24, this.palette.surface);
      this.strokeRect(MARGIN_X, 20, CONTENT_W, 24, this.palette.border, 0.75);
      this.fillRect(MARGIN_X + 10, 29, 5, 5, this.palette.primarySignal);
      this.text('PERIKSA.CV // LANJUTAN LAPORAN DIAGNOSTIK', MARGIN_X + 21, 35, 'F4', 7.5, this.palette.ink);
      this.textRight(this.timestamp, MARGIN_X + CONTENT_W - 10, 35, 'F3', 7.5, this.palette.muted);
      this.y = 58;
    } else {
      this.y = 26;
    }
  }

  ensureSpace(heightNeeded: number) {
    if (this.y + heightNeeded > BOTTOM_LIMIT) {
      this.newPage();
    }
  }

  fillRect(x: number, topY: number, w: number, h: number, color: RGB) {
    this.ops.push(`${rgbFill(color)} ${n(x)} ${n(this.py(topY + h))} ${n(w)} ${n(h)} re f`);
  }

  strokeRect(x: number, topY: number, w: number, h: number, color: RGB, lineWidth = 0.75) {
    this.ops.push(`${n(lineWidth)} w ${rgbStroke(color)} ${n(x)} ${n(this.py(topY + h))} ${n(w)} ${n(h)} re S`);
  }

  hLine(x1: number, x2: number, topY: number, color: RGB, lineWidth = 0.6) {
    const y = this.py(topY);
    this.ops.push(`${n(lineWidth)} w ${rgbStroke(color)} ${n(x1)} ${n(y)} m ${n(x2)} ${n(y)} l S`);
  }

  cornerTicks(x: number, topY: number, w: number, h: number, color: RGB, len = 7, thick = 1.6) {
    // Top-left
    this.fillRect(x, topY, len, thick, color);
    this.fillRect(x, topY, thick, len, color);
    // Top-right
    this.fillRect(x + w - len, topY, len, thick, color);
    this.fillRect(x + w - thick, topY, thick, len, color);
    // Bottom-left
    this.fillRect(x, topY + h - thick, len, thick, color);
    this.fillRect(x, topY + h - len, thick, len, color);
    // Bottom-right
    this.fillRect(x + w - len, topY + h - thick, len, thick, color);
    this.fillRect(x + w - thick, topY + h - len, thick, len, color);
  }

  text(str: string, x: number, baselineTopY: number, font: FontKey, size: number, color: RGB) {
    this.ops.push(
      `BT /${font} ${n(size)} Tf ${rgbFill(color)} 1 0 0 1 ${n(x)} ${n(this.py(baselineTopY))} Tm ${encodeWinAnsiPdfLiteral(str)} Tj ET`
    );
  }

  textRight(str: string, rightX: number, baselineTopY: number, font: FontKey, size: number, color: RGB) {
    const w = measureText(str, font, size);
    this.text(str, rightX - w, baselineTopY, font, size, color);
  }

  drawLines(lines: string[], x: number, startTopY: number, font: FontKey, size: number, lineHeight: number, color: RGB): number {
    let cursor = startTopY;
    for (const line of lines) {
      if (line) this.text(line, x, cursor + size * 0.85, font, size, color);
      cursor += lineHeight;
    }
    return cursor;
  }

  drawBrandMark(x: number, topY: number, size: number) {
    // Exact 28x28 vector reproduction of BrandMark (two-tone pixel P + check + cursor pixel)
    const u = size / 28;
    const ink = this.palette.ink;
    const accent = this.palette.primarySignal;

    // P stem + top/mid bowl bars + right bowl
    this.fillRect(x + 2 * u, topY + 2 * u, 4 * u, 24 * u, ink);
    this.fillRect(x + 6 * u, topY + 2 * u, 8 * u, 4 * u, ink);
    this.fillRect(x + 6 * u, topY + 10 * u, 8 * u, 4 * u, ink);
    this.fillRect(x + 12 * u, topY + 4 * u, 4 * u, 8 * u, ink);

    // Top-right active cursor pixel
    this.fillRect(x + 22 * u, topY + 2 * u, 4 * u, 4 * u, accent);

    // Stepped pixel checkmark
    const checkCells: [number, number, number, number][] = [
      [10, 18, 2, 4],
      [12, 20, 2, 4],
      [14, 22, 4, 4],
      [16, 20, 2, 4],
      [18, 18, 2, 4],
      [20, 16, 2, 4],
      [22, 14, 2, 4],
      [24, 12, 2, 4],
    ];
    for (const [cx, cy, cw, ch] of checkCells) {
      this.fillRect(x + cx * u, topY + cy * u, cw * u, ch * u, accent);
    }
  }

  drawBadge(
    label: string,
    x: number,
    topY: number,
    bg: RGB,
    border: RGB,
    fg: RGB,
    font: FontKey = 'F4',
    size = 7.5,
    padX = 6,
    height = 16
  ): number {
    const w = Math.ceil(measureText(label, font, size) + padX * 2);
    this.fillRect(x, topY, w, height, bg);
    this.strokeRect(x, topY, w, height, border, 0.7);
    this.text(label, x + padX, topY + height * 0.68, font, size, fg);
    return w;
  }

  drawPixelMeter(x: number, topY: number, w: number, score: number) {
    const segments = 20;
    const clamped = Math.max(0, Math.min(100, Math.round(score)));
    const activeCount = clamped > 0 ? Math.max(1, Math.round((clamped / 100) * segments)) : 0;
    const pad = 3.5;
    const gap = 2.5;
    const cellH = 10;
    const boxH = cellH + pad * 2;
    const cellW = (w - pad * 2 - gap * (segments - 1)) / segments;

    this.fillRect(x, topY, w, boxH, this.palette.bg);
    this.strokeRect(x, topY, w, boxH, this.palette.border, 0.75);

    for (let i = 0; i < segments; i++) {
      const cx = x + pad + i * (cellW + gap);
      const cy = topY + pad;
      const filled = i < activeCount;
      const head = filled && i === activeCount - 1;
      const fill = head ? this.palette.primarySignal : filled ? this.palette.primary : this.palette.surfaceAlt;
      const stroke = head ? this.palette.primaryInk : filled ? this.palette.primary : this.palette.line;
      this.fillRect(cx, cy, cellW, cellH, fill);
      this.strokeRect(cx, cy, cellW, cellH, stroke, 0.5);
    }
  }

  finalize(): Uint8Array {
    const total = this.pages.length;
    // Stamp minimalist colophon footer onto every page
    for (let i = 0; i < total; i++) {
      this.ops = this.pages[i];
      const footY = PAGE_H - 34;
      this.hLine(MARGIN_X, MARGIN_X + CONTENT_W, footY, this.palette.border, 0.6);
      this.text(
        'periksa.cv · Laporan dibuat langsung di browser, tanpa menyimpan file CV di server.',
        MARGIN_X,
        footY + 13,
        'F3',
        7.5,
        this.palette.muted
      );
      this.textRight(`Hal. ${i + 1} / ${total}`, MARGIN_X + CONTENT_W, footY + 13, 'F4', 7.5, this.palette.primaryInk);
    }

    // Assemble PDF 1.4 object table
    const objects: string[] = [];
    const addObj = (body: string) => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObj(''); // 1
    const pagesId = addObj(''); // 2
    const f1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const f2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const f3Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');
    const f4Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>');

    const pageIds: number[] = [];
    for (const streamOps of this.pages) {
      const stream = streamOps.join('\n');
      const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${n(PAGE_W)} ${n(PAGE_H)}] ` +
        `/Resources << /Font << /F1 ${f1Id} 0 R /F2 ${f2Id} 0 R /F3 ${f3Id} 0 R /F4 ${f4Id} 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;

    const chunks: string[] = ['%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'];
    const offsets: number[] = [0];
    let byteOffset = chunks[0].length;

    for (let i = 0; i < objects.length; i++) {
      offsets.push(byteOffset);
      const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
      chunks.push(entry);
      byteOffset += entry.length;
    }

    const xrefOffset = byteOffset;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    const trailer =
      `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\n` +
      `startxref\n${xrefOffset}\n%%EOF\n`;
    chunks.push(xref, trailer);

    // Write as raw Latin-1 bytes so every escaped/encoded byte maps 1:1.
    const full = chunks.join('');
    const bytes = new Uint8Array(full.length);
    for (let i = 0; i < full.length; i++) {
      bytes[i] = full.charCodeAt(i) & 0xff;
    }
    return bytes;
  }
}

function drawSectionHeading(doc: PdfDoc, palette: PdfPalette, kicker: string, title: string, keepWithNext = 76) {
  doc.ensureSpace(38 + keepWithNext);
  const y = doc.cursorY;
  doc.fillRect(MARGIN_X, y + 2, 5, 5, palette.primarySignal);
  doc.text(kicker, MARGIN_X + 10, y + 7.5, 'F4', 7.5, palette.primaryInk);
  doc.text(title, MARGIN_X, y + 23, 'F2', 13, palette.ink);
  doc.hLine(MARGIN_X, MARGIN_X + CONTENT_W, y + 29, palette.border, 0.75);
  doc.cursorY = y + 38;
}

function drawChipWrap(
  doc: PdfDoc,
  palette: PdfPalette,
  words: string[],
  bg: RGB,
  border: RGB,
  fg: RGB,
  startX = MARGIN_X,
  maxWidth = CONTENT_W
) {
  if (!words.length) {
    doc.ensureSpace(16);
    doc.text('Tidak ada.', startX, doc.cursorY + 9, 'F1', 9, palette.muted);
    doc.cursorY += 16;
    return;
  }
  const padX = 7;
  const chipH = 17;
  const gapX = 5;
  const gapY = 5;
  let x = startX;
  let rowStarted = false;

  for (const word of words) {
    const label = sanitizePdfText(word);
    const chipW = Math.min(maxWidth, Math.ceil(measureText(label, 'F3', 8) + padX * 2));
    if (!rowStarted) {
      doc.ensureSpace(chipH + gapY);
      rowStarted = true;
    } else if (x + chipW > startX + maxWidth) {
      doc.cursorY += chipH + gapY;
      doc.ensureSpace(chipH + gapY);
      x = startX;
    }
    doc.drawBadge(label, x, doc.cursorY, bg, border, fg, 'F3', 8, padX, chipH);
    x += chipW + gapX;
  }
  doc.cursorY += chipH + 8;
}

export type PdfExportOptions = {
  report: Report;
  roast: RoastState;
  fileName?: string | null;
  dark?: boolean;
};

export function buildReportPdfBytes({ report, roast, fileName, dark = false }: PdfExportOptions): Uint8Array {
  const palette = dark ? DARK_PALETTE : LIGHT_PALETTE;
  const now = new Date();
  const timestamp = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);

  const doc = new PdfDoc(palette, timestamp);

  // 1. Brand Header Row
  const topY = doc.cursorY;
  doc.drawBrandMark(MARGIN_X, topY, 22);
  doc.text('Periksa CV', MARGIN_X + 30, topY + 15.5, 'F2', 14.5, palette.ink);
  doc.text('periksa.cv', MARGIN_X + 112, topY + 15, 'F3', 8.5, palette.muted);
  doc.textRight(timestamp, MARGIN_X + CONTENT_W, topY + 14.5, 'F3', 8, palette.muted);
  if (fileName) {
    const clippedFile = fileName.length > 42 ? fileName.slice(0, 39) + '...' : fileName;
    doc.textRight('FILE: ' + clippedFile, MARGIN_X + CONTENT_W, topY + 26, 'F3', 7.5, palette.primaryInk);
  }
  doc.cursorY = topY + (fileName ? 35 : 30);

  // 2. Hero Diagnostic Sheet (Telemetry Bar + Score + 20-Block Pixel Meter + Summary)
  const sourceLabel = report.source === 'hybrid'
    ? (report.mode === 'match' && report.keywordMapping
      ? `Kata kunci AI ${report.rulesScore} · Review AI ${report.aiScore}`
      : `Aturan ${report.rulesScore} · AI ${report.aiScore}`)
    : 'Penilaian berbasis aturan';

  const summaryPad = 14;
  const leftColW = 200;
  const rightColX = MARGIN_X + 16 + leftColW + 16;
  const rightColW = CONTENT_W - 32 - leftColW - 16;
  const summaryLines = wrapText(report.summary, rightColW - summaryPad * 2, 'F1', 9.5);
  const notices = [report.extractionNotice, report.aiFallback && 'AI sedang tidak tersedia. Hasil ini menggunakan penilaian berbasis aturan.'];
  const fallbackLines = notices.flatMap(note => note ? wrapText(note, rightColW - summaryPad * 2 - 6, 'F1', 8.2) : []);
  const summaryBoxH = Math.max(
    86,
    24 + summaryLines.length * 13.5 + (fallbackLines.length ? 14 + fallbackLines.length * 11.5 : 0) + 12
  );
  const barH = 24;
  const heroInnerH = Math.max(108, summaryBoxH + 8);
  const heroH = barH + heroInnerH + 24;

  const heroY = doc.cursorY;
  // Crisp pixel offset shadow + main panel
  doc.fillRect(MARGIN_X + 4, heroY + 4, CONTENT_W, heroH, palette.line);
  doc.fillRect(MARGIN_X, heroY, CONTENT_W, heroH, palette.surface);
  doc.strokeRect(MARGIN_X, heroY, CONTENT_W, heroH, palette.borderStrong, 0.9);
  doc.cornerTicks(MARGIN_X, heroY, CONTENT_W, heroH, palette.primarySignal, 8, 1.8);

  // Top telemetry bar
  doc.fillRect(MARGIN_X + 0.5, heroY + 0.5, CONTENT_W - 1, barH, palette.surfaceAlt);
  doc.hLine(MARGIN_X, MARGIN_X + CONTENT_W, heroY + barH, palette.border, 0.75);
  doc.fillRect(MARGIN_X + 12, heroY + 9, 6, 6, palette.primarySignal);
  doc.text(
    `DIAGNOSTIC // ${report.mode === 'match' ? 'JOB MATCH' : 'ATS REVIEW'}`,
    MARGIN_X + 24,
    heroY + 15,
    'F4',
    8,
    palette.ink
  );
  const tag2 = `SKOR ${report.score}/100`;
  const tag1 = report.source === 'hybrid' ? 'HYBRID AI' : 'RULES ENGINE';
  const tag2W = Math.ceil(measureText(tag2, 'F4', 7.2) + 12);
  const tag1W = Math.ceil(measureText(tag1, 'F4', 7.2) + 12);
  doc.drawBadge(tag2, MARGIN_X + CONTENT_W - 12 - tag2W, heroY + 4.5, palette.surface, palette.border, palette.primaryInk, 'F4', 7.2, 6, 15);
  doc.drawBadge(tag1, MARGIN_X + CONTENT_W - 12 - tag2W - 6 - tag1W, heroY + 4.5, palette.surface, palette.border, palette.primaryInk, 'F4', 7.2, 6, 15);

  // Left score column
  const bodyY = heroY + barH + 14;
  doc.fillRect(MARGIN_X + 16, bodyY + 2, 5, 5, palette.primarySignal);
  doc.text('HASIL PEMERIKSAAN', MARGIN_X + 25, bodyY + 7.5, 'F4', 7.2, palette.primaryInk);
  doc.text(
    report.mode === 'match' ? 'Skor kecocokan' : 'Skor kualitas CV',
    MARGIN_X + 16,
    bodyY + 25,
    'F2',
    14,
    palette.ink
  );
  const scoreStr = String(report.score);
  doc.text(scoreStr, MARGIN_X + 16, bodyY + 62, 'F4', 34, palette.ink);
  const scoreW = measureText(scoreStr, 'F4', 34);
  doc.text('/ 100', MARGIN_X + 16 + scoreW + 5, bodyY + 60, 'F3', 11, palette.muted);
  doc.drawPixelMeter(MARGIN_X + 16, bodyY + 70, leftColW, report.score);
  doc.drawBadge(sourceLabel, MARGIN_X + 16, bodyY + 93, palette.bg, palette.border, palette.primaryInk, 'F3', 7.2, 6, 15);

  // Right summary box
  doc.fillRect(rightColX, bodyY, rightColW, summaryBoxH, palette.bg);
  doc.strokeRect(rightColX, bodyY, rightColW, summaryBoxH, palette.border, 0.75);
  doc.fillRect(rightColX, bodyY, 3, summaryBoxH, palette.primarySignal);
  doc.text('RINGKASAN EVALUASI', rightColX + summaryPad, bodyY + 15, 'F4', 7.2, palette.primaryInk);
  let sumCursor = doc.drawLines(summaryLines, rightColX + summaryPad, bodyY + 23, 'F1', 9.5, 13.5, palette.ink);
  if (fallbackLines.length) {
    sumCursor += 4;
    const fbH = fallbackLines.length * 11.5 + 10;
    doc.fillRect(rightColX + summaryPad, sumCursor, rightColW - summaryPad * 2, fbH, palette.surfaceAlt);
    doc.strokeRect(rightColX + summaryPad, sumCursor, rightColW - summaryPad * 2, fbH, palette.border, 0.6);
    doc.drawLines(fallbackLines, rightColX + summaryPad + 6, sumCursor + 5, 'F1', 8.2, 11.5, palette.muted);
  }

  doc.cursorY = heroY + heroH + 22;

  // 3. Roasting CV Panel (when ready)
  if (roast.status === 'ready') {
    const r = roast.data;
    const roastInnerW = CONTENT_W - 28;
    const headLines = wrapText(r.headline, roastInnerW, 'F2', 11.5);
    const sumLines = wrapText(r.summary, roastInnerW, 'F1', 9.2);
    const headerBlockH = 22 + 12 + headLines.length * 15 + 6 + sumLines.length * 13 + 12;
    doc.ensureSpace(headerBlockH + 40);

    const startY = doc.cursorY;
    // Bar
    doc.fillRect(MARGIN_X, startY, CONTENT_W, 22, palette.dangerSoft);
    doc.strokeRect(MARGIN_X, startY, CONTENT_W, 22, palette.dangerLine, 0.75);
    doc.fillRect(MARGIN_X, startY, 3, 22, palette.danger);
    doc.text(
      r.mode === 'match' ? 'ROAST // KECOCOKAN LOWONGAN' : 'ROAST // KRITIK TAJAM CV',
      MARGIN_X + 12,
      startY + 14,
      'F4',
      8,
      palette.danger
    );
    const rSrc = r.source === 'ai' ? 'AI ROAST' : 'ATURAN ROAST';
    const rHeat = `LEVEL: ${r.heatLevel.toUpperCase()}`;
    const rSrcW = Math.ceil(measureText(rSrc, 'F4', 7) + 12);
    const rHeatW = Math.ceil(measureText(rHeat, 'F4', 7) + 12);
    const heatBg = r.heatLevel === 'Pedas' ? palette.warnSoft : palette.dangerSoft;
    const heatBorder = r.heatLevel === 'Pedas' ? palette.warnLine : palette.danger;
    const heatFg = r.heatLevel === 'Pedas' ? palette.warn : palette.danger;
    doc.drawBadge(rSrc, MARGIN_X + CONTENT_W - 10 - rSrcW, startY + 3.5, palette.surface, palette.border, palette.primaryInk, 'F4', 7, 6, 15);
    doc.drawBadge(rHeat, MARGIN_X + CONTENT_W - 10 - rSrcW - 5 - rHeatW, startY + 3.5, heatBg, heatBorder, heatFg, 'F4', 7, 6, 15);

    // Intro block
    const introY = startY + 22;
    const introH = 12 + headLines.length * 15 + 5 + sumLines.length * 13 + 10;
    doc.fillRect(MARGIN_X, introY, CONTENT_W, introH, palette.surface);
    doc.strokeRect(MARGIN_X, introY, CONTENT_W, introH, palette.dangerLine, 0.75);
    doc.fillRect(MARGIN_X, introY, 3, introH, palette.danger);
    const afterHead = doc.drawLines(headLines, MARGIN_X + 14, introY + 11, 'F2', 11.5, 15, palette.ink);
    doc.drawLines(sumLines, MARGIN_X + 14, afterHead + 4, 'F1', 9.2, 13, palette.muted);
    doc.cursorY = introY + introH + 8;

    // Roast points
    for (let i = 0; i < r.points.length; i++) {
      const pt = r.points[i];
      const idx = String(i + 1).padStart(2, '0');
      const topicLines = wrapText(pt.topic, CONTENT_W - 54, 'F2', 9.5);
      const bodyLines = wrapText(pt.roast, CONTENT_W - 28, 'F1', 9);
      const cardH = 12 + topicLines.length * 13 + 4 + bodyLines.length * 12.5 + 10;
      doc.ensureSpace(cardH + 6);
      const cy = doc.cursorY;
      doc.fillRect(MARGIN_X, cy, CONTENT_W, cardH, palette.surface);
      doc.strokeRect(MARGIN_X, cy, CONTENT_W, cardH, palette.border, 0.7);
      doc.fillRect(MARGIN_X, cy, 2.5, cardH, palette.danger);
      doc.drawBadge(idx, MARGIN_X + 12, cy + 9, palette.dangerSoft, palette.dangerLine, palette.danger, 'F4', 7.5, 5, 14);
      const afterTopic = doc.drawLines(topicLines, MARGIN_X + 38, cy + 10.5, 'F2', 9.5, 13, palette.ink);
      doc.drawLines(bodyLines, MARGIN_X + 12, afterTopic + 4, 'F1', 9, 12.5, palette.muted);
      doc.cursorY = cy + cardH + 6;
    }

    // Closing Real Talk
    const closeLines = wrapText(r.closing, CONTENT_W - 86, 'F1', 9.2);
    const closeH = Math.max(28, closeLines.length * 13 + 16);
    doc.ensureSpace(closeH + 14);
    const clY = doc.cursorY;
    doc.fillRect(MARGIN_X, clY, CONTENT_W, closeH, palette.surface);
    doc.strokeRect(MARGIN_X, clY, CONTENT_W, closeH, palette.border, 0.75);
    doc.fillRect(MARGIN_X, clY, 3, closeH, palette.primarySignal);
    doc.text('REAL TALK', MARGIN_X + 12, clY + 17, 'F4', 7.5, palette.primaryInk);
    doc.drawLines(closeLines, MARGIN_X + 72, clY + 8, 'F1', 9.2, 13, palette.ink);
    doc.cursorY = clY + closeH + 22;
  }

  // 4. Details Section: ATS Criteria (review) OR Keyword Match / AI Mapping (match)
  if (report.mode === 'review') {
    drawSectionHeading(doc, palette, '01 / FORMAT ATS', 'Rincian kriteria ATS');
    for (let i = 0; i < report.checks.length; i++) {
      const item = report.checks[i];
      const rowH = 26;
      doc.ensureSpace(rowH + 2);
      const ry = doc.cursorY;
      doc.fillRect(MARGIN_X, ry, CONTENT_W, rowH, palette.surface);
      doc.strokeRect(MARGIN_X, ry, CONTENT_W, rowH, palette.line, 0.6);
      doc.text(item.label, MARGIN_X + 12, ry + 16, 'F2', 9.5, palette.ink);
      const statusText = item.met ? 'Terpenuhi' : 'Perlu ditinjau';
      const pillW = Math.ceil(measureText(statusText, 'F4', 7.5) + 12);
      doc.drawBadge(
        statusText,
        MARGIN_X + CONTENT_W - 68 - pillW,
        ry + 5,
        item.met ? palette.primarySoft : palette.dangerSoft,
        item.met ? palette.primaryLine : palette.dangerLine,
        item.met ? palette.primaryInk : palette.danger,
        'F4',
        7.5,
        6,
        16
      );
      doc.textRight(
        `${item.met ? item.weight : 0} / ${item.weight}`,
        MARGIN_X + CONTENT_W - 12,
        ry + 16,
        'F4',
        8.5,
        item.met ? palette.ink : palette.danger
      );
      doc.cursorY = ry + rowH;
    }
    doc.cursorY += 18;
  } else if (report.keywordMapping) {
    const km = report.keywordMapping;
    drawSectionHeading(doc, palette, '01 / PEMETAAN AI', 'Mapping kata kunci lowongan ke CV');
    doc.ensureSpace(24);
    doc.text('KATA KUNCI TARGET LOWONGAN', MARGIN_X, doc.cursorY + 9, 'F4', 7.5, palette.ink);
    doc.cursorY += 15;
    drawChipWrap(doc, palette, km.jobKeywords, palette.surface, palette.border, palette.ink);

    doc.ensureSpace(24);
    doc.text('KATA KUNCI DI CV KAMU', MARGIN_X, doc.cursorY + 9, 'F4', 7.5, palette.ink);
    doc.cursorY += 15;
    drawChipWrap(doc, palette, km.cvKeywords, palette.primarySoft, palette.primaryLine, palette.primaryInk);

    doc.ensureSpace(24);
    doc.text('DETAIL PEMETAAN', MARGIN_X, doc.cursorY + 9, 'F4', 7.5, palette.ink);
    doc.cursorY += 16;

    for (const item of km.mappings) {
      const cvLine = 'Di CV kamu: ' + (item.cvKeyword || 'Belum terlihat');
      const noteLines = wrapText(item.note, CONTENT_W - 24, 'F1', 8.8);
      const cardH = 12 + 15 + 14 + noteLines.length * 12 + 10;
      doc.ensureSpace(cardH + 6);
      const cy = doc.cursorY;
      doc.fillRect(MARGIN_X, cy, CONTENT_W, cardH, palette.surface);
      doc.strokeRect(MARGIN_X, cy, CONTENT_W, cardH, palette.border, 0.7);
      doc.text(item.jobKeyword, MARGIN_X + 12, cy + 18, 'F2', 9.5, palette.ink);
      const stLabel = item.status === 'matched' ? 'Cocok' : item.status === 'partial' ? 'Sebagian' : 'Belum ada';
      const stBg = item.status === 'matched' ? palette.primarySoft : item.status === 'partial' ? palette.warnSoft : palette.dangerSoft;
      const stBr = item.status === 'matched' ? palette.primaryLine : item.status === 'partial' ? palette.warnLine : palette.dangerLine;
      const stFg = item.status === 'matched' ? palette.primaryInk : item.status === 'partial' ? palette.warn : palette.danger;
      const stW = Math.ceil(measureText(stLabel, 'F4', 7.2) + 12);
      doc.drawBadge(stLabel, MARGIN_X + CONTENT_W - 12 - stW, cy + 7, stBg, stBr, stFg, 'F4', 7.2, 6, 15);
      doc.text(cvLine, MARGIN_X + 12, cy + 33, 'F3', 8, palette.muted);
      doc.drawLines(noteLines, MARGIN_X + 12, cy + 39, 'F1', 8.8, 12, palette.muted);
      doc.cursorY = cy + cardH + 6;
    }
    doc.cursorY += 12;
  } else {
    drawSectionHeading(doc, palette, '01 / KATA KUNCI', 'Kata kunci lowongan');
    doc.ensureSpace(24);
    doc.text('DITEMUKAN', MARGIN_X, doc.cursorY + 9, 'F4', 7.5, palette.primaryInk);
    doc.cursorY += 15;
    drawChipWrap(doc, palette, report.matched, palette.primarySoft, palette.primaryLine, palette.primaryInk);

    doc.ensureSpace(24);
    doc.text('BELUM DITEMUKAN', MARGIN_X, doc.cursorY + 9, 'F4', 7.5, palette.danger);
    doc.cursorY += 15;
    drawChipWrap(doc, palette, report.missing, palette.dangerSoft, palette.dangerLine, palette.danger);
    doc.cursorY += 10;
  }

  // 5. Saran Perbaikan
  drawSectionHeading(doc, palette, '02 / REKOMENDASI', 'Saran perbaikan');
  if (!report.improvements.length) {
    doc.ensureSpace(34);
    const ey = doc.cursorY;
    doc.fillRect(MARGIN_X, ey, CONTENT_W, 30, palette.primarySoft);
    doc.strokeRect(MARGIN_X, ey, CONTENT_W, 30, palette.primaryLine, 0.7);
    doc.text('Semua kriteria format ATS dasar sudah terpenuhi di CV kamu.', MARGIN_X + 12, ey + 18.5, 'F1', 9.5, palette.primaryInk);
    doc.cursorY = ey + 42;
  } else {
    for (let i = 0; i < report.improvements.length; i++) {
      const item = report.improvements[i];
      const idx = String(i + 1).padStart(2, '0');
      const innerW = CONTENT_W - 24;
      const titleLines = wrapText(item.label, innerW - 28, 'F2', 9.8);
      const quoteLines = item.quote ? wrapText('"' + item.quote + '"', innerW - 16, 'F1', 8.8) : [];
      const replLines = item.replacement ? wrapText('Diganti menjadi: ' + item.replacement, innerW - 14, 'F1', 8.9) : [];
      const reasonLines = item.reason ? wrapText('Alasan: ' + item.reason, innerW, 'F1', 8.9) : [];
      const adviceLines = item.advice ? wrapText(item.advice, innerW, 'F1', 9) : [];

      let cardH = 11 + titleLines.length * 13.5 + 8;
      if (quoteLines.length) cardH += quoteLines.length * 12.2 + 14;
      if (replLines.length) cardH += replLines.length * 12.5 + 16;
      if (reasonLines.length) cardH += reasonLines.length * 12.5 + 6;
      if (adviceLines.length) cardH += adviceLines.length * 12.5 + 6;

      doc.ensureSpace(cardH + 8);
      const cy = doc.cursorY;
      doc.fillRect(MARGIN_X, cy, CONTENT_W, cardH, palette.surface);
      doc.strokeRect(MARGIN_X, cy, CONTENT_W, cardH, palette.border, 0.75);
      doc.drawBadge(idx, MARGIN_X + 12, cy + 9, palette.primarySoft, palette.primaryLine, palette.primaryInk, 'F4', 7.5, 5, 14);
      let cur = doc.drawLines(titleLines, MARGIN_X + 38, cy + 10.5, 'F2', 9.8, 13.5, palette.ink);

      if (quoteLines.length) {
        cur += 5;
        const qH = quoteLines.length * 12.2 + 8;
        doc.fillRect(MARGIN_X + 12, cur, innerW, qH, palette.markBg);
        doc.fillRect(MARGIN_X + 12, cur, 3, qH, palette.markLine);
        doc.drawLines(quoteLines, MARGIN_X + 20, cur + 4, 'F1', 8.8, 12.2, palette.ink);
        cur += qH + 2;
      }
      if (replLines.length) {
        cur += 5;
        const rH = replLines.length * 12.5 + 10;
        doc.fillRect(MARGIN_X + 12, cur, innerW, rH, palette.primarySoft);
        doc.strokeRect(MARGIN_X + 12, cur, innerW, rH, palette.primaryLine, 0.6);
        doc.drawLines(replLines, MARGIN_X + 19, cur + 5, 'F1', 8.9, 12.5, palette.ink);
        cur += rH + 2;
      }
      if (reasonLines.length) {
        cur += 5;
        cur = doc.drawLines(reasonLines, MARGIN_X + 12, cur, 'F1', 8.9, 12.5, palette.muted);
      }
      if (adviceLines.length) {
        cur += 5;
        doc.drawLines(adviceLines, MARGIN_X + 12, cur, 'F1', 9, 12.5, palette.muted);
      }

      doc.cursorY = cy + cardH + 8;
    }
  }

  return doc.finalize();
}

export function buildReportPdfFilename(mode: Report['mode'], sourceFileName?: string | null): string {
  const base = sourceFileName
    ? sourceFileName
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 32)
    : '';
  const stamp = new Date().toISOString().slice(0, 10);
  const modeSlug = mode === 'match' ? 'cocokkan' : 'review';
  return `periksa-cv-${modeSlug}${base ? '-' + base : ''}-${stamp}.pdf`;
}

export function downloadReportPdf(options: PdfExportOptions): string {
  const bytes = buildReportPdfBytes(options);
  const filename = buildReportPdfFilename(options.report.mode, options.fileName);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return filename;
}
