import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';
import { createCarEntryValidation } from '../validation/car-entry.validation';
import * as carEntryController from '../controllers/car-entry.controller';

const router = Router();

// ===========================================================================
// INTERNAL ROUTE — no authentication (called by Reports Service)
// ===========================================================================

/**
 * @swagger
 * /range:
 *   get:
 *     summary: Get entries by date range (internal)
 *     description: >
 *       Internal endpoint consumed by the Reports Service.
 *       No authentication required. Returns paginated car entries
 *       filtered by a date range and entry type.
 *     tags: [Internal]
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         example: "2024-01-01T00:00:00Z"
 *         description: Start of the date range (ISO 8601).
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         example: "2024-12-31T23:59:59Z"
 *         description: End of the date range (ISO 8601).
 *       - in: query
 *         name: type
 *         required: false
 *         schema:
 *           type: string
 *           enum: [entered, outgoing]
 *           default: entered
 *         description: >
 *           'entered' filters by entry_date_time;
 *           'outgoing' filters by exit_date_time (exited cars only).
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *     responses:
 *       200:
 *         description: Paginated list of car entries within the date range.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CarEntry'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       400:
 *         description: Missing startDate or endDate.
 */
router.get('/range', carEntryController.getEntriesInRange);

// ===========================================================================
// AUTHENTICATED ROUTES
// ===========================================================================

/**
 * @swagger
 * /:
 *   post:
 *     summary: Register a new car entry
 *     description: >
 *       Records a vehicle entering a parking lot. The attendant's identity
 *       is taken from the JWT. Parking space availability is checked and
 *       decremented via the Parking Service. Parking metadata is denormalised
 *       into the entry record for future report efficiency.
 *     tags: [Car Entries]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - plateNumber
 *               - parkingCode
 *             properties:
 *               plateNumber:
 *                 type: string
 *                 example: "RAD 123 A"
 *                 description: Vehicle licence plate (automatically uppercased).
 *               parkingCode:
 *                 type: string
 *                 example: "KGL-001"
 *                 description: Unique code of the destination parking lot.
 *     responses:
 *       201:
 *         description: Car entry registered successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/CarEntry'
 *       400:
 *         description: Parking is full, plate already parked, or invalid input.
 *       401:
 *         description: No token provided.
 *       403:
 *         description: Invalid or expired token.
 *       404:
 *         description: Parking lot not found.
 *       422:
 *         description: Validation error (missing plateNumber or parkingCode).
 *       503:
 *         description: Parking Service unavailable.
 */
router.post(
  '/',
  authenticate,
  authorize('admin', 'attendant'),
  createCarEntryValidation,
  carEntryController.registerCarEntry
);

/**
 * @swagger
 * /:
 *   get:
 *     summary: Get all car entries
 *     description: >
 *       Admins receive all car entries across all attendants.
 *       Attendants receive only the entries they personally registered.
 *       Results are paginated.
 *     tags: [Car Entries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 100
 *     responses:
 *       200:
 *         description: Paginated list of car entries.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CarEntry'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       401:
 *         description: No token provided.
 *       403:
 *         description: Insufficient role or invalid token.
 */
router.get(
  '/',
  authenticate,
  authorize('admin', 'attendant'),
  carEntryController.getAllCarEntries
);

/**
 * @swagger
 * /{id}/exit:
 *   put:
 *     summary: Process vehicle exit
 *     description: >
 *       Marks a car entry as exited, calculates the parking duration
 *       (minimum 1 minute) and the charged amount, then releases the
 *       parking space back via the Parking Service.
 *       Attendants may only process exits for their own entries.
 *     tags: [Car Entries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID of the car entry to exit.
 *     responses:
 *       200:
 *         description: Car exit processed successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   allOf:
 *                     - $ref: '#/components/schemas/CarEntry'
 *                     - type: object
 *                       properties:
 *                         duration_minutes:
 *                           type: integer
 *                           example: 75
 *       400:
 *         description: Vehicle has already exited or invalid ID.
 *       401:
 *         description: No token provided.
 *       403:
 *         description: Attendant trying to exit another attendant's entry.
 *       404:
 *         description: Car entry not found.
 */
router.put(
  '/:id/exit',
  authenticate,
  authorize('admin', 'attendant'),
  carEntryController.processCarExit
);

/**
 * @swagger
 * /{id}/ticket:
 *   get:
 *     summary: Generate a parking ticket
 *     description: >
 *       Returns a structured ticket object for any car entry (parked or exited).
 *       Ticket number format: TKT-000001.
 *       Attendants may only retrieve tickets for their own entries.
 *     tags: [Car Entries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID of the car entry.
 *     responses:
 *       200:
 *         description: Ticket generated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Ticket'
 *       401:
 *         description: No token provided.
 *       403:
 *         description: Attendant accessing another attendant's entry.
 *       404:
 *         description: Car entry not found.
 */
router.get(
  '/:id/ticket',
  authenticate,
  authorize('admin', 'attendant'),
  carEntryController.getTicket
);

/**
 * @swagger
 * /{id}/bill:
 *   get:
 *     summary: Generate a billing document
 *     description: >
 *       Returns a billing document for a completed (exited) car entry.
 *       Throws 400 if the vehicle has not yet exited.
 *       Bill number format: BILL-000001.
 *       Attendants may only retrieve bills for their own entries.
 *     tags: [Car Entries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID of the car entry.
 *     responses:
 *       200:
 *         description: Bill generated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Bill'
 *       400:
 *         description: Vehicle has not exited yet.
 *       401:
 *         description: No token provided.
 *       403:
 *         description: Attendant accessing another attendant's entry.
 *       404:
 *         description: Car entry not found.
 */
router.get(
  '/:id/bill',
  authenticate,
  authorize('admin', 'attendant'),
  carEntryController.getBill
);

export default router;
