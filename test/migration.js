import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import mysql from 'mysql2/promise';
import { databaseOptions, openStore } from '../src/database.js';
import { listAnalysisLogs, recordAnalysisLog } from '../src/logs.js';
import { encryptKey, passwordHash, passwordMatches, providerList, sessionAdmin } from '../src/store.js';
import { createTestDatabase } from './mysql.js';

test('Migrasi SQLite ke MySQL mempertahankan data, menolak konflik, dan mendukung seeding ulang', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'periksa-cv-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const key = randomBytes(32);
  const token = randomBytes(32).toString('hex');
  const email = 'admin@example.test';
  const hash = passwordHash(randomBytes(32).toString('hex'));
  const cipher = encryptKey('mock-provider-key', key);
  const source = new DatabaseSync(join(dir, 'app.sqlite'));
  source.exec(`
    CREATE TABLE admins (id, email, password_hash);
    CREATE TABLE sessions (token_hash, admin_id, expires_at);
    CREATE TABLE providers (id, name, protocol, base_url, model, key_cipher, priority, enabled);
  `);
  source.prepare('INSERT INTO admins VALUES (1, ?, ?)').run(email, hash);
  source.prepare('INSERT INTO sessions VALUES (?, 1, ?)').run(createHash('sha256').update(token).digest('hex'), Date.now() + 60000);
  source.prepare('INSERT INTO providers VALUES (7, ?, ?, ?, ?, ?, 4, 1)')
    .run('Model 🌱', 'openai', 'https://example.test/v1', 'test', cipher);
  source.close();

  const database = await createTestDatabase();
  const db = await mysql.createConnection(databaseOptions(database.env));
  try {
    const env = { ...database.env, DATA_DIR: dir, PROVIDER_ENCRYPTION_KEY: key.toString('hex') };
    const run = (script, extra) => spawnSync(process.execPath, [script], { env: { ...env, ...extra }, encoding: 'utf8' });
    const migrate = 'src/migrate-sqlite.js';
    const failed = run(migrate, { PROVIDER_ENCRYPTION_KEY: randomBytes(32).toString('hex') });
    assert.equal(failed.status, 1);
    assert.match(failed.stderr, /PROVIDER_ENCRYPTION_KEY/);
    assert.equal((await db.query('SELECT id FROM admins'))[0].length, 0);

    const imported = run(migrate);
    assert.equal(imported.status, 0, imported.stderr);
    assert.equal((await sessionAdmin(db, token)).email, email);
    assert.equal((await db.query('SELECT password_hash FROM admins'))[0][0].password_hash, hash);
    const [provider] = await providerList(db, true);
    assert.equal(provider.id, 7);
    assert.equal(provider.name, 'Model 🌱');
    assert.equal(provider.key_cipher, cipher);
    const repeated = run(migrate);
    assert.equal(repeated.status, 1);
    assert.match(repeated.stderr, /harus kosong/);

    const password = randomBytes(16).toString('hex');
    const seeded = run('src/seed.js', { ADMIN_EMAIL: 'baru@example.test', ADMIN_PASSWORD: password });
    assert.equal(seeded.status, 0, seeded.stderr);
    assert.equal(await sessionAdmin(db, token), null);
    const [admins] = await db.query('SELECT * FROM admins');
    assert.equal(admins.length, 1);
    assert.equal(admins[0].email, 'baru@example.test');
    assert.ok(passwordMatches(password, admins[0].password_hash));
    assert.deepEqual(await providerList(db), [provider]);
  } finally {
    await db.end();
    await database.close();
  }
});

test('Log lama dan baru menyimpan statistik tanpa ALTER saat startup', async t => {
  const database = await createTestDatabase();
  t.after(() => database.close());
  const attempts = [{ task: 'review', status: 'ok' }];
  const extraction = { method: 'ocr', words: 34, chars: 258 };
  for (const separate of [true, false]) {
    const db = await openStore(database.env);
    try {
      assert.equal(db.hasExtractionColumn, separate);
      await recordAnalysisLog(db, { status: 'ok', httpStatus: 200, aiAttempts: attempts });
      await recordAnalysisLog(db, { status: 'ok', httpStatus: 200, aiAttempts: attempts, extraction });
      await recordAnalysisLog(db, { status: 'error', httpStatus: 422, extraction });
      const { logs } = await listAnalysisLogs(db);
      assert.deepEqual(logs[0].aiAttempts, []);
      assert.deepEqual(logs[0].extraction, extraction);
      assert.deepEqual(logs[1].aiAttempts, attempts);
      assert.deepEqual(logs[1].extraction, extraction);
      assert.deepEqual(logs[2].aiAttempts, attempts);
      assert.equal(logs[2].extraction, null);
      if (separate) await db.query('ALTER TABLE analysis_logs DROP COLUMN extraction');
    } finally {
      await db.end();
    }
  }
});
