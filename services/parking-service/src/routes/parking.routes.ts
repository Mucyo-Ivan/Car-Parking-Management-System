import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';
import {
  createParkingValidation,
  updateParkingValidation,
} from '../validation/parking.validation';
import {
  createParking,
  getAllParkings,
  getParkingByCode,
  updateParking,
  deleteParking,
  updateAvailableSpaces,
} from '../controllers/parking.controller';

const router = Router();

// ---------------------------------------------------------------------------
// Swagger component schemas (referenced by route docs below)
// ---------------------------------------------------------------------------

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     BearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *   schemas:
 *     Parking:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         code:
 *           type: string
 *           example: PKG-001
 *         name:
 *           type: string
 *           example: Central Parking
 *         available_spaces:
 *           type: integer
 *           example: 150
 *         location:
 *           type: string
 *           example: "12 Main Street, Kigali"
 *         fee_per_hour:
 *           type: number
 *           format: float
 *           example: 500
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *     CreateParkingRequest:
 *       type: object
 *       required:
 *         - code
 *         - name
 *         - availableSpaces
 *         - location
 *         - feePerHour
 *       properties:
 *         code:
 *           type: string
 *           maxLength: 50
 *           example: PKG-001
 *         name:
 *           type: string
 *           example: Central Parking
 *         availableSpaces:
 *           type: integer
 *           minimum: 0
 *           example: 150
 *         location:
 *           type: string
 *           example: "12 Main Street, Kigali"
 *         feePerHour:
 *           type: number
 *           format: float
 *           minimum: 0
 *           example: 500
 *     UpdateParkingRequest:
 *       type: object
 *       properties:
 *         code:
 *           type: string
 *           maxLength: 50
 *           example: PKG-001-UPDATED
 *         name:
 *           type: string
 *           example: Updated Parking Name
 *         availableSpaces:
 *           type: integer
 *           minimum: 0
 *           example: 200
 *         location:
 *           type: string
 *           example: "34 Side Avenue, Kigali"
 *         feePerHour:
 *           type: number
 *           format: float
 *           minimum: 0
 *           example: 600
 *     UpdateSpacesRequest:
 *       type: object
 *       required:
 *         - delta
 *       properties:
 *         delta:
 *           type: integer
 *           description: "Amount to add to available_spaces. Use -1 for car entry, +1 for car exit."
 *           example: -1
 *     PaginatedParkings:
 *       type: object
 *       properties:
 *         status:
 *           type: string
 *           example: success
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Parking'
 *         pagination:
 *           type: object
 *           properties:
 *             currentPage:
 *               type: integer
 *               example: 1
 *             totalPages:
 *               type: integer
 *               example: 5
 *             totalItems:
 *               type: integer
 *               example: 50
 *             itemsPerPage:
 *               type: integer
 *               example: 10
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: string
 *           example: error
 *         message:
 *           type: string
 *           example: Parking location not found.
 */

// ---------------------------------------------------------------------------
// Route definitions with Swagger JSDoc
// ---------------------------------------------------------------------------

/**
 * @swagger
 * /parkings:
 *   post:
 *     summary: Create a new parking location
 *     tags: [Parkings]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateParkingRequest'
 *     responses:
 *       201:
 *         description: Parking location created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Parking'
 *       400:
 *         description: Validation error.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized — missing or invalid token.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden — admin role required.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(
  '/',
  authenticate,
  authorize('admin'),
  createParkingValidation,
  createParking
);

/**
 * @swagger
 * /parkings:
 *   get:
 *     summary: Retrieve all parking locations (paginated)
 *     tags: [Parkings]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number (1-indexed).
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page (max 100).
 *     responses:
 *       200:
 *         description: Paginated list of parking locations.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginatedParkings'
 *       401:
 *         description: Unauthorized — missing or invalid token.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/', authenticate, getAllParkings);

/**
 * @swagger
 * /parkings/{code}:
 *   get:
 *     summary: Retrieve a parking location by code
 *     tags: [Parkings]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique parking location code.
 *     responses:
 *       200:
 *         description: Parking location found.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 data:
 *                   $ref: '#/components/schemas/Parking'
 *       401:
 *         description: Unauthorized — missing or invalid token.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Parking location not found.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/:code', authenticate, getParkingByCode);

/**
 * @swagger
 * /parkings/{code}:
 *   put:
 *     summary: Update a parking location by code
 *     tags: [Parkings]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique parking location code.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateParkingRequest'
 *     responses:
 *       200:
 *         description: Parking location updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Parking'
 *       400:
 *         description: Validation error.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized — missing or invalid token.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden — admin role required.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Parking location not found.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put(
  '/:code',
  authenticate,
  authorize('admin'),
  updateParkingValidation,
  updateParking
);

/**
 * @swagger
 * /parkings/{code}:
 *   delete:
 *     summary: Delete a parking location by code
 *     tags: [Parkings]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique parking location code.
 *     responses:
 *       200:
 *         description: Parking location deleted successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *       401:
 *         description: Unauthorized — missing or invalid token.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden — admin role required.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Parking location not found.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete('/:code', authenticate, authorize('admin'), deleteParking);

/**
 * @swagger
 * /parkings/{code}/spaces:
 *   patch:
 *     summary: "[INTERNAL] Adjust available spaces for a parking location"
 *     description: >
 *       Internal endpoint used exclusively by the car-entry-service to update
 *       available_spaces atomically. This route is NOT protected by JWT —
 *       it must only be accessible from within the internal network / service mesh.
 *       Send delta = -1 when a car enters, delta = +1 when a car exits.
 *     tags: [Internal]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique parking location code.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateSpacesRequest'
 *     responses:
 *       200:
 *         description: Available spaces updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     code:
 *                       type: string
 *                       example: PKG-001
 *                     availableSpaces:
 *                       type: integer
 *                       example: 149
 *       400:
 *         description: Missing or invalid delta value.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Parking location not found.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
// No auth middleware — internal endpoint for car-entry-service
router.patch('/:code/spaces', updateAvailableSpaces);

export default router;
