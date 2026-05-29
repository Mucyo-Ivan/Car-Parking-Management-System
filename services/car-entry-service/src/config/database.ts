import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

/**
 * PostgreSQL connection pool for car_entry_db.
 * Connection parameters are sourced from environment variables.
 */
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'car_entry_db',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

/**
 * Test the database connection on startup.
 * Throws if the database is unreachable.
 */
export const testConnection = async (): Promise<void> => {
  const client = await pool.connect();
  try {
    await client.query('SELECT NOW()');
  } finally {
    client.release();
  }
};

/**
 * Initialize the database schema.
 * Creates the car_entries table if it does not exist.
 * Denormalised columns (parking_name, parking_location, fee_per_hour) are stored
 * at entry time so report queries never need a cross-service join.
 */
export const initializeDatabase = async (): Promise<void> => {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS car_entries (
      id                SERIAL PRIMARY KEY,
      plate_number      VARCHAR(20)     NOT NULL,
      parking_code      VARCHAR(50)     NOT NULL,
      parking_name      VARCHAR(150)    NOT NULL,
      parking_location  VARCHAR(255)    NOT NULL,
      fee_per_hour      NUMERIC(10, 2)  NOT NULL,
      attendant_id      INTEGER         NOT NULL,
      entry_date_time   TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
      exit_date_time    TIMESTAMPTZ,
      charged_amount    NUMERIC(10, 2)  DEFAULT 0,
      created_at        TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
      updated_at        TIMESTAMPTZ     NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_car_entries_plate_number
      ON car_entries (plate_number);

    CREATE INDEX IF NOT EXISTS idx_car_entries_parking_code
      ON car_entries (parking_code);

    CREATE INDEX IF NOT EXISTS idx_car_entries_attendant_id
      ON car_entries (attendant_id);

    CREATE INDEX IF NOT EXISTS idx_car_entries_entry_date_time
      ON car_entries (entry_date_time);

    CREATE INDEX IF NOT EXISTS idx_car_entries_exit_date_time
      ON car_entries (exit_date_time);
  `;

  await pool.query(createTableQuery);
};

export default pool;
