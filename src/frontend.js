import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';

const output = new URL('../out/', import.meta.url);

// Next embeds hydration data in each exported page. Trust only scripts in that build.
function staticPage(filename) {
  const html = readFileSync(new URL(filename, output), 'utf8');
  const hashes = new Set();
  for (const [, source] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    if (source) hashes.add("'sha256-" + createHash('sha256').update(source).digest('base64') + "'");
  }
  return (_req, res) => {
    const policy = res.get('Content-Security-Policy');
    res.set('Content-Security-Policy', policy + "; script-src 'self' " + [...hashes].join(' '));
    res.set('Cache-Control', 'no-store').type('html').send(html);
  };
}

export async function mountFrontend(app, { dev, hostname, port }) {
  if (dev) {
    const { default: next } = await import('next');
    const frontend = next({ dev, hostname, port });
    await frontend.prepare();
    const handle = frontend.getRequestHandler();
    app.use((req, res) => {
      // The development runtime injects scripts and styles for hot reloading.
      const policy = res.get('Content-Security-Policy');
      res.set('Content-Security-Policy', policy + "; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'");
      return handle(req, res);
    });
    return;
  }

  if (!existsSync(new URL('index.html', output))) {
    throw new Error('Jalankan npm run build sebelum npm start atau gunakan npm run dev.');
  }
  app.get(['/', '/index.html'], staticPage('index.html'));
  app.get(['/admin', '/admin.html'], staticPage('admin.html'));
  app.use(express.static(fileURLToPath(output), { index: false, redirect: false }));
}
