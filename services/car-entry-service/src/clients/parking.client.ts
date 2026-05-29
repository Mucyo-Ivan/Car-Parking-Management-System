import axios from 'axios';
import { AppError } from '../middleware/error.middleware';
import logger from '../config/logger';

/**
 * Shape of parking data returned by the Parking Service.
 */
export interface ParkingData {
  id: number;
  code: string;
  name: string;
  location: string;
  total_spaces: number;
  available_spaces: number;
  fee_per_hour: number;
}

/**
 * Base URL of the Parking Service, injected via environment variable.
 * Defaults to http://localhost:5002 for local development.
 */
const PARKING_SERVICE_URL =
  process.env.PARKING_SERVICE_URL || 'http://localhost:5002';

/**
 * Shared axios instance for all calls to the Parking Service.
 * A 5-second timeout prevents cascading failures when the service is slow.
 */
const parkingServiceClient = axios.create({
  baseURL: PARKING_SERVICE_URL,
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/**
 * getParkingByCode
 *
 * Fetches parking details from the Parking Service by parking code.
 * Throws AppError 404 if the parking lot is not found, or AppError 503
 * if the Parking Service is unreachable.
 *
 * @param code - The unique parking code (e.g. "KGL-001").
 * @returns ParkingData including name, location, available_spaces, fee_per_hour.
 */
export const getParkingByCode = async (code: string, token?: string): Promise<ParkingData> => {
  try {
    const response = await parkingServiceClient.get<{
      success: boolean;
      data: ParkingData;
    }>(`/${code}`, {
      headers: token ? { Authorization: token } : undefined,
    });

    return response.data.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 404) {
        throw new AppError(
          `Parking lot with code '${code}' not found.`,
          404
        );
      }

      logger.error(
        `Parking Service error for code '${code}': ${error.message}`
      );
      throw new AppError(
        'Parking Service is currently unavailable. Please try again later.',
        503
      );
    }

    logger.error(`Unexpected error calling Parking Service: ${String(error)}`);
    throw new AppError('Failed to communicate with Parking Service.', 503);
  }
};

/**
 * updateParkingSpaces
 *
 * Sends a delta to the Parking Service to increment or decrement
 * the available_spaces counter for a given parking lot.
 *
 * @param code  - The unique parking code.
 * @param delta - Negative to reserve a space (-1), positive to release (+1).
 * @param token - Optional Bearer JWT token.
 */
export const updateParkingSpaces = async (
  code: string,
  delta: number,
  token?: string
): Promise<void> => {
  try {
    await parkingServiceClient.patch(`/${code}/spaces`, { delta }, {
      headers: token ? { Authorization: token } : undefined,
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      logger.error(
        `Failed to update spaces for parking '${code}' (delta=${delta}): ${error.message}`
      );
      throw new AppError(
        `Failed to update parking spaces for '${code}'. Please check the Parking Service.`,
        503
      );
    }

    logger.error(
      `Unexpected error updating parking spaces: ${String(error)}`
    );
    throw new AppError('Failed to communicate with Parking Service.', 503);
  }
};
