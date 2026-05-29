import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware';

/**
 * Extends the Express Request interface to carry the decoded JWT payload
 * after the `authenticate` middleware has run.
 */
export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: string;
  };
}

/** Shape of the payload we sign into every JWT. */
interface JwtPayload {
  id: number;
  email: string;
  role: string;
}

/**
 * authenticate – Bearer-token validation middleware.
 *
 * Reads the `Authorization: Bearer <token>` header, verifies the JWT
 * against JWT_SECRET, then attaches the decoded payload to `req.user`.
 *
 * Throws 401 AppError if the header is missing, malformed, or the token
 * is invalid / expired.
 */
export function authenticate(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new AppError('Access denied. No token provided.', 401)
    );
  }

  const token = authHeader.split(' ')[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return next(new AppError('JWT secret is not configured.', 500));
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(new AppError('Token has expired. Please log in again.', 401));
    }
    return next(new AppError('Invalid token. Authentication failed.', 401));
  }
}
