import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { inTransaction, openStore } from './database.js';
import { decryptKey, encryptionKey } from './store.js';

const tables = {
  admins: ['id', 'email', 'password_hash'],
  sessions: ['token_hash', 'admin_id', 'expires_at'],
  providers: ['id', 'name', 'protocol', 'base_url', 'model', 'key_cipher', 'priority', 'enabled']
};

async function copyData(connection, source) {
  for (const table of Object.keys(tables)) {
    const [rows] = await connection.query(`SELECT 1 FROM ${table} LIMIT 1 FOR UPDATE`);
    if (rows.length) throw new Error('Database MySQL tujuan harus kosong. Data tidak diubah.');
  }
  const key = encryptionKey();
  const counts = [];
  for (const [table, columns] of Object.entries(tables)) {
    const fields = columns.join(', ');
    const placeholders = columns.map(() => '?').join(', ');
    const rows = source.prepare(`SELECT ${fields} FROM ${table}`).all();
    for (const row of rows) {
      if (table === 'providers') {
        try {
          decryptKey(row.key_cipher, key);
        } catch {
          throw new Error('Model tidak dapat didekripsi. Gunakan PROVIDER_ENCRYPTION_KEY yang lama.');
        }
      }
      await connection.execute(`INSERT INTO ${table} (${fields}) VALUES (${placeholders})`,
        columns.map(column => row[column]));
    }
    counts.push(`${rows.length} ${table}`);
  }
  return counts.join(', ');
}

async function migrate() {
  const path = process.argv[2] || resolve(process.env.DATA_DIR || 'data', 'app.sqlite');
  const source = new DatabaseSync(path, { readOnly: true });
  try {
    source.exec('BEGIN');
    const db = await openStore();
    try {
      const counts = await inTransaction(db, connection => copyData(connection, source));
      console.log('Migrasi ke MySQL selesai.', counts);
    } finally {
      await db.end();
    }
  } finally {
    source.close();
  }
}

migrate().catch(error => {
  console.error('Migrasi gagal.', error.code || error.message);
  process.exitCode = 1;
});
