import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { logger } from '../config/logger';

/** Shape of a user row returned from the database (password excluded). */
export interface UserProfile {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  created_at: Date;
}

/** Return type for register / login operations. */
export interface AuthResult {
  user: UserProfile;
  token: string;
}

// ---------------------------------------------------------------------------
// Private helper
// ---------------------------------------------------------------------------

/**
 * Generates a signed JWT for a given user.
 * Reads JWT_SECRET and JWT_EXPIRES_IN_SECONDS from the environment.
 * Falls back to 86400 seconds (24 h) when the env var is absent / invalid.
 */
function generateToken(payload: {
  id: number;
  email: string;
  role: string;
}): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('JWT secret is not configured on the server.', 500);
  }

  const expiresIn = parseInt(
    process.env.JWT_EXPIRES_IN_SECONDS ?? '86400',
    10
  );

  // jwt.sign accepts a numeric expiresIn as seconds-from-now
  return jwt.sign(payload, secret, { expiresIn });
}

// ---------------------------------------------------------------------------
// Service functions
// ---------------------------------------------------------------------------

/**
 * Registers a new user.
 *
 * 1. Rejects duplicate e-mail addresses (409).
 * 2. Hashes the plain-text password with bcrypt (cost factor 10).
 * 3. Inserts the user record.
 * 4. Returns the persisted user (no password) and a fresh JWT.
 */
export async function registerUser(data: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role?: string;
}): Promise<AuthResult> {
  const { firstName, lastName, email, password, role = 'attendant' } = data;

  // 1. Duplicate e-mail check (parameterised query)
  const existing = await pool.query<{ id: number }>(
    'SELECT id FROM users WHERE email = $1',
    [email]
  );
  if (existing.rowCount && existing.rowCount > 0) {
    throw new AppError('A user with that email address already exists.', 409);
  }

  // 2. Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  // 3. Insert user – return all non-sensitive columns in one round-trip
  const result = await pool.query<UserProfile>(
    `INSERT INTO users (first_name, last_name, email, password_hash, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, first_name, last_name, email, role, created_at`,
    [firstName, lastName, email, passwordHash, role]
  );

  const user = result.rows[0];
  logger.info(`New user registered: ${email} (id=${user.id})`);

  // 4. Issue JWT
  const token = generateToken({ id: user.id, email: user.email, role: user.role });

  return { user, token };
}

/**
 * Authenticates a user with email + password.
 *
 * Returns user (no password) and a JWT on success.
 * Always throws 401 on failure to avoid leaking whether the email exists.
 */
export async function loginUser(data: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const { email, password } = data;

  // Fetch user including the stored hash (only for this function)
  const result = await pool.query<
    UserProfile & { password_hash: string }
  >(
    `SELECT id, first_name, last_name, email, role, created_at, password_hash
     FROM users
     WHERE email = $1`,
    [email]
  );

  if (!result.rowCount || result.rowCount === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const row = result.rows[0];

  // Verify password
  const isMatch = await bcrypt.compare(password, row.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  logger.info(`User logged in: ${email} (id=${row.id})`);

  // Build user profile without the hash
  const { password_hash: _omit, ...user } = row;

  const token = generateToken({ id: user.id, email: user.email, role: user.role });

  return { user, token };
}

/**
 * Retrieves a user's profile by their primary key.
 * Throws 404 if no record is found.
 */
export async function getUserProfile(userId: number): Promise<UserProfile> {
  const result = await pool.query<UserProfile>(
    `SELECT id, first_name, last_name, email, role, created_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (!result.rowCount || result.rowCount === 0) {
    throw new AppError('User not found.', 404);
  }

  return result.rows[0];
}
