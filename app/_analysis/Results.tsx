import { useEffect, useRef } from 'react';
import { Keywords, Score } from '../_components/Score';
import type { Check, Report } from './types';

function Criteria({ checks }: { checks: Check[] }) {
  return (
    <>
      <h3>Rincian kualitas</h3>
      <ul className="criteria">
        {checks.map(({ label, weight, met }) => (
          <li key={label}>
            <span className="criteria-label">{label}</span>
            <span className={met ? 'status-pill met' : 'status-pill unmet'}>
              {met ? 'Terpenuhi' : 'Perlu ditinjau'}
            </span>
            <span className="points">{met ? weight : 0} / {weight}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Results({ report }: { report: Report }) {
  const title = useRef<HTMLHeadingElement>(null);
  const section = useRef<HTMLElement>(null);
  const hasAnnotatedCv = Boolean(report.annotatedCv?.length);
  const source = report.source === 'hybrid'
    ? 'Aturan ' + report.rulesScore + ' · AI ' + report.aiScore
    : 'Penilaian berbasis aturan';

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    section.current?.scrollIntoView({ block: 'start' });
  }, [report]);

  const detailsBlock = (
    <div id="details" className="report-card">
      {report.mode === 'review' ? <Criteria checks={report.checks} /> : (
        <>
          <h3>Kata kunci lowongan</h3>
          <Keywords title="Ditemukan" words={report.matched} variant="matched" />
          <Keywords title="Belum ditemukan" words={report.missing} variant="missing" />
        </>
      )}
    </div>
  );

  const improvementsBlock = (
    <div className="improvements report-card">
      <h3>Saran perbaikan</h3>
      {report.improvements.length ? (
        <ol id="recommendations">
          {report.improvements.map(({ label, advice, quote, replacement, reason }) => (
            <li key={label}>
              <strong className="rec-title">{label}</strong>
              {quote && <blockquote className="correction-quote"><mark>{quote}</mark></blockquote>}
              {replacement && <p className="rec-replacement"><strong>Diganti menjadi:</strong> {replacement}</p>}
              {reason && <p className="rec-reason"><strong>Alasan:</strong> {reason}</p>}
              {advice && <p>{advice}</p>}
            </li>
          ))}
        </ol>
      ) : <p id="no-recommendations" className="empty-advice">Semua kriteria dasar yang diperiksa sudah terpenuhi.</p>}
    </div>
  );

  return (
    <div className="result-band">
      <div className="shell">
        <section className="panel result" id="result" aria-labelledby="result-title" ref={section}>
          <div className="result-head">
            <div className="result-score-col">
              <p className="eyebrow">Hasil pemeriksaan</p>
              <h2 id="result-title" tabIndex={-1} ref={title}>
                {report.mode === 'match' ? 'Skor kecocokan' : 'Skor kualitas CV'}
              </h2>
              <Score score={report.score} label="Skor analisis" source={source} />
            </div>
            <div className="summary-box">
              <span className="summary-label">Ringkasan evaluasi</span>
              <p id="summary">{report.summary}</p>
              {report.aiFallback && (
                <p id="fallback" className="notice">AI sedang tidak tersedia. Hasil ini menggunakan penilaian berbasis aturan.</p>
              )}
            </div>
          </div>

          {hasAnnotatedCv ? (
            <>
              <div className="report-columns has-cv">
                <div className="highlighted-cv report-card">
                  <h3 id="cv-highlight-title">Naskah CV dengan sorotan</h3>
                  <p className="cv-hint">
                    Bagian berwarna stabilo adalah potongan CV yang perlu diperbaiki. Angka di sorotan menunjuk
                    nomor koreksi yang sama pada daftar saran perbaikan di samping.
                  </p>
                  <div className="cv-text" aria-labelledby="cv-highlight-title">
                    {report.annotatedCv!.map((segment, index) => segment.correction === undefined ? (
                      <span key={index}>{segment.text}</span>
                    ) : (
                      <mark key={index} className="cv-mark">{segment.text}<sup>{segment.correction + 1}</sup></mark>
                    ))}
                  </div>
                </div>
                {improvementsBlock}
              </div>
              <div className="report-secondary">
                {detailsBlock}
              </div>
            </>
          ) : (
            <div className="report-columns">
              {detailsBlock}
              {improvementsBlock}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
