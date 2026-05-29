import 'dotenv/config';
import app from './app';
import { logger } from './config/logger';

const PORT = parseInt(process.env.PORT || '5000', 10);

/**
 * Entry point for the API Gateway.
 * No database connection is required — the gateway solely validates
 * JWTs and proxies requests to downstream microservices.
 */
const server = app.listen(PORT, () => {
  logger.info(`🌐 API Gateway running on http://localhost:${PORT}`);
  logger.info(`   ├─ Auth Service    → ${process.env.AUTH_SERVICE_URL || 'http://localhost:5001'}`);
  logger.info(`   ├─ Parking Service → ${process.env.PARKING_SERVICE_URL || 'http://localhost:5002'}`);
  logger.info(`   ├─ Car Entry Svc   → ${process.env.CAR_ENTRY_SERVICE_URL || 'http://localhost:5003'}`);
  logger.info(`   └─ Reports Service → ${process.env.REPORTS_SERVICE_URL || 'http://localhost:5004'}`);
});

// ─── Graceful shutdown ────────────────────────────────────────────────────────
const shutdown = (signal: string): void => {
  logger.info(`[server] Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    logger.info('[server] HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// ─── Unhandled rejections / exceptions ───────────────────────────────────────
process.on('unhandledRejection', (reason: unknown) => {
  logger.error('[server] Unhandled Rejection:', { reason });
  process.exit(1);
});

process.on('uncaughtException', (err: Error) => {
  logger.error('[server] Uncaught Exception:', {
    message: err.message,
    stack: err.stack,
  });
  process.exit(1);
});
