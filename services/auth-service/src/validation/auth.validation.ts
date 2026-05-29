import { body } from 'express-validator';

/**
 * Validation rules for POST / (user registration).
 *
 * Validates:
 *  - firstName  – required, non-empty string
 *  - lastName   – required, non-empty string
 *  - email      – required, valid e-mail address
 *  - password   – required, minimum 6 characters
 *  - role       – optional, must be 'admin' or 'attendant' when provided
 */
export const registerValidation = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('First name is required.')
    .isLength({ max: 100 })
    .withMessage('First name must not exceed 100 characters.'),

  body('lastName')
    .trim()
    .notEmpty()
    .withMessage('Last name is required.')
    .isLength({ max: 100 })
    .withMessage('Last name must not exceed 100 characters.'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long.'),

  body('role')
    .optional()
    .isIn(['admin', 'attendant'])
    .withMessage("Role must be either 'admin' or 'attendant'."),
];

/**
 * Validation rules for POST /login.
 *
 * Validates:
 *  - email    – required, valid e-mail address
 *  - password – required, non-empty
 */
export const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required.'),
];
