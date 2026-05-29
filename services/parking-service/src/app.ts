import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import dotenv from 'dotenv';

import parkingRouter from './routes/parking.routes';
import { errorHandler } from './middleware/error.middleware';
import logger from './config/logger';

dotenv.config();

const app = express();

// ---------------------------------------------------------------------------
// Security & request parsing
// ---------------------------------------------------------------------------

// Set common security-related HTTP response headers
app.use(helmet());

// Enable CORS for all origins in development; tighten in production
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',')
      : '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// HTTP request logging via morgan — pipe to Winston in production
app.use(
  morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev', {
    stream: {
      write: (message: string) => logger.http(message.trim()),
    },
  })
);

// Parse JSON bodies
app.use(express.json());
// Parse URL-encoded bodies (form submissions)
app.use(express.urlencoded({ extended: true }));

// ---------------------------------------------------------------------------
// Rate limiting — applied globally
// ---------------------------------------------------------------------------

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,                  // max requests per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many requests. Please try again later.',
  },
});

app.use(limiter);

// ---------------------------------------------------------------------------
// Swagger / OpenAPI documentation
// ---------------------------------------------------------------------------

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'XWZ Parking Service API',
      version: '1.0.0',
      description:
        'REST API for managing parking locations in the XWZ Car Parking Management System. ' +
        'Handles CRUD operations for parking locations and exposes an internal endpoint ' +
        'for the car-entry-service to update available spaces.',
      contact: {
        name: 'XWZ LTD Support',
        email: 'support@xwz.rw',
      },
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5002}`,
        description: 'Local development server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  // Scan route files for JSDoc swagger annotations
  apis: ['./src/routes/*.ts', './dist/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  explorer: true,
  customSiteTitle: 'XWZ Parking Service API Docs',
}));

// Expose the raw OpenAPI JSON for tooling
app.get('/api-docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// Health-check — no auth required
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'success',
    service: 'parking-service',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Mount the parking router at root — gateway rewrites /api/parkings → /
app.use('/', parkingRouter);

// 404 handler — must come AFTER all routes
app.use((_req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'The requested resource was not found.',
  });
});

// ---------------------------------------------------------------------------
// Global error handler — must be last
// ---------------------------------------------------------------------------
app.use(errorHandler);

export default app;
