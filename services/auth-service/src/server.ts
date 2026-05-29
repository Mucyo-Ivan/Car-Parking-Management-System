import 'dotenv/config';
import app from './app';
import { testConnection } from './config/database';
import { logger } from './config/logger';

const PORT = parseInt(process.env.PORT || '5001', 10);

/**
 * Bootstrap sequence:
 * 1. Verify database connectivity – fail fast if the DB is unreachable.
 * 2. Start the HTTP server.
 */
async function start(): Promise<void> {
  try {
    // 1. Database connectivity check
    await testConnection();

    // 2. Start HTTP server
    app.listen(PORT, () => {
      logger.info(`🚀 Auth Service running on http://localhost:${PORT}`);
      logger.info(
        `📄 Swagger docs available at http://localhost:${PORT}/api-docs`
      );
      logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (err) {
    logger.error('❌ Failed to start Auth Service', { error: err });
    process.exit(1);
  }
}

// ---------------------------------------------------------------------------
// Graceful shutdown handlers
// ---------------------------------------------------------------------------

process.on('unhandledRejection', (reason: unknown) => {
  logger.error('Unhandled Promise Rejection', { reason });
  process.exit(1);
});

process.on('uncaughtException', (err: Error) => {
  logger.error('Uncaught Exception – shutting down', {
    message: err.message,
    stack: err.stack,
  });
  process.exit(1);
});

start();
