import type { Provider, ProviderSettings, ProviderTestResult } from './providers';

type ListProps = ProviderSettings & {
  busy: boolean;
  testingId: number | null;
  testResults: Record<number, ProviderTestResult>;
  onEdit: (provider: Provider) => void;
  onDelete: (provider: Provider) => void;
  onTest: (provider: Provider) => void;
};

function formatMs(ms: number): string {
  return ms >= 1000 ? (ms / 1000).toFixed(1) + ' dtk' : ms + ' ms';
}

export default function ProviderList({
  providers, keyConfigured, busy, testingId, testResults, onEdit, onDelete, onTest,
}: ListProps) {
  return (
    <section className="panel frame-ticks" aria-labelledby="models-title">
      <div className="admin-panel-head">
        <h2 id="models-title">Daftar model</h2>
        <span className="model-count">{providers.length} / 10</span>
      </div>
      {!providers.length && <p id="empty">Belum ada model tersimpan.</p>}
      <ul className="models" id="models">
        {providers.map(provider => {
          const result = testResults[provider.id];
          const testing = testingId === provider.id;
          return (
            <li key={provider.id}>
              <div className="model-row-head">
                <strong>{provider.name}</strong>
                <span className={provider.enabled ? 'model-state active' : 'model-state'}>
                  {provider.enabled ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>
              <p className="model-id">{provider.model}</p>
              <small>
                {provider.protocol === 'openai' ? 'OpenAI' : 'Anthropic'} · Prioritas {provider.priority}
              </small>
              {result && (
                <div className={result.ok ? 'test-result ok' : 'test-result err'}>
                  <div className="test-result-head">
                    <strong>{result.ok ? 'Koneksi berhasil' : 'Koneksi gagal'}</strong>
                    <span>
                      {result.httpStatus ? `HTTP ${result.httpStatus} · ` : ''}
                      {formatMs(result.durationMs)}
                    </span>
                  </div>
                  <p>{result.message}</p>
                </div>
              )}
              <div className="actions">
                <button className="secondary" type="button" aria-label={'Uji koneksi ' + provider.name}
                  disabled={busy || !keyConfigured || testingId !== null} onClick={() => onTest(provider)}>
                  {testing ? 'Menguji…' : 'Uji koneksi'}
                </button>
                <button className="secondary" type="button" aria-label={'Edit ' + provider.name}
                  disabled={busy || !keyConfigured || testingId !== null} onClick={() => onEdit(provider)}>Edit</button>
                <button className="secondary" type="button" aria-label={'Hapus ' + provider.name}
                  disabled={busy || testingId !== null} onClick={() => onDelete(provider)}>Hapus</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
