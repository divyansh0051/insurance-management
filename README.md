# Insurance Management Platform 🛡️

A modern, full-stack role-based Insurance Management Platform built with **React**, **Tailwind CSS**, **Node.js/Express**, and **Prisma ORM**. It provides comprehensive policy lifecycle management, claim processing, real-time analytics, and role-based access control (Admin, Agent, Customer).

---

## 🚀 Live Demo & Links

- **Live Deployed App**: [https://insurance-management-sigma.vercel.app/login](https://insurance-management-sigma.vercel.app/login)
- **GitHub Repository**: [https://github.com/divyansh0051/insurance-management](https://github.com/divyansh0051/insurance-management)

---

## 🔑 Default Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **System Admin** | `admin@insurance.com` | `123456` |

---

## ✨ Key Features

### 1. 👥 Multi-Role Authorization
- **Admin**: Full platform control, agents management, policy issuance, claim approvals/rejections, and analytics dashboard.
- **Agent**: Client onboardings, policy management, claims verification, and premium collection tracking.
- **Customer**: View active policies, track policy details, submit claims, and monitor claim approval statuses.

### 2. 📜 Policy Lifecycle Management
- Issue new policies linked to registered customers.
- Dynamic auto-filling customer selection with null-safety and validation.
- Standardized currency formatting in INR (`Rs.`) across all modules.

### 3. ⚖️ Claims Processing & Approval Workflow
- File claims with designated amount and reason against active policies.
- Role-based **Approve** (green) and **Reject** (red) action controls for Admins & Agents.
- Real-time status badge transitions (`Pending`, `APPROVED`, `REJECTED`).

### 4. 📊 Business Analytics & Financial Reports
- Core balance metric cards:
  - **Net Portfolio Balance** (`Premium Received - Claims Spent`)
  - **Premium Received**
  - **Claims Spent / Paid**
  - **Active Enrollments**
- Visual charts: Policy Category Value Share (Bar Chart), Claims Pipelines Partition (Pie Chart), and Cumulative Customer Growth (Line Chart).

### 5. 👨‍💼 Agents & Payments Management
- Clean management table for Agents with agency commission rates and contact info.
- Payment transaction tracking with standardized `Rs.` currency display.

---

## 🛠️ Tech Stack

- **Frontend**: React (Vite), Tailwind CSS, Lucide Icons, Axios, Chart.js / `react-chartjs-2`
- **Backend**: Node.js, Express.js, JWT Authentication, Prisma ORM
- **Database**: SQLite (Development) / PostgreSQL compatible
- **Deployment**: Vercel

---

## 💻 Local Setup & Installation

### Prerequisites
- Node.js (v18+ recommended)
- npm / yarn

### 1. Clone Repository
```bash
git clone https://github.com/divyansh0051/insurance-management.git
cd insurance-management
```

### 2. Backend Setup
```bash
cd backend
npm install
npx prisma db push
npx prisma db seed
npm start
```
*Backend runs on `http://localhost:5000`*

### 3. Frontend Setup
```bash
cd ../frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173`*

---

## 📡 API Endpoint Overview

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | User Authentication | Public |
| `GET` | `/api/customers` | Fetch customer list | Admin/Agent |
| `POST` | `/api/policies` | Issue new policy | Admin/Agent |
| `GET` | `/api/policies` | List active policies | Authenticated |
| `GET` | `/api/claims` | List claims | Authenticated |
| `POST` | `/api/claims` | Submit new claim | Authenticated |
| `PUT` | `/api/claims/:id/approve` | Approve claim | Admin/Agent |
| `PUT` | `/api/claims/:id/reject` | Reject claim | Admin/Agent |
| `GET` | `/api/reports/dashboard` | Analytics & Financial stats | Admin |

---

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.
