import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants as zlibConstants, gzipSync } from 'node:zlib';
import express from 'express';

const output = new URL('../out/', import.meta.url);
const outputDir = fileURLToPath(output);

const compressibleTypes = new Map([
  ['.js', 'application/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.svg', 'image/svg+xml; charset=utf-8'],
  ['.xml', 'application/xml; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
]);

function precompress(buffer) {
  const etag = '"' + createHash('sha256').update(buffer).digest('base64url').slice(0, 22) + '"';
  const br = brotliCompressSync(buffer, {
    params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 },
  });
  const gzip = gzipSync(buffer, { level: 6 });
  return { raw: buffer, br, gzip, etag };
}

function sendCompressed(req, res, asset, contentType) {
  res.set('ETag', asset.etag);
  res.vary('Accept-Encoding');
  if (req.headers['if-none-match'] === asset.etag) {
    return res.status(304).end();
  }
  const accept = req.headers['accept-encoding'] ?? '';
  let body = asset.raw;
  if (/\bbr\b/i.test(accept) && asset.br.length < asset.raw.length) {
    res.set('Content-Encoding', 'br');
    body = asset.br;
  } else if (/\bgzip\b/i.test(accept) && asset.gzip.length < asset.raw.length) {
    res.set('Content-Encoding', 'gzip');
    body = asset.gzip;
  }
  res.set('Content-Type', contentType).send(body);
}

// Next embeds hydration data in each exported page. Trust only executable scripts in that build.
function staticPage(filename, { cacheControl, robotsTag } = {}) {
  const html = readFileSync(new URL(filename, output), 'utf8');
  const hashes = new Set();
  for (const [, attrs, source] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) continue;
    if (source) hashes.add("'sha256-" + createHash('sha256').update(source).digest('base64') + "'");
  }
  const scriptSrc = "; script-src 'self' " + [...hashes].join(' ');
  const asset = precompress(Buffer.from(html, 'utf8'));

  return (req, res) => {
    const policy = res.get('Content-Security-Policy');
    res.set('Content-Security-Policy', policy + scriptSrc);
    if (robotsTag) res.set('X-Robots-Tag', robotsTag);
    res.set('Cache-Control', cacheControl);
    sendCompressed(req, res, asset, 'text/html; charset=utf-8');
  };
}

function cacheHeaderFor(urlPath) {
  if (urlPath.startsWith('/_next/static/') || urlPath.startsWith('/fonts/')) {
    return 'public, max-age=31536000, immutable';
  }
  if (urlPath === '/robots.txt' || urlPath === '/sitemap.xml') {
    return 'public, max-age=3600';
  }
  return 'public, max-age=86400';
}

function buildStaticAssetCache(rootDir) {
  const assets = new Map();
  function walk(dir, prefix) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const urlPath = posix.join(prefix, entry.name);
      const fullPath = dir + '/' + entry.name;
      if (entry.isDirectory()) {
        walk(fullPath, urlPath);
        continue;
      }
      const contentType = compressibleTypes.get(extname(entry.name).toLowerCase());
      if (!contentType) continue;
      const buffer = readFileSync(fullPath);
      if (buffer.length < 512) continue;
      assets.set(urlPath, {
        ...precompress(buffer),
        contentType,
        cacheControl: cacheHeaderFor(urlPath),
      });
    }
  }
  walk(rootDir, '/');
  return assets;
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

  app.get('/index.html', (_req, res) => res.redirect(301, '/'));
  app.get('/cara-kerja.html', (_req, res) => res.redirect(301, '/cara-kerja'));
  app.get('/admin.html', (_req, res) => res.redirect(301, '/admin'));
  app.get('/', staticPage('index.html', { cacheControl: 'public, max-age=0, must-revalidate' }));
  app.get('/cara-kerja', staticPage('cara-kerja.html', { cacheControl: 'public, max-age=0, must-revalidate' }));
  app.get('/admin', staticPage('admin.html', {
    cacheControl: 'no-store',
    robotsTag: 'noindex, nofollow',
  }));

  const compressedAssets = buildStaticAssetCache(outputDir);
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const asset = compressedAssets.get(req.path);
    if (!asset) return next();
    res.set('Cache-Control', asset.cacheControl);
    if (req.method === 'HEAD') {
      res.set('ETag', asset.etag).set('Content-Type', asset.contentType).vary('Accept-Encoding');
      return res.status(req.headers['if-none-match'] === asset.etag ? 304 : 200).end();
    }
    return sendCompressed(req, res, asset, asset.contentType);
  });

  app.use(express.static(outputDir, {
    index: false,
    redirect: false,
    setHeaders(res, filePath) {
      const rel = filePath.slice(outputDir.length).replace(/\\/g, '/');
      const urlPath = rel.startsWith('/') ? rel : '/' + rel;
      res.setHeader('Cache-Control', cacheHeaderFor(urlPath));
    },
  }));
}
