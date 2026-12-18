import { useRef, useState, type SubmitEvent } from 'react';
import ModePicker from '../_components/ModePicker';
import { PixelDocIcon, PixelMatchIcon } from '../_components/PixelIcons';
import { errorMessage, request } from '../_lib/api';
import FileUpload from './FileUpload';
import type { Mode, Report, RoastRequest } from './types';

type AnalysisFormProps = {
  aiAvailable: boolean;
  onReport: (report: Report | null, file?: File, job?: string) => void;
  onTriggerRoast: (payload: RoastRequest) => void;
};

type FormIssue = { field?: 'cv' | 'job'; message: string };

const modeLabels = {
  review: (
    <>
      <PixelDocIcon />
      Cek kualitas CV
    </>
  ),
  match: (
    <>
      <PixelMatchIcon />
      Cocokkan lowongan
    </>
  ),
};

export default function AnalysisForm({ aiAvailable, onReport, onTriggerRoast }: AnalysisFormProps) {
  const [mode, setMode] = useState<Mode>('review');
  const [file, setFile] = useState<File | null>(null);
  const [job, setJob] = useState('');
  const [aiSelected, setAiSelected] = useState(false);
  const [roastSelected, setRoastSelected] = useState(false);
  const [issue, setIssue] = useState<FormIssue | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const jobInput = useRef<HTMLTextAreaElement>(null);
  const matching = mode === 'match';
  const usingAi = aiAvailable && aiSelected;

  function clearResult() {
    onReport(null);
    setIssue(null);
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    clearResult();
    if (!file) {
      setIssue({ field: 'cv', message: 'Pilih file CV terlebih dahulu.' });
      fileInput.current?.focus();
      return;
    }
    const trimmedJob = job.trim();
    if (matching && trimmedJob.length < 30) {
      setIssue({ field: 'job', message: 'Masukkan minimal 30 karakter untuk deskripsi lowongan.' });
      jobInput.current?.focus();
      return;
    }

    const body = new FormData();
    body.set('cv', file);
    body.set('mode', mode);
    if (matching) body.set('job', trimmedJob);
    if (usingAi) body.set('ai', 'true');
    if (aiAvailable) body.set('hr', 'true');
    if (roastSelected) body.set('roast', 'true');
    setBusy(true);
    try {
      const result = await request<Report>('analyze', { method: 'POST', body });
      onReport(result, file, matching ? trimmedJob : '');
      if (roastSelected) {
        onTriggerRoast({ token: result.roastToken, file, mode, job: matching ? trimmedJob : '' });
      }
    } catch (error) {
      setIssue({ message: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel analyzer frame-ticks" aria-label="Analisis CV">
      <div className="runtime-bar" aria-hidden="true">
        <span className="runtime-state">
          <span className={busy ? 'px-dot busy' : 'px-dot'} />
          <span>{busy ? 'RUNTIME // MEMPROSES' : 'RUNTIME // SIAP'}</span>
        </span>
        <span className="runtime-tags">
          <span>{usingAi ? 'ATS + AI' : 'ATS-RULES'}</span>
          <span>{matching ? 'MATCH' : 'REVIEW'}</span>
          {roastSelected && <span className="tag-roast">ROAST</span>}
        </span>
      </div>
      <form id="review-form" method="post" noValidate onSubmit={submit} aria-busy={busy}>
        <div className="analyzer-head">
          <ModePicker name="mode" labels={modeLabels} value={mode} disabled={busy}
            onChange={value => {
              clearResult();
              setMode(value);
            }} />
        </div>
        <div className="form-body">
          <FileUpload file={file} inputRef={fileInput} invalid={issue?.field === 'cv'} disabled={busy}
            onSelect={(value, message) => {
              clearResult();
              setFile(value);
              if (message) setIssue({ field: 'cv', message });
            }} />
          {matching && (
            <div className="job-field" id="job-field">
              <div className="field-header">
                <label className="field-label" htmlFor="job">Deskripsi lowongan</label>
                <span className="count" id="job-count">{job.length.toLocaleString('id-ID')} / 3.000</span>
              </div>
              <p className="field-help" id="job-help">Tempel tanggung jawab dan kualifikasi dari lowongan.</p>
              <textarea id="job" name="job" ref={jobInput} rows={5} maxLength={3000} value={job} disabled={busy}
                aria-describedby="job-help job-count" aria-invalid={issue?.field === 'job' || undefined}
                onChange={event => {
                  clearResult();
                  setJob(event.target.value);
                }} />
              {aiAvailable && issue?.field === 'job' && (
                <button type="button" className="plain-button" onClick={() => {
                  clearResult();
                  setMode('review');
                }}>Pakai mode umum</button>
              )}
            </div>
          )}
          <div className="form-options">
            {aiAvailable && (
              <label id="ai-field" className="check-label">
                <input id="ai" type="checkbox" checked={aiSelected} disabled={busy}
                  onChange={event => {
                    clearResult();
                    setAiSelected(event.target.checked);
                  }} />
                <span>Gunakan AI <small>Teks CV dan lowongan akan dicek menggunakan AI yang tersedia.</small></span>
              </label>
            )}
            <label id="roast-field" className="check-label check-roast">
              <input id="roast" type="checkbox" checked={roastSelected} disabled={busy}
                onChange={event => {
                  clearResult();
                  setRoastSelected(event.target.checked);
                }} />
              <span>
                Roasting CV
                <small>
                  {aiAvailable
                    ? 'Kritik pedas soal CV dan kecocokan lowongan.'
                    : 'Kritik pedas berdasarkan hasil cek CV dan kecocokan lowongan.'}
                </small>
              </span>
            </label>
          </div>
          {aiAvailable && <p className="cv-hint">Untuk tab Reaksi HR, teks disimpan di memori server selama sesi, maksimal 15 menit tanpa aktivitas. Simulasi memerlukan izin terpisah.</p>}
          {issue && <p id="form-error" role="alert" className="error">{issue.message}</p>}
          {busy && (
            <div className="runtime-progress" aria-hidden="true">
              <div className="pixel-loader">
                <span /><span /><span /><span /><span /><span /><span /><span />
              </div>
              <span className="runtime-progress-copy">
                {usingAi ? 'Ekstraksi teks & inferensi AI berjalan...' : 'Ekstraksi teks & validasi format ATS...'}
              </span>
            </div>
          )}
          <button className="primary submit" type="submit" id="analyze" disabled={busy}>
            {busy ? 'Sedang menganalisis…' : matching ? 'Cocokkan CV' : 'Analisis CV'}
          </button>
        </div>
      </form>
      <span id="busy-message" role="status" className="sr-only">{busy && 'Sedang menganalisis CV.'}</span>
    </section>
  );
}
