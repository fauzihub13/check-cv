import express from 'express';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { fileURLToPath } from 'node:url';
import { analyze } from './analysis.js';
import { DocumentError, MAX_FILE, readCV } from './documents.js';
import { providerConfig, reviewWithProviders, saveProvider } from './providers.js';
import {
  createSession, encryptionKey, openStore, passwordMatches, providerList,
  publicProvider, revokeSession, SESSION_AGE, sessionAdmin
} from './store.js';

const app = express();
const db = openStore();
const key = encryptionKey();
const production = process.env.NODE_ENV === 'production';
const webRoot = fileURLToPath(new URL('../public/', import.meta.url));
const parseJSON = express.json({ limit: '16kb' });
const upload = multer({ limits: { fileSize: MAX_FILE, files: 1, fields: 3, fieldSize: 12_000, parts: 5 } });
const cookieOptions = { httpOnly: true, secure: production, sameSite: 'strict', path: '/' };
const cookieName = production ? '__Host-telaah' : 'telaah';
const limit = (max, windowMs) => rateLimit({ limit: max, windowMs, standardHeaders: 'draft-8', legacyHeaders: false,
  skipSuccessfulRequests: max === 8, message: { error: 'Terlalu banyak percobaan. Coba lagi beberapa saat.' } });

app.disable('x-powered-by');
if (process.env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS));
app.use((_req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
  });
  next();
});

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!['GET', 'HEAD'].includes(req.method) && ['cross-site', 'same-site'].includes(req.get('Sec-Fetch-Site'))) {
    return res.status(403).json({ error: 'Permintaan lintas situs ditolak.' });
  }
  next();
});

function sessionToken(req) {
  return req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
}

function requireAdmin(req, res, next) {
  const admin = sessionAdmin(db, sessionToken(req));
  if (!admin) return res.status(401).json({ error: 'Masuk sebagai admin untuk melanjutkan.' });
  req.admin = admin;
  next();
}

app.get('/api/settings', (_req, res) => {
  res.json({ aiAvailable: Boolean(key && providerList(db, true).length) });
});

app.post('/api/analyze', limit(20, 10 * 60_000), upload.single('cv'), async (req, res) => {
  const { mode, job: rawJob = '', ai = 'false' } = req.body ?? {};
  if (!['review', 'match'].includes(mode) || typeof rawJob !== 'string' || !['true', 'false'].includes(ai)) {
    return res.status(400).json({ error: 'Pilihan analisis tidak valid.' });
  }
  const job = mode === 'match' ? rawJob.trim() : '';
  if (mode === 'match' && (job.length < 30 || job.length > 3000)) {
    return res.status(400).json({ error: 'Masukkan deskripsi lowongan sepanjang 30–3.000 karakter.' });
  }

  const cv = await readCV(req.file);
  if (res.destroyed) return;
  const rules = analyze(cv, mode, job);
  let review = null;
  if (ai === 'true') {
    const abort = new AbortController();
    res.on('close', () => abort.abort());
    review = await reviewWithProviders(db, key, { cv, mode, job, rules },
      AbortSignal.any([abort.signal, AbortSignal.timeout(24_000)]));
  }
  if (res.destroyed) return;
  res.json({
    ...rules, mode, source: review ? 'hybrid' : 'rules', aiFallback: ai === 'true' && !review,
    ...(review && { rulesScore: rules.score, aiScore: review.score,
      score: Math.round(rules.score * 0.4 + review.score * 0.6),
      summary: review.summary,
      improvements: [...new Map([...review.improvements, ...rules.improvements].map(item => [item.label, item])).values()].slice(0, 10) })
  });
});

app.post('/api/admin/login', limit(8, 15 * 60_000), parseJSON, (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || email.length > 254 || typeof password !== 'string' || password.length > 128) {
    return res.status(400).json({ error: 'Isi email dan kata sandi yang valid.' });
  }
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email.trim().toLowerCase());
  if (!passwordMatches(password, admin?.password_hash)) return res.status(401).json({ error: 'Email atau kata sandi salah.' });
  revokeSession(db, sessionToken(req));
  res.cookie(cookieName, createSession(db, admin.id), { ...cookieOptions, maxAge: SESSION_AGE });
  res.json({ email: admin.email });
});

app.get('/api/admin/session', requireAdmin, (req, res) => res.json({ email: req.admin.email }));
app.post('/api/admin/logout', requireAdmin, (req, res) => {
  revokeSession(db, sessionToken(req));
  res.clearCookie(cookieName, cookieOptions).status(204).end();
});

app.get('/api/admin/providers', requireAdmin, (_req, res) => {
  res.json({ providers: providerList(db).map(publicProvider), keyConfigured: Boolean(key) });
});

function findProvider(req) {
  if (!/^\d{1,12}$/.test(req.params.id ?? '')) return null;
  return db.prepare('SELECT * FROM providers WHERE id = ?').get(Number(req.params.id));
}

function writeProvider(req, res) {
  const previous = req.method === 'PUT' ? findProvider(req) : null;
  if (req.method === 'PUT' && !previous) return res.status(404).json({ error: 'Model tidak ditemukan.' });
  if (!key) return res.status(503).json({ error: 'Konfigurasikan PROVIDER_ENCRYPTION_KEY terlebih dahulu.' });
  const config = providerConfig(req.body, previous);
  if (!config) return res.status(400).json({ error: 'Periksa nama, model, URL HTTPS, kunci API, dan prioritas.' });
  const count = db.prepare('SELECT count(*) AS count FROM providers').get().count;
  if (!previous && count >= 10) return res.status(409).json({ error: 'Maksimal 10 model dapat disimpan.' });
  const id = saveProvider(db, config, previous, key);
  const saved = db.prepare('SELECT * FROM providers WHERE id = ?').get(id);
  res.status(previous ? 200 : 201).json(publicProvider(saved));
}

app.post('/api/admin/providers', requireAdmin, parseJSON, writeProvider);
app.put('/api/admin/providers/:id', requireAdmin, parseJSON, writeProvider);
app.delete('/api/admin/providers/:id', requireAdmin, (req, res) => {
  const provider = findProvider(req);
  if (!provider) return res.status(404).json({ error: 'Model tidak ditemukan.' });
  db.prepare('DELETE FROM providers WHERE id = ?').run(provider.id);
  res.status(204).end();
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));
app.get('/admin', (_req, res) => res.set('Cache-Control', 'no-store').sendFile(webRoot + 'admin.html'));
app.use(express.static(webRoot, { dotfiles: 'deny' }));
app.use((_req, res) => res.status(404).type('text').send('Halaman tidak ditemukan.'));
app.use((error, _req, res, _next) => {
  if (res.headersSent || res.destroyed) return;
  if (error instanceof DocumentError) return res.status(error.status).json({ error: error.message });
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file maksimal 5 MB.' : 'Unggah satu CV dengan data formulir yang valid.' });
  }
  if (error.status === 400 || error.status === 413) return res.status(error.status).json({ error: 'Data permintaan tidak valid atau terlalu besar.' });
  console.error(error.name);
  res.status(500).json({ error: 'Analisis tidak dapat diproses. Coba lagi beberapa saat.' });
});

app.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1');
