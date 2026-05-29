import type { Response, NextFunction } from 'express';
import type { AuthRequest } from './auth.middleware';
import { AppError } from './error.middleware';
import { logger } from '../config/logger';

/**
 * Role-based authorization middleware factory.
 * Returns a middleware that allows only users whose role is included
 * in the provided list of allowed roles.
 *
 * Must be placed AFTER the `authenticate` middleware in the chain.
 *
 * @param roles - One or more roles permitted to access the route.
 */
export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      // Should never reach here if authenticate ran first, but guard anyway.
      next(new AppError('Not authenticated.', 401));
      return;
    }

    if (!roles.includes(req.user.role)) {
      logger.warn(
        `[authorize] Access denied for user ${req.user.email} (role: ${req.user.role}). ` +
          `Required roles: [${roles.join(', ')}]`
      );
      next(
        new AppError(
          `Access denied. Requires one of the following roles: ${roles.join(', ')}.`,
          403
        )
      );
      return;
    }

    logger.debug(
      `[authorize] Access granted for user ${req.user.email} (role: ${req.user.role})`
    );
    next();
  };
};
