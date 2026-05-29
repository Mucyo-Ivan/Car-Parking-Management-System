-- ============================================================
-- XWZ LTD - Car Parking Management System
-- MICROSERVICES DATABASE SETUP
-- ============================================================
-- Run this entire file as the postgres superuser:
--   psql -U postgres -f database/microservices-schema.sql
-- ============================================================

-- ============================================================
-- 1. AUTH SERVICE DATABASE (auth_db)
--    Owned exclusively by: auth-service (port 5001)
-- ============================================================
CREATE DATABASE auth_db;
\c auth_db

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'attendant' CHECK (role IN ('admin', 'attendant')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);

-- ============================================================
-- 2. PARKING SERVICE DATABASE (parking_db)
--    Owned exclusively by: parking-service (port 5002)
-- ============================================================
\c postgres
CREATE DATABASE parking_db;
\c parking_db

CREATE TABLE parkings (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  available_spaces INTEGER NOT NULL CHECK (available_spaces >= 0),
  location VARCHAR(255) NOT NULL,
  fee_per_hour DECIMAL(10,2) NOT NULL CHECK (fee_per_hour >= 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_parkings_code ON parkings(code);

-- ============================================================
-- 3. CAR ENTRY SERVICE DATABASE (car_entry_db)
--    Owned exclusively by: car-entry-service (port 5003)
-- NOTE: parking_code is stored as plain string (no FK).
--       Validation is done via HTTP call to parking-service.
-- ============================================================
\c postgres
CREATE DATABASE car_entry_db;
\c car_entry_db

CREATE TABLE car_entries (
  id SERIAL PRIMARY KEY,
  plate_number VARCHAR(20) NOT NULL,
  parking_code VARCHAR(50) NOT NULL,
  parking_name VARCHAR(255),
  parking_location VARCHAR(255),
  fee_per_hour DECIMAL(10,2) DEFAULT 0,
  attendant_id INTEGER NOT NULL,
  entry_date_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  exit_date_time TIMESTAMP DEFAULT NULL,
  charged_amount DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_car_entries_parking_code ON car_entries(parking_code);
CREATE INDEX idx_car_entries_entry_date ON car_entries(entry_date_time);
CREATE INDEX idx_car_entries_exit_date ON car_entries(exit_date_time);
CREATE INDEX idx_car_entries_plate ON car_entries(plate_number);
CREATE INDEX idx_car_entries_attendant ON car_entries(attendant_id);

-- ============================================================
-- MIGRATION: Copy existing data from parking_mis (if it exists)
-- Run this block ONLY if you want to migrate old data.
-- Comment out if starting fresh.
-- ============================================================
-- \c postgres
-- INSERT INTO auth_db.public.users SELECT * FROM parking_mis.public.users;
-- INSERT INTO parking_db.public.parkings SELECT * FROM parking_mis.public.parkings;
-- INSERT INTO car_entry_db.public.car_entries SELECT
--   id, plate_number, parking_code, NULL, NULL, 0,
--   attendant_id, entry_date_time, exit_date_time, charged_amount,
--   created_at, updated_at
-- FROM parking_mis.public.car_entries;

-- ============================================================
-- Verify all databases and tables
-- ============================================================
\c auth_db
SELECT 'auth_db - users' as table_check, COUNT(*) FROM users;

\c parking_db
SELECT 'parking_db - parkings' as table_check, COUNT(*) FROM parkings;

\c car_entry_db
SELECT 'car_entry_db - car_entries' as table_check, COUNT(*) FROM car_entries;
