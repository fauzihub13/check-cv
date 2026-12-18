import { randomUUID } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { closeSession, createSession, getSession } from './cv-session.js';
import { reactWithProviders } from './providers.js';
import { recordAnalysisLog } from './logs.js';
import { readCV } from './documents.js';

export function mountHrReaction(app, { db, key, parseJSON, upload }) {
  app.delete('/api/hr-session', parseJSON, (req, res) => {
    closeSession(req.body?.token);
    res.status(204).end();
  });

  const throttle = rateLimit({
    limit: 20, windowMs: 10 * 60_000, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Terlalu banyak permintaan reaksi HR. Coba lagi beberapa saat.' },
  });

  app.post('/api/hr-reaction', (req, res, next) => {
    const start = Date.now();
    res.once('close', () => {
      const aborted = !res.writableFinished;
      const result = res.locals.hr;
      const codes = Object.entries(result?.issues ?? {}).map(([role, code]) => {
        const detail = result.factIssues[role];
        return role + '=' + code + (detail ? '.' + detail.field + '.' + detail.kind : '');
      });
      const status = aborted ? 'aborted' : result?.status ?? 'unavailable';
      // Never pass uploaded file metadata, prompts, raw errors or provider answers to logs.
      void recordAnalysisLog(db, {
        mode: 'hr_reaction', durationMs: Date.now() - start,
        status: ['complete', 'partial'].includes(status) ? 'ok' : 'error',
        httpStatus: aborted ? 499 : res.statusCode, aiRequested: Boolean(res.locals.consent),
        aiStatus: status === 'complete' ? 'success' : status,
        improvementsCount: result?.reactions.length ?? 0,
        errorMessage: aborted ? 'aborted' : result?.reason
          ? [result.reason, ...codes].join(' | ')
          : res.statusCode >= 400 ? 'http_' + res.statusCode : null,
      });
    });
    next();
  }, throttle, upload.single('cv'), async (req, res) => {
    const { token, mode, job = '', consent } = req.body ?? {};
    if (consent !== 'true') return res.status(403).json({ error: 'Izinkan pemrosesan AI untuk melihat reaksi HR.' });
    res.locals.consent = true;
    if (!['review', 'match'].includes(mode) || typeof job !== 'string' || job.length > 3000 ||
        (token !== undefined && (typeof token !== 'string' || req.file || job)) || (!token && !req.file)) {
      return res.status(400).json({ error: 'Pilih satu sesi CV dan mode yang valid.' });
    }
    const controller = new AbortController();
    const { signal } = controller;
    let session = getSession(token);
    res.on('close', () => {
      controller.abort();
      if (!token && !res.headersSent) closeSession(session?.info.token);
    });
    if (!session) {
      if (token) return res.status(410).json({ error: 'Sesi CV berakhir. Pilih ulang file CV.' });
      const text = await readCV(req.file, {}, signal);
      if (signal.aborted) return;
      session = createSession(text, mode === 'match' ? job.trim() : '');
    }
    if (!session.info.eligible) {
      closeSession(session.info.token);
      return res.status(422).json({ error: 'Tambahkan isi CV yang terbaca, misalnya proyek, pengalaman atau pendidikan.' });
    }
    if (mode === 'match' && !session.info.canMatch) {
      if (!token) closeSession(session.info.token);
      return res.status(422).json({ error: 'Lengkapi tugas atau kualifikasi lowongan, atau pilih mode umum.' });
    }
    if (session.active) return res.status(409).json({ error: 'Reaksi HR sedang diproses. Tunggu sebentar.' });
    session.active = controller;
    try {
      const input = session.inputs[mode];
      const cached = session.results.get(mode);
      const requestId = randomUUID();
      const stream = req.accepts(['json', 'application/x-ndjson']) === 'application/x-ndjson';
      let sentText = false;
      function publish(result, done = false) {
        if (signal.aborted || res.destroyed) return;
        session.results.set(mode, result);
        res.locals.hr = result;
        if (!stream && !done) return;
        const cvIds = new Set(result.reactions.flatMap(card => card.cv_refs));
        const jobIds = new Set(result.reactions.flatMap(card => card.job_refs));
        const data = {
          ...result, requestId, token: session.info.token, mode,
          ...(!sentText && { cvText: cvIds.size ? session.cv : '' }),
          cvSources: input.cv.filter(part => cvIds.has(part.id)).map(({ id, start, text, heading }) => ({ id, start, text, heading })),
          jobSources: input.job.filter(part => jobIds.has(part.id)),
        };
        if (!stream) return res.json(data);
        if (!res.headersSent) res.set({ 'Content-Type': 'application/x-ndjson; charset=utf-8', 'X-Accel-Buffering': 'no' });
        sentText = true;
        res.write(JSON.stringify({ ...data, done }) + '\n');
        if (done) res.end();
      }
      const result = await reactWithProviders(db, key, {
        ...input, previous: cached?.reactions ?? [], priorIssues: cached?.issues, priorFactIssues: cached?.factIssues, mode,
      }, signal, publish);
      if (signal.aborted) {
        if (res.headersSent) res.end();
        else if (!res.destroyed) res.status(410).json({ error: 'Sesi CV sudah ditutup.' });
        return;
      }
      publish(result, true);
    } catch (error) {
      controller.abort();
      if (res.headersSent) res.end();
      else throw error;
    } finally {
      session.active = null;
    }
  });
}
