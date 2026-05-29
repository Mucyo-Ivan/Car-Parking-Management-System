import type { Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import type { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import * as carEntryService from '../services/car-entry.service';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Extract and validate express-validator errors.
 * Throws AppError 422 if any validation errors are present.
 */
const checkValidation = (req: AuthRequest): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors
      .array()
      .map((e) => e.msg)
      .join(', ');
    throw new AppError(`Validation failed: ${messages}`, 422);
  }
};

/**
 * Build a typed user context from req.user.
 * Throws 401 if the user is not attached (should not happen after authenticate).
 */
const getUserContext = (req: AuthRequest): carEntryService.UserContext => {
  if (!req.user) {
    throw new AppError('Authenticated user not found on request.', 401);
  }
  return { id: req.user.id, role: req.user.role };
};

// ---------------------------------------------------------------------------
// registerCarEntry  POST /
// ---------------------------------------------------------------------------

/**
 * @route POST /
 * @desc  Register a new car entry into a parking lot.
 */
export const registerCarEntry = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    checkValidation(req);
    const user = getUserContext(req);

    const { plateNumber, parkingCode } = req.body as {
      plateNumber: string;
      parkingCode: string;
    };

    const entry = await carEntryService.registerCarEntry({
      plateNumber,
      parkingCode,
      attendantId: user.id,
    }, req.headers.authorization);

    res.status(201).json({
      success: true,
      message: 'Car entry registered successfully.',
      data: entry,
    });
  } catch (error) {
    next(error);
  }
};

// ---------------------------------------------------------------------------
// getAllCarEntries  GET /
// ---------------------------------------------------------------------------

/**
 * @route GET /
 * @desc  Get all car entries (admin: all; attendant: own entries only).
 */
export const getAllCarEntries = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = getUserContext(req);

    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(String(req.query.limit || '10'), 10))
    );
    const offset = (page - 1) * limit;

    const { entries, total } = await carEntryService.getAllCarEntries(
      limit,
      offset,
      user
    );

    res.status(200).json({
      success: true,
      message: 'Car entries retrieved successfully.',
      data: entries,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ---------------------------------------------------------------------------
// processCarExit  PUT /:id/exit
// ---------------------------------------------------------------------------

/**
 * @route PUT /:id/exit
 * @desc  Process the exit of a parked vehicle.
 */
export const processCarExit = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = getUserContext(req);
    const entryId = parseInt(req.params.id, 10);

    if (isNaN(entryId) || entryId <= 0) {
      throw new AppError('Invalid entry ID.', 400);
    }

    const updatedEntry = await carEntryService.processCarExit(entryId, user, req.headers.authorization);

    res.status(200).json({
      success: true,
      message: 'Car exit processed successfully.',
      data: updatedEntry,
    });
  } catch (error) {
    next(error);
  }
};

// ---------------------------------------------------------------------------
// getTicket  GET /:id/ticket
// ---------------------------------------------------------------------------

/**
 * @route GET /:id/ticket
 * @desc  Generate and return a parking ticket for a car entry.
 */
export const getTicket = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = getUserContext(req);
    const entryId = parseInt(req.params.id, 10);

    if (isNaN(entryId) || entryId <= 0) {
      throw new AppError('Invalid entry ID.', 400);
    }

    const ticket = await carEntryService.generateTicket(entryId, user);

    res.status(200).json({
      success: true,
      message: 'Ticket generated successfully.',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

// ---------------------------------------------------------------------------
// getBill  GET /:id/bill
// ---------------------------------------------------------------------------

/**
 * @route GET /:id/bill
 * @desc  Generate and return a billing document for an exited vehicle.
 */
export const getBill = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = getUserContext(req);
    const entryId = parseInt(req.params.id, 10);

    if (isNaN(entryId) || entryId <= 0) {
      throw new AppError('Invalid entry ID.', 400);
    }

    const bill = await carEntryService.generateBill(entryId, user);

    res.status(200).json({
      success: true,
      message: 'Bill generated successfully.',
      data: bill,
    });
  } catch (error) {
    next(error);
  }
};

// ---------------------------------------------------------------------------
// getEntriesInRange  GET /range  (internal — no auth required)
// ---------------------------------------------------------------------------

/**
 * @route GET /range
 * @desc  Internal endpoint for the Reports Service.
 *        Returns paginated entries filtered by date range and type.
 */
export const getEntriesInRange = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { startDate, endDate, type } = req.query as {
      startDate?: string;
      endDate?: string;
      type?: string;
    };

    if (!startDate || !endDate) {
      throw new AppError('startDate and endDate query parameters are required.', 400);
    }

    const rangeType: 'entered' | 'outgoing' =
      type === 'outgoing' ? 'outgoing' : 'entered';

    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10));
    const limit = Math.min(
      500,
      Math.max(1, parseInt(String(req.query.limit || '50'), 10))
    );
    const offset = (page - 1) * limit;

    const { entries, total } = await carEntryService.getEntriesInRange(
      startDate,
      endDate,
      rangeType,
      limit,
      offset
    );

    res.status(200).json({
      success: true,
      message: 'Entries in range retrieved successfully.',
      data: entries,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};
