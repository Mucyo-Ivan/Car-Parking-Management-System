import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';
import {
  getOutgoingCarsReportController,
  getEnteredCarsReportController,
} from '../controllers/reports.controller';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Reports
 *   description: Date-range reports for parking administrators
 */

/**
 * @swagger
 * /outgoing:
 *   get:
 *     summary: Get outgoing cars report
 *     description: >
 *       Returns a paginated list of cars that exited the parking facility
 *       within the specified date range. **Admin only.**
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *           example: "2024-01-01"
 *         description: Start of the date range (inclusive), ISO format YYYY-MM-DD.
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *           example: "2024-12-31"
 *         description: End of the date range (inclusive), ISO format YYYY-MM-DD.
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Page number for pagination.
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *         description: Number of records per page.
 *     responses:
 *       200:
 *         description: Outgoing cars report retrieved successfully.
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
 *                   example: Outgoing cars report generated successfully.
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CarEntry'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *                 summary:
 *                   $ref: '#/components/schemas/RangeSummary'
 *       400:
 *         description: Bad request – missing or invalid date parameters.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized – missing or invalid JWT.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden – caller is not an admin.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       503:
 *         description: Car-entry service is unavailable.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/outgoing',
  authenticate,
  authorize('admin'),
  getOutgoingCarsReportController
);

/**
 * @swagger
 * /entered:
 *   get:
 *     summary: Get entered cars report
 *     description: >
 *       Returns a paginated list of cars that entered the parking facility
 *       within the specified date range. **Admin only.**
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *           example: "2024-01-01"
 *         description: Start of the date range (inclusive), ISO format YYYY-MM-DD.
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *           example: "2024-12-31"
 *         description: End of the date range (inclusive), ISO format YYYY-MM-DD.
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Page number for pagination.
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *         description: Number of records per page.
 *     responses:
 *       200:
 *         description: Entered cars report retrieved successfully.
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
 *                   example: Entered cars report generated successfully.
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CarEntry'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *                 summary:
 *                   $ref: '#/components/schemas/RangeSummary'
 *       400:
 *         description: Bad request – missing or invalid date parameters.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized – missing or invalid JWT.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden – caller is not an admin.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       503:
 *         description: Car-entry service is unavailable.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/entered',
  authenticate,
  authorize('admin'),
  getEnteredCarsReportController
);

export default router;
