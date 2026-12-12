import { element, message, request } from './client.js';

const $ = (id) => document.getElementById(id);
const loginForm = $('login-form');
const form = $('model-form');
const fields = $('model-fields');
const alert = $('admin-alert');
const status = $('admin-status');
let editing;
let saving = false;
let keyConfigured = false;

function resetEditor() {
  editing = undefined;
  form.reset();
  $('edit-title').textContent = 'Tambah model';
  $('api-key').required = true;
  $('key-help').textContent = 'Kunci disimpan dalam bentuk terenkripsi.';
  $('cancel-edit').hidden = true;
  updateExample();
}

function updateExample() {
  $('base-help').textContent = $('protocol').value === 'anthropic'
    ? 'Contoh https://api.anthropic.com/v1'
    : 'Contoh https://api.openai.com/v1';
}

function showLogin() {
  $('login').hidden = false;
  $('dashboard').hidden = true;
  $('account').textContent = '';
  $('models').replaceChildren();
  resetEditor();
  message(status);
}

function failure(error) {
  if (error.status === 401) showLogin();
  message(alert, error.status ? error.message : 'Server tidak dapat dihubungi. Coba lagi beberapa saat.');
}

function json(method, data) {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
}

function edit(config) {
  message(alert);
  message(status);
  editing = config.id;
  for (const key of ['name', 'protocol', 'baseUrl', 'model', 'priority']) form.elements[key].value = config[key];
  $('enabled').checked = config.enabled;
  $('api-key').value = '';
  $('api-key').required = false;
  $('key-help').textContent = 'Kosongkan jika kunci API tetap sama.';
  $('edit-title').textContent = 'Edit model';
  $('cancel-edit').hidden = false;
  updateExample();
  $('provider-name').focus();
}

async function remove(config, button) {
  if (!window.confirm('Hapus model ' + config.name + '?')) return;
  button.disabled = true;
  message(alert);
  message(status);
  try {
    await request('/api/admin/providers/' + config.id, { method: 'DELETE' });
    if (editing === config.id) resetEditor();
    await listProviders();
    message(status, 'Model dihapus.');
  } catch (error) {
    failure(error);
  } finally {
    button.disabled = false;
  }
}

async function listProviders() {
  const data = await request('/api/admin/providers');
  keyConfigured = data.keyConfigured;
  $('key-notice').hidden = keyConfigured;
  fields.disabled = !keyConfigured;
  $('empty').hidden = Boolean(data.providers.length);
  $('models').replaceChildren(...data.providers.map(config => {
    const item = element('li');
    item.append(element('strong', config.name), element('p', config.model),
      element('small', (config.protocol === 'openai' ? 'OpenAI' : 'Anthropic') + ' · Prioritas ' + config.priority +
        ' · ' + (config.enabled ? 'Aktif' : 'Nonaktif')));
    const buttons = element('div', '', 'actions');
    const editButton = element('button', 'Edit', 'secondary');
    editButton.type = 'button';
    editButton.setAttribute('aria-label', 'Edit ' + config.name);
    editButton.disabled = !keyConfigured;
    editButton.addEventListener('click', () => edit(config));
    const removeButton = element('button', 'Hapus', 'secondary');
    removeButton.type = 'button';
    removeButton.setAttribute('aria-label', 'Hapus ' + config.name);
    removeButton.addEventListener('click', () => void remove(config, removeButton));
    buttons.append(editButton, removeButton);
    item.append(buttons);
    return item;
  }));
}

async function showDashboard(email) {
  await listProviders();
  $('account').textContent = email;
  $('login').hidden = true;
  $('dashboard').hidden = false;
  message(status);
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = loginForm.querySelector('button');
  button.disabled = true;
  message(alert);
  try {
    const credentials = Object.fromEntries(new FormData(loginForm));
    const { email } = await request('/api/admin/login', json('POST', credentials));
    loginForm.reset();
    await showDashboard(email);
  } catch (error) {
    failure(error);
  } finally {
    button.disabled = false;
  }
});

$('logout').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await request('/api/admin/logout', { method: 'POST' });
    message(alert);
    showLogin();
    $('email').focus();
  } catch (error) {
    failure(error);
  } finally {
    button.disabled = false;
  }
});

$('protocol').addEventListener('change', updateExample);
$('cancel-edit').addEventListener('click', resetEditor);
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (saving || !keyConfigured) return;
  const data = Object.fromEntries(new FormData(form));
  data.enabled = $('enabled').checked;
  data.priority = Number(data.priority);
  saving = true;
  fields.disabled = true;
  message(alert);
  message(status);
  try {
    await request('/api/admin/providers' + (editing ? '/' + editing : ''), json(editing ? 'PUT' : 'POST', data));
    resetEditor();
    await listProviders();
    message(status, 'Model tersimpan.');
  } catch (error) {
    failure(error);
  } finally {
    saving = false;
    fields.disabled = !keyConfigured;
  }
});

try {
  const { email } = await request('/api/admin/session');
  await showDashboard(email);
} catch (error) {
  showLogin();
  if (error.status !== 401) failure(error);
}
