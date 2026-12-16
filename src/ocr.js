import { execFile } from 'node:child_process';
import { normalizeText, textQuality } from './text-quality.js';

const queue = [];
let busy = false;

function run(command, args, input, signal, maxBuffer = 2_000_000) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const child = execFile(command, args, {
      encoding: 'buffer', maxBuffer, killSignal: 'SIGKILL',
      env: {
        PATH: process.env.PATH, TESSDATA_PREFIX: process.env.TESSDATA_PREFIX,
        LC_ALL: 'C', OMP_THREAD_LIMIT: '1'
      }
    }, (error, stdout) => {
      signal.removeEventListener('abort', stop);
      if (signal.aborted) reject(signal.reason);
      else if (error) reject(error);
      else resolve(stdout);
    });
    function stop() { child.kill('SIGKILL'); }
    signal.addEventListener('abort', stop, { once: true });
    // A missing or failing binary may close its input before the write finishes.
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}

// When PDF.js cannot open a document, verify the same page limit before recovery.
export async function popplerPageCount(buffer, signal) {
  const info = await run('pdfinfo', ['-'], buffer, AbortSignal.any([signal, AbortSignal.timeout(5000)]));
  const output = info.toString();
  const count = Number(/^Pages:\s+(\d+)$/m.exec(output)?.[1]);
  return count > 0 && count <= 30 && /^Encrypted:\s+no$/m.test(output) ? count : 0;
}

export async function popplerText(buffer, signal) {
  const output = await run('pdftotext', ['-layout', '-enc', 'UTF-8', '-', '-'], buffer,
    AbortSignal.any([signal, AbortSignal.timeout(8000)]));
  return output.toString().split('\f').map(normalizeText);
}

function parseTsv(output) {
  const lines = [];
  let confidence = 0;
  let words = 0;
  for (const row of output.toString().split('\n')) {
    const fields = row.split('\t');
    if (fields[0] === '4') lines.push([]);
    if (fields[0] !== '5' || !fields[11]?.trim() || !lines.length) continue;
    lines.at(-1).push(fields[11]);
    confidence += Number(fields[10]);
    words++;
  }
  return { text: normalizeText(lines.map(line => line.join(' ')).join('\n')), confidence: words ? Math.round(confidence / words) : 0 };
}

function next() {
  if (busy || !queue.length) return;
  busy = true;
  const job = queue.shift();
  job.signal.removeEventListener('abort', job.cancel);
  job.execute().then(job.resolve, job.reject).finally(() => {
    busy = false;
    next();
  });
}

export function enqueueOcr(execute, signal) {
  signal.throwIfAborted();
  if (queue.length >= 5) throw new Error('Queue full', { cause: 'busy' });
  const waiting = AbortSignal.any([signal, AbortSignal.timeout(45_000)]);
  return new Promise((resolve, reject) => {
    const job = { execute, resolve, reject, signal: waiting, cancel() {
      queue.splice(queue.indexOf(job), 1);
      reject(signal.aborted ? signal.reason : new Error('Queue timed out', { cause: 'busy' }));
    } };
    queue.push(job);
    waiting.addEventListener('abort', job.cancel, { once: true });
    next();
  });
}

export function recognizePages(buffer, pages, signal) {
  return enqueueOcr(async () => {
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(45_000)]);
    const results = [];
    for (const number of pages) {
      const image = await run('pdftoppm', ['-f', String(number), '-singlefile', '-scale-to', '3000', '-gray', '-'],
        buffer, deadline, 10_000_000);
      const output = await run('tesseract', ['stdin', 'stdout', '-l', 'ind+eng', '--dpi', '260', 'tsv'], image, deadline);
      const result = parseTsv(output);
      if (result.confidence < 45 || textQuality(result.text).damaged) result.text = '';
      results.push(result);
    }
    return results;
  }, signal);
}
