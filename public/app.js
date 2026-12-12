import { element, message, request } from './client.js';
import './signal.js';

const $ = (id) => document.getElementById(id);
const form = $('review-form');
const fileInput = $('cv');
const job = $('job');
const ai = $('ai');
const drop = $('drop');
const submit = $('analyze');
const result = $('result');
const error = $('form-error');
const modeGroup = form.querySelector('fieldset');
let selectedFile;
let busy = false;
const format = new Intl.NumberFormat('id-ID');

$('privacy-open').addEventListener('click', () => $('privacy-dialog').showModal());

const examples = document.querySelector('.example-picker');
function showExample() {
  const mode = examples.querySelector('input:checked').value;
  $('sample-review').hidden = mode !== 'review';
  $('sample-match').hidden = mode !== 'match';
}
examples.addEventListener('change', showExample);
showExample();

function clearResult() {
  result.hidden = true;
  message(error);
  fileInput.removeAttribute('aria-invalid');
  job.removeAttribute('aria-invalid');
}

function select(file) {
  clearResult();
  selectedFile = undefined;
  if (file && (!/\.(pdf|docx?)$/i.test(file.name) || file.size > 5 * 1024 * 1024 || !file.size)) {
    message(error, 'Pilih file PDF, DOC, atau DOCX yang berisi data dan berukuran maksimal 5 MB.');
    fileInput.setAttribute('aria-invalid', 'true');
  } else {
    selectedFile = file;
  }
  fileInput.value = '';
  $('selected').hidden = !selectedFile;
  drop.querySelector('.pick').textContent = selectedFile ? 'Ganti file CV' : 'Pilih file CV';
  $('filename').textContent = selectedFile?.name ?? '';
}

fileInput.addEventListener('change', () => {
  if (fileInput.files.length) select(fileInput.files[0]);
});
$('remove').addEventListener('click', () => {
  select();
  fileInput.focus();
});
drop.addEventListener('dragover', event => {
  event.preventDefault();
  if (!busy) drop.classList.add('over');
});
drop.addEventListener('dragleave', event => {
  if (!drop.contains(event.relatedTarget)) drop.classList.remove('over');
});
drop.addEventListener('drop', event => {
  event.preventDefault();
  drop.classList.remove('over');
  if (busy || !event.dataTransfer.files.length) return;
  if (event.dataTransfer.files.length > 1) {
    message(error, 'Unggah satu file CV setiap kali.');
    return;
  }
  select(event.dataTransfer.files[0]);
});

modeGroup.addEventListener('change', () => {
  job.disabled = form.elements.mode.value !== 'match';
  $('job-field').hidden = job.disabled;
  submit.textContent = job.disabled ? 'Analisis CV' : 'Cocokkan CV';
  clearResult();
});
job.addEventListener('input', () => {
  $('job-count').textContent = format.format(job.value.length) + ' / 3.000';
  clearResult();
});
ai.addEventListener('change', clearResult);

function setBusy(value) {
  busy = value;
  form.setAttribute('aria-busy', String(value));
  for (const control of [modeGroup, fileInput, submit, $('remove'), ai]) control.disabled = value;
  job.disabled = value || form.elements.mode.value !== 'match';
  submit.textContent = value ? 'Sedang menganalisis…' : job.disabled ? 'Analisis CV' : 'Cocokkan CV';
  $('busy-message').textContent = value ? 'Sedang menganalisis CV.' : '';
}

function keywords(label, values) {
  const group = element('div', '', 'keyword-group');
  group.append(element('h4', label));
  if (!values.length) {
    group.append(element('p', 'Tidak ada.'));
  } else {
    const list = element('ul', '', 'chips');
    list.append(...values.map(value => element('li', value)));
    group.append(list);
  }
  return group;
}

function render(data) {
  $('result-title').textContent = data.mode === 'match' ? 'Skor kecocokan' : 'Skor kualitas CV';
  $('score').textContent = data.score;
  $('score-meter').value = data.score;
  $('source').textContent = data.source === 'hybrid'
    ? 'Aturan ' + data.rulesScore + ' · AI ' + data.aiScore
    : 'Penilaian berbasis aturan';
  $('summary').textContent = data.summary;
  $('fallback').hidden = !data.aiFallback;
  const details = $('details');
  details.replaceChildren();
  if (data.checks) {
    const list = element('ul', '', 'criteria');
    for (const check of data.checks) {
      const row = element('li');
      row.append(element('span', check.label), element('span', check.met ? 'Terpenuhi' : 'Perlu ditinjau', check.met ? 'met' : 'unmet'),
        element('span', (check.met ? check.weight : 0) + ' / ' + check.weight, 'points'));
      list.append(row);
    }
    details.append(element('h3', 'Rincian kualitas'), list);
  } else {
    details.append(element('h3', 'Kata kunci lowongan'), keywords('Ditemukan', data.matched), keywords('Belum ditemukan', data.missing));
  }
  $('recommendations').replaceChildren(...data.improvements.map(({ label, advice }) => {
    const item = element('li');
    item.append(element('strong', label), element('p', advice));
    return item;
  }));
  $('no-recommendations').hidden = Boolean(data.improvements.length);
  result.hidden = false;
  $('result-title').focus({ preventScroll: true });
  result.scrollIntoView({ block: 'start' });
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  clearResult();
  const mode = form.elements.mode.value;
  if (!selectedFile) {
    message(error, 'Pilih file CV terlebih dahulu.');
    fileInput.setAttribute('aria-invalid', 'true');
    fileInput.focus();
    return;
  }
  if (mode === 'match' && job.value.trim().length < 30) {
    message(error, 'Masukkan minimal 30 karakter untuk deskripsi lowongan.');
    job.setAttribute('aria-invalid', 'true');
    job.focus();
    return;
  }
  const body = new FormData();
  body.set('mode', mode);
  body.set('cv', selectedFile);
  if (mode === 'match') body.set('job', job.value.trim());
  if (ai.checked) body.set('ai', 'true');
  setBusy(true);
  try {
    render(await request('/api/analyze', { method: 'POST', body }));
  } catch (failure) {
    message(error, failure.status ? failure.message : 'Server tidak dapat dihubungi. Coba lagi beberapa saat.');
  } finally {
    setBusy(false);
  }
});

request('/api/settings').then(({ aiAvailable }) => {
  $('ai-field').hidden = !aiAvailable;
  $('ai-method').hidden = !aiAvailable;
}).catch(() => {});
