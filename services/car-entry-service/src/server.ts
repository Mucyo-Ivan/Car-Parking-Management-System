import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { testConnection, initializeDatabase } from './config/database';
import logger from './config/logger';

const PORT = parseInt(process.env.PORT || '5003', 10);

/**
 * Bootstrap function — tests the database connection, initialises the schema,
 * then starts the HTTP server.
 */
const startServer = async (): Promise<void> => {
  try {
    // Verify the database is reachable before accepting traffic.
    logger.info('Testing database connection...');
    await testConnection();
    logger.info('Database connection established successfully.');

    // Create tables and indexes if they do not yet exist.
    logger.info('Initialising database schema...');
    await initializeDatabase();
    logger.info('Database schema initialised successfully.');

    // Start listening for HTTP requests.
    app.listen(PORT, () => {
      logger.info('='.repeat(60));
      logger.info(`  XWZ Parking — Car Entry Service`);
      logger.info(`  Environment : ${process.env.NODE_ENV || 'development'}`);
      logger.info(`  Port        : ${PORT}`);
      logger.info(`  Database    : ${process.env.DB_NAME || 'car_entry_db'}`);
      logger.info(
        `  Swagger UI  : http://localhost:${PORT}/api-docs`
      );
      logger.info(
        `  Health      : http://localhost:${PORT}/health`
      );
      logger.info(
        `  Parking Svc : ${process.env.PARKING_SERVICE_URL || 'http://localhost:5002'}`
      );
      logger.info('='.repeat(60));
    });
  } catch (error) {
    logger.error(
      `Failed to start Car Entry Service: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
    process.exit(1);
  }
};

// ---------------------------------------------------------------------------
// Graceful shutdown handlers
// ---------------------------------------------------------------------------

process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down Car Entry Service gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received. Shutting down Car Entry Service gracefully...');
  process.exit(0);
});

process.on('unhandledRejection', (reason: unknown) => {
  logger.error(
    `Unhandled Promise Rejection: ${
      reason instanceof Error ? reason.stack : String(reason)
    }`
  );
  process.exit(1);
});

process.on('uncaughtException', (error: Error) => {
  logger.error(`Uncaught Exception: ${error.stack}`);
  process.exit(1);
});

// Start the server.
startServer();
