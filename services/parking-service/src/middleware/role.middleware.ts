import type { Response, NextFunction } from 'express';
import type { AuthRequest } from './auth.middleware';
import { AppError } from './error.middleware';

/**
 * Role-based access control middleware factory.
 *
 * Usage: `authorize('admin')` or `authorize('admin', 'manager')`
 *
 * Must be placed AFTER the `authenticate` middleware in the chain so that
 * `req.user` is already populated.
 *
 * @param roles - One or more role strings that are permitted to access the route.
 * @returns Express middleware that checks req.user.role against the allowed roles.
 */
export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      // Should not happen if authenticate ran first, but guard defensively
      return next(new AppError('Authentication required.', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}`,
          403
        )
      );
    }

    next();
  };
};
