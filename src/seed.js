import { openStore, passwordHash } from './store.js';

const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? '';
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128) {
  console.error('Isi ADMIN_EMAIL yang valid dan ADMIN_PASSWORD sepanjang 12–128 karakter.');
  process.exit(1);
}

const db = openStore();
try {
  db.exec('BEGIN IMMEDIATE');
  db.prepare('INSERT INTO admins VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email, password_hash = excluded.password_hash')
    .run(email, passwordHash(password));
  db.exec('DELETE FROM sessions; COMMIT;');
  console.log('Akun admin siap digunakan.');
} finally {
  db.close();
}
