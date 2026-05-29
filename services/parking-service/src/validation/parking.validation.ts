import { body } from 'express-validator';

/**
 * Validation rules for creating a new parking location.
 * All fields are required.
 */
export const createParkingValidation = [
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Parking code is required.')
    .isLength({ max: 50 })
    .withMessage('Parking code must not exceed 50 characters.'),

  body('name')
    .trim()
    .notEmpty()
    .withMessage('Parking name is required.'),

  body('availableSpaces')
    .notEmpty()
    .withMessage('Available spaces is required.')
    .isInt({ min: 0 })
    .withMessage('Available spaces must be a non-negative integer.')
    .toInt(),

  body('location')
    .trim()
    .notEmpty()
    .withMessage('Location is required.'),

  body('feePerHour')
    .notEmpty()
    .withMessage('Fee per hour is required.')
    .isFloat({ min: 0 })
    .withMessage('Fee per hour must be a non-negative number.')
    .toFloat(),
];

/**
 * Validation rules for updating an existing parking location.
 * All fields are optional, but must conform to the same constraints when supplied.
 */
export const updateParkingValidation = [
  body('code')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Parking code cannot be empty.')
    .isLength({ max: 50 })
    .withMessage('Parking code must not exceed 50 characters.'),

  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Parking name cannot be empty.'),

  body('availableSpaces')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Available spaces must be a non-negative integer.')
    .toInt(),

  body('location')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Location cannot be empty.'),

  body('feePerHour')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Fee per hour must be a non-negative number.')
    .toFloat(),
];
