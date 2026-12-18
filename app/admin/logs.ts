import { request } from '../_lib/api';

export type LogFilter = 'all' | 'ai_error' | 'ai_success' | 'error';

export type AiAttempt = {
  task?: 'review' | 'keywords' | 'roast';
  provider: string;
  protocol: string;
  model: string;
  status: 'ok' | 'http_error' | 'invalid_response' | 'timeout' | 'aborted' | 'network_error' | 'decrypt_error';
  httpStatus: number | null;
  durationMs: number;
  aiScore?: number;
  improvementsCount?: number;
  mappedKeywordsCount?: number;
  error?: string | null;
};

export type AnalysisLog = {
  id: number;
  createdAt: number;
  status: 'ok' | 'error';
  httpStatus: number;
  mode: string | null;
  fileExt: string | null;
  fileSize: number | null;
  extraction: {
    method: string;
    words: number;
    chars: number;
    ocrPages?: number;
    confidence?: number;
    poppler?: string;
    reused?: boolean;
  } | null;
  jobChars: number | null;
  aiRequested: boolean;
  source: 'rules' | 'hybrid' | 'ai' | 'none';
  aiStatus: 'skipped' | 'success' | 'partial' | 'fallback' | 'unavailable' | 'aborted';
  aiProvider: string | null;
  aiModel: string | null;
  score: number | null;
  rulesScore: number | null;
  aiScore: number | null;
  improvementsCount: number | null;
  durationMs: number;
  errorMessage: string | null;
  aiAttempts: AiAttempt[];
};

export type LogSummary = {
  total: number;
  ok: number;
  error: number;
  aiRequested: number;
  aiSuccess: number;
  aiFallback: number;
};

export type LogResponse = {
  summary: LogSummary;
  logs: AnalysisLog[];
};

export function listLogs(filter: LogFilter = 'all', limit = 50, signal?: AbortSignal) {
  const params = new URLSearchParams({ filter, limit: String(limit) });
  return request<LogResponse>('admin/logs?' + params.toString(), { signal });
}
