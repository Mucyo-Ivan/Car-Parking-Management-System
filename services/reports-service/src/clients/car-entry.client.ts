import axios from 'axios';
import { logger } from '../config/logger';
import { AppError } from '../middleware/error.middleware';

/** Shape of a single car-entry record returned by the car-entry-service. */
export interface CarEntry {
  id: number;
  plate_number: string;
  parking_code: string;
  parking_name: string;
  parking_location: string;
  fee_per_hour: number;
  attendant_id: number;
  entry_date_time: string;
  exit_date_time?: string | null;
  charged_amount?: number | null;
}

/** Pagination metadata returned to consumers. */
export interface Pagination {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  itemsPerPage: number;
}

/** Summary statistics computed from the returned entries. */
export interface RangeSummary {
  totalRecords: number;
  totalRevenue: number;
}

/** Combined response shape exposed by this client. */
export interface CarEntriesRangeResponse {
  data: CarEntry[];
  pagination: Pagination;
  summary: RangeSummary;
}

/** Parameters accepted by the /range endpoint. */
export interface RangeQueryParams {
  startDate: string;       // ISO date string, e.g. "2024-01-01"
  endDate: string;         // ISO date string, e.g. "2024-12-31"
  type: 'outgoing' | 'entered';
  page?: number;
  limit?: number;
}

/** Shape the car-entry-service actually returns. */
interface RawRangeResponse {
  success: boolean;
  message: string;
  data: CarEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const CAR_ENTRY_SERVICE_URL =
  process.env.CAR_ENTRY_SERVICE_URL || 'http://localhost:5003';

/**
 * Fetches paginated car entries within a date range from the car-entry-service.
 *
 * Calls GET {CAR_ENTRY_SERVICE_URL}/range with the provided query parameters.
 * Throws an AppError when the downstream service responds with an error or is unreachable.
 */
export const getCarEntriesInRange = async (
  params: RangeQueryParams
): Promise<CarEntriesRangeResponse> => {
  const { startDate, endDate, type, page = 1, limit = 10 } = params;

  logger.debug(
    `[carEntryClient] Fetching ${type} entries from ${startDate} to ${endDate} ` +
      `(page ${page}, limit ${limit})`
  );

  try {
    const response = await axios.get<RawRangeResponse>(
      `${CAR_ENTRY_SERVICE_URL}/range`,
      {
        params: { startDate, endDate, type, page, limit },
        timeout: 10_000, // 10 s timeout to avoid hanging requests
      }
    );

    const raw = response.data;

    // Compute summary from the returned entries
    const totalRevenue = raw.data.reduce(
      (sum, entry) => sum + (Number(entry.charged_amount) || 0),
      0
    );

    logger.debug(
      `[carEntryClient] Received ${raw.data.length} records ` +
        `(total: ${raw.pagination.total})`
    );

    return {
      data: raw.data,
      pagination: {
        totalItems: raw.pagination.total,
        totalPages: raw.pagination.totalPages,
        currentPage: raw.pagination.page,
        itemsPerPage: raw.pagination.limit,
      },
      summary: {
        totalRecords: raw.pagination.total,
        totalRevenue,
      },
    };
  } catch (err: unknown) {
    if (axios.isAxiosError(err)) {
      // Downstream service returned an HTTP error response
      if (err.response) {
        const status = err.response.status;
        const msg: string =
          (err.response.data as { message?: string })?.message ??
          'Error from car-entry-service.';
        logger.error(`[carEntryClient] Downstream error ${status}: ${msg}`);
        throw new AppError(msg, status);
      }
      // Network-level error (service down, timeout, etc.)
      logger.error(
        `[carEntryClient] Network error contacting car-entry-service: ${err.message}`
      );
      throw new AppError('Car-entry service is unavailable. Please try again later.', 503);
    }

    // Unexpected non-Axios error
    logger.error('[carEntryClient] Unexpected error', { err });
    throw new AppError('Unexpected error while contacting car-entry service.', 500);
  }
};
