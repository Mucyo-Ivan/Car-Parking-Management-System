import 'dotenv/config';
import app from './app';
import { logger } from './config/logger';

const PORT = parseInt(process.env.PORT || '5004', 10);

/**
 * Entry point for the Reports Service.
 * No database connection is required — data is fetched via HTTP
 * from the car-entry-service.
 */
const server = app.listen(PORT, () => {
  logger.info(`🚀 Reports Service running on http://localhost:${PORT}`);
  logger.info(`📄 Swagger UI: http://localhost:${PORT}/api-docs`);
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
  logger.error('[server] Uncaught Exception:', { message: err.message, stack: err.stack });
  process.exit(1);
});
