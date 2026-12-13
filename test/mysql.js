import { randomBytes } from 'node:crypto';
import mysql from 'mysql2/promise';
import { databaseOptions } from '../src/database.js';

export async function createTestDatabase() {
  const name = 'periksacvtest' + randomBytes(10).toString('hex');
  const env = {
    DB_NAME: name,
    DB_USER: process.env.TEST_DB_USER || 'root',
    DB_PASSWORD: process.env.TEST_DB_PASSWORD || '',
    DB_HOST: process.env.TEST_DB_HOST || '127.0.0.1',
    DB_PORT: process.env.TEST_DB_PORT || '3306',
    DB_SOCKET: process.env.TEST_DB_SOCKET || '',
    DB_SSL: process.env.TEST_DB_SSL || 'false'
  };
  const options = databaseOptions(env);
  const db = await mysql.createConnection({ ...options, database: undefined });
  try {
    await db.query('CREATE DATABASE ' + name + ' CHARACTER SET utf8mb4');
  } catch (error) {
    await db.end();
    throw error;
  }
  return {
    env,
    async close() {
      try {
        await db.query('DROP DATABASE ' + name);
      } finally {
        await db.end();
      }
    }
  };
}
