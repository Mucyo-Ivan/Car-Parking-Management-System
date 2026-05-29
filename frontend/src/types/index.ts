/**
 * TypeScript interfaces for the Car Parking Management System.
 * These types mirror the backend API response structures.
 */

// ============================================
// User & Auth Types
// ============================================

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: 'admin' | 'attendant';
  created_at: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: 'admin' | 'attendant';
}

export interface LoginInput {
  email: string;
  password: string;
}

// ============================================
// Parking Types
// ============================================

export interface Parking {
  id: number;
  code: string;
  name: string;
  available_spaces: number;
  location: string;
  fee_per_hour: number;
  created_at: string;
  updated_at: string;
}

export interface CreateParkingInput {
  code: string;
  name: string;
  availableSpaces: number;
  location: string;
  feePerHour: number;
}

// ============================================
// Car Entry Types
// ============================================

export interface CarEntry {
  id: number;
  plate_number: string;
  parking_code: string;
  entry_date_time: string;
  exit_date_time: string | null;
  charged_amount: number;
  parking_name: string;
  parking_location: string;
  fee_per_hour: number;
  created_at: string;
}

export interface CreateCarEntryInput {
  plateNumber: string;
  parkingCode: string;
}

export interface Ticket {
  ticketNumber: string;
  plateNumber: string;
  parkingCode: string;
  parkingName: string;
  parkingLocation: string;
  entryDateTime: string;
  feePerHour: number;
  message: string;
}

export interface Bill {
  billNumber: string;
  plateNumber: string;
  parkingCode: string;
  parkingName: string;
  parkingLocation: string;
  entryDateTime: string;
  exitDateTime: string;
  durationHours: number;
  durationMinutes: number;
  feePerHour: number;
  totalCharged: number;
  message: string;
}

// ============================================
// Pagination Types
// ============================================

export interface Pagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: Pagination;
}

// ============================================
// Report Types
// ============================================

export interface OutgoingSummary {
  totalCars: number;
  totalAmountCharged: number;
  periodStart: string;
  periodEnd: string;
}

export interface EnteredSummary {
  totalCars: number;
  stillParked: number;
  exited: number;
  periodStart: string;
  periodEnd: string;
}

export interface ReportResponse<T, S> extends PaginatedResponse<T> {
  summary: S;
}
