import { useState, type SubmitEvent } from 'react';
import InputField from './InputField';
import type { Provider, ProviderInput } from './providers';

type EditorProps = {
  provider?: Provider;
  disabled: boolean;
  onSave: (input: ProviderInput) => void;
  onCancel: () => void;
};

export default function ProviderEditor({ provider, disabled, onSave, onCancel }: EditorProps) {
  const [protocol, setProtocol] = useState(provider?.protocol ?? 'openai');
  const example = protocol === 'anthropic' ? 'https://api.anthropic.com/v1' : 'https://api.openai.com/v1';

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    onSave({
      name: String(fields.get('name')),
      protocol,
      baseUrl: String(fields.get('baseUrl')),
      model: String(fields.get('model')),
      apiKey: String(fields.get('apiKey')),
      priority: Number(fields.get('priority')),
      enabled: fields.has('enabled'),
    });
  }

  return (
    <section className="panel" aria-labelledby="edit-title">
      <h2 id="edit-title">{provider ? 'Edit model' : 'Tambah model'}</h2>
      <form id="model-form" method="post" onSubmit={submit}>
        <fieldset id="model-fields" disabled={disabled}>
          <InputField label="Nama penyedia" id="provider-name" name="name" defaultValue={provider?.name}
            maxLength={80} required autoFocus={Boolean(provider)} />
          <label className="field-label" htmlFor="protocol">Protokol</label>
          <select id="protocol" name="protocol" value={protocol}
            onChange={event => setProtocol(event.target.value === 'anthropic' ? 'anthropic' : 'openai')}>
            <option value="openai">OpenAI compatible</option>
            <option value="anthropic">Anthropic compatible</option>
          </select>
          <InputField label="URL dasar API" id="base-url" name="baseUrl" type="url" help={'Contoh ' + example}
            defaultValue={provider?.baseUrl} maxLength={500} required />
          <InputField label="ID model" id="model-id" name="model" defaultValue={provider?.model} maxLength={160} required />
          <InputField label="Kunci API" id="api-key" name="apiKey" type="password" maxLength={2048}
            autoComplete="new-password" required={!provider}
            help={provider ? 'Kosongkan jika kunci API tetap sama.' : 'Kunci disimpan dalam bentuk terenkripsi.'} />
          <InputField label="Prioritas" name="priority" type="number" min={1} max={999} defaultValue={provider?.priority ?? 10} required />
          <label className="check-label">
            <input id="enabled" name="enabled" type="checkbox" defaultChecked={provider?.enabled ?? true} />
            Aktif
          </label>
          <div className="actions">
            <button className="primary" type="submit">Simpan model</button>
            {provider && <button className="secondary" type="button" id="cancel-edit" onClick={onCancel}>Batal</button>}
          </div>
        </fieldset>
      </form>
    </section>
  );
}
