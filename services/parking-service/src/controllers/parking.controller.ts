import type { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import type { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import * as parkingService from '../services/parking.service';

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

/**
 * Extracts express-validator errors from the request and throws an AppError
 * (400) if any validation failures are present.
 */
const handleValidationErrors = (req: Request): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors
      .array()
      .map((e) => e.msg)
      .join(' | ');
    throw new AppError(messages, 400);
  }
};

// ---------------------------------------------------------------------------
// CRUD Controllers
// ---------------------------------------------------------------------------

/**
 * POST /
 * Create a new parking location.
 * Requires admin role.
 */
export const createParking = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    handleValidationErrors(req);

    const { code, name, availableSpaces, location, feePerHour } = req.body as {
      code: string;
      name: string;
      availableSpaces: number;
      location: string;
      feePerHour: number;
    };

    const parking = await parkingService.createParking({
      code,
      name,
      availableSpaces,
      location,
      feePerHour,
    });

    res.status(201).json({
      status: 'success',
      message: 'Parking location created successfully.',
      data: parking,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /
 * Retrieve all parking locations with optional pagination.
 * Query params: page (default 1), limit (default 10).
 */
export const getAllParkings = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt((req.query.limit as string) || '10', 10)));
    const offset = (page - 1) * limit;

    const { data, totalItems } = await parkingService.getAllParkings(limit, offset);
    const totalPages = Math.ceil(totalItems / limit);

    res.status(200).json({
      status: 'success',
      data,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems,
        itemsPerPage: limit,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /:code
 * Retrieve a single parking location by its code.
 */
export const getParkingByCode = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { code } = req.params;
    const parking = await parkingService.getParkingByCode(code);

    res.status(200).json({
      status: 'success',
      data: parking,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /:code
 * Update a parking location by its code.
 * Requires admin role.
 */
export const updateParking = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    handleValidationErrors(req);

    const { code } = req.params;
    const { name, availableSpaces, location, feePerHour } = req.body as {
      name?: string;
      availableSpaces?: number;
      location?: string;
      feePerHour?: number;
    };

    const parking = await parkingService.updateParking(code, {
      name,
      availableSpaces,
      location,
      feePerHour,
    });

    res.status(200).json({
      status: 'success',
      message: 'Parking location updated successfully.',
      data: parking,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /:code
 * Delete a parking location by its code.
 * Requires admin role.
 */
export const deleteParking = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { code } = req.params;
    await parkingService.deleteParking(code);

    res.status(200).json({
      status: 'success',
      message: `Parking location '${code}' deleted successfully.`,
    });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// Internal controller (called by car-entry-service — NO auth)
// ---------------------------------------------------------------------------

/**
 * PATCH /:code/spaces
 * Internal endpoint consumed by the car-entry-service.
 * Accepts { delta: number } and atomically adjusts available_spaces.
 * NOT protected by JWT — must only be reachable from internal network.
 */
export const updateAvailableSpaces = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { code } = req.params;
    const { delta } = req.body as { delta: number };

    if (delta === undefined || typeof delta !== 'number') {
      throw new AppError('Body must contain a numeric "delta" field.', 400);
    }

    const updatedSpaces = await parkingService.updateAvailableSpaces(code, delta);

    res.status(200).json({
      status: 'success',
      message: 'Available spaces updated successfully.',
      data: {
        code,
        availableSpaces: updatedSpaces,
      },
    });
  } catch (err) {
    next(err);
  }
};
