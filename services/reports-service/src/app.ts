import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import { logger } from './config/logger';
import { errorHandler } from './middleware/error.middleware';
import reportsRouter from './routes/reports.routes';

const app = express();

// ─── Security & general middleware ─────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: '*', // Reports service is internal; API Gateway enforces CORS
    credentials: true,
  })
);
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Rate limiting ──────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1_000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again after 15 minutes.',
  },
});
app.use(limiter);

// ─── Swagger / OpenAPI ──────────────────────────────────────────────────────────
const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Reports Service API',
      version: '1.0.0',
      description:
        'XWZ Parking – Reports Service. Provides date-range reports for parking administrators by fetching data from the car-entry-service.',
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5004}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        CarEntry: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'abc123' },
            plateNumber: { type: 'string', example: 'RAB 123 A' },
            parkingCode: { type: 'string', example: 'PKG-001' },
            entryDateTime: { type: 'string', format: 'date-time' },
            exitDateTime: {
              type: 'string',
              format: 'date-time',
              nullable: true,
            },
            chargedAmount: {
              type: 'number',
              format: 'float',
              nullable: true,
              example: 5000,
            },
          },
        },
        Pagination: {
          type: 'object',
          properties: {
            totalItems: { type: 'integer', example: 120 },
            totalPages: { type: 'integer', example: 12 },
            currentPage: { type: 'integer', example: 1 },
            itemsPerPage: { type: 'integer', example: 10 },
          },
        },
        RangeSummary: {
          type: 'object',
          properties: {
            totalRecords: { type: 'integer', example: 120 },
            totalRevenue: { type: 'number', format: 'float', example: 600000 },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'An error occurred.' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
logger.info('[app] Swagger UI available at /api-docs');

// ─── Health check ────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Reports Service is healthy',
    timestamp: new Date(),
  });
});

// ─── Routes ──────────────────────────────────────────────────────────────────
// Mount at / so routes expose GET /outgoing and GET /entered
app.use('/', reportsRouter);

// ─── 404 handler ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

// ─── Global error handler ─────────────────────────────────────────────────────
app.use(errorHandler);

export default app;
