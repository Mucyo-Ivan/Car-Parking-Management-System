import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import dotenv from 'dotenv';

import carEntryRouter from './routes/car-entry.routes';
import { errorHandler } from './middleware/error.middleware';
import logger from './config/logger';

dotenv.config();

const app = express();

// ---------------------------------------------------------------------------
// Security & utility middleware
// ---------------------------------------------------------------------------

// Set security-related HTTP headers.
app.use(helmet());

// Enable CORS for all origins (tighten in production).
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// HTTP request logger (skip in test environments).
if (process.env.NODE_ENV !== 'test') {
  app.use(
    morgan('combined', {
      stream: { write: (msg: string) => logger.http(msg.trim()) },
    })
  );
}

// Parse JSON bodies.
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ---------------------------------------------------------------------------
// Rate limiting
// ---------------------------------------------------------------------------

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});

app.use(limiter);

// ---------------------------------------------------------------------------
// Swagger / OpenAPI documentation
// ---------------------------------------------------------------------------

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'XWZ Parking — Car Entry Service API',
    version: '1.0.0',
    description:
      'Manages car entry registration, exit processing, and ticket/bill generation ' +
      'for the XWZ Ltd Car Parking Management System. ' +
      'Calls the Parking Service (port 5002) to manage space availability.',
    contact: {
      name: 'XWZ Ltd Development Team',
    },
  },
  servers: [
    {
      url: `http://localhost:${process.env.PORT || 5003}`,
      description: 'Local development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT token issued by the Auth Service.',
      },
    },
    schemas: {
      CarEntry: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          plate_number: { type: 'string', example: 'RAD 123 A' },
          parking_code: { type: 'string', example: 'KGL-001' },
          parking_name: { type: 'string', example: 'Kigali City Centre Parking' },
          parking_location: { type: 'string', example: 'KN 4 Ave, Kigali' },
          fee_per_hour: { type: 'number', example: 500 },
          attendant_id: { type: 'integer', example: 3 },
          entry_date_time: {
            type: 'string',
            format: 'date-time',
            example: '2024-06-01T08:00:00.000Z',
          },
          exit_date_time: {
            type: 'string',
            format: 'date-time',
            nullable: true,
            example: null,
          },
          charged_amount: { type: 'number', example: 0 },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      Ticket: {
        type: 'object',
        properties: {
          ticketNumber: { type: 'string', example: 'TKT-000001' },
          issuedAt: { type: 'string', format: 'date-time' },
          vehicle: {
            type: 'object',
            properties: {
              plateNumber: { type: 'string', example: 'RAD 123 A' },
            },
          },
          parking: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'KGL-001' },
              name: { type: 'string', example: 'Kigali City Centre Parking' },
              location: { type: 'string', example: 'KN 4 Ave, Kigali' },
            },
          },
          entry: {
            type: 'object',
            properties: {
              entryDateTime: { type: 'string', format: 'date-time' },
              exitDateTime: {
                type: 'string',
                format: 'date-time',
                nullable: true,
              },
              status: {
                type: 'string',
                enum: ['PARKED', 'EXITED'],
                example: 'PARKED',
              },
            },
          },
          fee: {
            type: 'object',
            properties: {
              feePerHour: { type: 'number', example: 500 },
              chargedAmount: { type: 'number', example: 0 },
              currency: { type: 'string', example: 'RWF' },
            },
          },
          attendantId: { type: 'integer', example: 3 },
        },
      },
      Bill: {
        type: 'object',
        properties: {
          billNumber: { type: 'string', example: 'BILL-000001' },
          issuedAt: { type: 'string', format: 'date-time' },
          vehicle: {
            type: 'object',
            properties: {
              plateNumber: { type: 'string', example: 'RAD 123 A' },
            },
          },
          parking: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'KGL-001' },
              name: { type: 'string', example: 'Kigali City Centre Parking' },
              location: { type: 'string', example: 'KN 4 Ave, Kigali' },
            },
          },
          duration: {
            type: 'object',
            properties: {
              entryDateTime: { type: 'string', format: 'date-time' },
              exitDateTime: { type: 'string', format: 'date-time' },
              durationMinutes: { type: 'integer', example: 75 },
              durationHours: { type: 'number', example: 1.25 },
            },
          },
          billing: {
            type: 'object',
            properties: {
              feePerHour: { type: 'number', example: 500 },
              chargedAmount: { type: 'number', example: 625 },
              currency: { type: 'string', example: 'RWF' },
            },
          },
          attendantId: { type: 'integer', example: 3 },
          status: { type: 'string', example: 'PAID' },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 42 },
          totalPages: { type: 'integer', example: 5 },
        },
      },
    },
  },
  tags: [
    {
      name: 'Car Entries',
      description:
        'Endpoints for car entry registration, exit processing, and document generation.',
    },
    {
      name: 'Internal',
      description:
        'Internal endpoints consumed by peer microservices (no auth required).',
    },
  ],
};

const swaggerOptions: swaggerJSDoc.Options = {
  swaggerDefinition,
  apis: ['./src/routes/*.ts', './dist/routes/*.js'],
};

const swaggerSpec = swaggerJSDoc(swaggerOptions);

// Serve Swagger UI at /api-docs.
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Expose the raw OpenAPI JSON spec.
app.get('/api-docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'car-entry-service',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    port: process.env.PORT || 5003,
  });
});

// ---------------------------------------------------------------------------
// API routes
// ---------------------------------------------------------------------------

// Mount all car entry routes at the root path.
app.use('/', carEntryRouter);

// ---------------------------------------------------------------------------
// 404 handler for unmatched routes
// ---------------------------------------------------------------------------

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found.',
  });
});

// ---------------------------------------------------------------------------
// Global error handler (must be last)
// ---------------------------------------------------------------------------

app.use(errorHandler);

export default app;
