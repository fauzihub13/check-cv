import express from 'express';
import { randomBytes } from 'node:crypto';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { openStore } from './database.js';
import { mountFrontend } from './frontend.js';
import { analyze } from './analysis.js';
import { DocumentError, MAX_FILE, readCV } from './documents.js';
import { extractFileMeta, listAnalysisLogs, recordAnalysisLog } from './logs.js';
import {
  highlightQuotes, mapKeywordsWithProviders, providerConfig, reviewWithProviders, roastWithProviders, saveProvider, testProviderConnection
} from './providers.js';
import { buildRuleRoast } from './roast.js';
import { createSession } from './cv-session.js';
import { mountHrReaction } from './hr-route.js';
import {
  decryptKey, deleteProvider, encryptionKey, findProvider, hasEnabledProvider, login, providerList,
  publicProvider, revokeSession, SESSION_AGE, sessionAdmin
} from './store.js';

const app = express();
const db = await openStore();
const key = encryptionKey();
const production = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 3000);
const hostname = process.env.HOST || '127.0.0.1';
const parseJSON = express.json({ limit: '16kb' });
const upload = multer({ limits: { fileSize: MAX_FILE, files: 1, fields: 5, fieldSize: 12_000, parts: 7 } });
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

// Only retain extracted text for an explicitly requested follow-up, never the file.
const pendingRoasts = new Map();
function reserveRoast(cv, file, stats) {
  if (pendingRoasts.size >= 50) pendingRoasts.delete(pendingRoasts.keys().next().value);
  const token = randomBytes(32).toString('base64url');
  pendingRoasts.set(token, { cv, meta: extractFileMeta(file), stats });
  setTimeout(() => pendingRoasts.delete(token), 60_000).unref();
  return token;
}

async function requestCV(req, res, token) {
  if (token !== undefined) {
    const cached = pendingRoasts.get(token);
    if (!cached) throw new DocumentError('Sesi roasting berakhir. Unggah kembali CV.', 410);
    pendingRoasts.delete(token);
    req.analyzeMeta.file = cached.meta;
    req.analyzeMeta.extraction = { ...cached.stats, reused: true };
    return cached.cv;
  }
  const controller = new AbortController();
  const cancel = () => controller.abort();
  res.once('close', cancel);
  const stats = {};
  req.analyzeMeta.extraction = stats;
  try {
    return await readCV(req.file, stats, controller.signal);
  } catch (error) {
    if (controller.signal.aborted) return null;
    throw error;
  } finally {
    res.off('close', cancel);
  }
}

function logAnalyzeRequest(req, details) {
  if (req.analyzeMeta?.logged) return Promise.resolve();
  if (req.analyzeMeta) req.analyzeMeta.logged = true;
  const startedAt = req.analyzeMeta?.startedAt ?? Date.now();
  const { fileExt, fileSize } = req.analyzeMeta?.file ?? extractFileMeta(req.file);
  const bodyMode = typeof req.body?.mode === 'string' ? req.body.mode : null;
  const bodyAi = req.body?.ai === 'true';
  return recordAnalysisLog(db, {
    mode: bodyMode,
    fileExt,
    fileSize,
    extraction: req.analyzeMeta?.extraction,
    aiRequested: bodyAi,
    durationMs: Date.now() - startedAt,
    ...details
  });
}

const analyzeLimit = rateLimit({
  limit: 20,
  windowMs: 10 * 60_000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: async (req, res) => {
    const message = 'Terlalu banyak percobaan. Coba lagi beberapa saat.';
    await logAnalyzeRequest(req, { status: 'error', httpStatus: 429, errorMessage: message });
    res.status(429).json({ error: message });
  }
});

app.post('/api/analyze', (req, _res, next) => {
  req.analyzeMeta = { startedAt: Date.now(), logged: false };
  next();
}, analyzeLimit, upload.single('cv'), async (req, res) => {
  const { mode, job: rawJob = '', ai = 'false' } = req.body ?? {};
  if (!['review', 'match'].includes(mode) || typeof rawJob !== 'string' || !['true', 'false'].includes(ai)) {
    const message = 'Pilihan analisis tidak valid.';
    await logAnalyzeRequest(req, { status: 'error', httpStatus: 400, errorMessage: message });
    return res.status(400).json({ error: message });
  }
  const job = mode === 'match' ? rawJob.trim() : '';
  const jobChars = mode === 'match' ? job.length : null;
  if (mode === 'match' && (job.length < 30 || job.length > 3000)) {
    const message = 'Masukkan deskripsi lowongan sepanjang 30–3.000 karakter.';
    await logAnalyzeRequest(req, { status: 'error', httpStatus: 400, mode, jobChars, errorMessage: message });
    return res.status(400).json({ error: message });
  }

  const cv = await requestCV(req, res);
  if (res.destroyed) {
    await logAnalyzeRequest(req, {
      status: 'error', httpStatus: 499, mode, jobChars, aiRequested: ai === 'true',
      aiStatus: ai === 'true' ? 'aborted' : 'skipped',
      errorMessage: 'Klien memutus koneksi saat membaca dokumen.'
    });
    return;
  }
  const rules = analyze(cv, mode, job);
  let review = null;
  let keywordMap = null;
  let aiStatus = 'skipped';
  let aiAttempts = [];
  let aiProvider = null;
  let improvements = rules.improvements;
  let annotatedCv;
  if (ai === 'true') {
    const abort = new AbortController();
    res.on('close', () => abort.abort());
    // The overall AI time budget lives in providers.js; this signal only
    // cancels the attempt when the client disconnects.
    if (mode === 'match') {
      const [reviewOutcome, keywordOutcome] = await Promise.all([
        reviewWithProviders(db, key, { cv, mode, job, rules }, abort.signal),
        mapKeywordsWithProviders(db, key, { cv, job }, abort.signal),
      ]);
      review = reviewOutcome.review;
      keywordMap = keywordOutcome.keywordMap;
      aiStatus = reviewOutcome.aiStatus;
      aiAttempts = [...reviewOutcome.attempts, ...keywordOutcome.attempts];
      aiProvider = reviewOutcome.provider ?? keywordOutcome.provider;
    } else {
      const outcome = await reviewWithProviders(db, key, { cv, mode, job, rules }, abort.signal);
      review = outcome.review;
      aiStatus = outcome.aiStatus;
      aiAttempts = outcome.attempts;
      aiProvider = outcome.provider;
    }
    if (review) {
      const keptRules = mode === 'match' && keywordMap
        ? rules.improvements.filter(item => item.label === 'Durasi pengalaman')
        : rules.improvements;
      improvements = [...new Map([...review.improvements, ...keptRules].map(item => [item.label, item])).values()];
      annotatedCv = highlightQuotes(cv.slice(0, 16_000), improvements) ?? undefined;
    }
  }
  const baseScore = keywordMap ? keywordMap.score : rules.score;
  if (res.destroyed) {
    await logAnalyzeRequest(req, {
      status: 'error', httpStatus: 499, mode, jobChars, aiRequested: ai === 'true',
      source: 'none', aiStatus: ai === 'true' ? 'aborted' : 'skipped',
      aiProvider: aiProvider?.name ?? null, aiModel: aiProvider?.model ?? null,
      rulesScore: baseScore, aiAttempts,
      errorMessage: 'Klien memutus koneksi sebelum hasil analisis dikirim.'
    });
    return;
  }

  const finalScore = review ? Math.round(baseScore * 0.4 + review.score * 0.6) : baseScore;
  const source = review ? 'hybrid' : 'rules';
  const summary = review
    ? review.summary
    : keywordMap
      ? keywordMap.matched.length + ' dari ' + keywordMap.mappings.length + ' kata kunci lowongan cocok dengan CV kamu.'
      : rules.summary;
  const lastFailure = !review && aiAttempts.length ? aiAttempts[aiAttempts.length - 1]?.error ?? null : null;
  await logAnalyzeRequest(req, {
    status: 'ok',
    httpStatus: 200,
    mode,
    jobChars,
    aiRequested: ai === 'true',
    source,
    aiStatus,
    aiProvider: aiProvider?.name ?? null,
    aiModel: aiProvider?.model ?? null,
    score: finalScore,
    rulesScore: baseScore,
    aiScore: review?.score ?? null,
    improvementsCount: improvements.length,
    errorMessage: lastFailure,
    aiAttempts
  });

  res.json({
    ...rules,
    ...(req.body.hr === 'true' && key && !res.destroyed && { hrSession: createSession(cv, job).info }),
    ...(req.body.roast === 'true' && { roastToken: reserveRoast(cv, req.file, req.analyzeMeta.extraction) }),
    ...(req.analyzeMeta.extraction.method === 'ocr' && {
      extractionNotice: 'Sebagian atau seluruh teks CV dibaca dengan OCR. Beberapa sistem ATS mungkin kesulitan membacanya. Ekspor ulang sebagai PDF dengan teks yang bisa disalin.'
    }),
    mode,
    source,
    aiFallback: ai === 'true' && !review,
    score: finalScore,
    summary,
    improvements,
    ...(annotatedCv && { annotatedCv }),
    ...(keywordMap && {
      matched: keywordMap.matched,
      missing: keywordMap.missing,
      keywordMapping: {
        source: 'ai',
        jobKeywords: keywordMap.jobKeywords,
        cvKeywords: keywordMap.cvKeywords,
        mappings: keywordMap.mappings,
      },
    }),
    ...(review && { rulesScore: baseScore, aiScore: review.score })
  });
});

mountHrReaction(app, { db, key, parseJSON, upload });

const roastLimit = rateLimit({
  limit: 20,
  windowMs: 10 * 60_000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: async (req, res) => {
    const message = 'Terlalu banyak percobaan roasting. Coba lagi beberapa saat.';
    await logAnalyzeRequest(req, { status: 'error', httpStatus: 429, mode: 'roast', errorMessage: message });
    res.status(429).json({ error: message });
  }
});

app.post('/api/roast', (req, _res, next) => {
  req.analyzeMeta = { startedAt: Date.now(), logged: false };
  next();
}, roastLimit, upload.single('cv'), async (req, res) => {
  const { mode, job: rawJob = '' } = req.body ?? {};
  if (!['review', 'match'].includes(mode) || typeof rawJob !== 'string') {
    const message = 'Pilihan mode roasting tidak valid.';
    await logAnalyzeRequest(req, { status: 'error', httpStatus: 400, mode: 'roast', errorMessage: message });
    return res.status(400).json({ error: message });
  }
  const logMode = mode === 'match' ? 'roast_match' : 'roast_review';
  const job = mode === 'match' ? rawJob.trim() : '';
  const jobChars = mode === 'match' ? job.length : null;
  if (mode === 'match' && (job.length < 30 || job.length > 3000)) {
    const message = 'Masukkan deskripsi lowongan sepanjang 30–3.000 karakter.';
    await logAnalyzeRequest(req, { status: 'error', httpStatus: 400, mode: logMode, jobChars, errorMessage: message });
    return res.status(400).json({ error: message });
  }

  const cv = await requestCV(req, res, req.body.token);
  if (res.destroyed) {
    await logAnalyzeRequest(req, {
      status: 'error', httpStatus: 499, mode: logMode, jobChars,
      aiRequested: false, aiStatus: 'aborted',
      errorMessage: 'Klien memutus koneksi saat membaca dokumen untuk roasting.'
    });
    return;
  }

  const rules = analyze(cv, mode, job);
  const aiConfigured = Boolean(key) && await hasEnabledProvider(db);
  let aiRoast = null;
  let aiStatus = 'skipped';
  let aiAttempts = [];
  let aiProvider = null;

  if (aiConfigured) {
    const abort = new AbortController();
    res.on('close', () => abort.abort());
    const outcome = await roastWithProviders(db, key, { cv, mode, job, rules }, abort.signal);
    aiRoast = outcome.roast;
    aiStatus = outcome.aiStatus;
    aiAttempts = outcome.attempts;
    aiProvider = outcome.provider;
  }

  if (res.destroyed) {
    await logAnalyzeRequest(req, {
      status: 'error', httpStatus: 499, mode: logMode, jobChars,
      aiRequested: aiConfigured, source: 'none',
      aiStatus: aiConfigured ? 'aborted' : 'skipped',
      aiProvider: aiProvider?.name ?? null, aiModel: aiProvider?.model ?? null,
      rulesScore: rules.score, aiAttempts,
      errorMessage: 'Klien memutus koneksi sebelum hasil roasting dikirim.'
    });
    return;
  }

  const fallbackRoast = buildRuleRoast(rules, mode);
  const result = aiRoast
    ? { mode, source: 'ai', aiFallback: false, ...aiRoast }
    : { ...fallbackRoast, aiFallback: aiConfigured };
  const lastFailure = aiConfigured && !aiRoast && aiAttempts.length
    ? aiAttempts[aiAttempts.length - 1]?.error ?? null
    : null;

  await logAnalyzeRequest(req, {
    status: 'ok',
    httpStatus: 200,
    mode: logMode,
    jobChars,
    aiRequested: aiConfigured,
    source: result.source,
    aiStatus,
    aiProvider: aiProvider?.name ?? null,
    aiModel: aiProvider?.model ?? null,
    score: rules.score,
    rulesScore: rules.score,
    aiScore: null,
    improvementsCount: result.points.length,
    errorMessage: lastFailure,
    aiAttempts
  });

  res.json(result);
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

app.get('/api/admin/logs', requireAdmin, async (req, res) => {
  const limitParam = typeof req.query.limit === 'string' ? Number(req.query.limit) : 50;
  const filter = typeof req.query.filter === 'string' ? req.query.filter : 'all';
  res.json(await listAnalysisLogs(db, { limit: limitParam, filter }));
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

const providerTestLimit = limit(30, 5 * 60_000);

app.post('/api/admin/providers/test', requireAdmin, providerTestLimit, parseJSON, async (req, res) => {
  const existingId = req.body?.id === undefined ? undefined : providerId(String(req.body.id));
  if (req.body?.id !== undefined && existingId === null) {
    return res.status(404).json({ error: 'Model tidak ditemukan.' });
  }
  const config = providerConfig({
    name: req.body?.name || 'Uji koneksi',
    priority: Number(req.body?.priority || 1),
    enabled: true,
    ...req.body,
  }, existingId !== undefined);
  if (!config) {
    return res.status(400).json({ error: 'Periksa protokol, URL HTTPS, ID model, dan kunci API.' });
  }
  let apiKey = config.apiKey;
  if (!apiKey && existingId !== undefined) {
    if (!key) return res.status(503).json({ error: 'Konfigurasikan PROVIDER_ENCRYPTION_KEY terlebih dahulu.' });
    const stored = await findProvider(db, existingId);
    if (!stored) return res.status(404).json({ error: 'Model tidak ditemukan.' });
    try {
      apiKey = decryptKey(stored.key_cipher, key);
    } catch {
      return res.status(500).json({ error: 'Gagal mendekripsi kunci API tersimpan.' });
    }
  }
  if (!apiKey) {
    return res.status(400).json({ error: 'Masukkan kunci API untuk menguji konfigurasi.' });
  }
  const result = await testProviderConnection({
    protocol: config.protocol,
    baseUrl: config.baseUrl,
    model: config.model,
    apiKey,
  });
  res.json(result);
});

app.post('/api/admin/providers/:id/test', requireAdmin, providerTestLimit, async (req, res) => {
  if (!key) return res.status(503).json({ error: 'Konfigurasikan PROVIDER_ENCRYPTION_KEY terlebih dahulu.' });
  const id = providerId(req.params.id);
  if (id === null) return res.status(404).json({ error: 'Model tidak ditemukan.' });
  const stored = await findProvider(db, id);
  if (!stored) return res.status(404).json({ error: 'Model tidak ditemukan.' });
  let apiKey;
  try {
    apiKey = decryptKey(stored.key_cipher, key);
  } catch {
    return res.status(500).json({ error: 'Gagal mendekripsi kunci API tersimpan.' });
  }
  const result = await testProviderConnection({
    protocol: stored.protocol,
    baseUrl: stored.base_url,
    model: stored.model,
    apiKey,
  });
  res.json(result);
});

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
app.use(async (error, req, res, _next) => {
  if (res.headersSent || res.destroyed) return;
  const isAnalyze = Boolean(req.analyzeMeta);
  if (error instanceof DocumentError) {
    if (isAnalyze) await logAnalyzeRequest(req, { status: 'error', httpStatus: error.status, errorMessage: error.message });
    return res.status(error.status).json({ error: error.message });
  }
  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file maksimal 5 MB.' : 'Unggah satu CV dengan data formulir yang valid.';
    if (isAnalyze) await logAnalyzeRequest(req, { status: 'error', httpStatus: 400, errorMessage: message });
    return res.status(400).json({ error: message });
  }
  if (error.status === 400 || error.status === 413) {
    const message = 'Data permintaan tidak valid atau terlalu besar.';
    if (isAnalyze) await logAnalyzeRequest(req, { status: 'error', httpStatus: error.status, errorMessage: message });
    return res.status(error.status).json({ error: message });
  }
  console.error(error.name);
  if (isAnalyze) await logAnalyzeRequest(req, { status: 'error', httpStatus: 500, errorMessage: error.name || 'InternalError' });
  res.status(500).json({ error: 'Analisis tidak dapat diproses. Coba lagi beberapa saat.' });
});

app.listen(port, hostname);
