import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import pool from './config/database';
import logger from './config/logger';

const PORT = parseInt(process.env.PORT || '5002', 10);

/**
 * Verify the database connection before starting the HTTP server.
 * Exits the process with code 1 if the database is unreachable,
 * preventing the service from accepting requests in a broken state.
 */
const startServer = async (): Promise<void> => {
  try {
    // Attempt a simple query to confirm the DB pool is functional
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();

    logger.info('✅ Connected to PostgreSQL (parking_db) successfully.');
  } catch (dbError) {
    logger.error('❌ Failed to connect to PostgreSQL. Aborting startup.', {
      error: (dbError as Error).message,
    });
    process.exit(1);
  }

  // Start listening for HTTP requests
  const server = app.listen(PORT, () => {
    logger.info(`🚀 Parking Service is running on http://localhost:${PORT}`);
    logger.info(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
    logger.info(`🏥 Health Check:      http://localhost:${PORT}/health`);
    logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  });

  // ---------------------------------------------------------------------------
  // Graceful shutdown
  // ---------------------------------------------------------------------------

  const gracefulShutdown = async (signal: string): Promise<void> => {
    logger.info(`${signal} received. Shutting down Parking Service gracefully...`);

    server.close(async () => {
      logger.info('HTTP server closed.');

      try {
        await pool.end();
        logger.info('PostgreSQL pool closed.');
      } catch (err) {
        logger.error('Error closing PostgreSQL pool.', { error: (err as Error).message });
      }

      process.exit(0);
    });

    // Force shutdown after 10 seconds if graceful exit stalls
    setTimeout(() => {
      logger.error('Graceful shutdown timed out. Forcing exit.');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT',  () => gracefulShutdown('SIGINT'));

  // Log unhandled promise rejections but do not crash immediately in production
  process.on('unhandledRejection', (reason: unknown) => {
    logger.error('Unhandled promise rejection', { reason });
  });
};

startServer();
