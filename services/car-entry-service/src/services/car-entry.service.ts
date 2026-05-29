import pool from '../config/database';
import logger from '../config/logger';
import { AppError } from '../middleware/error.middleware';
import * as parkingClient from '../clients/parking.client';
import type { PoolClient } from 'pg';

/**
 * Database row shape for the car_entries table.
 */
export interface CarEntryRow {
  id: number;
  plate_number: string;
  parking_code: string;
  parking_name: string;
  parking_location: string;
  fee_per_hour: number;
  attendant_id: number;
  entry_date_time: Date;
  exit_date_time: Date | null;
  charged_amount: number;
  created_at: Date;
  updated_at: Date;
}

/**
 * Extended row returned from processCarExit — adds computed duration.
 */
export interface CarExitRow extends CarEntryRow {
  duration_minutes: number;
}

/**
 * Minimal user context passed from controller to service functions.
 */
export interface UserContext {
  id: number;
  role: string;
}

// ---------------------------------------------------------------------------
// Helper: zero-padded ticket / bill number
// ---------------------------------------------------------------------------

const padId = (id: number): string => String(id).padStart(6, '0');

// ---------------------------------------------------------------------------
// registerCarEntry
// ---------------------------------------------------------------------------

/**
 * Register a new car entry.
 *
 * Steps:
 *  1. Call Parking Service to fetch parking details.
 *  2. Reject if no spaces are available.
 *  3. Reject if the plate is already parked (exit_date_time IS NULL).
 *  4. Inside a transaction: insert the entry row, then decrement parking spaces.
 *
 * Parking metadata (name, location, fee_per_hour) is denormalised into the row
 * at insert time so future reports never require a cross-service join.
 */
export const registerCarEntry = async (
  input: {
    plateNumber: string;
    parkingCode: string;
    attendantId: number;
  },
  token?: string
): Promise<CarEntryRow> => {
  const { plateNumber, parkingCode, attendantId } = input;

  // Step 1: Fetch parking details from Parking Service.
  const parking = await parkingClient.getParkingByCode(parkingCode, token);
  logger.debug(
    `Parking '${parkingCode}' fetched: available=${parking.available_spaces}`
  );

  // Step 2: Check capacity.
  if (parking.available_spaces <= 0) {
    throw new AppError(
      `Parking '${parking.name}' is full. No available spaces.`,
      400
    );
  }

  // Step 3: Check for duplicate active entry (plate already parked).
  const duplicateCheck = await pool.query<{ id: number }>(
    `SELECT id FROM car_entries
     WHERE plate_number = $1
       AND exit_date_time IS NULL
     LIMIT 1`,
    [plateNumber]
  );

  if (duplicateCheck.rowCount && duplicateCheck.rowCount > 0) {
    throw new AppError(
      `Vehicle with plate '${plateNumber}' is already parked. Please process exit first.`,
      400
    );
  }

  // Step 4: Begin transaction.
  const client: PoolClient = await pool.connect();
  try {
    await client.query('BEGIN');

    // Insert car entry row with denormalised parking metadata.
    const insertResult = await client.query<CarEntryRow>(
      `INSERT INTO car_entries
         (plate_number, parking_code, parking_name, parking_location,
          fee_per_hour, attendant_id, entry_date_time, exit_date_time, charged_amount)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NULL, 0)
       RETURNING *`,
      [
        plateNumber,
        parkingCode,
        parking.name,
        parking.location,
        parking.fee_per_hour,
        attendantId,
      ]
    );

    const entry = insertResult.rows[0];

    // Decrement available_spaces in the Parking Service via HTTP.
    await parkingClient.updateParkingSpaces(parkingCode, -1, token);

    await client.query('COMMIT');

    logger.info(
      `Car entry registered: id=${entry.id} plate=${plateNumber} parking=${parkingCode}`
    );
    return entry;
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error(`Transaction rolled back during registerCarEntry: ${String(error)}`);
    throw error;
  } finally {
    client.release();
  }
};

// ---------------------------------------------------------------------------
// processCarExit
// ---------------------------------------------------------------------------

/**
 * Process the exit of a parked vehicle.
 *
 * Duration is calculated in minutes (minimum 1 minute).
 * Charged amount = ceil( durationMinutes * fee_per_hour / 60 ).
 * After updating the entry, the Parking Service space counter is incremented.
 */
export const processCarExit = async (
  entryId: number,
  user: UserContext,
  token?: string
): Promise<CarExitRow> => {
  // Fetch the entry.
  const fetchResult = await pool.query<CarEntryRow>(
    `SELECT * FROM car_entries WHERE id = $1`,
    [entryId]
  );

  if (!fetchResult.rowCount || fetchResult.rowCount === 0) {
    throw new AppError(`Car entry with id '${entryId}' not found.`, 404);
  }

  const entry = fetchResult.rows[0];

  // Role-based ownership check: attendants can only process their own entries.
  if (user.role === 'attendant' && entry.attendant_id !== user.id) {
    throw new AppError(
      'Access denied. You can only process exits for your own entries.',
      403
    );
  }

  // Guard against double-exit.
  if (entry.exit_date_time !== null) {
    throw new AppError(
      `Car entry '${entryId}' has already been exited.`,
      400
    );
  }

  // Calculate duration and charge.
  const now = new Date();
  const entryTime = new Date(entry.entry_date_time);
  const durationMs = now.getTime() - entryTime.getTime();
  const durationMinutes = Math.max(1, Math.ceil(durationMs / 60000));
  const chargedAmount = Math.ceil((durationMinutes * Number(entry.fee_per_hour)) / 60);

  // Update the entry record.
  const updateResult = await pool.query<CarEntryRow>(
    `UPDATE car_entries
     SET exit_date_time = NOW(),
         charged_amount = $1,
         updated_at     = NOW()
     WHERE id = $2
     RETURNING *`,
    [chargedAmount, entryId]
  );

  const updatedEntry = updateResult.rows[0];

  // Release the parking space back to the Parking Service.
  await parkingClient.updateParkingSpaces(entry.parking_code, +1, token);

  logger.info(
    `Car exit processed: id=${entryId} plate=${entry.plate_number} ` +
    `duration=${durationMinutes}min charge=${chargedAmount}`
  );

  return { ...updatedEntry, duration_minutes: durationMinutes };
};

// ---------------------------------------------------------------------------
// getAllCarEntries
// ---------------------------------------------------------------------------

/**
 * Retrieve a paginated list of car entries.
 *
 * - Admin: sees ALL entries.
 * - Attendant: sees only entries registered by themselves.
 */
export const getAllCarEntries = async (
  limit: number,
  offset: number,
  user: UserContext
): Promise<{ entries: CarEntryRow[]; total: number }> => {
  let dataQuery: string;
  let countQuery: string;
  let params: (number | string)[];

  if (user.role === 'admin') {
    dataQuery = `
      SELECT * FROM car_entries
      ORDER BY entry_date_time DESC
      LIMIT $1 OFFSET $2
    `;
    countQuery = `SELECT COUNT(*) AS total FROM car_entries`;
    params = [limit, offset];
  } else {
    dataQuery = `
      SELECT * FROM car_entries
      WHERE attendant_id = $1
      ORDER BY entry_date_time DESC
      LIMIT $2 OFFSET $3
    `;
    countQuery = `
      SELECT COUNT(*) AS total FROM car_entries
      WHERE attendant_id = $1
    `;
    params = [user.id, limit, offset];
  }

  const [dataResult, countResult] = await Promise.all([
    pool.query<CarEntryRow>(dataQuery, params),
    pool.query<{ total: string }>(
      countQuery,
      user.role === 'admin' ? [] : [user.id]
    ),
  ]);

  return {
    entries: dataResult.rows,
    total: parseInt(countResult.rows[0].total, 10),
  };
};

// ---------------------------------------------------------------------------
// getCarEntryById
// ---------------------------------------------------------------------------

/**
 * Fetch a single car entry by ID.
 * Attendants may only fetch their own entries; admin may fetch any.
 */
export const getCarEntryById = async (
  id: number,
  user: UserContext
): Promise<CarEntryRow> => {
  const result = await pool.query<CarEntryRow>(
    `SELECT * FROM car_entries WHERE id = $1`,
    [id]
  );

  if (!result.rowCount || result.rowCount === 0) {
    throw new AppError(`Car entry with id '${id}' not found.`, 404);
  }

  const entry = result.rows[0];

  if (user.role === 'attendant' && entry.attendant_id !== user.id) {
    throw new AppError(
      'Access denied. You can only view your own entries.',
      403
    );
  }

  return entry;
};

// ---------------------------------------------------------------------------
// generateTicket
// ---------------------------------------------------------------------------

/**
 * Generate a structured ticket object for a car entry.
 * Ticket number format: TKT-000001
 */
export const generateTicket = async (
  entryId: number,
  user: UserContext
): Promise<object> => {
  const entry = await getCarEntryById(entryId, user);

  return {
    ticketNumber: `TKT-${padId(entry.id)}`,
    issuedAt: new Date().toISOString(),
    vehicle: {
      plateNumber: entry.plate_number,
    },
    parking: {
      code: entry.parking_code,
      name: entry.parking_name,
      location: entry.parking_location,
    },
    entry: {
      entryDateTime: entry.entry_date_time,
      exitDateTime: entry.exit_date_time,
      status: entry.exit_date_time ? 'EXITED' : 'PARKED',
    },
    fee: {
      feePerHour: Number(entry.fee_per_hour),
      chargedAmount: Number(entry.charged_amount),
      currency: 'RWF',
    },
    attendantId: entry.attendant_id,
  };
};

// ---------------------------------------------------------------------------
// generateBill
// ---------------------------------------------------------------------------

/**
 * Generate a billing document for a completed (exited) car entry.
 * Bill number format: BILL-000001
 * Throws 400 if the vehicle has not yet exited.
 */
export const generateBill = async (
  entryId: number,
  user: UserContext
): Promise<object> => {
  const entry = await getCarEntryById(entryId, user);

  if (!entry.exit_date_time) {
    throw new AppError(
      'Bill cannot be generated: vehicle has not exited yet. Please process exit first.',
      400
    );
  }

  // Recompute duration for display purposes.
  const entryTime = new Date(entry.entry_date_time);
  const exitTime = new Date(entry.exit_date_time);
  const durationMs = exitTime.getTime() - entryTime.getTime();
  const durationMinutes = Math.max(1, Math.ceil(durationMs / 60000));
  const durationHours = (durationMinutes / 60).toFixed(2);

  return {
    billNumber: `BILL-${padId(entry.id)}`,
    issuedAt: new Date().toISOString(),
    vehicle: {
      plateNumber: entry.plate_number,
    },
    parking: {
      code: entry.parking_code,
      name: entry.parking_name,
      location: entry.parking_location,
    },
    duration: {
      entryDateTime: entry.entry_date_time,
      exitDateTime: entry.exit_date_time,
      durationMinutes,
      durationHours: parseFloat(durationHours),
    },
    billing: {
      feePerHour: Number(entry.fee_per_hour),
      chargedAmount: Number(entry.charged_amount),
      currency: 'RWF',
    },
    attendantId: entry.attendant_id,
    status: 'PAID',
  };
};

// ---------------------------------------------------------------------------
// getEntriesInRange  (internal — used by Reports Service)
// ---------------------------------------------------------------------------

/**
 * Retrieve paginated entries filtered by date range and type.
 *
 * @param startDate  - ISO date string for range start.
 * @param endDate    - ISO date string for range end.
 * @param type       - 'entered' (filter on entry_date_time) | 'outgoing' (filter on exit_date_time).
 * @param limit      - Page size.
 * @param offset     - Page offset.
 */
export const getEntriesInRange = async (
  startDate: string,
  endDate: string,
  type: 'entered' | 'outgoing',
  limit: number,
  offset: number
): Promise<{ entries: CarEntryRow[]; total: number }> => {
  const dateColumn =
    type === 'outgoing' ? 'exit_date_time' : 'entry_date_time';

  const dataQuery = `
    SELECT * FROM car_entries
    WHERE ${dateColumn} >= $1
      AND ${dateColumn} <= $2
      ${type === 'outgoing' ? 'AND exit_date_time IS NOT NULL' : ''}
    ORDER BY ${dateColumn} DESC
    LIMIT $3 OFFSET $4
  `;

  const countQuery = `
    SELECT COUNT(*) AS total FROM car_entries
    WHERE ${dateColumn} >= $1
      AND ${dateColumn} <= $2
      ${type === 'outgoing' ? 'AND exit_date_time IS NOT NULL' : ''}
  `;

  const [dataResult, countResult] = await Promise.all([
    pool.query<CarEntryRow>(dataQuery, [startDate, endDate, limit, offset]),
    pool.query<{ total: string }>(countQuery, [startDate, endDate]),
  ]);

  return {
    entries: dataResult.rows,
    total: parseInt(countResult.rows[0].total, 10),
  };
};
