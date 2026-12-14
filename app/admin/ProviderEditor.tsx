import { useRef, useState, type SubmitEvent } from 'react';
import InputField from './InputField';
import type { Provider, ProviderDraftTest, ProviderInput, ProviderTestResult } from './providers';

type EditorProps = {
  provider?: Provider;
  disabled: boolean;
  onSave: (input: ProviderInput) => void;
  onCancel: () => void;
  onTestDraft: (input: ProviderDraftTest) => Promise<ProviderTestResult | null>;
};

function formatMs(ms: number): string {
  return ms >= 1000 ? (ms / 1000).toFixed(1) + ' dtk' : ms + ' ms';
}

export default function ProviderEditor({ provider, disabled, onSave, onCancel, onTestDraft }: EditorProps) {
  const [protocol, setProtocol] = useState(provider?.protocol ?? 'openai');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ProviderTestResult | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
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

  async function runDraftTest() {
    if (!formRef.current || testing || disabled) return;
    const fields = new FormData(formRef.current);
    const baseUrl = String(fields.get('baseUrl') || '').trim();
    const model = String(fields.get('model') || '').trim();
    const apiKey = String(fields.get('apiKey') || '').trim();
    if (!baseUrl || !model || (!provider && !apiKey)) {
      setTestResult({
        ok: false,
        status: 'validation',
        httpStatus: null,
        durationMs: 0,
        message: 'Isi URL dasar API, ID model, dan kunci API terlebih dahulu.',
      });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const result = await onTestDraft({
        ...(provider && { id: provider.id }),
        name: String(fields.get('name') || '').trim() || undefined,
        protocol,
        baseUrl,
        model,
        apiKey,
      });
      if (result) setTestResult(result);
    } finally {
      setTesting(false);
    }
  }

  return (
    <section className="panel frame-ticks" aria-labelledby="edit-title">
      <h2 id="edit-title">{provider ? 'Edit model' : 'Tambah model'}</h2>
      <form id="model-form" ref={formRef} method="post" onSubmit={submit}
        onChange={() => { if (testResult) setTestResult(null); }}>
        <fieldset id="model-fields" disabled={disabled || testing}>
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
          {testResult && (
            <div className={testResult.ok ? 'test-result ok' : 'test-result err'} id="draft-test-result">
              <div className="test-result-head">
                <strong>{testResult.ok ? 'Koneksi berhasil' : 'Koneksi gagal'}</strong>
                {testResult.durationMs > 0 && (
                  <span>
                    {testResult.httpStatus ? `HTTP ${testResult.httpStatus} · ` : ''}
                    {formatMs(testResult.durationMs)}
                  </span>
                )}
              </div>
              <p>{testResult.message}</p>
            </div>
          )}
          <div className="actions">
            <button className="primary" type="submit">Simpan model</button>
            <button className="secondary" type="button" id="test-draft" onClick={() => void runDraftTest()}>
              {testing ? 'Menguji…' : 'Uji konfigurasi'}
            </button>
            {provider && <button className="secondary" type="button" id="cancel-edit" onClick={onCancel}>Batal</button>}
          </div>
        </fieldset>
      </form>
    </section>
  );
}
