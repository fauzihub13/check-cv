import { useEffect, useRef, useState } from 'react';
import { ApiError, errorMessage } from '../_lib/api';
import type { HrJobSource, HrResult, HrRole, HrSession, HrSource, Mode } from './types';

const roleLabels: Record<HrRole, string> = {
  hr_recruiter: 'HR Recruiter',
  hiring_manager: 'Hiring Manager',
  domain_interviewer: 'Penilai bidang',
};
const subjects: Record<HrRole, string> = {
  hr_recruiter: 'Kejelasan profil dan pengalaman',
  hiring_manager: 'Kontribusi dan dampak pekerjaan',
  domain_interviewer: 'Metode, keputusan, dan kualitas hasil',
};
const kindLabels = { required: 'Syarat wajib', optional: 'Nilai tambah', unspecified: 'Lowongan' };
const roles = Object.keys(roleLabels) as HrRole[];

export type HrHighlight = {
  cvText: string;
  source: HrSource;
  requirements: HrJobSource[];
  trigger: HTMLButtonElement;
  scroll: number;
};

export function Requirements({ items }: { items: HrJobSource[] }) {
  return items.map(item => (
    <p className="hr-requirement" key={item.id}><strong>{kindLabels[item.kind]}</strong> · {item.text}</p>
  ));
}

function release(token: string) {
  void fetch('/api/hr-session', {
    method: 'DELETE', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  }).catch(() => { /* The server expires idle sessions too. */ });
}

async function readReactions(body: FormData, signal: AbortSignal, update: (result: HrResult) => void) {
  const response = await fetch('/api/hr-reaction', {
    method: 'POST', body, signal, headers: { Accept: 'application/x-ndjson' },
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.error || 'Permintaan gagal.', response.status);
  }
  if (!response.headers.get('content-type')?.includes('application/x-ndjson')) {
    update(await response.json());
    return;
  }
  if (!response.body) throw new Error('Empty stream');
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  let cvText = '';
  try {
    while (!signal.aborted) {
      const chunk = await reader.read();
      if (chunk.done) break;
      const lines = (buffer + chunk.value).split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.trim()) continue;
        const data = JSON.parse(line) as HrResult & { done: boolean };
        // The server sends the original text just once, with the first snapshot.
        cvText = data.cvText ?? cvText;
        update({ ...data, cvText });
        if (data.done) return;
      }
    }
    throw new ApiError('Koneksi terputus. Coba lagi untuk melanjutkan.', 502);
  } finally {
    reader.releaseLock();
  }
}

export default function HrReaction({ session, mode, input, onSource, onClose }: {
  session: HrSession;
  mode: Mode;
  input: { file: File; job: string };
  onSource: (view: HrHighlight) => void;
  onClose: () => void;
}) {
  const token = useRef(session.token);
  const panel = useRef<HTMLElement>(null);
  const mounted = useRef(false);
  const active = useRef<AbortController | null>(null);
  const [result, setResult] = useState<HrResult | null>(null);
  const [firstReady, setFirstReady] = useState<HrRole | null>(null);
  const [general, setGeneral] = useState(mode === 'review');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const target = [session.position, session.company].filter(Boolean).join(' · ');
  const missingJob = !general && !session.canMatch;
  const labels = session.technical && (!general || mode === 'review')
    ? { ...roleLabels, domain_interviewer: 'Technical Interviewer' } : roleLabels;

  useEffect(() => {
    if (busy && panel.current?.getClientRects().length) {
      panel.current.focus({ preventScroll: true });
      panel.current.scrollIntoView({ block: 'start' });
    }
  }, [busy]);

  useEffect(() => {
    mounted.current = true;
    const cleanup = () => {
      active.current?.abort();
      release(token.current);
    };
    window.addEventListener('pagehide', cleanup);
    return () => {
      window.removeEventListener('pagehide', cleanup);
      mounted.current = false;
      active.current?.abort();
      // A development Strict Mode remount reuses the same session.
      queueMicrotask(() => { if (!mounted.current) release(token.current); });
    };
  }, []);

  function cancel() {
    active.current?.abort();
    active.current = null;
    setConsent(false);
    setBusy(false);
    setError('');
    onClose();
  }

  async function load() {
    if (!consent || active.current || missingJob) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    setConsent(false);
    const body = new FormData();
    body.set('consent', 'true');
    body.set('mode', general ? 'review' : 'match');
    body.set('token', token.current);
    const timeout = window.setTimeout(() => controller.abort(), 155_000);
    const send = () => readReactions(body, controller.signal, data => {
      if (controller.signal.aborted || active.current !== controller) {
        if (data.token !== token.current) release(data.token);
        return;
      }
      token.current = data.token;
      setFirstReady(role => role ?? data.reactions[0]?.role ?? null);
      setResult(data);
    });
    try {
      await send().catch(err => {
        if (controller.signal.aborted || !(err instanceof ApiError) || err.status !== 410) throw err;
        body.delete('token');
        body.set('cv', input.file);
        if (!general) body.set('job', input.job);
        return send();
      });
    } catch (err) {
      if (active.current === controller && mounted.current) {
        setError(controller.signal.aborted ? 'Waktu tunggu habis. Silakan coba lagi.' : errorMessage(err));
      }
    } finally {
      window.clearTimeout(timeout);
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  const cards = result?.reactions ?? [];
  const refused = result?.reason === 'refused';
  const canRun = session.eligible && !missingJob && result?.status !== 'complete' && !refused;
  return (
    <section ref={panel} tabIndex={-1} className="report-card hr-panel" aria-labelledby="hr-title">
      <div className="hr-heading">
        <h3 id="hr-title">Reaksi HR</h3>
        <span className="source">Simulasi AI</span>
      </div>
      <p className="cv-hint">
        {general ? 'Tinjauan umum CV' : target || 'Berdasarkan lowongan yang dipilih'} · Skor utama tetap sama.
      </p>
      {!session.eligible ? (
        <p className="notice">Isi CV belum cukup terbaca. Tambahkan pengalaman, pendidikan, atau proyek, lalu periksa ulang.</p>
      ) : missingJob ? (
        <div className="hr-actions">
          <p>Tambahkan tugas atau kualifikasi pada deskripsi lowongan, lalu cocokkan ulang CV. Anda juga bisa melanjutkan tanpa lowongan.</p>
          <button type="button" className="secondary" onClick={() => setGeneral(true)}>Pakai mode umum</button>
        </div>
      ) : !busy && !result && (
        <>
          <p className="hr-intro">Bagaimana tiga pembaca memahami CV Anda? Lihat kesan pertama, pertanyaan wawancara, dan bagian yang bisa diperjelas.</p>
          <ol className="hr-roles">
            {Object.entries(labels).map(([role, label], index) => (
              <li key={role}><span className="rec-index">0{index + 1}</span><strong>{label}</strong><p>{subjects[role as HrRole]}</p></li>
            ))}
          </ol>
        </>
      )}
      <div role="status">
        {result?.status === 'complete' && <p className="cv-hint">Ketiga perspektif siap dibaca. Pilih kutipan untuk membuka teks asli.</p>}
        {!busy && result?.status === 'partial' && <p className="notice">Belum tersedia untuk {result.missing_roles.map(role => labels[role]).join(' dan ')}. Perspektif lainnya tetap bisa dibaca.</p>}
        {busy ? <p className="hr-loading"><span className="px-dot busy" /> {cards.length} dari 3 perspektif siap dibaca</p> :
          refused ? <p className="notice">Penyedia AI menolak permintaan ini. Proses dihentikan.</p> :
          result?.status === 'unavailable' && <p className="notice">Reaksi HR belum tersedia. Laporan utama tetap bisa dibaca dan diunduh.</p>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {canRun && (
        <div className="hr-permission">
          {!busy && (
            <label className="check-label">
              <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />
              <span>Izinkan AI untuk permintaan ini
                <small>Setiap perspektif diproses terpisah. Potongan CV{!general && ' dan persyaratan lowongan'} dikirim ke penyedia AI setelah penyaringan data pribadi. Jika perlu, penyedia cadangan dapat memprosesnya. Teks sesi dihapus setelah 15 menit tanpa aktivitas. Jika kedaluwarsa, file yang dipilih akan dibaca ulang.</small>
              </span>
            </label>
          )}
          <div className="hr-actions">
            {!busy && (
              <button className="primary" type="button" disabled={!consent} onClick={load}>
                {cards.length ? 'Coba lagi untuk perspektif tersisa' : result || error ? 'Coba lagi' : 'Lihat reaksi HR'}
              </button>
            )}
            <button type="button" className="plain-button" onClick={cancel}>{busy ? 'Batalkan permintaan' : 'Kembali ke laporan'}</button>
          </div>
        </div>
      )}
      {roles.map((role, index) => {
        const card = cards.find(item => item.role === role);
        if (!result || !card) return busy ? (
          <div className="hr-waiting" key={role}>
            <span className="rec-index">0{index + 1}</span>
            <strong>{labels[role]}</strong>
            <span>Menunggu hasil…</span>
          </div>
        ) : null;
        const requirements = result.jobSources.filter(part => card.job_refs.includes(part.id));
        return (
          <details className="hr-card" key={card.role} open={card.role === firstReady}>
            <summary><span className="rec-index">0{index + 1}</span>{labels[card.role]}</summary>
            <div className="hr-body">
              <p>{card.impression}</p>
              <dl>
                {card.strength && <div><dt>Yang sudah jelas</dt><dd>{card.strength}</dd></div>}
                {card.concern && <div><dt>Yang perlu diperjelas</dt><dd>{card.concern}</dd></div>}
              </dl>
              {result.cvSources.filter(part => card.cv_refs.includes(part.id)).map(source => (
                <button className="hr-quote" type="button" key={source.id}
                  onClick={event => onSource({ cvText: result.cvText, source, requirements, trigger: event.currentTarget, scroll: window.scrollY })}>
                  <span>{source.heading || 'Kutipan CV'} · Lihat di Teks CV ↗</span>
                  “{source.text}”
                </button>
              ))}
              <Requirements items={requirements} />
              <div className="hr-question"><h4>Pertanyaan wawancara</h4><p>{card.question}</p></div>
              <p><strong>Saran</strong> · {card.action}</p>
              <details className="hr-note">
                <summary>Perjelas bagian ini</summary>
                <label>Catatan revisi
                  <textarea rows={3} placeholder="Tuliskan peran, cara kerja, atau hasil yang bisa Anda jelaskan." />
                </label>
                <p className="cv-hint">Catatan hanya ada di halaman ini dan tidak mengubah file CV.</p>
              </details>
            </div>
          </details>
        );
      })}
    </section>
  );
}
