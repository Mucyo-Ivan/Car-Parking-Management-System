import type { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger';

/**
 * Custom application error that carries an HTTP status code.
 * Throw this anywhere in the application to produce a structured JSON response.
 *
 * @example
 *   throw new AppError('Email already registered', 409);
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // marks the error as intentional / expected

    // Maintain proper prototype chain for instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Express global error-handling middleware.
 * Must be registered AFTER all routes and other middleware (4-argument signature).
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    // Known, operational errors – log at warn level
    logger.warn(`[AppError] ${err.statusCode} – ${err.message}`);
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // Unexpected / programmer errors – log the full stack
  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred. Please try again later.'
        : err.message,
  });
}
