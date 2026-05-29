import type { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger';

/**
 * Custom application error class.
 * Carries an HTTP status code alongside the message so controllers
 * can throw typed errors and the error handler can respond correctly.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // distinguishes operational vs programming errors
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Global Express error-handling middleware.
 * Must be registered AFTER all routes.
 */
export const errorHandler = (
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Default to 500 if no statusCode is present
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message =
    err instanceof AppError
      ? err.message
      : 'An unexpected error occurred. Please try again later.';

  if (statusCode >= 500) {
    logger.error(`[errorHandler] ${err.message}`, { stack: err.stack });
  } else {
    logger.warn(`[errorHandler] ${err.message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
