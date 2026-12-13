'use client';

import { useEffect, useState } from 'react';
import { request } from '../_lib/api';
import ScoringGuide from '../_guide/ScoringGuide';
import AnalysisForm from './AnalysisForm';
import PixelBackground from './PixelBackground';
import Results from './Results';
import type { Report } from './types';

export default function Workspace() {
  const [aiAvailable, setAiAvailable] = useState(false);
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    request<{ aiAvailable: boolean }>('settings', { signal: controller.signal })
      .then(settings => setAiAvailable(settings.aiAvailable))
      .catch(() => {
        if (!controller.signal.aborted) setAiAvailable(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <div className="workspace-stage">
        <PixelBackground />
        <section className="intro" aria-labelledby="title">
          <h1 id="title">Cek CV sebelum melamar<span>.</span></h1>
          <p className="lead">Dapatkan skor 1–100 dan saran perbaikan untuk CV Anda, atau cek kecocokannya dengan lowongan yang dituju.</p>
        </section>
        <AnalysisForm aiAvailable={aiAvailable} onReport={setReport} />
        <p className="privacy">
          <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
            <path d="M12 2.5 4 6v5c0 5 3 8 8 10.5C17 19 20 16 20 11V6z" />
            <path d="m8.5 12 2.5 2.5 4.5-5" />
          </svg>
          Tanpa login. Aplikasi tidak menyimpan file CV Anda.
        </p>
      </div>
      {report && <Results report={report} />}
      <ScoringGuide aiAvailable={aiAvailable} />
    </>
  );
}
