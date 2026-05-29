import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware';
import { logger } from '../config/logger';

/**
 * Extends Express Request to carry the decoded JWT payload
 * so downstream handlers can read the authenticated user's data.
 */
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

/**
 * JWT authentication middleware.
 * Reads the Bearer token from the Authorization header, verifies it
 * against JWT_SECRET, and attaches the decoded payload to req.user.
 */
export const authenticate = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Access denied. No token provided.', 401);
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      logger.error('[authenticate] JWT_SECRET is not configured');
      throw new AppError('Internal server error: JWT secret not configured.', 500);
    }

    const decoded = jwt.verify(token, secret) as {
      id: string;
      email: string;
      role: string;
    };

    req.user = { id: decoded.id, email: decoded.email, role: decoded.role };
    logger.debug(`[authenticate] User authenticated: ${decoded.email} (role: ${decoded.role})`);
    next();
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
      return;
    }
    if (err instanceof jwt.TokenExpiredError) {
      next(new AppError('Token has expired. Please log in again.', 401));
      return;
    }
    if (err instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid token. Please log in again.', 401));
      return;
    }
    next(new AppError('Authentication failed.', 401));
  }
};
