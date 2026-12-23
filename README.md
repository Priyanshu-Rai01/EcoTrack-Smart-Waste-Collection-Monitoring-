# ♻️ Cloud-Based Smart Waste Collection Monitoring System (EcoTrack)

A full-stack, enterprise-grade, cloud-ready municipal waste management and telemetry platform designed to monitor smart waste bins in real time, track collection vehicle fleets, manage collection schedules, optimize driver routes, analyze waste metrics, and provide seamless citizen grievance redressal.

---

## 📋 Technology Stack

- **Frontend:** React.js 18, HTML5, CSS3, JavaScript (ES6+), Vite
- **UI & Icons:** Custom Environmental Sustainability Design System (Light & Dark Mode), Lucide Icons
- **Backend:** Node.js with Express.js (REST API architecture)
- **Database:** MySQL 8.0+ (InnoDB, Normalized Relational Schema with Foreign Keys & ACID Transactions)
- **Maps:** Leaflet & OpenStreetMap (`react-leaflet` with custom status markers and vehicle telemetry)
- **Charts & Visualizations:** Recharts (Interactive Bar, Line, Pie/Donut charts, and Efficiency Gauges)
- **Authentication & Security:** JWT (JSON Web Tokens), bcrypt password hashing, Express Rate Limiting, Helmet security headers, Parameterized SQL queries
- **Database Tooling:** MySQL Workbench / MySQL CLI

---

## 🏛️ System Architecture & User Roles

The platform enforces strict server-side Role-Based Access Control (RBAC):

### 1. 🛡️ Municipal Administrator
- Comprehensive real-time dashboard with KPI stat cards, volume charts, efficiency metrics, and live system activity.
- **Dedicated Cloud IoT Telemetry Monitor** (`/monitoring`): Real-time ultrasonic distance echo, thermal fire hazard detection, solar battery voltage tracking, and predictive time-to-overflow algorithms.
- Complete CRUD management for **Waste Bins**, **Collection Fleet (Vehicles)**, and **Drivers**.
- Assign collection tasks to drivers and vehicles with priority levels (`Low`, `Medium`, `High`, `Urgent`).
- Automated non-duplicate alert generation when bins reach 80% (Collection Required) or 100% (Overflowing).
- Interactive sensor telemetry simulation (single bin or citywide batch).
- **IoT Fault Injection Lab**: Real-time simulation of sudden garbage surges, 54°C thermal fire hazards, solar battery depletion, and sensor tamper echoes.
- Citizen complaint review and grievance resolution with notes.
- In-depth analytical reporting and CSV export.

### 2. 🚛 Collection Driver / Staff
- Dedicated **Driver Operations Portal** displaying today's scheduled pickup stops.
- Live task status workflow: `Pending` ➔ `In Progress` ➔ `Completed`.
- **Atomic Completion Transactions:** Completing a task automatically resets the bin's fill level to 0%, logs the event in `sensor_readings`, writes a record to `collection_history` with calculated volume in liters, and resolves any linked citizen complaints.
- Toggle availability (`Available`, `On Duty`, `Off Duty`).
- Route planning view ordering stops by priority and geographic coordinates.

### 3. 👥 Public Citizen / User
- Public landing page with environmental impact metrics and sustainability information.
- Dedicated **Citizen Portal** to track submitted complaints and read municipal waste collection schedules.
- Interactive map to find nearby public waste bins and view their live fill levels.
- Submit waste grievances for overflowing bins, missed pickups, damaged containers, or illegal dumping.
- Receive in-app notifications when complaints are reviewed, assigned, or resolved.

---

## 🔑 Demo Login Credentials

For quick testing, the login screen includes **1-click quick-fill buttons** for each role:

| Role | Email | Password | Access Level |
|---|---|---|---|
| **Admin** | `admin@smartwaste.com` | `Admin@123` | Full Administrative & Fleet Control |
| **Driver 1** | `driver@smartwaste.com` | `Driver@123` | Driver Dashboard & Route Tasks |
| **Driver 2** | `driver2@smartwaste.com` | `Driver@123` | Driver Dashboard & Route Tasks |
| **Citizen 1** | `citizen@smartwaste.com` | `User@123` | Grievance Filing & Public Bin Finder |
| **Citizen 2** | `citizen2@smartwaste.com` | `User@123` | Grievance Filing & Public Bin Finder |

*Note: All passwords in the database are hashed with `bcryptjs`.*

---

## 📁 Project Folder Structure

```text
e:/Cloud waste segregation/
├── database/
│   ├── schema.sql            # MySQL schema creation (10 relational tables)
│   ├── seed.sql              # Realistic seed data (bins, fleet, tasks, telemetry)
│   └── mysql-data/           # Dedicated local database storage directory
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js         # mysql2 connection pool with keep-alive
│   │   ├── controllers/      # auth, bins, vehicles, drivers, tasks, complaints, etc.
│   │   ├── middleware/       # JWT auth, role validation, rate limiting, error handling
│   │   ├── routes/           # REST endpoints
│   │   ├── services/         # Sensor telemetry simulation & alert services
│   │   ├── app.js            # Express application setup, security, & routes
│   │   └── server.js         # Server bootstrap & automated background simulator
│   ├── .env                  # Backend environment configuration
│   ├── .env.example          # Environment template
│   └── package.json          # Backend dependencies
├── frontend/
│   ├── public/               # Static assets & favicons
│   ├── src/
│   │   ├── components/       # Navbar, Sidebar, StatCard, StatusBadge, Modal, etc.
│   │   ├── context/          # AuthContext (state, JWT persistence, dark mode)
│   │   ├── layouts/          # DashboardLayout (responsive navigation)
│   │   ├── pages/            # LandingPage, AdminDashboard, Bins, Map, Fleet, etc.
│   │   ├── services/         # Centralized API fetch wrapper with token injection
│   │   ├── App.jsx           # React Router route hierarchy & guards
│   │   ├── main.jsx          # React DOM entry point
│   │   └── index.css         # Environmental design system styles
│   ├── index.html            # HTML5 template with Leaflet CDN
│   ├── vite.config.js        # Vite build configuration
│   ├── .env                  # Frontend API base URL configuration
│   └── package.json          # Frontend dependencies
├── start-all.bat             # 1-click launch script for all 3 services
├── start-mysql.bat           # 1-click MySQL server launch
├── start-backend.bat         # 1-click Express backend launch
├── start-frontend.bat        # 1-click React frontend launch
├── package.json              # Root project scripts
└── README.md                 # Complete project documentation
```

---

## 🚀 Quick Start Guide (Local Setup)

### Prerequisites
- **Node.js:** v18.0.0 or later (`node -v`)
- **npm:** v9.0.0 or later (`npm -v`)
- **MySQL Server:** v8.0 or later (`mysql --version`)

---

### Step 1: Database Setup via MySQL Workbench or Command Line

#### Option A: Using MySQL Workbench (GUI)
1. Open **MySQL Workbench** and connect to your local MySQL instance (`127.0.0.1:3306`).
2. Go to **File ➔ Open SQL Script...** and select `database/schema.sql`.
3. Click the **Execute (⚡ Lightning Bolt)** button to execute the script and create the `smart_waste_management` database and tables.
4. Next, open `database/seed.sql` in MySQL Workbench.
5. Click **Execute (⚡ Lightning Bolt)** to populate realistic demonstration data (bins, vehicles, drivers, demo users, tasks, and historical sensor telemetry).

#### Option B: Using Command Line (PowerShell)
```powershell
# From the project root:
Get-Content database/schema.sql -Raw | mysql -u root
Get-Content database/seed.sql -Raw | mysql -u root
```

---

### Step 2: Configure Environment Variables

**Backend (`backend/.env`):**
```env
PORT=5000
NODE_ENV=development
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=smart_waste_management
JWT_SECRET=smart_waste_secret_key_super_secure_jwt_2026_dev
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
SIMULATION_INTERVAL_SECONDS=30
```

**Frontend (`frontend/.env`):**
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

### Step 3: Run the Application

You can launch everything using the provided batch scripts or terminal commands:

#### Option 1: 1-Click Startup
Double-click `start-all.bat` in the project root. This opens three terminal windows:
1. Local MySQL Server (`port 3306`)
2. Node.js Backend API (`http://localhost:5000`)
3. React Vite Frontend (`http://localhost:5173`)

#### Option 2: Running from VS Code Terminal
**Terminal 1 (Backend):**
```powershell
cd backend
npm install
npm start
```

**Terminal 2 (Frontend):**
```powershell
cd frontend
npm install
npm run dev
```

Open your browser and navigate to:
👉 **`http://localhost:5173`**

---

## 📡 REST API Reference

All endpoints return standardized JSON responses: `{ success: true, ... }`.

### Authentication
- `POST /api/auth/register` — Register public citizen or driver
- `POST /api/auth/login` — User authentication returning JWT token
- `GET /api/auth/me` — Retrieve current authenticated user profile
- `PUT /api/auth/profile` — Update name, phone, address, or password

### Dashboard & Analytics
- `GET /api/dashboard/stats` — Overall KPI metrics (bin fill counts, fleet status, tasks, complaints)
- `GET /api/dashboard/analytics` — 7-day collection trends, status pie distribution, driver performance
- `GET /api/dashboard/recent-activity` — Recent activity logs and critical alerts

### Cloud IoT Telemetry & Predictive Monitoring
- `GET /api/monitoring/live-telemetry` — Live telemetry streams (ultrasonic distance cm, temperature, battery voltage, signal RSSI, predictive time-to-overflow hours, and 20 raw broker JSON packets)
- `POST /api/monitoring/fault-injection` — Inject field anomalies (`surge`, `fire_hazard`, `low_battery`, `sensor_failure`)
- `POST /api/monitoring/simulation-config` — Update live background broadcast pace dynamically (10s, 30s, or pause)

### Waste Bins
- `GET /api/bins` — Filter & search bins by status, waste type, and address
- `GET /api/bins/:id` — Single bin details with recent 30 sensor telemetry readings
- `POST /api/bins` — [Admin] Create new bin
- `PUT /api/bins/:id` — [Admin] Update bin configuration
- `DELETE /api/bins/:id` — [Admin] Delete bin and cascading records
- `POST /api/bins/:id/simulate` — Trigger simulated sensor reading for a specific bin
- `POST /api/bins/simulate-all` — [Admin] Trigger citywide sensor reading update

### Collection Fleet (Vehicles)
- `GET /api/vehicles` — List fleet vehicles with assigned driver info and GPS
- `GET /api/vehicles/:id` — Vehicle detail with task history
- `POST /api/vehicles` — [Admin] Register vehicle
- `PUT /api/vehicles/:id` — [Admin] Update vehicle status & driver assignment
- `DELETE /api/vehicles/:id` — [Admin] Remove vehicle

### Drivers
- `GET /api/drivers` — List drivers with availability and performance statistics
- `POST /api/drivers` — [Admin] Register driver
- `PUT /api/drivers/:id` — [Admin/Driver] Update profile and availability (`available`, `on_duty`, `off_duty`)
- `DELETE /api/drivers/:id` — [Admin] Delete driver

### Collection Tasks
- `GET /api/tasks` — List tasks with filters (`status`, `priority`, `date`, `driver_id`)
- `POST /api/tasks` — [Admin] Create task
- `PATCH /api/tasks/:id/status` — [Admin/Driver] Update status (`Pending`, `In Progress`, `Completed`, `Missed`). *Trigger atomic completion transaction.*
- `GET /api/tasks/optimized-route` — Geographic sequence ordering for collection stops

### Citizen Complaints
- `GET /api/complaints` — Retrieve complaints (Role-filtered: Citizens see own; Admins see all)
- `POST /api/complaints` — Submit grievance with category, description, and location
- `PATCH /api/complaints/:id/status` — [Admin] Update status (`Submitted`, `Under Review`, `Assigned`, `Resolved`, `Rejected`) with resolution notes

### In-App Notifications
- `GET /api/notifications` — Retrieve user notifications with unread counter
- `PATCH /api/notifications/:id/read` — Mark single notification read
- `PATCH /api/notifications/read-all` — Mark all notifications read

### Reports & CSV Export
- `GET /api/reports/summary` — Collection efficiency, volume, and task breakdown by date range
- `GET /api/reports/bins` — Lifetime volume and collection frequency per bin
- `GET /api/reports/fleet` — Driver and vehicle performance breakdown
- `GET /api/reports/export?type=collections|bins|complaints` — Download dynamic CSV report file

### System Health
- `GET /api/health` — System uptime and MySQL database connection status

---

## 📊 Bin Status & Fill Level Logic

| Fill Level (%) | Status Category | Action Triggered |
|---|---|---|
| **0% – 59%** | `Normal` | Regular scheduled monitoring |
| **60% – 79%** | `Nearly Full` | Flagged for upcoming route batch |
| **80% – 99%** | `Collection Required` | **Automated non-duplicate warning alert** created for dispatch |
| **100%** | `Overflowing` | **Critical emergency alert** generated; pulsating red map pin; priority elevated to Urgent |

---

## ☁️ Cloud-Ready Deployment Architecture

The application is architected according to cloud-native best practices with decoupled components:

### 1. Frontend Deployment (Static Hosting)
- **Platforms:** Vercel, Netlify, Cloudflare Pages, or AWS S3 + CloudFront.
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_BASE_URL=https://api.yourdomain.com/api`

### 2. Backend Deployment (Container or Node Host)
- **Platforms:** Railway, Render, AWS ECS / EC2, or Google Cloud Run.
- **Start Command:** `npm start`
- **Environment Variables:**
  - `PORT=5000`
  - `NODE_ENV=production`
  - `DB_HOST=<managed-mysql-host>`
  - `DB_USER=<db-user>`
  - `DB_PASSWORD=<db-password>`
  - `DB_NAME=smart_waste_management`
  - `JWT_SECRET=<strong-production-secret>`
  - `CORS_ORIGIN=https://your-frontend-domain.com`

### 3. Database Deployment (Managed MySQL)
- **Platforms:** AWS RDS MySQL, PlanetScale, DigitalOcean Managed Database, or Google Cloud SQL.
- Run `database/schema.sql` and `database/seed.sql` on the managed instance using MySQL Workbench.

---

## 🧪 Testing & Verification Checklist

- [x] **Database & Seed:** 10 normalized tables created, seeded with realistic Bangalore metro coordinates and records.
- [x] **Backend API:** All controllers, middlewares, routes, and services tested. Health check returns 200 OK.
- [x] **Authentication:** JWT issuance, bcrypt verification, role guards (`admin`, `driver`, `user`).
- [x] **Admin Dashboard:** Database-calculated KPI cards, Recharts visualizations, and live activity feed.
- [x] **Bins Monitoring:** Search, filter, sorting, CRUD operations, and sensor telemetry simulation.
- [x] **Leaflet Map:** Custom colored markers by status, pulsating red rings for overflowing bins, simulated vehicle positions.
- [x] **Fleet & Drivers:** Vehicle assignment, availability toggling, driver performance tracking.
- [x] **Task Execution:** Status transitions; **atomic SQL transaction on completion** that resets bin fill to 0%, logs `collection_history`, and resolves linked citizen complaints.
- [x] **Complaints Module:** Grievance filing, status updates, admin resolution notes, and citizen notification triggers.
- [x] **Notifications:** Real-time polling, unread badges, mark-as-read, and quick entity navigation.
- [x] **Reporting & Analytics:** Date range filtering and dynamic CSV file downloads.
- [x] **Frontend Production Build:** Vite build verified with 0 errors.

---

## 🎓 Academic Viva & Demonstration Guide

1. **Demonstrate Role Switching:**
   - Log in as **Admin** (`admin@smartwaste.com`): showcase overall KPI cards, Recharts charts, and the interactive map.
   - Go to **Waste Bins**, pick a bin (e.g. `BIN-BLR-001`), and click **Simulate Sensor** with fill level `100%`. Show how it triggers a critical overflow alert and turns red on the Leaflet map.
   - Assign a collection task for this bin to Driver Rajesh Kumar (`TASK-XXXX`).
   - Log out and log in as **Driver** (`driver@smartwaste.com`).
   - In the **Driver Portal**, view the assigned task, click **Start Route**, and then **Mark Completed**.
   - Show how completing the task automatically clears the bin back to `0%`, records the collection volume, and logs an entry in the database.
   - Log in as **Citizen** (`citizen@smartwaste.com`): submit a waste grievance with location and category, and view nearby public bins.
   - Return to Admin and demonstrate **CSV Export** for collections, bins, and complaints in the **Reports** module.

---

## 📜 License

This project is licensed under the **MIT License**.
Developed for municipal sustainability, smart cities, and environmental cleanliness.
