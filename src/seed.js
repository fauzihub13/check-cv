import { inTransaction, openStore } from './database.js';
import { passwordHash } from './store.js';

const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? '';
if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128) {
  console.error('Isi ADMIN_EMAIL yang valid dan ADMIN_PASSWORD sepanjang 12–128 karakter.');
  process.exit(1);
}

const db = await openStore();
try {
  const hash = passwordHash(password);
  await inTransaction(db, async connection => {
    await connection.execute(
      `INSERT INTO admins (id, email, password_hash) VALUES (1, ?, ?)
       ON DUPLICATE KEY UPDATE email = ?, password_hash = ?`, [email, hash, email, hash]
    );
    await connection.execute('DELETE FROM sessions');
  });
  console.log('Akun admin siap digunakan.');
} finally {
  await db.end();
}
