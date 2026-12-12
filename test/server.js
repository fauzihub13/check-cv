import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';

const data = mkdtempSync(join(tmpdir(), 'periksa-cv-e2e-'));
const env = {
  ...process.env, NODE_ENV: 'test', HOST: '127.0.0.1', PORT: '43619', DATA_DIR: data,
  ADMIN_EMAIL: 'admin@example.test', ADMIN_PASSWORD: 'KataSandi-Uji-2026',
  PROVIDER_ENCRYPTION_KEY: '67'.repeat(32), TRUST_PROXY_HOPS: ''
};
const mock = createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const payload = JSON.parse(Buffer.concat(chunks));
    const input = JSON.parse(payload.messages.find(message => message.role === 'user').content);
    res.setHeader('Content-Type', 'application/json');
    if (payload.model === 'offline') {
      res.writeHead(503).end('{}');
      return;
    }
    const anthropic = req.url === '/v1/messages' &&
      req.headers['x-api-key'] === 'test-anthropic-key' && req.headers['anthropic-version'] === '2023-06-01' &&
      payload.max_tokens && payload.system;
    const openai = req.url === '/v1/chat/completions' && req.headers.authorization === 'Bearer test-openai-key' &&
      payload.messages.some(message => message.role === 'system');
    if ((!anthropic && !openai) || !input.cv.includes('SQL') || !input.rules.score ||
        (input.mode === 'match' && !input.job.includes('Tableau'))) {
      res.writeHead(400).end('{}');
      return;
    }
    const review = JSON.stringify(payload.model === 'invalid' ? { score: 101 } : {
      score: 88,
      summary: anthropic ? 'Analisis dari Anthropic.' : 'Analisis dari OpenAI.',
      improvements: [{ label: 'Rincikan proyek', advice: 'Sebutkan skala proyek SQL secara spesifik.' }]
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
  rmSync(data, { recursive: true, force: true });
}
