import winston from 'winston';

/**
 * Centralised Winston logger for the parking-service.
 * Logs to console in development and as JSON in production.
 */
const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  defaultMeta: { service: 'parking-service' },
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    process.env.NODE_ENV === 'production'
      ? winston.format.json()
      : winston.format.combine(
          winston.format.colorize(),
          winston.format.printf(({ timestamp, level, message, service, stack }) => {
            return `${timestamp} [${service}] ${level}: ${stack || message}`;
          })
        )
  ),
  transports: [new winston.transports.Console()],
});

export default logger;
