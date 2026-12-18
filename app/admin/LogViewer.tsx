'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../_lib/api';
import { listLogs, type AiAttempt, type AnalysisLog, type LogFilter, type LogSummary } from './logs';

const emptySummary: LogSummary = { total: 0, ok: 0, error: 0, aiRequested: 0, aiSuccess: 0, aiFallback: 0 };

function formatTimestamp(ms: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(ms));
}

function formatDuration(ms: number): string {
  return ms >= 1000 ? (ms / 1000).toFixed(1) + ' dtk' : ms + ' ms';
}

function formatSize(bytes: number | null): string | null {
  if (bytes === null) return null;
  if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

function outcomeBadge(log: AnalysisLog): { text: string; tone: 'ok' | 'warn' | 'err' } {
  if (log.aiStatus === 'partial') return { text: 'Sebagian tersedia', tone: 'warn' };
  if (log.mode === 'hr_reaction' && log.status === 'error') {
    return { text: log.aiStatus === 'aborted' ? 'Dibatalkan' : 'Tidak tersedia', tone: 'err' };
  }
  if (log.status === 'error') return { text: 'Gagal ' + log.httpStatus, tone: 'err' };
  if (log.aiRequested && log.aiStatus !== 'success') return { text: 'Fallback AI', tone: 'warn' };
  if (log.aiRequested && log.aiStatus === 'success') return { text: 'AI berhasil', tone: 'ok' };
  return { text: 'Aturan OK', tone: 'ok' };
}

function attemptLabel(attempt: AiAttempt): { text: string; tone: 'ok' | 'err' } {
  switch (attempt.status) {
    case 'ok':
      return { text: 'Berhasil', tone: 'ok' };
    case 'http_error':
      return { text: 'HTTP ' + (attempt.httpStatus ?? 'error'), tone: 'err' };
    case 'timeout':
      return { text: 'Timeout', tone: 'err' };
    case 'invalid_response':
      return { text: 'JSON tidak valid', tone: 'err' };
    case 'aborted':
      return { text: 'Terputus', tone: 'err' };
    case 'decrypt_error':
      return { text: 'Kunci gagal', tone: 'err' };
    default:
      return { text: 'Gagal jaringan', tone: 'err' };
  }
}

export default function LogViewer() {
  const [filter, setFilter] = useState<LogFilter>('all');
  const [summary, setSummary] = useState<LogSummary>(emptySummary);
  const [logs, setLogs] = useState<AnalysisLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (activeFilter: LogFilter, signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const data = await listLogs(activeFilter, 50, signal);
      if (!signal?.aborted) {
        setSummary(data.summary);
        setLogs(data.logs);
      }
    } catch (failure) {
      if (!signal?.aborted) setError(errorMessage(failure));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(filter, controller.signal);
    return () => controller.abort();
  }, [filter, load]);

  return (
    <section className="panel log-panel frame-ticks" id="analysis-logs" aria-labelledby="logs-title">
      <div className="log-header">
        <div>
          <p className="eyebrow">TELEMETRY // TRACE LOGS</p>
          <h2 id="logs-title">Log pemeriksaan</h2>
          <p className="log-subtitle">
            Memantau setiap permintaan cek CV dan respons penyedia AI. File CV, isi dokumen, dan deskripsi lowongan tidak disimpan.
          </p>
        </div>
        <div className="log-controls">
          <label className="sr-only" htmlFor="log-filter">Filter log</label>
          <select id="log-filter" value={filter} disabled={loading}
            onChange={event => setFilter(event.target.value as LogFilter)}>
            <option value="all">Semua permintaan</option>
            <option value="ai_error">AI gagal / fallback</option>
            <option value="ai_success">AI berhasil</option>
            <option value="error">Permintaan gagal</option>
          </select>
          <button type="button" className="secondary" id="refresh-logs" disabled={loading}
            onClick={() => void load(filter)}>
            {loading ? 'Memuat…' : 'Muat ulang'}
          </button>
        </div>
      </div>

      <dl className="log-stats" aria-label="Ringkasan log">
        <div>
          <dt>Total request</dt>
          <dd>{summary.total}</dd>
        </div>
        <div>
          <dt>Sukses</dt>
          <dd>{summary.ok}</dd>
        </div>
        <div>
          <dt>AI berhasil</dt>
          <dd>{summary.aiSuccess}</dd>
        </div>
        <div>
          <dt>AI fallback</dt>
          <dd className={summary.aiFallback > 0 ? 'stat-warn' : undefined}>{summary.aiFallback}</dd>
        </div>
        <div>
          <dt>Request gagal</dt>
          <dd className={summary.error > 0 ? 'stat-err' : undefined}>{summary.error}</dd>
        </div>
      </dl>

      {error && <p className="error" id="logs-error">{error}</p>}
      {!error && loading && !logs.length && <p className="log-empty">Memuat log pemeriksaan…</p>}
      {!error && !loading && !logs.length && <p className="log-empty" id="logs-empty">Belum ada log pemeriksaan.</p>}

      {logs.length > 0 && (
        <ul className="log-list" id="log-list">
          {logs.map(log => {
            const badge = outcomeBadge(log);
            const size = formatSize(log.fileSize);
            const fileLabel = log.fileExt
              ? log.fileExt.toUpperCase() + (size ? ' · ' + size : '')
              : (size ?? 'Tanpa file');
            const modeLabel = log.mode === 'match'
              ? 'Cocokkan lowongan'
              : log.mode === 'review'
                ? 'Kualitas CV'
                : log.mode === 'roast_match'
                  ? 'Roasting lowongan'
                  : log.mode === 'roast_review' || log.mode === 'roast'
                    ? 'Roasting CV'
                    : (log.mode ?? 'Tidak valid');
            return (
              <li key={log.id} className="log-item">
                <div className="log-row-top">
                  <div className="log-badges">
                    <span className={'log-badge ' + badge.tone}>{badge.text}</span>
                    <span className="log-mode">{log.mode === 'hr_reaction' ? 'Reaksi HR' : modeLabel}</span>
                    <span className="log-meta">{log.mode === 'hr_reaction' ? `${log.improvementsCount} / 3 perspektif` : fileLabel}</span>
                    {log.score !== null && (
                      <span className="log-score">
                        Skor {log.score}
                        {log.source === 'hybrid' && log.rulesScore !== null && log.aiScore !== null
                          ? ` (Aturan ${log.rulesScore} · AI ${log.aiScore})`
                          : ''}
                      </span>
                    )}
                  </div>
                  <div className="log-timing">
                    <span>{formatDuration(log.durationMs)}</span>
                    <time dateTime={new Date(log.createdAt).toISOString()}>{formatTimestamp(log.createdAt)}</time>
                  </div>
                </div>

                {log.extraction && (
                  <p className="log-provider">
                    <strong>{log.extraction.method.toUpperCase()}</strong>
                    {' · '}{log.extraction.words} kata · {log.extraction.chars} karakter
                    {log.extraction.ocrPages && ` · OCR ${log.extraction.ocrPages} halaman`}
                    {log.extraction.confidence != null && ` · Keyakinan terendah ${log.extraction.confidence}%`}
                    {log.extraction.poppler === 'missing' && ' · Poppler belum terpasang'}
                    {log.extraction.reused && ' · Hasil dipakai ulang'}
                  </p>
                )}

                {log.aiProvider && (
                  <p className="log-provider">
                    Penyedia: <strong>{log.aiProvider}</strong> ({log.aiModel})
                  </p>
                )}

                {log.errorMessage && (
                  <p className="log-error-line">{log.errorMessage}</p>
                )}

                {log.aiAttempts.length > 0 && (
                  <details className="attempt-details" open={log.aiStatus !== 'success'}>
                    <summary>Rincian percobaan AI ({log.aiAttempts.length})</summary>
                    <ul className="attempt-list">
                      {log.aiAttempts.map((attempt, idx) => {
                        const status = attemptLabel(attempt);
                        return (
                          <li key={idx}>
                            <span className={'log-badge ' + status.tone}>{status.text}</span>
                            <span className="attempt-target">
                              {attempt.task === 'keywords' ? 'Kata kunci · ' : attempt.task === 'roast' ? 'Roasting · ' : ''}
                              <strong>{attempt.provider}</strong> · {attempt.protocol} · {attempt.model}
                            </span>
                            <span className="attempt-detail">
                              {attempt.status === 'ok'
                                ? (attempt.task === 'keywords'
                                  ? `Skor kata kunci ${attempt.aiScore ?? '-'} · ${attempt.mappedKeywordsCount ?? 0} kata kunci`
                                  : attempt.task === 'roast'
                                    ? `${attempt.improvementsCount ?? 0} poin roasting`
                                    : `Skor AI ${attempt.aiScore ?? '-'} · ${attempt.improvementsCount ?? 0} koreksi`)
                                : (attempt.error ?? 'Gagal')}
                            </span>
                            <span className="attempt-ms">{formatDuration(attempt.durationMs)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
