import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const SESSION_AGE = 8 * 60 * 60 * 1000;
const dummyHash = '0'.repeat(32) + ':' + '0'.repeat(128);

export function passwordHash(password) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}

export function passwordMatches(password, stored) {
  const [salt, hash] = (stored ?? dummyHash).split(':');
  const match = timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
  return Boolean(stored && match);
}

function fingerprint(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function openStore(directory = process.env.DATA_DIR || './data') {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(resolve(directory, 'app.sqlite'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY CHECK(id = 1), email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS providers (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, protocol TEXT NOT NULL, base_url TEXT NOT NULL,
      model TEXT NOT NULL, key_cipher TEXT NOT NULL, priority INTEGER NOT NULL, enabled INTEGER NOT NULL
    );
  `);
  return db;
}

export function createSession(db, adminId) {
  const token = randomBytes(32).toString('hex');
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(fingerprint(token), adminId, Date.now() + SESSION_AGE);
  return token;
}

export function sessionAdmin(db, token) {
  if (!/^[a-f0-9]{64}$/.test(token ?? '')) return null;
  return db.prepare('SELECT admins.id, admins.email FROM sessions JOIN admins ON admins.id = sessions.admin_id WHERE token_hash = ? AND expires_at > ?')
    .get(fingerprint(token), Date.now());
}

export function revokeSession(db, token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(fingerprint(token));
}

export function encryptionKey() {
  const key = process.env.PROVIDER_ENCRYPTION_KEY;
  return /^[a-f\d]{64}$/i.test(key ?? '') ? Buffer.from(key, 'hex') : null;
}

export function encryptKey(secret, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(part => part.toString('hex')).join(':');
}

export function decryptKey(value, key) {
  const [iv, tag, encrypted] = value.split(':').map(part => Buffer.from(part, 'hex'));
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

export function providerList(db, enabledOnly = false) {
  return db.prepare('SELECT * FROM providers' + (enabledOnly ? ' WHERE enabled = 1' : '') + ' ORDER BY priority, id').all();
}

export function publicProvider({ id, name, protocol, base_url, model, priority, enabled }) {
  return { id, name, protocol, baseUrl: base_url, model, priority, enabled: Boolean(enabled) };
}
