import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { inTransaction } from './database.js';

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

export async function login(db, email, password, previousToken) {
  return inTransaction(db, async connection => {
    const [[admin]] = await connection.execute('SELECT * FROM admins WHERE email = ? FOR UPDATE', [email]);
    if (!passwordMatches(password, admin?.password_hash)) return null;

    const token = randomBytes(32).toString('hex');
    await revokeSession(connection, previousToken);
    await connection.execute('DELETE FROM sessions WHERE expires_at <= ?', [Date.now()]);
    await connection.execute('INSERT INTO sessions (token_hash, admin_id, expires_at) VALUES (?, ?, ?)',
      [fingerprint(token), admin.id, Date.now() + SESSION_AGE]);
    return { email: admin.email, token };
  });
}

export async function sessionAdmin(db, token) {
  if (!/^[a-f0-9]{64}$/.test(token ?? '')) return null;
  const [[admin]] = await db.execute(
    `SELECT admins.id, admins.email FROM sessions JOIN admins ON admins.id = sessions.admin_id
     WHERE token_hash = ? AND expires_at > ?`, [fingerprint(token), Date.now()]);
  return admin ?? null;
}

export async function revokeSession(db, token) {
  if (token) await db.execute('DELETE FROM sessions WHERE token_hash = ?', [fingerprint(token)]);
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

export async function hasEnabledProvider(db) {
  const [rows] = await db.execute('SELECT id FROM providers WHERE enabled = 1 LIMIT 1');
  return rows.length > 0;
}

export async function deleteProvider(db, id) {
  const [result] = await db.execute('DELETE FROM providers WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

export async function providerList(db, enabledOnly = false) {
  const [providers] = await db.execute('SELECT * FROM providers' + (enabledOnly ? ' WHERE enabled = 1' : '') + ' ORDER BY priority, id');
  return providers;
}

export async function findProvider(db, id) {
  const [[provider]] = await db.execute('SELECT * FROM providers WHERE id = ?', [id]);
  return provider ?? null;
}

export function publicProvider({ id, name, protocol, base_url, model, priority, enabled }) {
  return { id, name, protocol, baseUrl: base_url, model, priority, enabled: Boolean(enabled) };
}
