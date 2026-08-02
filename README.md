# Claims Workbench

Full-stack claims workbench application consisting of an Express API backend server (`server/`) and a React Router v7 frontend client (`web/`).

---

## 🚀 Quick Start (Running Web & Server)

### 1. Run Backend Server (`server/`)

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

The Express API starts on **`http://localhost:4000`**.

---

### 2. Run Web Frontend Client (`web/`)

In a separate terminal tab or window:

```bash
cd web
npm install
npm run dev
```

The Web client application starts on **`http://localhost:5173`**.

---

## 🔐 Seeded Test Accounts & Credentials

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@abc-insurance.demo` | `Admin@123` | Full access (read, edit, assign, delete claims) |
| **Adjuster** | `adjuster@abc-insurance.demo` | `Adjuster@123` | Read & edit/assign assigned claims |
| **Viewer** | `viewer@abc-insurance.demo` | `Viewer@123` | Read-only access |

Send the returned login token in `Authorization: Bearer <token>`.

---

## 💻 Tech Stack & Architecture

### Backend API Server (`server/`)
- Express demo backend using a JSON file (`data/db.json`) as its datastore.
- Seeds 20,000 claims on first start, JWT authentication, and enforces role-based permissions (Admin, Adjuster, Viewer).
- Place `sample-claim.pdf` in `server/uploads/` to enable PDF document streaming.

### Web Frontend Client (`web/`)
- React 19 + React Router v7 (SSR & client navigation)
- TypeScript + Tailwind CSS + shadcn/ui
- Virtualized claims table supporting 20,000+ records with search, filtering, and pagination
- Custom viewport-optimized PDF document viewer with single-page streaming

---

## 📜 Available Commands

### Web Client (`web/`)
| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts development server with hot reload |
| `npm run build` | Builds frontend application for production |
| `npm run format` | Formats codebase with Prettier |

### Server API (`server/`)
| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Express API in watch/development mode |
| `npm start` | Runs Express API in production mode |

---

## 🔗 Main API Endpoints

- `POST /auth/login`, `GET /auth/me`
- `GET /claims?page=1&pageSize=50&search=&status=&sortBy=&sortDirection=`
- `GET/PATCH/DELETE /claims/:claimId`; `POST /claims/:claimId/assign`
- `GET /claims/:claimId/documents`; `GET /documents/:documentId/stream`; `GET /documents/:documentId/pages/:pageNumber`
- `GET/POST /documents/:documentId/comments`
- `POST /documents/:documentId/operations`; `GET /jobs/:jobId`
