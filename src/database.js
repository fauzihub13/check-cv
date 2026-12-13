import mysql from 'mysql2/promise';

const schema = [
  `CREATE TABLE IF NOT EXISTS admins (
    id TINYINT UNSIGNED PRIMARY KEY CHECK (id = 1),
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash CHAR(161) CHARACTER SET ascii NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash CHAR(64) CHARACTER SET ascii PRIMARY KEY,
    admin_id TINYINT UNSIGNED NOT NULL,
    expires_at BIGINT UNSIGNED NOT NULL,
    INDEX (expires_at),
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS providers (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    protocol VARCHAR(16) NOT NULL,
    base_url TEXT NOT NULL,
    model VARCHAR(160) NOT NULL,
    key_cipher TEXT CHARACTER SET ascii NOT NULL,
    priority SMALLINT UNSIGNED NOT NULL,
    enabled BOOLEAN NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
];

export function databaseOptions(env) {
  const port = Number(env.DB_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('DB_PORT tidak valid.');
  return {
    socketPath: env.DB_SOCKET || undefined,
    host: env.DB_HOST || '127.0.0.1',
    port,
    user: env.DB_USER || 'periksa_cv',
    password: env.DB_PASSWORD || '',
    database: env.DB_NAME || 'periksa_cv',
    charset: 'utf8mb4',
    ssl: env.DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined
  };
}

export async function openStore() {
  const pool = mysql.createPool(databaseOptions(process.env));
  try {
    for (const statement of schema) await pool.query(statement);
    return pool;
  } catch (error) {
    await pool.end();
    throw new Error(`MySQL gagal disiapkan (${error.code}). Periksa konfigurasi DB_* dan hak akses database.`);
  }
}

export async function inTransaction(pool, work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
