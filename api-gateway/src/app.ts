import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { authenticate } from './middleware/auth.middleware';
import { logger } from './config/logger';

const app = express();

// ─── Security & general middleware ─────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(morgan('combined'));

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'API Gateway is running',
    timestamp: new Date(),
  });
});

// ─── Auth Service – PUBLIC & PROTECTED routes ──────────────────────────────────
// Public endpoints (/register, /login) bypass JWT checks, while others (/profile, etc.) require validation.
app.use(
  '/api/auth',
  (req, res, next) => {
    if (req.path === '/register' || req.path === '/login') {
      return next();
    }
    return authenticate(req, res, next);
  },
  createProxyMiddleware({
    target: process.env.AUTH_SERVICE_URL || 'http://localhost:5001',
    changeOrigin: true,
    pathRewrite: { '^/api/auth': '' },
    on: {
      error: (err, _req, res) => {
        logger.error(`[proxy] auth-service error: ${(err as Error).message}`);
        (res as express.Response)
          .status(503)
          .json({ success: false, message: 'Auth service unavailable' });
      },
    },
  })
);

// ─── Parking Service – PROTECTED ─────────────────────────────────────────────
app.use(
  '/api/parkings',
  authenticate,
  createProxyMiddleware({
    target: process.env.PARKING_SERVICE_URL || 'http://localhost:5002',
    changeOrigin: true,
    pathRewrite: { '^/api/parkings': '' },
    on: {
      error: (err, _req, res) => {
        logger.error(`[proxy] parking-service error: ${(err as Error).message}`);
        (res as express.Response)
          .status(503)
          .json({ success: false, message: 'Parking service unavailable' });
      },
    },
  })
);

// ─── Car Entry Service – PROTECTED ───────────────────────────────────────────
app.use(
  '/api/car-entries',
  authenticate,
  createProxyMiddleware({
    target: process.env.CAR_ENTRY_SERVICE_URL || 'http://localhost:5003',
    changeOrigin: true,
    pathRewrite: { '^/api/car-entries': '' },
    on: {
      error: (err, _req, res) => {
        logger.error(`[proxy] car-entry-service error: ${(err as Error).message}`);
        (res as express.Response)
          .status(503)
          .json({ success: false, message: 'Car entry service unavailable' });
      },
    },
  })
);

// ─── Reports Service – PROTECTED ─────────────────────────────────────────────
app.use(
  '/api/reports',
  authenticate,
  createProxyMiddleware({
    target: process.env.REPORTS_SERVICE_URL || 'http://localhost:5004',
    changeOrigin: true,
    pathRewrite: { '^/api/reports': '' },
    on: {
      error: (err, _req, res) => {
        logger.error(`[proxy] reports-service error: ${(err as Error).message}`);
        (res as express.Response)
          .status(503)
          .json({ success: false, message: 'Reports service unavailable' });
      },
    },
  })
);

// ─── 404 catch-all ───────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

export default app;
