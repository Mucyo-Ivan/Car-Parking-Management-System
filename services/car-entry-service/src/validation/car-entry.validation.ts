import { body } from 'express-validator';

/**
 * Validation rules for the POST / (register car entry) endpoint.
 *
 * - plateNumber: required, non-empty, trimmed and uppercased automatically.
 * - parkingCode: required, non-empty, trimmed.
 */
export const createCarEntryValidation = [
  body('plateNumber')
    .trim()
    .notEmpty()
    .withMessage('Plate number is required.')
    .customSanitizer((value: string) =>
      typeof value === 'string' ? value.toUpperCase().trim() : value
    )
    .isLength({ min: 2, max: 20 })
    .withMessage('Plate number must be between 2 and 20 characters.'),

  body('parkingCode')
    .trim()
    .notEmpty()
    .withMessage('Parking code is required.')
    .isLength({ min: 1, max: 50 })
    .withMessage('Parking code must be between 1 and 50 characters.'),
];
