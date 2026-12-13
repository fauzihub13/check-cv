import { request, sendJson } from '../_lib/api';

export type Provider = {
  id: number;
  name: string;
  protocol: 'openai' | 'anthropic';
  baseUrl: string;
  model: string;
  priority: number;
  enabled: boolean;
};

export type ProviderInput = Omit<Provider, 'id'> & { apiKey: string };
export type ProviderSettings = { providers: Provider[]; keyConfigured: boolean };

export type ProviderTestResult = {
  ok: boolean;
  status: string;
  httpStatus: number | null;
  durationMs: number;
  message: string;
};

export type ProviderDraftTest = {
  id?: number;
  name?: string;
  protocol: 'openai' | 'anthropic';
  baseUrl: string;
  model: string;
  apiKey: string;
};

const endpoint = 'admin/providers';

export function listProviders(signal?: AbortSignal) {
  return request<ProviderSettings>(endpoint, { signal });
}

export function saveProvider(input: ProviderInput, id?: number) {
  return id === undefined
    ? sendJson<Provider>(endpoint, 'POST', input)
    : sendJson<Provider>(endpoint + '/' + id, 'PUT', input);
}

export function deleteProvider(id: number) {
  return request<void>(endpoint + '/' + id, { method: 'DELETE' });
}

export function testSavedProvider(id: number) {
  return request<ProviderTestResult>(endpoint + '/' + id + '/test', { method: 'POST' });
}

export function testProviderDraft(input: ProviderDraftTest) {
  return sendJson<ProviderTestResult>(endpoint + '/test', 'POST', input);
}
