import type {
  CarEntry,
  CarEntriesRangeResponse,
  Pagination,
  RangeSummary,
} from '../clients/car-entry.client';
import { getCarEntriesInRange } from '../clients/car-entry.client';
import { AppError } from '../middleware/error.middleware';
import { logger } from '../config/logger';

/** Structured result returned to controllers. */
export interface ReportResult {
  data: CarEntry[];
  pagination: Pagination;
  summary: RangeSummary;
}

/**
 * Validates that a given string is a well-formed date (parseable by Date).
 * Rejects invalid strings like "not-a-date" or empty values.
 */
const validateDate = (value: string, fieldName: string): void => {
  if (!value || value.trim() === '') {
    throw new AppError(`${fieldName} is required.`, 400);
  }
  const parsed = new Date(value);
  if (isNaN(parsed.getTime())) {
    throw new AppError(
      `${fieldName} is not a valid date. Use ISO format, e.g. "2024-01-31".`,
      400
    );
  }
};

/**
 * Validates the date range: both dates must be valid and startDate <= endDate.
 */
const validateDateRange = (startDate: string, endDate: string): void => {
  validateDate(startDate, 'startDate');
  validateDate(endDate, 'endDate');

  if (new Date(startDate) > new Date(endDate)) {
    throw new AppError('startDate must not be later than endDate.', 400);
  }
};

/**
 * Retrieves a paginated report of cars that have exited (outgoing) within the date range.
 *
 * @param startDate - Range start (ISO date string).
 * @param endDate   - Range end (ISO date string).
 * @param page      - Page number (defaults to 1).
 * @param limit     - Items per page (defaults to 10).
 */
export const getOutgoingCarsReport = async (
  startDate: string,
  endDate: string,
  page: number,
  limit: number
): Promise<ReportResult> => {
  validateDateRange(startDate, endDate);

  logger.info(
    `[reportsService] Generating outgoing report: ${startDate} – ${endDate} ` +
      `(page ${page}, limit ${limit})`
  );

  const result: CarEntriesRangeResponse = await getCarEntriesInRange({
    startDate,
    endDate,
    type: 'outgoing',
    page,
    limit,
  });

  return {
    data: result.data,
    pagination: result.pagination,
    summary: result.summary,
  };
};

/**
 * Retrieves a paginated report of cars that entered the parking within the date range.
 *
 * @param startDate - Range start (ISO date string).
 * @param endDate   - Range end (ISO date string).
 * @param page      - Page number (defaults to 1).
 * @param limit     - Items per page (defaults to 10).
 */
export const getEnteredCarsReport = async (
  startDate: string,
  endDate: string,
  page: number,
  limit: number
): Promise<ReportResult> => {
  validateDateRange(startDate, endDate);

  logger.info(
    `[reportsService] Generating entered report: ${startDate} – ${endDate} ` +
      `(page ${page}, limit ${limit})`
  );

  const result: CarEntriesRangeResponse = await getCarEntriesInRange({
    startDate,
    endDate,
    type: 'entered',
    page,
    limit,
  });

  return {
    data: result.data,
    pagination: result.pagination,
    summary: result.summary,
  };
};
