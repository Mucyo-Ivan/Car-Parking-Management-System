# XWZ LTD - Car Parking Management System

A full-stack RESTful Car Parking Management System built with microservices architecture for XWZ LTD, managing parking spaces across Kigali City, Rwanda.

## 🏗️ Architecture

This system uses a **Microservices-inspired modular architecture** where each service module is self-contained with its own routes, controllers, services, and validation — allowing independent scaling and deployment.

```
┌──────────────────────────────────────────────┐
│         React Frontend (Vite + TypeScript)     │
│  Auth Pages │ Parking Pages │ Reports Pages   │
└──────────────────────┬────────────────────────┘
                       │ REST API (JSON)
┌──────────────────────┼────────────────────────┐
│       Node.js + Express Backend               │
│  ┌──────────────────────────────────────────┐ │
│  │  Auth    │ Parking  │ CarEntry │ Reports │ │
│  │  Module  │ Module   │ Module   │ Module  │ │
│  └──────────────────────────────────────────┘ │
│                       │                       │
│  ┌──────────────────────────────────────────┐ │
│  │           PostgreSQL Database            │ │
│  └──────────────────────────────────────────┘ │
└───────────────────────────────────────────────┘
```

## 🛠️ Tech Stack

| Layer      | Technology                      |
|------------|---------------------------------|
| Database   | PostgreSQL                      |
| Backend    | Node.js + Express + TypeScript  |
| Frontend   | React + TypeScript + Vite       |
| Auth       | JWT (JSON Web Tokens)           |
| API Docs   | Swagger UI                      |
| Styling    | Custom CSS (Dark Theme)         |

## 📁 Project Structure

```
├── backend/
│   └── src/
│       ├── config/          # DB, Logger, Swagger config
│       ├── middleware/      # Auth, Role, Error middleware
│       ├── modules/
│       │   ├── auth/        # Authentication service
│       │   ├── parking/     # Parking management service
│       │   ├── car-entry/   # Car entry/exit service
│       │   └── reports/     # Reporting service
│       ├── utils/           # Pagination helpers
│       ├── app.ts           # Express app setup
│       └── server.ts        # Server entry point
├── frontend/
│   └── src/
│       ├── components/      # Reusable UI components
│       ├── context/         # Auth context (React)
│       ├── pages/           # Page components
│       ├── services/        # API service layer (Axios)
│       └── types/           # TypeScript interfaces
├── database/
│   └── schema.sql           # Database creation script
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- PostgreSQL (v14+)
- npm

### 1. Database Setup

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE parking_mis;"

# Run the schema
psql -U postgres -d parking_mis -f database/schema.sql
```

### 2. Backend Setup

```bash
cd backend
npm install

# Configure environment (edit .env if needed)
# Default: localhost:5432, user=postgres, password=postgres, db=parking_mis

npm run dev
# Server starts at http://localhost:5000
# API Docs at http://localhost:5000/api-docs
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
# App opens at http://localhost:5173
```

## 📚 API Endpoints

### Authentication
| Method | Endpoint            | Description          | Auth     |
|--------|---------------------|----------------------|----------|
| POST   | `/api/auth/register` | Register new user   | Public   |
| POST   | `/api/auth/login`    | Login & get JWT     | Public   |
| GET    | `/api/auth/profile`  | Get current user    | JWT      |

### Parkings
| Method | Endpoint              | Description           | Auth       |
|--------|-----------------------|-----------------------|------------|
| POST   | `/api/parkings`       | Create parking        | Admin      |
| GET    | `/api/parkings`       | List parkings         | JWT        |
| GET    | `/api/parkings/:code` | Get by code           | JWT        |
| PUT    | `/api/parkings/:code` | Update parking        | Admin      |
| DELETE | `/api/parkings/:code` | Delete parking        | Admin      |

### Car Entries
| Method | Endpoint                    | Description          | Auth          |
|--------|-----------------------------|----------------------|---------------|
| POST   | `/api/car-entries`          | Register car entry   | Admin/Attendant |
| GET    | `/api/car-entries`          | List entries         | Admin/Attendant |
| PUT    | `/api/car-entries/:id/exit` | Process car exit     | Admin/Attendant |
| GET    | `/api/car-entries/:id/ticket`| Get entry ticket    | Admin/Attendant |
| GET    | `/api/car-entries/:id/bill` | Get exit bill        | Admin/Attendant |

### Reports
| Method | Endpoint              | Description                | Auth  |
|--------|-----------------------|----------------------------|-------|
| GET    | `/api/reports/outgoing`| Outgoing cars report      | Admin |
| GET    | `/api/reports/entered` | Entered cars report       | Admin |

## 🔐 Security Features

- **JWT Authentication** with Bearer token
- **Role-based authorization** (admin, attendant)
- **Helmet** for HTTP security headers
- **CORS** with origin whitelist
- **Rate Limiting** (100 requests per 15 minutes)
- **Input Validation** with express-validator
- **Password Hashing** with bcrypt (salt rounds: 10)
- **SQL Injection Protection** via parameterized queries

## 📊 Features

- ✅ User Registration & Login
- ✅ Role-based access (Admin / Parking Attendant)
- ✅ Parking CRUD management
- ✅ Car entry registration with automatic ticket
- ✅ Car exit with fee calculation
- ✅ Automatic space management (increment/decrement)
- ✅ Ticket and Bill generation
- ✅ Reports with date range filtering
- ✅ Pagination on all list endpoints
- ✅ Swagger API documentation
- ✅ Winston structured logging
- ✅ Responsive dark-themed UI
- ✅ Toast notifications
- ✅ Modal forms for data entry

## 👤 Author

Developed for XWZ LTD - Car Parking Management System practical exam.
