'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, errorMessage, request } from '../_lib/api';
import { PixelShieldIcon } from '../_components/PixelIcons';
import ScoringGuide from '../_guide/ScoringGuide';
import AnalysisForm from './AnalysisForm';
import PixelBackground from './PixelBackground';
import Results from './Results';
import type { Report, RoastReport, RoastRequest, RoastState } from './types';

export default function Workspace() {
  const [aiAvailable, setAiAvailable] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [reportFileName, setReportFileName] = useState<string | null>(null);
  const [roast, setRoast] = useState<RoastState>({ status: 'idle' });
  const roastAbort = useRef<AbortController | null>(null);
  const lastRoastPayload = useRef<RoastRequest | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    request<{ aiAvailable: boolean }>('settings', { signal: controller.signal })
      .then(settings => setAiAvailable(settings.aiAvailable))
      .catch(() => {
        if (!controller.signal.aborted) setAiAvailable(false);
      });
    return () => {
      controller.abort();
      roastAbort.current?.abort();
    };
  }, []);

  const clearRoast = useCallback(() => {
    roastAbort.current?.abort();
    roastAbort.current = null;
    lastRoastPayload.current = null;
    setRoast({ status: 'idle' });
  }, []);

  const triggerRoast = useCallback((payload: RoastRequest) => {
    roastAbort.current?.abort();
    const controller = new AbortController();
    roastAbort.current = controller;
    lastRoastPayload.current = { ...payload, token: undefined };
    setRoast({ status: 'loading' });

    const body = new FormData();
    if (payload.token) body.set('token', payload.token);
    else body.set('cv', payload.file);
    body.set('mode', payload.mode);
    if (payload.mode === 'match') body.set('job', payload.job);

    const send = () => request<RoastReport>('roast', { method: 'POST', body, signal: controller.signal });
    send().catch(error => {
      if (!payload.token || !(error instanceof ApiError) || error.status !== 410) throw error;
      body.delete('token');
      body.set('cv', payload.file);
      return send();
    })
      .then(data => {
        if (!controller.signal.aborted) setRoast({ status: 'ready', data });
      })
      .catch(error => {
        if (!controller.signal.aborted) setRoast({ status: 'error', message: errorMessage(error) });
      });
  }, []);

  const retryRoast = useCallback(() => {
    if (lastRoastPayload.current) triggerRoast(lastRoastPayload.current);
  }, [triggerRoast]);

  const handleReport = useCallback((next: Report | null, fileName?: string | null) => {
    setReport(next);
    setReportFileName(next ? (fileName ?? null) : null);
    if (!next) clearRoast();
  }, [clearRoast]);

  return (
    <>
      <section className="workspace-stage" aria-labelledby="title">
        <PixelBackground />
        <div className="shell hero-grid">
          <div className="intro">
            <p className="eyebrow">Cek CV ATS gratis · Skor 1 sampai 100</p>
            <h1 id="title">
              Cek CV sebelum melamar<span className="title-cursor" aria-hidden="true">.</span>
            </h1>
            <p className="lead">
              Dapatkan skor 1 sampai 100 dan saran perbaikan untuk CV Anda, atau cek kecocokannya dengan lowongan yang dituju.
            </p>
            <dl className="hero-specs">
              <div>
                <dt>01 / Format dokumen</dt>
                <dd>PDF, DOC, atau DOCX hingga 5 MB</dd>
              </div>
              <div>
                <dt>02 / Dua mode analisis</dt>
                <dd>Struktur kualitas CV dan kecocokan kata kunci lowongan</dd>
              </div>
              <div>
                <dt>03 / Mesin evaluasi</dt>
                <dd>{aiAvailable ? '7 aturan format ATS + opsi inferensi AI' : '7 aturan format ATS terverifikasi'}</dd>
              </div>
              <div>
                <dt>04 / Penyimpanan</dt>
                <dd>Diproses di memori, tanpa login dan tanpa simpan file</dd>
              </div>
            </dl>
            <p className="privacy">
              <PixelShieldIcon />
              <span>Tanpa login. Aplikasi tidak menyimpan file CV Anda.</span>
            </p>
          </div>
          <AnalysisForm
            aiAvailable={aiAvailable}
            onReport={handleReport}
            onTriggerRoast={triggerRoast}
          />
        </div>
      </section>
      {report && (
        <Results
          report={report}
          roast={roast}
          fileName={reportFileName}
          onRetryRoast={retryRoast}
        />
      )}
      <ScoringGuide aiAvailable={aiAvailable} />
    </>
  );
}
