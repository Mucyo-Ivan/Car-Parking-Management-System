import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware';

/**
 * Shape of the JWT payload issued by the auth-service.
 */
export interface JwtPayload {
  id: number;
  email: string;
  role: string;
}

/**
 * Extended Express Request that carries the decoded JWT user payload
 * after successful authentication.
 */
export interface AuthRequest extends Request {
  user?: JwtPayload;
}

/**
 * Authentication middleware.
 * Validates the Bearer JWT in the Authorization header using the shared
 * JWT_SECRET. Attaches the decoded payload to req.user on success.
 */
export const authenticate = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('No token provided. Authorization denied.', 401));
  }

  const token = authHeader.split(' ')[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return next(new AppError('JWT secret is not configured.', 500));
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    req.user = decoded;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(new AppError('Token has expired. Please log in again.', 401));
    }
    return next(new AppError('Invalid token. Authorization denied.', 401));
  }
};
