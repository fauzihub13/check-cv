'use client';

import { useEffect, useState } from 'react';
import { ApiError, errorMessage, request, sendJson } from '../_lib/api';
import LoginForm from './LoginForm';
import ProviderEditor from './ProviderEditor';
import ProviderList from './ProviderList';
import {
  deleteProvider, listProviders, saveProvider,
  type Provider, type ProviderInput, type ProviderSettings,
} from './providers';

type Session = { email: string };
type Dashboard = Session & ProviderSettings;

export default function AdminConsole() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [editing, setEditing] = useState<Provider>();
  const [editorVersion, setEditorVersion] = useState(0);
  const [busy, setBusy] = useState(true);
  const [status, setStatus] = useState('Memeriksa sesi admin…');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function restoreSession() {
      try {
        const session = await request<Session>('admin/session', { signal });
        const list = await listProviders(signal);
        if (!signal.aborted) setDashboard({ ...session, ...list });
      } catch (failure) {
        if (!signal.aborted && !(failure instanceof ApiError && failure.status === 401)) {
          setError(errorMessage(failure));
        }
      } finally {
        if (!signal.aborted) {
          setStatus('');
          setBusy(false);
        }
      }
    }
    void restoreSession();
    return () => controller.abort();
  }, []);

  function edit(provider?: Provider) {
    setEditing(provider);
    setEditorVersion(version => version + 1);
    setStatus('');
    setError('');
  }

  function clearSession() {
    setDashboard(null);
    setEditing(undefined);
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await action();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) clearSession();
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  function login(email: string, password: string) {
    return run(async () => {
      const session = await sendJson<Session>('admin/login', 'POST', { email, password });
      const settings = await listProviders();
      setDashboard({ ...session, ...settings });
    });
  }

  function logout() {
    return run(async () => {
      await request<void>('admin/logout', { method: 'POST' });
      clearSession();
    });
  }

  function save(input: ProviderInput) {
    if (!dashboard) return;
    return run(async () => {
      const saved = await saveProvider(input, editing?.id);
      const others = dashboard.providers.filter(item => item.id !== saved.id);
      const providers = [...others, saved].sort((a, b) => a.priority - b.priority || a.id - b.id);
      setDashboard({ ...dashboard, providers });
      edit();
      setStatus('Model tersimpan.');
    });
  }

  function remove(provider: Provider) {
    if (!dashboard || !window.confirm('Hapus model ' + provider.name + '?')) return;
    return run(async () => {
      await deleteProvider(provider.id);
      setDashboard({ ...dashboard, providers: dashboard.providers.filter(item => item.id !== provider.id) });
      if (editing?.id === provider.id) edit();
      setStatus('Model dihapus.');
    });
  }

  return (
    <>
      {error && <p id="admin-alert" className="error" role="alert">{error}</p>}
      {status && <p id="admin-status" className="notice" role="status">{status}</p>}
      {!dashboard && !status && <LoginForm busy={busy} onLogin={login} />}
      {dashboard && (
        <section id="dashboard">
          <div className="dashboard-heading">
            <div><h1>Model AI</h1><p id="account">{dashboard.email}</p></div>
            <button className="secondary" type="button" id="logout" disabled={busy} onClick={logout}>Keluar</button>
          </div>
          <p className="dashboard-copy">Model aktif dicoba dari angka prioritas terkecil. Jika semua model gagal, analisis memakai aturan dasar.</p>
          {!dashboard.keyConfigured && (
            <p className="notice" id="key-notice">Atur PROVIDER_ENCRYPTION_KEY di server untuk menyimpan model dan mengaktifkan AI.</p>
          )}
          <div className="admin-grid">
            <ProviderList providers={dashboard.providers} keyConfigured={dashboard.keyConfigured}
              busy={busy} onEdit={edit} onDelete={remove} />
            <ProviderEditor key={editorVersion} provider={editing}
              disabled={busy || !dashboard.keyConfigured} onSave={save} onCancel={() => edit()} />
          </div>
        </section>
      )}
    </>
  );
}
