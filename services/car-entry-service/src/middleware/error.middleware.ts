import type { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';

/**
 * Custom application error with an HTTP status code.
 * Throw instances of this class anywhere in the service layer —
 * the errorHandler middleware will serialise them into a JSON response.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    // Restore prototype chain so `instanceof AppError` works at runtime.
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Central Express error-handling middleware.
 * Must be registered LAST in the middleware chain (after all routes).
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    logger.warn(`[${req.method}] ${req.originalUrl} → ${err.statusCode} ${err.message}`);
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // Unhandled / programming errors — log the full stack.
  logger.error(`Unhandled error on [${req.method}] ${req.originalUrl}: ${err.stack}`);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
};
