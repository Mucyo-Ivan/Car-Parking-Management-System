import type { Response, NextFunction } from 'express';
import type { AuthRequest } from './auth.middleware';
import { AppError } from './error.middleware';

/**
 * authorize(...roles) middleware factory
 *
 * Returns an Express middleware that permits access only to users whose role
 * is included in the allowed `roles` array.  Must be used AFTER `authenticate`
 * so that `req.user` is already populated.
 *
 * @param roles - One or more role strings (e.g. 'admin', 'attendant').
 *
 * @example
 * router.get('/', authenticate, authorize('admin', 'attendant'), handler);
 */
export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Access denied. User not authenticated.', 401));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(
        new AppError(
          `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}.`,
          403
        )
      );
      return;
    }

    next();
  };
};
