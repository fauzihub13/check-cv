import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { PixelChatIcon, PixelDocIcon, PixelDownloadIcon, PixelFileIcon, PixelFlameIcon, PixelMatchIcon, PixelShieldIcon } from '../_components/PixelIcons';
import HrReaction, { Requirements, type HrHighlight } from './HrReaction';
import { Keywords, Score } from '../_components/Score';
import { downloadReportPdf } from './pdfReport';
import type { Check, KeywordMapStatus, KeywordMapping, Report, RoastHeat, RoastState } from './types';

function Criteria({ checks }: { checks: Check[] }) {
  return (
    <>
      <h3>Rincian format ATS</h3>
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

const mapStatusMeta: Record<KeywordMapStatus, { label: string; cls: string }> = {
  matched: { label: 'Cocok', cls: 'status-pill met' },
  partial: { label: 'Sebagian', cls: 'status-pill partial' },
  missing: { label: 'Belum ada', cls: 'status-pill unmet' },
};

const heatMeta: Record<RoastHeat, { label: string; cls: string }> = {
  Pedas: { label: 'LEVEL: PEDAS', cls: 'roast-heat heat-pedas' },
  Menohok: { label: 'LEVEL: MENOHOK', cls: 'roast-heat heat-menohok' },
  Bakar: { label: 'LEVEL: BAKAR', cls: 'roast-heat heat-bakar' },
};

function KeywordMappingView({ mapping }: { mapping: KeywordMapping }) {
  return (
    <div className="keyword-mapping">
      <div className="keyword-mapping-head">
        <h3>Mapping kata kunci</h3>
        <span className="source">Dipetakan AI</span>
      </div>
      <p className="cv-hint">
        Perbandingan paralel kata kunci dari lowongan target dan kata kunci yang ditemukan di CV kamu.
      </p>
      <div className="keyword-parallel">
        <div className="keyword-col">
          <Keywords title="Kata kunci target lowongan" words={mapping.jobKeywords} />
        </div>
        <div className="keyword-col">
          <Keywords title="Kata kunci di CV kamu" words={mapping.cvKeywords} />
        </div>
      </div>
      <div className="keyword-group">
        <h4>Pemetaan lowongan ke CV</h4>
        <ul className="keyword-mapping-list">
          {mapping.mappings.map((item) => {
            const status = mapStatusMeta[item.status];
            return (
              <li key={item.jobKeyword} className="keyword-map-row">
                <div className="keyword-map-top">
                  <strong className="keyword-map-job">{item.jobKeyword}</strong>
                  <span className={status.cls}>{status.label}</span>
                </div>
                <p className="keyword-map-cv">
                  <span>Di CV kamu:</span>{' '}
                  {item.cvKeyword ? <strong>{item.cvKeyword}</strong> : <span className="muted-val">Belum terlihat</span>}
                </p>
                <p className="keyword-map-note">{item.note}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function RoastPanel({ roast, onRetry }: { roast: RoastState; onRetry: () => void }) {
  if (roast.status === 'idle') return null;

  return (
    <section className="roast-panel" id="roast-panel" aria-labelledby="roast-title">
      <div className="roast-bar">
        <span className="roast-bar-left">
          <PixelFlameIcon />
          <span>
            {roast.status === 'loading'
              ? 'ROAST // MEMANGGANG CV'
              : roast.status === 'error'
                ? 'ROAST // GAGAL'
                : roast.data.mode === 'match'
                  ? 'ROAST // KECOCOKAN LOWONGAN'
                  : 'ROAST // KRITIK TAJAM CV'}
          </span>
        </span>
        {roast.status === 'ready' && (
          <span className="roast-bar-tags">
            <span className={heatMeta[roast.data.heatLevel].cls}>
              {heatMeta[roast.data.heatLevel].label}
            </span>
            <span className="source">{roast.data.source === 'ai' ? 'AI ROAST' : 'ATURAN ROAST'}</span>
          </span>
        )}
      </div>

      <div className="roast-body">
        {roast.status === 'loading' && (
          <div className="roast-loading" aria-live="polite">
            <h3 id="roast-title">Roasting CV</h3>
            <div className="runtime-progress roast-progress">
              <div className="pixel-loader roast-loader" aria-hidden="true">
                <span /><span /><span /><span /><span /><span /><span /><span />
              </div>
              <span className="runtime-progress-copy">Lagi nyiapin kritik pedas buat CV lo lewat API terpisah...</span>
            </div>
          </div>
        )}

        {roast.status === 'error' && (
          <div className="roast-error-box">
            <h3 id="roast-title">Roasting CV gagal dimuat</h3>
            <p className="error">{roast.message}</p>
            <button type="button" className="secondary roast-retry" id="retry-roast" onClick={onRetry}>
              Coba roasting lagi
            </button>
          </div>
        )}

        {roast.status === 'ready' && (
          <>
            <h3 id="roast-title" className="roast-headline">{roast.data.headline}</h3>
            <p className="roast-summary" id="roast-summary">{roast.data.summary}</p>
            {roast.data.aiFallback && (
              <p className="notice" id="roast-fallback">
                AI roasting lagi gak tersedia. Roasting ini pakai mode aturan dasar.
              </p>
            )}
            <ol className="roast-points" id="roast-points">
              {roast.data.points.map((item, index) => (
                <li key={item.topic + '-' + index}>
                  <div className="rec-head">
                    <span className="roast-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <strong className="rec-title">{item.topic}</strong>
                  </div>
                  <p>{item.roast}</p>
                </li>
              ))}
            </ol>
            <p className="roast-closing" id="roast-closing">
              <span className="roast-closing-tag">REAL TALK</span>
              <span>{roast.data.closing}</span>
            </p>
          </>
        )}
      </div>
    </section>
  );
}

export default function Results({
  report,
  roast,
  input,
  onRetryRoast,
}: {
  report: Report;
  roast: RoastState;
  input: { file: File; job: string } | null;
  onRetryRoast: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const section = useRef<HTMLElement>(null);
  const [exportState, setExportState] = useState<'idle' | 'done' | 'error'>('idle');
  const [selectedTab, setSelectedTab] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<HrHighlight | null>(null);
  const mark = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (highlight && selectedTab === 'cv') {
      mark.current?.focus({ preventScroll: true });
      mark.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [highlight, selectedTab]);

  function returnToCard() {
    if (!highlight) return;
    setSelectedTab('hr');
    setHighlight(null);
    requestAnimationFrame(() => {
      highlight.trigger.focus({ preventScroll: true });
      window.scrollTo({ top: highlight.scroll, behavior: 'instant' });
    });
  }
  const source = report.source === 'hybrid'
    ? (report.mode === 'match' && report.keywordMapping
      ? 'Kata kunci AI ' + report.rulesScore + ' · Review AI ' + report.aiScore
      : 'Aturan ' + report.rulesScore + ' · AI ' + report.aiScore)
    : 'Penilaian berbasis aturan';

  useEffect(() => {
    setExportState('idle');
    title.current?.focus({ preventScroll: true });
    section.current?.scrollIntoView({ block: 'start' });
  }, [report]);

  function handleDownloadPdf() {
    try {
      const dark = document.documentElement.dataset.theme === 'dark';
      downloadReportPdf({ report, roast, fileName: input?.file.name, dark });
      setExportState('done');
    } catch {
      setExportState('error');
    }
  }

  const detailsBlock = (
    <div id="details" className="report-card">
      {report.mode === 'review' ? <Criteria checks={report.checks} /> : report.keywordMapping ? (
        <KeywordMappingView mapping={report.keywordMapping} />
      ) : (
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
          {report.improvements.map(({ label, advice, quote, replacement, reason }, index) => (
            <li key={label + '-' + index}>
              <div className="rec-head">
                <span className="rec-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <strong className="rec-title">{label}</strong>
              </div>
              {quote && <blockquote className="correction-quote"><mark>{quote}</mark></blockquote>}
              {replacement && <p className="rec-replacement"><strong>Diganti menjadi:</strong> {replacement}</p>}
              {reason && <p className="rec-reason"><strong>Alasan:</strong> {reason}</p>}
              {advice && <p>{advice}</p>}
            </li>
          ))}
        </ol>
      ) : <p id="no-recommendations" className="empty-advice">Semua kriteria format ATS dasar sudah terpenuhi di CV kamu.</p>}
    </div>
  );

  const tabs: { id: string; label: string; icon: ReactNode; content: ReactNode }[] = [];
  if (highlight) {
    const { cvText, source, requirements } = highlight;
    tabs.push({
      id: 'cv', label: 'Teks CV', icon: <PixelFileIcon />,
      content: (
        <div className="report-card">
          <h3>Kutipan Reaksi HR</h3>
          <Requirements items={requirements} />
          <div className="cv-text hr-source">{cvText.slice(0, source.start)}<mark ref={mark} tabIndex={-1}>{source.text}</mark>{cvText.slice(source.start + source.text.length)}</div>
          <button type="button" className="secondary hr-back" onClick={returnToCard}>← Kembali ke Reaksi HR</button>
        </div>
      ),
    });
  } else if (report.annotatedCv?.length) {
    tabs.push({
      id: 'cv', label: 'Teks CV', icon: <PixelFileIcon />,
      content: (
        <div className="highlighted-cv report-card">
          <h3 id="cv-highlight-title">Naskah CV dengan sorotan</h3>
          <p className="cv-hint">
            Angka pada setiap sorotan sesuai dengan nomor saran di tab Perbaikan.
          </p>
          <div className="cv-text" aria-labelledby="cv-highlight-title">
            {report.annotatedCv.map((segment, index) => segment.correction === undefined ? (
              <span key={index}>{segment.text}</span>
            ) : (
              <mark key={index} className="cv-mark">{segment.text}<sup>{segment.correction + 1}</sup></mark>
            ))}
          </div>
        </div>
      ),
    });
  }
  if (roast.status !== 'idle') {
    tabs.push({
      id: 'roast', label: 'Roasting', icon: <PixelFlameIcon />,
      content: <RoastPanel roast={roast} onRetry={onRetryRoast} />,
    });
  }
  const defaultTab = tabs[0]?.id ?? 'improvements';
  if (report.hrSession && input) {
    tabs.push({
      id: 'hr', label: 'Reaksi HR', icon: <PixelChatIcon />,
      content: <HrReaction session={report.hrSession} mode={report.mode} input={input}
        onSource={view => { setHighlight(view); setSelectedTab('cv'); }}
        onClose={() => {
          setSelectedTab('improvements');
          document.getElementById('result-tab-improvements')?.focus();
        }} />,
    });
  }
  tabs.push(
    { id: 'improvements', label: 'Perbaikan', icon: <PixelDocIcon />, content: improvementsBlock },
    {
      id: 'details',
      label: report.mode === 'review' ? 'Aturan ATS' : 'Kata kunci',
      icon: report.mode === 'review' ? <PixelShieldIcon /> : <PixelMatchIcon />,
      content: detailsBlock,
    },
  );
  const activeTab = selectedTab ?? defaultTab;

  function selectTab(id: string) {
    if (id !== 'cv') setHighlight(null);
    setSelectedTab(id);
  }

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const { id } = tabs[next];
    selectTab(id);
    document.getElementById(`result-tab-${id}`)?.focus();
  }

  return (
    <div className="result-band">
      <div className="shell">
        <section className="panel result frame-ticks" id="result" aria-labelledby="result-title" ref={section}>
          <div className="result-telemetry" aria-hidden="true">
            <span className="runtime-state">
              <span className="px-dot" />
              <span>DIAGNOSTIC // {report.mode === 'match' ? 'JOB MATCH' : 'ATS REVIEW'}</span>
            </span>
            <span className="runtime-tags">
              <span>{report.source === 'hybrid' ? 'HYBRID AI' : 'RULES ENGINE'}</span>
              <span>SKOR {report.score}/100</span>
            </span>
          </div>
          <div className="result-inner">
            <div className="result-head">
              <div className="result-score-col">
                <p className="eyebrow">Hasil pemeriksaan</p>
                <h2 id="result-title" tabIndex={-1} ref={title}>
                  {report.mode === 'match' ? 'Skor kecocokan' : 'Skor kualitas CV'}
                </h2>
                <Score score={report.score} label="Skor analisis" source={source} />
              </div>
              <div className="result-summary-col">
                <div className="summary-box">
                  <span className="summary-label">RINGKASAN EVALUASI</span>
                  <p id="summary">{report.summary}</p>
                  {report.extractionNotice && <p className="notice">{report.extractionNotice}</p>}
                  {report.aiFallback && (
                    <p id="fallback" className="notice">AI sedang tidak tersedia. Hasil ini menggunakan penilaian berbasis aturan.</p>
                  )}
                </div>
                <div className="result-export-row">
                  <button
                    type="button"
                    id="download-pdf"
                    className="secondary download-pdf-btn"
                    onClick={handleDownloadPdf}
                  >
                    <PixelDownloadIcon />
                    <span>{exportState === 'done' ? 'Unduh ulang PDF' : 'Unduh laporan PDF'}</span>
                  </button>
                  <span className="export-note" id="export-note">
                    {exportState === 'error'
                      ? 'Gagal membuat file PDF di browser. Coba lagi.'
                      : exportState === 'done'
                        ? 'PDF dibuat langsung di browser (tidak disimpan di server).'
                        : roast.status === 'loading'
                          ? 'Dibuat lokal di browser · tunggu roasting selesai agar ikut masuk PDF.'
                          : 'Dibuat langsung di browser · 0 file disimpan di server.'}
                  </span>
                </div>
              </div>
            </div>

            <div className="result-tabs" role="tablist" aria-label="Detail hasil pemeriksaan">
              {tabs.map(({ id, label, icon }, index) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`result-tab-${id}`}
                  aria-controls={`result-panel-${id}`}
                  aria-selected={activeTab === id}
                  tabIndex={activeTab === id ? 0 : -1}
                  onClick={() => selectTab(id)}
                  onKeyDown={event => handleTabKey(event, index)}
                >
                  {icon}
                  {label}
                </button>
              ))}
            </div>
            {tabs.map(({ id, content }) => (
              <div
                key={id}
                role="tabpanel"
                id={`result-panel-${id}`}
                aria-labelledby={`result-tab-${id}`}
                tabIndex={0}
                hidden={activeTab !== id}
              >
                {content}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
