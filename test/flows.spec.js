import { createReadStream, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { docx, job, lines, pdf } from './fixtures.js';
import { scannedPdf, installed } from './scan.js';
import { analyze } from '../src/analysis.js';

const email = 'admin@example.test';
const password = 'KataSandi-Uji-2026';
const pdfFile = { name: 'rina.pdf', mimeType: 'application/pdf', buffer: pdf() };
const docxFile = { name: 'rina.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: docx() };

async function login(page) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Kata sandi').fill(password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Model AI', exact: true })).toBeVisible();
}

async function addProvider(page, { name, protocol, model, apiKey, priority }) {
  await page.getByLabel('Nama penyedia').fill(name);
  await page.getByLabel('Protokol').selectOption(protocol);
  await page.getByLabel('URL dasar API').fill('http://127.0.0.1:43620/v1');
  await page.getByLabel('ID model').fill(model);
  await page.getByLabel('Kunci API').fill(apiKey);
  await page.getByLabel('Prioritas').fill(String(priority));
  await page.getByRole('button', { name: 'Simpan model' }).click();
  await expect(page.getByRole('button', { name: 'Edit ' + name })).toBeVisible();
}

test('contoh laporan mengikuti aturan skor dan FAQ bisa dibuka lewat keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/');
  await page.getByRole('link', { name: 'Cara penilaian' }).click();
  const cv = lines.join('\n');
  const quality = analyze(cv, 'review');
  const review = page.locator('#sample-review');
  await expect(review.locator('.score strong')).toHaveText(String(quality.score));
  await expect(review.locator('tbody td')).toHaveText(
    quality.checks.map(check => (check.met ? check.weight : 0) + ' / ' + check.weight)
  );

  await page.getByRole('radio', { name: 'Kualitas CV', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  const match = page.locator('#sample-match');
  await expect(review).toBeHidden();
  await expect(match.locator('blockquote')).toHaveText(job);
  const comparison = analyze(cv, 'match', job);
  await expect(match.locator('.score strong')).toHaveText(String(comparison.score));
  await expect(match.locator('.chips li')).toHaveText([...comparison.matched, ...comparison.missing], { ignoreCase: true });
  await expect(page.getByRole('radio', { name: 'Cek kualitas CV' })).toBeChecked();

  await page.getByRole('link', { name: 'FAQ' }).click();
  const question = page.locator('#faq details').first();
  await question.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(question.locator('p')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.keyboard.press('Space');
  await expect(question.locator('p')).toBeHidden();
});

test('CV PDF tanpa login, laporan kriteria, dan reset hasil', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Gunakan AI')).toBeHidden();
  await page.getByRole('button', { name: 'Analisis CV' }).click();
  await expect(page.locator('#review-form').getByRole('alert')).toHaveText('Pilih file CV terlebih dahulu.');
  await expect(page.getByLabel('File CV')).toBeFocused();
  await page.getByLabel('File CV').setInputFiles(pdfFile);
  await expect(page.getByText('rina.pdf')).toBeVisible();
  await page.getByRole('button', { name: 'Analisis CV' }).click();
  await expect(page.getByRole('heading', { name: 'Skor kualitas CV' })).toBeFocused();
  await expect(page.locator('#score')).toHaveText('90');
  const results = page.locator('#result');
  await expect(results.getByRole('tab')).toHaveText(['Perbaikan', 'Aturan ATS']);
  const advice = results.getByRole('tab', { name: 'Perbaikan' });
  const rules = results.getByRole('tab', { name: 'Aturan ATS' });
  await expect(advice).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#recommendations').getByText('format Bulan Tahun', { exact: false })).toBeVisible();
  await expect(page.locator('#details')).toBeHidden();
  await advice.press('ArrowLeft');
  await expect(rules).toBeFocused();
  await expect(results.getByRole('tabpanel')).toHaveAccessibleName('Aturan ATS');
  await expect(page.locator('#recommendations')).toBeHidden();
  await expect(page.locator('#details .criteria')).toBeVisible();
  await expect(page.locator('#details').getByText('Panjang isi')).toHaveCount(0);
  await rules.press('ArrowRight');
  await expect(advice).toBeFocused();
  await expect(page.locator('#recommendations')).toBeVisible();
  await page.getByRole('button', { name: 'Hapus file' }).click();
  await expect(page.getByRole('heading', { name: 'Skor kualitas CV' })).toBeHidden();
});

test('DOCX dicocokkan dengan lowongan melalui drag and drop pada ponsel', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('radio', { name: 'Cocokkan lowongan' }).focus();
  await page.keyboard.press('Space');
  const transfer = await page.evaluateHandle(({ bytes, name, type }) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([Uint8Array.from(bytes)], name, { type }));
    return transfer;
  }, { bytes: [...docxFile.buffer], name: docxFile.name, type: docxFile.mimeType });
  await page.locator('#drop').dispatchEvent('drop', { dataTransfer: transfer });
  await page.getByRole('button', { name: 'Cocokkan CV' }).click();
  await expect(page.locator('#review-form').getByRole('alert')).toContainText('minimal 30 karakter');
  await page.getByLabel('Deskripsi lowongan').fill(job);
  await page.getByRole('button', { name: 'Cocokkan CV' }).click();
  await expect(page.getByRole('heading', { name: 'Skor kecocokan' })).toBeVisible();
  await expect(page.locator('#score')).toHaveText('71');
  await page.getByRole('tab', { name: 'Kata kunci' }).click();
  await expect(page.locator('#details').getByText('power bi', { exact: true })).toBeVisible();
  await expect(page.locator('#details').getByText('sql', { exact: true })).toBeVisible();
  for (const viewport of [{ width: 375, height: 700 }, { width: 700, height: 375 }]) {
    await page.setViewportSize(viewport);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('deskripsi generik meminta pengguna melengkapi lowongan', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Cocokkan lowongan' }).check();
  await page.getByLabel('File CV').setInputFiles(pdfFile);
  await page.getByLabel('Deskripsi lowongan').fill('Kami mencari yang dapat dan mampu untuk posisi ini.');
  await page.getByRole('button', { name: 'Cocokkan CV' }).click();
  await expect(page.locator('#score')).toHaveText('1');
  await expect(page.getByText('Lengkapi deskripsi lowongan', { exact: true })).toBeVisible();
});

test('format DOC lama diproses, dan input invalid ditolak server', async ({ request }) => {
  const doc = await request.post('/api/analyze', { multipart: { mode: 'review', cv: createReadStream(new URL('./fixtures/sample.doc', import.meta.url)) } });
  expect(doc.status()).toBe(200);
  expect((await doc.json()).checks.find(check => check.label === 'Pengalaman').met).toBe(true);

  const invalid = [
    [{ mode: 'review' }, 400],
    [{ mode: 'invalid', cv: pdfFile }, 400],
    [{ mode: 'match', cv: pdfFile, job: 'Singkat' }, 400],
    [{ mode: 'match', cv: pdfFile, job: 'x'.repeat(3001) }, 400],
    [{ mode: 'review', cv: { ...pdfFile, name: 'rina.exe' } }, 422],
    [{ mode: 'review', cv: { ...pdfFile, buffer: Buffer.from('bukan PDF') } }, 422],
    [{ mode: 'review', cv: { ...pdfFile, buffer: pdf([]) } }, 422],
    [{ mode: 'review', cv: { ...pdfFile, buffer: Buffer.alloc(5 * 1024 * 1024 + 1) } }, 400]
  ];
  for (const [multipart, expected] of invalid) {
    const response = await request.post('/api/analyze', { multipart });
    expect(response.status()).toBe(expected);
    expect((await response.json()).error).toBeTruthy();
  }
});

test('login admin, CRUD model, dua protokol, fallback, dan logout', async ({ page, request }) => {
  expect((await request.get('/api/admin/providers')).status()).toBe(401);
  expect((await request.get('/api/admin/logs')).status()).toBe(401);
  expect((await request.post('/api/admin/providers/test', { data: {} })).status()).toBe(401);
  expect((await request.post('/api/admin/providers/1/test')).status()).toBe(401);
  expect((await request.post('/api/admin/providers', { data: {} })).status()).toBe(401);
  expect((await request.put('/api/admin/providers/1', { data: {} })).status()).toBe(401);
  expect((await request.delete('/api/admin/providers/1')).status()).toBe(401);
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Masuk admin' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Daftar model' })).toBeHidden();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Kata sandi').fill('salah');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Email atau kata sandi salah.');
  await login(page);
  const primary = { name: 'Provider utama', protocol: 'openai', model: 'offline', apiKey: 'test-openai-key', priority: 1 };
  const backup = { name: 'Provider cadangan', protocol: 'anthropic', model: 'healthy', apiKey: 'test-anthropic-key', priority: 2 };
  await addProvider(page, primary);
  await addProvider(page, backup);
  await page.getByRole('button', { name: 'Uji koneksi Provider utama' }).click();
  await expect(page.locator('#models')).toContainText('Koneksi gagal');
  await expect(page.locator('#models')).toContainText('HTTP 503');
  await page.getByRole('button', { name: 'Uji koneksi Provider cadangan' }).click();
  await expect(page.locator('#models')).toContainText('Koneksi berhasil');
  const providers = await (await page.request.get('/api/admin/providers')).json();
  expect(providers.providers.map(config => config.priority)).toEqual([1, 2]);
  expect(JSON.stringify(providers)).not.toContain('test-openai-key');
  expect(JSON.stringify(providers)).not.toContain('key_cipher');
  expect((await page.request.post('/api/admin/providers', {
    headers: { 'Sec-Fetch-Site': 'cross-site' }, data: primary
  })).status()).toBe(403);

  const publicPage = await page.context().newPage();
  await publicPage.goto('/');
  await publicPage.getByLabel('File CV').setInputFiles(pdfFile);
  await publicPage.getByLabel('Gunakan AI').check();
  await publicPage.getByRole('button', { name: 'Analisis CV' }).click();
  await expect(publicPage.getByText('Analisis dari Anthropic.')).toBeVisible();
  await expect(publicPage.locator('#score')).toHaveText('89');
  await expect(publicPage.getByRole('tabpanel', { name: 'Teks CV' })).toBeVisible();
  const highlight = publicPage.locator('#result .cv-text mark');
  await expect(highlight).toContainText('Membuat dashboard visualisasi data dengan SQL, Python, Excel dan Tableau.');
  await publicPage.getByRole('tab', { name: 'Perbaikan' }).click();
  await expect(highlight).toBeHidden();
  await expect(publicPage.getByText('Rincikan proyek')).toBeVisible();
  await expect(publicPage.getByText(/Diganti menjadi:/)).toBeVisible();
  await expect(publicPage.getByText(/Kalimat lama hanya menyebut alat/)).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Edit Provider utama' }).click();
  await expect(page.getByLabel('Kunci API')).toHaveValue('');
  await page.getByLabel('ID model').fill('healthy');
  await page.getByRole('button', { name: 'Uji konfigurasi' }).click();
  await expect(page.locator('#draft-test-result')).toContainText('Koneksi berhasil');
  await page.getByRole('button', { name: 'Simpan model' }).click();
  await expect(page.getByRole('status')).toHaveText('Model tersimpan.');
  await publicPage.getByRole('radio', { name: 'Cocokkan lowongan' }).check();
  await publicPage.getByLabel('Deskripsi lowongan').fill(job);
  await publicPage.getByLabel('Roasting CV', { exact: false }).check();
  await publicPage.getByRole('button', { name: 'Cocokkan CV' }).click();
  await expect(publicPage.getByText('Analisis dari OpenAI.')).toBeVisible();
  await expect(publicPage.locator('#score')).toHaveText('81');
  await publicPage.setViewportSize({ width: 375, height: 700 });
  const tabs = publicPage.locator('#result').getByRole('tab');
  await expect(tabs).toHaveText(['Teks CV', 'Roasting', 'Reaksi HR', 'Perbaikan', 'Kata kunci']);
  await expect(publicPage.getByRole('tabpanel', { name: 'Teks CV' })).toBeVisible();
  const roastTab = publicPage.getByRole('tab', { name: 'Roasting' });
  await roastTab.click();
  await expect(publicPage.locator('#roast-panel')).toBeVisible();
  await expect(publicPage.locator('#roast-panel')).toContainText('AI ROAST');
  await expect(publicPage.locator('#roast-panel')).toContainText('Power BI-nya ngilang ke mana bro?');
  await roastTab.press('End');
  await expect(tabs.last()).toBeFocused();
  await expect(publicPage.locator('#roast-panel')).toBeHidden();
  expect(await publicPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(publicPage.locator('#details').getByText('Dipetakan AI')).toBeVisible();
  await expect(publicPage.locator('#details').getByText('Kata kunci target lowongan')).toBeVisible();
  await expect(publicPage.locator('#details').getByText('Kata kunci di CV kamu')).toBeVisible();
  await expect(publicPage.locator('#details').getByText('Otomasi data', { exact: true })).toBeVisible();
  await expect(publicPage.locator('#details').getByText('Sebagian', { exact: true })).toBeVisible();
  await tabs.last().press('Home');
  await expect(publicPage.getByRole('tabpanel', { name: 'Teks CV' })).toBeVisible();
  await publicPage.getByRole('tab', { name: 'Reaksi HR' }).click();
  const runHr = publicPage.getByRole('button', { name: 'Lihat reaksi HR' });
  await expect(runHr).toBeDisabled();
  await publicPage.getByLabel('Izinkan AI untuk permintaan ini').check();
  await runHr.click();
  await expect(publicPage.locator('.hr-card')).toHaveCount(3);
  await expect(publicPage.locator('.hr-card').first()).toContainText('Power BI');
  const quote = publicPage.locator('.hr-card[open] .hr-quote').first();
  await quote.click();
  await expect(publicPage.locator('.hr-source mark')).toHaveText(lines[3]);
  await expect(publicPage.getByRole('tabpanel', { name: 'Teks CV' })).toContainText(job.slice(job.indexOf('membuat')));
  await publicPage.getByRole('button', { name: 'Kembali ke Reaksi HR' }).click();
  await expect(quote).toBeFocused();
  await expect(publicPage.locator('#score')).toHaveText('81');
  expect(await publicPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.getByRole('button', { name: 'Edit Provider utama' }).click();
  await page.getByLabel('ID model').fill('invalid');
  await page.getByRole('button', { name: 'Simpan model' }).click();
  await expect(page.getByRole('status')).toHaveText('Model tersimpan.');
  await page.getByRole('button', { name: 'Edit Provider cadangan' }).click();
  await page.getByLabel('Aktif', { exact: true }).uncheck();
  await page.getByRole('button', { name: 'Simpan model' }).click();
  await expect(page.getByRole('status')).toHaveText('Model tersimpan.');
  await publicPage.getByLabel('Roasting CV', { exact: false }).uncheck();
  await publicPage.getByRole('button', { name: 'Cocokkan CV' }).click();
  await expect(publicPage.getByText('AI sedang tidak tersedia.', { exact: false })).toBeVisible();
  await expect(publicPage.locator('#score')).toHaveText('71');

  const logData = await (await page.request.get('/api/admin/logs?limit=20')).json();
  expect(logData.logs.some(entry => entry.extraction?.words === 34 && entry.extraction.chars > 200)).toBe(true);
  expect(logData.logs.some(entry => entry.extraction?.reused)).toBe(true);
  const rawLogs = JSON.stringify(logData);
  expect(logData.logs.find(item => item.mode === 'hr_reaction')).toMatchObject({
    aiStatus: 'success', improvementsCount: 3, aiAttempts: [], fileExt: null, aiProvider: null,
  });
  expect(rawLogs).not.toContain('Penggunaan SQL untuk dashboard');
  expect(rawLogs).not.toContain('rina.pdf');
  expect(rawLogs).not.toContain('Statistika');
  expect(rawLogs).not.toContain('test-openai-key');
  expect(rawLogs).not.toContain('test-anthropic-key');
  const fallbackLog = logData.logs.find(entry => entry.aiStatus === 'fallback');
  expect(fallbackLog.aiAttempts[0].status).toBe('invalid_response');
  const parallelMatchLog = logData.logs.find(entry => entry.mode === 'match' && entry.aiStatus === 'success');
  expect(parallelMatchLog.aiAttempts).toHaveLength(2);
  expect(parallelMatchLog.aiAttempts[0]).toMatchObject({ task: 'review', provider: 'Provider utama', status: 'ok', httpStatus: 200, aiScore: 88 });
  expect(parallelMatchLog.aiAttempts[1]).toMatchObject({ task: 'keywords', provider: 'Provider utama', status: 'ok', httpStatus: 200, mappedKeywordsCount: 5 });
  const failoverLog = logData.logs.find(entry => entry.mode === 'review' && entry.aiStatus === 'success' && entry.aiAttempts.length === 2);
  expect(failoverLog.aiAttempts[0]).toMatchObject({ provider: 'Provider utama', status: 'http_error', httpStatus: 503 });
  expect(failoverLog.aiAttempts[1]).toMatchObject({ provider: 'Provider cadangan', status: 'ok', httpStatus: 200, aiScore: 88 });
  expect(failoverLog.fileExt).toBe('pdf');
  expect(failoverLog.fileSize).toBeGreaterThan(0);

  await page.locator('#refresh-logs').click();
  await expect(page.locator('#analysis-logs')).toBeVisible();
  await expect(page.locator('#log-list')).toContainText('Fallback AI');
  await expect(page.locator('#log-list')).toContainText('HTTP 503');
  await page.locator('#log-filter').selectOption('ai_error');
  await expect(page.locator('#log-list')).toContainText('JSON tidak valid');

  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Hapus Provider utama' }).click();
  await expect(page.getByRole('button', { name: 'Edit Provider utama' })).toHaveCount(0);
  await publicPage.reload();
  await expect(publicPage.getByLabel('Gunakan AI')).toBeHidden();
  await page.getByRole('button', { name: 'Keluar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Masuk admin' })).toBeVisible();
  expect((await page.request.get('/api/admin/session')).status()).toBe(401);
});

test('aturan format ATS memvalidasi tanggal, kebersihan teks, dan tanpa batas panjang kata', async () => {
  const validCv = [
    'Budi Santoso',
    'budi@example.com',
    'Pengalaman Kerja',
    'Staff Operasional, PT Maju (Jan 2023 - Sekarang)',
    'Mengelola 120 pelanggan per minggu dengan tingkat kepuasan 95%.',
    'Pendidikan',
    'S1 Manajemen, Universitas Nusantara (Agu 2018 - Jul 2022)',
    'Keahlian',
    'Excel, Manajemen Operasional, Layanan Pelanggan'
  ].join('\n');
  const cleanReport = analyze(validCv, 'review');
  expect(cleanReport.score).toBe(100);
  expect(cleanReport.checks.some(c => c.label === 'Panjang isi')).toBe(false);
  expect(cleanReport.improvements).toHaveLength(0);

  const nonAtsCv = validCv + '\nAgama: Contoh\nExcel ★★★★☆';
  const flaggedReport = analyze(nonAtsCv, 'review');
  const atsCheck = flaggedReport.checks.find(c => c.label === 'Format teks ATS');
  expect(atsCheck.met).toBe(false);
  expect(atsCheck.advice).toContain('simbol bintang');
  expect(atsCheck.advice).toContain('data pribadi');
});

test('roasting CV berjalan lewat API terpisah pada mode review dan match', async ({ page, request }) => {
  const roastRequests = [];
  page.on('request', req => {
    if (req.url().endsWith('/api/roast')) {
      expect(req.postDataBuffer().toString()).toContain('name="token"');
      expect(req.postDataBuffer().toString()).not.toContain('filename=');
      roastRequests.push(req.method());
    }
  });

  await page.goto('/');
  await page.getByLabel('File CV').setInputFiles(pdfFile);
  await page.getByLabel('Roasting CV', { exact: false }).check();
  await page.getByRole('button', { name: 'Analisis CV' }).click();
  await expect(page.locator('#score')).toHaveText('90');
  await expect(page.locator('#roast-panel')).toBeVisible();
  await expect(page.locator('#roast-panel')).toContainText('ATURAN ROAST');
  await expect(page.locator('#roast-points li')).toHaveCount(1);
  await expect(page.locator('#roast-closing')).toContainText('REAL TALK');
  expect(roastRequests).toEqual(['POST']);

  await page.getByRole('radio', { name: 'Cocokkan lowongan' }).check();
  await page.getByLabel('Deskripsi lowongan').fill(job);
  await page.getByRole('button', { name: 'Cocokkan CV' }).click();
  await expect(page.locator('#score')).toHaveText('71');
  await expect(page.locator('#roast-panel')).toContainText('ROAST // KECOCOKAN LOWONGAN');
  await expect(page.locator('#roast-panel')).toContainText('power bi', { ignoreCase: true });
  expect(roastRequests).toEqual(['POST', 'POST']);

  const badMode = await request.post('/api/roast', { multipart: { mode: 'invalid', cv: pdfFile } });
  expect(badMode.status()).toBe(400);
  const shortJob = await request.post('/api/roast', { multipart: { mode: 'match', cv: pdfFile, job: 'Pendek' } });
  expect(shortJob.status()).toBe(400);
});

test('unduh laporan PDF berjalan penuh di browser tanpa hit server dan menghasilkan PDF valid', async ({ page }) => {
  await page.goto('/');
  const cv = pdf([
    'Rina Putri', 'Status pernikahan: Contoh',
    'Membuat dashboard visualisasi data dengan SQL, Python, Excel dan Tableau.',
    'Menyusun laporan mingguan untuk tim pemasaran dan penjualan.'
  ]);
  await page.getByLabel('File CV').setInputFiles({ ...pdfFile, buffer: cv });
  await page.getByLabel('Roasting CV', { exact: false }).check();
  await page.getByRole('button', { name: 'Analisis CV' }).click();
  await expect(page.locator('#score')).toHaveText('1');
  const roastPoints = page.locator('#roast-points li p');
  await expect(roastPoints).toHaveCount(7);
  await expect(page.locator('#roast-points li').last()).toContainText('Format teks ATS');

  const networkAfterClick = [];
  page.on('request', req => {
    if (!req.url().startsWith('blob:')) networkAfterClick.push(req.url());
  });

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#download-pdf').click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^periksa-cv-review-rina-\d{4}-\d{2}-\d{2}\.pdf$/);
  expect(networkAfterClick).toEqual([]);

  const filePath = await download.path();
  const bytes = new Uint8Array(readFileSync(filePath));
  expect(Buffer.from(bytes.slice(0, 8)).toString('ascii')).toBe('%PDF-1.4');

  const task = getDocument({ data: bytes, useSystemFonts: true, disableFontFace: true });
  const parsed = await task.promise;
  expect(parsed.numPages).toBeGreaterThanOrEqual(1);
  let extracted = '';
  for (let p = 1; p <= parsed.numPages; p++) {
    const content = await (await parsed.getPage(p)).getTextContent();
    extracted += content.items.map(item => ('str' in item ? item.str : '')).join(' ') + '\n';
  }
  await task.destroy();
  extracted = extracted.replace(/\s+/g, ' ');
  expect(extracted).toContain('Periksa CV');
  expect(extracted).toContain('SKOR 1/100');
  for (const point of await roastPoints.allTextContents()) {
    expect(extracted).toContain(point);
  }
  expect(extracted).toContain('Format tanggal');
  expect(extracted).toContain('REAL TALK');
  expect(extracted).not.toContain('NASKAH CV');
  expect(extracted).not.toContain('Teks CV dengan tanda koreksi');
  await expect(page.locator('#export-note')).toContainText('tidak disimpan di server');
});

test('halaman alur kerja merender 4 ilustrasi Lottie 2D tanpa galat CSP dan responsif di ponsel', async ({ page }) => {
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => consoleErrors.push(err.message));

  await page.goto('/cara-kerja');
  await expect(page.getByRole('heading', { name: /Bagaimana Periksa CV memproses dokumen Anda/ })).toBeVisible();
  await expect(page.locator('.lottie-viewport svg')).toHaveCount(4);

  const toggle = page.locator('#toggle-all-motion');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('radio', { name: 'Aturan dasar' }).check();
  await expect(page.locator('#compare-panel')).toContainText('100% skor 7 aturan format ATS');
  await page.getByRole('radio', { name: 'Hybrid AI + Roasting' }).check();
  await expect(page.locator('#compare-panel')).toContainText('proses roasting terpisah');
  await expect(page.locator('main')).not.toContainText('/api/');

  await page.setViewportSize({ width: 375, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(consoleErrors).toEqual([]);
});

test('maksimal 10 model saat beberapa permintaan disimpan bersamaan', async ({ request }) => {
  const login = await request.post('/api/admin/login', { data: { email, password } });
  expect(login.status()).toBe(200);
  const path = '/api/admin/providers';
  const initial = (await (await request.get(path)).json()).providers;
  const responses = await Promise.all(Array.from({ length: 12 }, (_, index) => request.post(path, {
    data: {
      name: 'Model uji ' + index, protocol: 'openai', baseUrl: 'https://example.test/v1',
      model: 'test', apiKey: 'mock-key', enabled: false, priority: 1
    }
  })));
  const saved = responses.filter(response => response.status() === 201);
  try {
    expect(saved).toHaveLength(10 - initial.length);
    expect(responses.filter(response => response.status() === 409)).toHaveLength(12 - saved.length);
    expect((await (await request.get(path)).json()).providers).toHaveLength(10);
  } finally {
    for (const response of saved) await request.delete(path + '/' + (await response.json()).id);
    await request.post('/api/admin/logout');
  }
});

test('OCR lokal menampilkan peringatan ATS di layar dan PDF serta memakai token sekali pakai', async ({ page, request }) => {
  test.skip(!installed, 'Perlu Poppler dan Tesseract ind+eng');
  await page.goto('/');
  await page.getByLabel('File CV').setInputFiles({ ...pdfFile, buffer: scannedPdf() });
  await page.getByLabel('Roasting CV', { exact: false }).check();
  const analysis = page.waitForResponse(res => res.url().endsWith('/api/analyze'));
  await page.getByRole('button', { name: 'Analisis CV' }).click();
  const { roastToken } = await (await analysis).json();
  expect(roastToken).toBeTruthy();
  await expect(page.locator('#result .notice').filter({ hasText: 'OCR' })).toBeVisible();
  await expect(page.locator('#roast-points li').first()).toBeVisible();
  const replay = await request.post('/api/roast', { multipart: { mode: 'review', token: roastToken } });
  expect(replay.status()).toBe(410);
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download-pdf').click()]);
  const task = getDocument({ data: new Uint8Array(readFileSync(await download.path())), useSystemFonts: true, disableFontFace: true });
  try {
    const first = await (await task.promise).getPage(1);
    const content = await first.getTextContent();
    expect(content.items.map(item => item.str).join(' ')).toContain('OCR');
  } finally {
    await task.destroy();
  }
});

test('Reaksi HR mandiri menjaga izin, sesi, hasil parsial dan laporan dasar', async ({ request, page }) => {
  // This browser simulates a separate visitor behind the local test proxy.
  await page.setExtraHTTPHeaders({ 'X-Forwarded-For': '192.0.2.20' });
  await request.post('/api/admin/login', { data: { email, password } });
  const path = '/api/admin/providers';
  const config = {
    name: 'Uji HR', protocol: 'openai', baseUrl: 'http://127.0.0.1:43620/v1',
    model: 'partial', apiKey: 'test-openai-key', enabled: true, priority: 1
  };
  const saved = await request.post(path, { data: config });
  expect(saved.status()).toBe(201);
  const url = path + '/' + (await saved.json()).id;
  const change = async model => expect((await request.put(url, { data: { ...config, model } })).ok()).toBe(true);
  const endpoint = '/api/hr-reaction';
  const run = async () => {
    await page.getByLabel('Izinkan AI untuk permintaan ini').check();
    await page.locator('.hr-panel .primary').click();
  };
  const tab = page.getByRole('tab', { name: 'Reaksi HR' });
  const headers = page.locator('.hr-card');
  const consent = { consent: 'true', mode: 'review' };
  try {
    expect((await request.post(endpoint, { multipart: { cv: pdfFile, mode: 'review' } })).status()).toBe(403);
    expect((await request.post(endpoint, { multipart: { ...consent, token: 'expired' } })).status()).toBe(410);
    expect((await request.post(endpoint, { multipart: { ...consent, cv: pdfFile, mode: 'match', job: 'Data Analyst' } })).status()).toBe(422);
    const contacts = pdf(['Nama: Rina Putri', 'Alamat: Jalan Mawar Kota Jakarta Selatan Indonesia',
      'Email: rina@example.com', 'Tanggal lahir: satu januari', 'Nomor HP: 081234567890']);
    expect((await request.post(endpoint, { multipart: { ...consent, cv: { ...pdfFile, buffer: contacts } } })).status()).toBe(422);

    await page.goto('/');
    await page.getByLabel('File CV').setInputFiles(pdfFile);
    const analyzed = page.waitForResponse('**/api/analyze');
    await page.getByRole('button', { name: 'Analisis CV' }).click();
    const { hrSession } = await (await analyzed).json();
    await tab.click();
    await expect(page.getByRole('tab', { name: 'Teks CV' })).toHaveCount(0);
    await request.delete('/api/hr-session', { data: { token: hrSession.token } });
    await run();
    await expect(headers).toHaveCount(2);
    await expect(page.locator('.hr-loading')).toContainText('2 dari 3');
    await expect(page.locator('.hr-waiting')).toContainText('Penilai bidang');
    const quote = page.locator('.hr-card[open] .hr-quote').first();
    await expect(quote).toBeVisible();
    await expect(page.locator('.hr-panel .notice')).toContainText('Penilai bidang');
    await quote.click();
    await expect(page.locator('.hr-source mark')).toHaveText(lines[3]);
    await page.getByRole('button', { name: 'Kembali ke Reaksi HR' }).click();
    await change('repair');
    await run();
    await expect(headers).toHaveCount(3);
    await expect(page.locator('#score')).toHaveText('90');
    await change('facts');
    const recovered = await request.post(endpoint, {
      headers: { Accept: 'application/x-ndjson' }, multipart: { ...consent, cv: pdfFile },
    });
    expect(recovered.ok()).toBe(true);
    const snapshots = (await recovered.text()).trim().split('\n').map(line => JSON.parse(line));
    expect(snapshots[0]).toMatchObject({ done: false, status: 'partial', reactions: [{ role: 'hr_recruiter' }] });
    expect(snapshots.at(-1)).toMatchObject({ done: true, status: 'complete', issues: {}, factIssues: {} });
    expect(snapshots.at(-1).reactions.map(card => card.role)).toEqual(['hr_recruiter', 'hiring_manager', 'domain_interviewer']);
    expect(JSON.stringify(snapshots)).not.toContain('77%');
    await page.getByRole('radio', { name: 'Cocokkan lowongan' }).check();
    await page.getByLabel('Deskripsi lowongan').fill('Senior Data Analyst untuk PT Contoh Jakarta');
    await page.getByRole('button', { name: 'Cocokkan CV' }).click();
    await tab.click();
    await page.getByRole('button', { name: 'Pakai mode umum' }).click();
    await change('length');
    await run();
    await expect(page.locator('.hr-panel .notice')).toContainText('belum tersedia');
    await expect(page.locator('#download-pdf')).toBeEnabled();
    await expect(page.locator('#score')).toBeVisible();

    let release;
    const wait = new Promise(resolve => { release = resolve; });
    await page.route('**/api/hr-reaction', async route => {
      await wait;
      await route.fulfill({ json: { status: 'complete', reactions: [] } }).catch(() => {});
    });
    const pending = page.waitForRequest('**/api/hr-reaction');
    await run();
    await pending;
    await page.getByLabel('Deskripsi lowongan').fill(job);
    release();
    await expect(page.locator('#result')).toHaveCount(0);
    await page.getByRole('button', { name: 'Cocokkan CV' }).click();
    await tab.click();
    await expect(headers).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Lihat reaksi HR' })).toBeDisabled();
  } finally {
    await request.delete(url);
    await request.post('/api/admin/logout');
  }
});
