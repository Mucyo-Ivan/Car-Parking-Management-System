import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import authRouter from './routes/auth.routes';
import { errorHandler } from './middleware/error.middleware';
import { logger } from './config/logger';

// ---------------------------------------------------------------------------
// Application factory
// ---------------------------------------------------------------------------

const app = express();

// --- Security headers (helmet) ---
app.use(helmet());

// --- CORS ---
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
app.use(
  cors({
    origin: frontendUrl,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// --- HTTP request logger ---
app.use(
  morgan('combined', {
    stream: { write: (msg) => logger.http(msg.trim()) },
  })
);

// --- Body parser ---
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// --- Global rate limiter: 100 requests per 15 minutes per IP ---
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,  // send RateLimit-* headers
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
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
      title: 'Auth Service API',
      version: '1.0.0',
      description:
        'XWZ LTD Car Parking Management System – Authentication Service. ' +
        'Handles user registration, login, JWT issuance, and profile retrieval.',
      contact: {
        name: 'XWZ LTD Development Team',
      },
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5001}`,
        description: 'Local development server',
      },
    ],
  },
  // Scan all route files for JSDoc annotations
  apis: ['./src/routes/*.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customSiteTitle: 'Auth Service – API Docs',
  })
);

// Expose the raw spec as JSON for tooling / Postman
app.get('/api-docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// Health-check (no auth required)
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'auth-service' });
});

// Auth routes mounted at root "/"
app.use('/', authRouter);

// ---------------------------------------------------------------------------
// Global error handler – MUST be last
// ---------------------------------------------------------------------------
app.use(errorHandler);

export default app;
