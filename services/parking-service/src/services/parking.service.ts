import pool from '../config/database';
import { AppError } from '../middleware/error.middleware';

/**
 * Shape of a parking location row returned from the database.
 */
export interface Parking {
  id: number;
  code: string;
  name: string;
  available_spaces: number;
  location: string;
  fee_per_hour: number;
  created_at: Date;
  updated_at: Date;
}

/**
 * Data required to create a new parking location.
 */
export interface CreateParkingData {
  code: string;
  name: string;
  availableSpaces: number;
  location: string;
  feePerHour: number;
}

/**
 * Data for a partial update of a parking location (all fields optional).
 */
export interface UpdateParkingData {
  code?: string;
  name?: string;
  availableSpaces?: number;
  location?: string;
  feePerHour?: number;
}

/**
 * Paginated result wrapper.
 */
export interface PaginatedResult<T> {
  data: T[];
  totalItems: number;
}

// ---------------------------------------------------------------------------
// Service functions
// ---------------------------------------------------------------------------

/**
 * Insert a new parking location into the database.
 * @returns The newly created Parking row.
 */
export const createParking = async (data: CreateParkingData): Promise<Parking> => {
  const { code, name, availableSpaces, location, feePerHour } = data;

  const result = await pool.query<Parking>(
    `INSERT INTO parkings (code, name, available_spaces, location, fee_per_hour)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [code, name, availableSpaces, location, feePerHour]
  );

  return result.rows[0];
};

/**
 * Retrieve all parking locations with pagination.
 * @param limit  - Maximum number of rows to return (default 10).
 * @param offset - Number of rows to skip (default 0).
 * @returns Paginated array of Parking rows plus total count.
 */
export const getAllParkings = async (
  limit = 10,
  offset = 0
): Promise<PaginatedResult<Parking>> => {
  // Run data and count queries in parallel for efficiency
  const [dataResult, countResult] = await Promise.all([
    pool.query<Parking>(
      `SELECT * FROM parkings ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    ),
    pool.query<{ total: string }>(`SELECT COUNT(*) AS total FROM parkings`),
  ]);

  return {
    data: dataResult.rows,
    totalItems: parseInt(countResult.rows[0].total, 10),
  };
};

/**
 * Retrieve a single parking location by its unique code.
 * @throws AppError(404) if no matching record is found.
 */
export const getParkingByCode = async (code: string): Promise<Parking> => {
  const result = await pool.query<Parking>(
    `SELECT * FROM parkings WHERE code = $1`,
    [code]
  );

  if (result.rowCount === 0) {
    throw new AppError(`Parking location with code '${code}' not found.`, 404);
  }

  return result.rows[0];
};

/**
 * Update fields of an existing parking location identified by code.
 * Only supplied (non-undefined) fields are modified.
 * @throws AppError(404) if the record does not exist.
 * @returns The updated Parking row.
 */
export const updateParking = async (
  code: string,
  data: UpdateParkingData
): Promise<Parking> => {
  // Dynamically build SET clause from provided fields only
  const fields: string[] = [];
  const values: (string | number)[] = [];
  let paramIndex = 1;

  if (data.code !== undefined) {
    fields.push(`code = $${paramIndex++}`);
    values.push(data.code);
  }
  if (data.name !== undefined) {
    fields.push(`name = $${paramIndex++}`);
    values.push(data.name);
  }
  if (data.availableSpaces !== undefined) {
    fields.push(`available_spaces = $${paramIndex++}`);
    values.push(data.availableSpaces);
  }
  if (data.location !== undefined) {
    fields.push(`location = $${paramIndex++}`);
    values.push(data.location);
  }
  if (data.feePerHour !== undefined) {
    fields.push(`fee_per_hour = $${paramIndex++}`);
    values.push(data.feePerHour);
  }

  if (fields.length === 0) {
    // Nothing to update — return the existing record unchanged
    return getParkingByCode(code);
  }

  fields.push(`updated_at = NOW()`);
  values.push(code); // for the WHERE clause

  const result = await pool.query<Parking>(
    `UPDATE parkings SET ${fields.join(', ')} WHERE code = $${paramIndex} RETURNING *`,
    values
  );

  if (result.rowCount === 0) {
    throw new AppError(`Parking location with code '${code}' not found.`, 404);
  }

  return result.rows[0];
};

/**
 * Delete a parking location by its code.
 * @throws AppError(404) if the record does not exist.
 */
export const deleteParking = async (code: string): Promise<void> => {
  const result = await pool.query(
    `DELETE FROM parkings WHERE code = $1`,
    [code]
  );

  if (result.rowCount === 0) {
    throw new AppError(`Parking location with code '${code}' not found.`, 404);
  }
};

/**
 * Atomically adjust the available_spaces count for a parking location.
 * This is the internal endpoint used by the car-entry-service when a car
 * enters or exits (delta = -1 for entry, +1 for exit).
 *
 * @param code  - The parking location code.
 * @param delta - The integer amount to add to available_spaces (can be negative).
 * @returns The updated available_spaces value.
 * @throws AppError(404) if the record does not exist.
 */
export const updateAvailableSpaces = async (
  code: string,
  delta: number
): Promise<number> => {
  const result = await pool.query<{ available_spaces: number }>(
    `UPDATE parkings
     SET available_spaces = available_spaces + $1,
         updated_at       = NOW()
     WHERE code = $2
     RETURNING available_spaces`,
    [delta, code]
  );

  if (result.rowCount === 0) {
    throw new AppError(`Parking location with code '${code}' not found.`, 404);
  }

  return result.rows[0].available_spaces;
};
