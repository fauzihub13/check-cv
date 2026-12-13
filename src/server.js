import express from 'express';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { openStore } from './database.js';
import { mountFrontend } from './frontend.js';
import { analyze } from './analysis.js';
import { DocumentError, MAX_FILE, readCV } from './documents.js';
import { highlightQuotes, providerConfig, reviewWithProviders, saveProvider } from './providers.js';
import {
  deleteProvider, encryptionKey, hasEnabledProvider, login, providerList,
  publicProvider, revokeSession, SESSION_AGE, sessionAdmin
} from './store.js';

const app = express();
const db = await openStore();
const key = encryptionKey();
const production = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 3000);
const hostname = process.env.HOST || '127.0.0.1';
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

async function requireAdmin(req, res, next) {
  const admin = await sessionAdmin(db, sessionToken(req));
  if (!admin) return res.status(401).json({ error: 'Masuk sebagai admin untuk melanjutkan.' });
  req.admin = admin;
  next();
}

app.get('/api/settings', async (_req, res) => {
  res.json({ aiAvailable: Boolean(key) && await hasEnabledProvider(db) });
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
  let improvements = rules.improvements;
  let annotatedCv;
  if (ai === 'true') {
    const abort = new AbortController();
    res.on('close', () => abort.abort());
    // The overall AI time budget lives in reviewWithProviders; this signal
    // only cancels the attempt when the client disconnects.
    review = await reviewWithProviders(db, key, { cv, mode, job, rules }, abort.signal);
    if (review) {
      improvements = [...new Map([...review.improvements, ...rules.improvements].map(item => [item.label, item])).values()].slice(0, 10);
      annotatedCv = highlightQuotes(cv.slice(0, 16_000), improvements) ?? undefined;
    }
  }
  if (res.destroyed) return;
  res.json({
    ...rules, mode, source: review ? 'hybrid' : 'rules', aiFallback: ai === 'true' && !review,
    improvements,
    ...(annotatedCv && { annotatedCv }),
    ...(review && { rulesScore: rules.score, aiScore: review.score,
      score: Math.round(rules.score * 0.4 + review.score * 0.6),
      summary: review.summary })
  });
});

app.post('/api/admin/login', limit(8, 15 * 60_000), parseJSON, async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || email.length > 254 || typeof password !== 'string' || password.length > 128) {
    return res.status(400).json({ error: 'Isi email dan kata sandi yang valid.' });
  }
  const session = await login(db, email.trim().toLowerCase(), password, sessionToken(req));
  if (!session) return res.status(401).json({ error: 'Email atau kata sandi salah.' });
  res.cookie(cookieName, session.token, { ...cookieOptions, maxAge: SESSION_AGE });
  res.json({ email: session.email });
});

app.get('/api/admin/session', requireAdmin, (req, res) => res.json({ email: req.admin.email }));
app.post('/api/admin/logout', requireAdmin, async (req, res) => {
  await revokeSession(db, sessionToken(req));
  res.clearCookie(cookieName, cookieOptions).status(204).end();
});

app.get('/api/admin/providers', requireAdmin, async (_req, res) => {
  const providers = await providerList(db);
  res.json({ providers: providers.map(publicProvider), keyConfigured: Boolean(key) });
});

function providerId(value) {
  return /^\d{1,12}$/.test(value ?? '') ? Number(value) : null;
}

async function writeProvider(req, res) {
  if (!key) return res.status(503).json({ error: 'Konfigurasikan PROVIDER_ENCRYPTION_KEY terlebih dahulu.' });
  const updating = req.method === 'PUT';
  const id = updating ? providerId(req.params.id) : undefined;
  if (id === null) return res.status(404).json({ error: 'Model tidak ditemukan.' });
  const config = providerConfig(req.body, updating);
  if (!config) return res.status(400).json({ error: 'Periksa nama, model, URL HTTPS, kunci API, dan prioritas.' });
  const saved = await saveProvider(db, config, id, key);
  if (!saved && updating) return res.status(404).json({ error: 'Model tidak ditemukan.' });
  if (!saved) return res.status(409).json({ error: 'Maksimal 10 model dapat disimpan.' });
  res.status(updating ? 200 : 201).json(publicProvider(saved));
}

app.post('/api/admin/providers', requireAdmin, parseJSON, writeProvider);
app.put('/api/admin/providers/:id', requireAdmin, parseJSON, writeProvider);
app.delete('/api/admin/providers/:id', requireAdmin, async (req, res) => {
  const deleted = await deleteProvider(db, providerId(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Model tidak ditemukan.' });
  res.status(204).end();
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));
await mountFrontend(app, { dev: process.argv.includes('--dev'), port, hostname });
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

app.listen(port, hostname);
