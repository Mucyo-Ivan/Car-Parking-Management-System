import type { Response, NextFunction } from 'express';
import type { AuthRequest } from '../middleware/auth.middleware';
import { getOutgoingCarsReport, getEnteredCarsReport } from '../services/reports.service';
import { logger } from '../config/logger';

/**
 * GET /outgoing
 *
 * Returns a paginated report of cars that exited the parking within the specified date range.
 * Query params: startDate, endDate, page (default 1), limit (default 10).
 */
export const getOutgoingCarsReportController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { startDate, endDate } = req.query as Record<string, string>;
    const page = parseInt((req.query.page as string) || '1', 10);
    const limit = parseInt((req.query.limit as string) || '10', 10);

    logger.info(
      `[controller] getOutgoingCarsReport requested by ${req.user?.email} | ` +
        `range: ${startDate} – ${endDate} | page: ${page} | limit: ${limit}`
    );

    const result = await getOutgoingCarsReport(startDate, endDate, page, limit);

    res.status(200).json({
      success: true,
      message: 'Outgoing cars report generated successfully.',
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /entered
 *
 * Returns a paginated report of cars that entered the parking within the specified date range.
 * Query params: startDate, endDate, page (default 1), limit (default 10).
 */
export const getEnteredCarsReportController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { startDate, endDate } = req.query as Record<string, string>;
    const page = parseInt((req.query.page as string) || '1', 10);
    const limit = parseInt((req.query.limit as string) || '10', 10);

    logger.info(
      `[controller] getEnteredCarsReport requested by ${req.user?.email} | ` +
        `range: ${startDate} – ${endDate} | page: ${page} | limit: ${limit}`
    );

    const result = await getEnteredCarsReport(startDate, endDate, page, limit);

    res.status(200).json({
      success: true,
      message: 'Entered cars report generated successfully.',
      ...result,
    });
  } catch (err) {
    next(err);
  }
};
