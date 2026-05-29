-- ============================================
-- XWZ LTD - Car Parking Management System
-- Database: parking_mis
-- ============================================
-- Run this script after creating the database:
-- CREATE DATABASE parking_mis;
-- Then connect to it and run this file.
-- ============================================

-- Drop tables if they exist (for clean setup)
DROP TABLE IF EXISTS car_entries CASCADE;
DROP TABLE IF EXISTS parkings CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================
-- 1. Users Table
-- Stores registered users (admin and attendant roles)
-- ============================================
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

-- ============================================
-- 2. Parkings Table
-- Stores parking locations with capacity and fees
-- ============================================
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

-- ============================================
-- 3. Car Entries Table
-- Tracks car entry/exit with fee calculation
-- exit_date_time defaults to NULL (car is still parked)
-- charged_amount defaults to 0 (updated on exit)
-- ============================================
CREATE TABLE car_entries (
  id SERIAL PRIMARY KEY,
  plate_number VARCHAR(20) NOT NULL,
  parking_code VARCHAR(50) NOT NULL REFERENCES parkings(code),
  attendant_id INTEGER REFERENCES users(id),
  entry_date_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  exit_date_time TIMESTAMP DEFAULT NULL,
  charged_amount DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- Indexes for performance
-- ============================================
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_parkings_code ON parkings(code);
CREATE INDEX idx_car_entries_parking_code ON car_entries(parking_code);
CREATE INDEX idx_car_entries_entry_date ON car_entries(entry_date_time);
CREATE INDEX idx_car_entries_exit_date ON car_entries(exit_date_time);
CREATE INDEX idx_car_entries_plate ON car_entries(plate_number);

-- ============================================
-- Verify tables were created
-- ============================================
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
