import type { Provider, ProviderSettings } from './providers';

type ListProps = ProviderSettings & {
  busy: boolean;
  onEdit: (provider: Provider) => void;
  onDelete: (provider: Provider) => void;
};

export default function ProviderList({ providers, keyConfigured, busy, onEdit, onDelete }: ListProps) {
  return (
    <section className="panel" aria-labelledby="models-title">
      <div className="admin-panel-head">
        <h2 id="models-title">Daftar model</h2>
        <span className="model-count">{providers.length} / 10</span>
      </div>
      {!providers.length && <p id="empty">Belum ada model tersimpan.</p>}
      <ul className="models" id="models">
        {providers.map(provider => (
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
            <div className="actions">
              <button className="secondary" type="button" aria-label={'Edit ' + provider.name}
                disabled={busy || !keyConfigured} onClick={() => onEdit(provider)}>Edit</button>
              <button className="secondary" type="button" aria-label={'Hapus ' + provider.name}
                disabled={busy} onClick={() => onDelete(provider)}>Hapus</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
