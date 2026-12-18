import { spawn, spawnSync } from 'node:child_process';
import { createTestDatabase } from './mysql.js';
import { createServer } from 'node:http';
import { once } from 'node:events';

const database = await createTestDatabase();
const env = {
  ...process.env, ...database.env, NODE_ENV: 'test', HOST: '127.0.0.1', PORT: '43619',
  ADMIN_EMAIL: 'admin@example.test', ADMIN_PASSWORD: 'KataSandi-Uji-2026',
  PROVIDER_ENCRYPTION_KEY: '67'.repeat(32), TRUST_PROXY_HOPS: '1'
};
const mock = createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const payload = JSON.parse(Buffer.concat(chunks));
    const userContent = payload.messages.find(message => message.role === 'user')?.content ?? '';
    res.setHeader('Content-Type', 'application/json');
    if (payload.model === 'offline') {
      res.writeHead(503).end(JSON.stringify({ error: { message: 'Model sedang offline.' } }));
      return;
    }
    const anthropic = req.url === '/v1/messages' &&
      req.headers['x-api-key'] === 'test-anthropic-key' && req.headers['anthropic-version'] === '2023-06-01' &&
      payload.max_tokens && payload.system;
    const openai = req.url === '/v1/chat/completions' && req.headers.authorization === 'Bearer test-openai-key' &&
      payload.messages.some(message => message.role === 'system');
    if (!anthropic && !openai) {
      res.writeHead(401).end(JSON.stringify({ error: { message: 'Kunci API tidak valid.' } }));
      return;
    }
    if (userContent === 'Balas: OK') {
      res.end(JSON.stringify(anthropic
        ? { content: [{ type: 'text', text: 'OK' }] }
        : { choices: [{ message: { content: 'OK' } }] }));
      return;
    }
    if (openai && (payload.response_format?.type !== 'json_object' || payload.max_tokens !== undefined || payload.max_completion_tokens !== undefined)) {
      res.writeHead(400).end(JSON.stringify({ error: { message: 'OpenAI payload harus mengirim response_format json_object tanpa batas max_tokens.' } }));
      return;
    }
    const input = JSON.parse(userContent);
    const systemPrompt = anthropic
      ? payload.system
      : (payload.messages.find(message => message.role === 'system')?.content ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.currentDate ?? '') || !systemPrompt.includes(input.currentDate)) {
      res.writeHead(400).end('{}');
      return;
    }
    if (input.task === 'hr_reaction') {
      const source = input.cv.find(item => item.text.includes('dashboard'));
      if (!source || !input.roles.length || /Rina|@|example.com/.test(userContent) || input.mode === 'review' && input.job.length) {
        res.writeHead(400).end('{}');
        return;
      }
      const questions = {
        hr_recruiter: 'Apa peran Anda dalam membuat dashboard?',
        hiring_manager: 'Siapa yang memakai dashboard ini?',
        domain_interviewer: 'Bagaimana Anda memvalidasi data dari SQL?',
      };
      if (payload.model === 'partial' && input.roles[0] === 'domain_interviewer') {
        await new Promise(resolve => setTimeout(resolve, 750));
      }
      const reactions = input.roles.map(role => ({
        role, impression: 'Penggunaan SQL untuk dashboard disebutkan.',
        strength: payload.model === 'facts' && role !== 'hr_recruiter' && !input.corrections[role]?.includes('strength')
          ? 'Penjualan naik 77%.' : 'Alat visualisasi data sudah terlihat.',
        concern: null,
        question: questions[role], action: 'Perjelas langkah Anda saat menyiapkan dashboard.',
        cv_refs: [role === 'domain_interviewer' && (payload.model === 'partial' ||
          (payload.model === 'repair' && !input.corrections[role])) ? 'cv_fake' : source.id],
        job_refs: input.job.length ? [input.job[0].id] : [],
      }));
      const content = JSON.stringify({ reactions });
      res.end(JSON.stringify(anthropic ? { content: [{ type: 'text', text: content }], stop_reason: 'end_turn' } : {
        choices: [{ message: { content, refusal: payload.model === 'refuse' ? 'no' : null },
          finish_reason: payload.model === 'length' ? 'length' : 'stop' }]
      }));
      return;
    }
    if (input.task === 'roast') {
      if (!input.cv.includes('SQL') || (input.mode === 'match' && !input.job.includes('Tableau'))) {
        res.writeHead(400).end('{}');
        return;
      }
      const roasted = JSON.stringify(payload.model === 'invalid' ? { points: [] } : {
        headline: input.mode === 'match'
          ? 'CV lo nyambung setengah doang, Power BI-nya ngilang ke mana bro?'
          : 'CV lo udah kece sih, tapi tanggal pengalaman bolong kayak janji manis.',
        heatLevel: input.mode === 'match' ? 'Menohok' : 'Pedas',
        summary: input.mode === 'match'
          ? 'Buat lowongan analis data ini lo udah bawa SQL sama Tableau, tapi syarat Power BI sama judul posisi masih absen.'
          : 'Isi CV lo sebenernya punya daging, cuma gaya nulisnya masih kurang greget buat bikin HRD langsung jatuh cinta.',
        points: [
          {
            topic: input.mode === 'match' ? 'Power BI absen' : 'Tanggal pengalaman hilang',
            roast: input.mode === 'match'
              ? 'Lowongan nyari Power BI tapi di CV lo gak ada sama sekali, rekruter bisa mikir lo belum siap tempur.'
              : 'Gak ada format Bulan Tahun bikin ATS bingung ngitung jam terbang lo berapa lama.'
          },
          {
            topic: 'Cerita dampak kurang nampol',
            roast: 'Jangan cuma nyebut alat doang, kasih tau hasil nyatanya biar gak kelihatan kayak daftar belanja.'
          }
        ],
        closing: 'Real talk: poles dua hal ini sekarang juga sebelum lo kirim lamaran lagi.'
      });
      res.end(JSON.stringify(anthropic ? { content: [{ type: 'text', text: roasted }] } : {
        choices: [{ message: { content: roasted } }]
      }));
      return;
    }
    if (input.task === 'keyword_mapping') {
      if (!input.cv.includes('SQL') || !input.job.includes('Tableau')) {
        res.writeHead(400).end('{}');
        return;
      }
      const mapped = JSON.stringify(payload.model === 'invalid' ? { mappings: [] } : {
        jobKeywords: ['Analis Data', 'Dashboard Tableau', 'SQL', 'Python', 'Power BI'],
        cvKeywords: ['SQL', 'Python', 'Excel', 'Tableau', 'Visualisasi data', 'Otomasi data'],
        mappings: [
          {
            jobKeyword: 'Dashboard Tableau',
            cvKeyword: 'dashboard visualisasi data ... Tableau',
            status: 'matched',
            note: 'Sudah cocok dan langsung kelihatan di bagian pengalamanmu.'
          },
          {
            jobKeyword: 'SQL',
            cvKeyword: 'SQL',
            status: 'matched',
            note: 'Skill SQL sudah tertulis jelas di pengalaman dan keahlianmu.'
          },
          {
            jobKeyword: 'Python',
            cvKeyword: 'Python',
            status: 'matched',
            note: 'Skill Python sudah muncul rapi di CV kamu.'
          },
          {
            jobKeyword: 'Analis Data',
            cvKeyword: 'S1 Statistika / otomasi data',
            status: 'partial',
            note: 'Latar belakangmu nyambung, tapi istilah Analis Data belum disebut langsung di CV.'
          },
          {
            jobKeyword: 'Power BI',
            cvKeyword: null,
            status: 'missing',
            note: 'Belum ada di CV. Kalau pernah pakai, tambahin di proyek atau keahlian ya.'
          }
        ]
      });
      res.end(JSON.stringify(anthropic ? { content: [{ type: 'text', text: mapped }] } : {
        choices: [{ message: { content: mapped } }]
      }));
      return;
    }
    if (!input.cv.includes('SQL') || !input.rules.score ||
        (input.mode === 'match' && !input.job.includes('Tableau'))) {
      res.writeHead(400).end('{}');
      return;
    }
    const review = JSON.stringify(payload.model === 'invalid' ? { score: 101 } : {
      score: 88,
      summary: anthropic ? 'Analisis dari Anthropic.' : 'Analisis dari OpenAI.',
      improvements: [{
        label: 'Rincikan proyek',
        quote: 'Membuat dashboard visualisasi data dengan SQL, Python, Excel dan Tableau.',
        replacement: 'Membuat dashboard visualisasi data SQL dan Tableau yang dipakai tim untuk memantau laporan mingguan.',
        reason: 'Kalimat lama hanya menyebut alat tanpa konteks pemakaian atau dampaknya.'
      }]
    });
    res.end(JSON.stringify(anthropic ? { content: [{ type: 'text', text: review }] } : {
      choices: [{ message: { content: review } }]
    }));
  } catch {
    res.writeHead(400).end('{}');
  }
});

let app;
try {
  mock.listen(43620, '127.0.0.1');
  await once(mock, 'listening');
  const seed = spawnSync(process.execPath, ['src/seed.js'], { env, stdio: 'inherit' });
  if (seed.status !== 0) throw new Error('Could not seed test admin');
  app = spawn(process.execPath, ['src/server.js'], { env, stdio: 'inherit' });
  const stop = () => app.kill();
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  const [code] = await once(app, 'exit');
  process.exitCode = code ?? 0;
} finally {
  mock.closeAllConnections();
  mock.close();
  await database.close();
}
