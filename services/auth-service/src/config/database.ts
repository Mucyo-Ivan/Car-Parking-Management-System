import { Pool } from 'pg';
import { logger } from './logger';

/**
 * PostgreSQL connection pool for auth_db.
 * Configuration is driven entirely from environment variables.
 */
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'auth_db',
  // Keep up to 10 idle clients; release them after 30 s of inactivity.
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000,
});

/**
 * Verifies that the pool can reach the database.
 * Call once during server start-up; logs success or the error reason.
 */
export async function testConnection(): Promise<void> {
  let client;
  try {
    client = await pool.connect();
    const result = await client.query<{ now: Date }>('SELECT NOW()');
    logger.info(
      `✅ auth_db connected successfully – server time: ${result.rows[0].now}`
    );
  } catch (err) {
    logger.error('❌ Failed to connect to auth_db', { error: err });
    throw err;
  } finally {
    client?.release();
  }
}

export { pool };
