import { useRef, useState, type SubmitEvent } from 'react';
import ModePicker from '../_components/ModePicker';
import { errorMessage, request } from '../_lib/api';
import FileUpload from './FileUpload';
import type { Mode, Report } from './types';

type AnalysisFormProps = {
  aiAvailable: boolean;
  onReport: (report: Report | null) => void;
};

type FormIssue = { field?: 'cv' | 'job'; message: string };

const modeLabels = {
  review: (
    <>
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M6 2.75h8l5 5V20a1.25 1.25 0 0 1-1.25 1.25H6A1.25 1.25 0 0 1 4.75 20V4A1.25 1.25 0 0 1 6 2.75ZM14 3v5h5" />
        <path d="m8.5 14.5 2.25 2.25L15.5 12" />
      </svg>
      Cek kualitas CV
    </>
  ),
  match: (
    <>
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <rect x="2.5" y="7" width="19" height="13.5" rx="2" />
        <path d="M8 7V5a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 16 5v2M2.5 11q9.5 5 19 0M12 12v3" />
      </svg>
      Cocokkan lowongan
    </>
  ),
};

export default function AnalysisForm({ aiAvailable, onReport }: AnalysisFormProps) {
  const [mode, setMode] = useState<Mode>('review');
  const [file, setFile] = useState<File | null>(null);
  const [job, setJob] = useState('');
  const [aiSelected, setAiSelected] = useState(false);
  const [issue, setIssue] = useState<FormIssue | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const jobInput = useRef<HTMLTextAreaElement>(null);
  const matching = mode === 'match';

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
    if (matching && job.trim().length < 30) {
      setIssue({ field: 'job', message: 'Masukkan minimal 30 karakter untuk deskripsi lowongan.' });
      jobInput.current?.focus();
      return;
    }

    const body = new FormData();
    body.set('cv', file);
    body.set('mode', mode);
    if (matching) body.set('job', job.trim());
    if (aiAvailable && aiSelected) body.set('ai', 'true');
    setBusy(true);
    try {
      onReport(await request<Report>('analyze', { method: 'POST', body }));
    } catch (error) {
      setIssue({ message: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel analyzer" aria-label="Analisis CV">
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
            </div>
          )}
          {aiAvailable && (
            <label id="ai-field" className="check-label">
              <input id="ai" type="checkbox" checked={aiSelected} disabled={busy}
                onChange={event => {
                  clearResult();
                  setAiSelected(event.target.checked);
                }} />
              <span>Gunakan AI <small>Teks CV dan lowongan akan dikirim ke penyedia AI yang dikonfigurasi.</small></span>
            </label>
          )}
          {issue && <p id="form-error" role="alert" className="error">{issue.message}</p>}
          <button className="primary submit" type="submit" id="analyze" disabled={busy}>
            {busy ? 'Sedang menganalisis…' : matching ? 'Cocokkan CV' : 'Analisis CV'}
          </button>
        </div>
      </form>
      <span id="busy-message" role="status" className="sr-only">{busy && 'Sedang menganalisis CV.'}</span>
    </section>
  );
}
