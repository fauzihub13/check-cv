import { extname } from 'node:path';

const MAX_LOGS = 1000;

export function extractFileMeta(file) {
  if (!file) return { fileExt: null, fileSize: null };
  const rawExt = typeof file.originalname === 'string' ? extname(file.originalname).toLowerCase().replace(/^\./, '') : '';
  const fileExt = /^[a-z0-9]{1,10}$/.test(rawExt) ? rawExt : (rawExt ? 'other' : null);
  const fileSize = Number.isFinite(file.size) && file.size >= 0 ? Math.min(Math.trunc(file.size), 0xffffffff) : null;
  return { fileExt, fileSize };
}

export function sanitizeText(value, limit = 300) {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.length > limit ? cleaned.slice(0, limit - 1) + '…' : cleaned;
}

function clampInt(value, min, max) {
  if (!Number.isFinite(value)) return null;
  return Math.max(min, Math.min(max, Math.trunc(value)));
}

function parseJson(value) {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function logDetails(row) {
  const details = parseJson(row.ai_attempts);
  const attempts = Array.isArray(details) ? details : details?.attempts;
  return {
    aiAttempts: Array.isArray(attempts) ? attempts : [],
    extraction: parseJson(row.extraction) ?? details?.extraction ?? null,
  };
}

export async function recordAnalysisLog(db, entry) {
  const createdAt = Date.now();
  const mode = typeof entry.mode === 'string' && entry.mode.trim()
    ? entry.mode.trim().slice(0, 16)
    : null;
  const attempts = Array.isArray(entry.aiAttempts) && entry.aiAttempts.length ? entry.aiAttempts : null;
  const record = {
    createdAt,
    status: entry.status === 'ok' ? 'ok' : 'error',
    httpStatus: clampInt(entry.httpStatus, 100, 599) ?? 500,
    mode,
    fileExt: entry.fileExt ?? null,
    fileSize: clampInt(entry.fileSize, 0, 0xffffffff),
    extraction: entry.extraction?.method ? entry.extraction : null,
    jobChars: clampInt(entry.jobChars, 0, 65535),
    aiRequested: Boolean(entry.aiRequested),
    source: entry.source ?? 'none',
    aiStatus: entry.aiStatus ?? 'skipped',
    aiProvider: sanitizeText(entry.aiProvider, 80),
    aiModel: sanitizeText(entry.aiModel, 160),
    score: clampInt(entry.score, 0, 100),
    rulesScore: clampInt(entry.rulesScore, 0, 100),
    aiScore: clampInt(entry.aiScore, 0, 100),
    improvementsCount: clampInt(entry.improvementsCount, 0, 255),
    durationMs: clampInt(entry.durationMs, 0, 0xffffffff) ?? 0,
    errorMessage: sanitizeText(entry.errorMessage, 300),
    aiAttempts: attempts,
  };

  if (process.env.NODE_ENV !== 'test') {
    console.info(JSON.stringify({ event: 'cv_analyze', ...record }));
  }

  try {
    // Older tables share one JSON column for both sets of diagnostics.
    const separate = db.hasExtractionColumn;
    const details = !separate && record.extraction
      ? { attempts: record.aiAttempts, extraction: record.extraction }
      : record.aiAttempts;
    await db.execute(
      `INSERT INTO analysis_logs (
        created_at, status, http_status, mode, file_ext, file_size, job_chars,
        ai_requested, source, ai_status, ai_provider, ai_model,
        score, rules_score, ai_score, improvements_count, duration_ms, error_message, ai_attempts${separate ? ', extraction' : ''}
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${separate ? ', ?' : ''})`,
      [
        record.createdAt,
        record.status,
        record.httpStatus,
        record.mode,
        record.fileExt,
        record.fileSize,
        record.jobChars,
        Number(record.aiRequested),
        record.source,
        record.aiStatus,
        record.aiProvider,
        record.aiModel,
        record.score,
        record.rulesScore,
        record.aiScore,
        record.improvementsCount,
        record.durationMs,
        record.errorMessage,
        details ? JSON.stringify(details) : null,
        ...(separate ? [record.extraction ? JSON.stringify(record.extraction) : null] : []),
      ]
    );
    await db.query(
      `DELETE FROM analysis_logs
       WHERE id <= (
         SELECT cutoff FROM (
           SELECT id AS cutoff FROM analysis_logs ORDER BY id DESC LIMIT 1 OFFSET ${MAX_LOGS}
         ) AS keep_window
       )`
    );
  } catch (error) {
    console.error('Gagal menyimpan log analisis.', error.code || error.message);
  }
}

const filterClauses = {
  all: '',
  ai_error: "WHERE ai_requested = 1 AND ai_status IN ('fallback', 'unavailable', 'aborted')",
  ai_success: "WHERE ai_requested = 1 AND ai_status = 'success'",
  error: "WHERE status = 'error'",
};

export async function listAnalysisLogs(db, { limit = 50, filter = 'all' } = {}) {
  const safeLimit = clampInt(Number(limit), 1, 100) ?? 50;
  const where = filterClauses[filter] ?? '';

  const [[summaryRow]] = await db.query(
    `SELECT
      COUNT(*) AS total,
      COALESCE(SUM(status = 'ok'), 0) AS ok,
      COALESCE(SUM(status = 'error'), 0) AS error,
      COALESCE(SUM(ai_requested = 1), 0) AS ai_requested,
      COALESCE(SUM(ai_requested = 1 AND ai_status = 'success'), 0) AS ai_success,
      COALESCE(SUM(ai_requested = 1 AND ai_status IN ('fallback', 'unavailable', 'aborted')), 0) AS ai_fallback
     FROM analysis_logs`
  );

  const [rows] = await db.query(
    `SELECT
      id, created_at, status, http_status, mode, file_ext, file_size, job_chars,
      ai_requested, source, ai_status, ai_provider, ai_model,
      score, rules_score, ai_score, improvements_count, duration_ms, error_message, ai_attempts${db.hasExtractionColumn ? ', extraction' : ''}
     FROM analysis_logs
     ${where}
     ORDER BY id DESC
     LIMIT ?`,
    [safeLimit]
  );

  return {
    summary: {
      total: Number(summaryRow.total || 0),
      ok: Number(summaryRow.ok || 0),
      error: Number(summaryRow.error || 0),
      aiRequested: Number(summaryRow.ai_requested || 0),
      aiSuccess: Number(summaryRow.ai_success || 0),
      aiFallback: Number(summaryRow.ai_fallback || 0),
    },
    logs: rows.map(row => ({
      id: Number(row.id),
      createdAt: Number(row.created_at),
      status: row.status,
      httpStatus: Number(row.http_status),
      mode: row.mode,
      fileExt: row.file_ext,
      fileSize: row.file_size === null ? null : Number(row.file_size),
      jobChars: row.job_chars === null ? null : Number(row.job_chars),
      aiRequested: Boolean(row.ai_requested),
      source: row.source,
      aiStatus: row.ai_status,
      aiProvider: row.ai_provider,
      aiModel: row.ai_model,
      score: row.score === null ? null : Number(row.score),
      rulesScore: row.rules_score === null ? null : Number(row.rules_score),
      aiScore: row.ai_score === null ? null : Number(row.ai_score),
      improvementsCount: row.improvements_count === null ? null : Number(row.improvements_count),
      durationMs: Number(row.duration_ms),
      errorMessage: row.error_message,
      ...logDetails(row),
    })),
  };
}
