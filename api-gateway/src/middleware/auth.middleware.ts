import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { logger } from '../config/logger';

/**
 * Extends Express Request to carry the decoded JWT payload.
 * Downstream proxy requests will forward this information in headers
 * so downstream services can also read the authenticated user context.
 */
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

/**
 * JWT authentication middleware for the API Gateway.
 *
 * The gateway validates the token FIRST. The token is then forwarded
 * with the request so downstream services can perform their own independent
 * validation as a second layer of defence.
 *
 * Reads the Bearer token from the Authorization header, verifies it
 * against JWT_SECRET, and attaches the decoded payload to req.user.
 */
export const authenticate = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
      return;
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      logger.error('[authenticate] JWT_SECRET is not configured');
      res.status(500).json({
        success: false,
        message: 'Internal server error: JWT secret not configured.',
      });
      return;
    }

    const decoded = jwt.verify(token, secret) as {
      id: string;
      email: string;
      role: string;
    };

    req.user = { id: decoded.id, email: decoded.email, role: decoded.role };
    logger.debug(
      `[authenticate] Token valid for user: ${decoded.email} (role: ${decoded.role})`
    );

    // Forward the original Authorization header to downstream services
    // so they can independently verify the token as well.
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: 'Token has expired. Please log in again.',
      });
      return;
    }
    if (err instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: 'Invalid token. Please log in again.',
      });
      return;
    }
    logger.error('[authenticate] Unexpected error during JWT verification', { err });
    res.status(401).json({
      success: false,
      message: 'Authentication failed.',
    });
  }
};
