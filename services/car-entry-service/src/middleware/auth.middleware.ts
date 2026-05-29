import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware';
import logger from '../config/logger';

/**
 * Shape of the JWT payload issued by the Auth Service.
 */
export interface JwtPayload {
  id: number;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
}

/**
 * Extended Express Request that carries the decoded JWT user after authentication.
 */
export interface AuthRequest extends Request {
  user?: JwtPayload;
}

/**
 * authenticate middleware
 *
 * Validates the Bearer token in the Authorization header using the shared
 * JWT_SECRET.  On success it attaches the decoded payload to `req.user`.
 * Throws 401 for missing / malformed tokens and 403 for invalid / expired ones.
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
      logger.error('JWT_SECRET is not configured in environment variables.');
      throw new AppError('Server configuration error.', 500);
    }

    const decoded = jwt.verify(token, secret) as JwtPayload;
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }

    if (error instanceof jwt.TokenExpiredError) {
      next(new AppError('Token has expired. Please log in again.', 403));
      return;
    }

    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid token. Authentication failed.', 403));
      return;
    }

    next(new AppError('Authentication failed.', 403));
  }
};
