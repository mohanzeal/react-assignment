# Claims - Web Client

### 🚀 Getting Started

To run the complete application, you need to spin up both the **Backend Server** and the **Web Frontend Client**.

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn package manager

---

## 🛠️ How to Spin Up Server & Web

### 1. Spin Up the Backend Server

Navigate to the `server` directory from the repository root:

```bash
# Navigate to the server folder
cd server

# Copy environment variables template (if not created already)
cp .env.example .env

# Install dependencies
npm install

# Run the server in development mode
npm run dev
```

The Express API server will start on **`http://localhost:4000`**.

---

### 2. Spin Up the Web Client

In a separate terminal tab or window, navigate to the `web` directory from the repository root:

```bash
# Navigate to the web folder
cd web

# Install dependencies
npm install

# Run the web frontend in development mode
npm run dev
```

The React Web application will be accessible at **`http://localhost:5173`** (or the port indicated in your terminal output).

---

## 🔐 Seeded Test Accounts & Credentials

You can log in using any of the seeded roles below:

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@abc-insurance.demo` | `Admin@123` | Full access (read, edit, assign, delete claims) |
| **Adjuster** | `adjuster@abc-insurance.demo` | `Adjuster@123` | Read & edit/assign assigned claims |
| **Viewer** | `viewer@abc-insurance.demo` | `Viewer@123` | Read-only access |

---

## 📜 Available Commands

### Web Client Commands (`web/`)

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the React Router dev server with hot module replacement (HMR) |
| `npm run build` | Builds the client application for production |
| `npm run start` | Runs the production-built React Router server |
| `npm run typecheck` | Runs TypeScript type generation and type checking |
| `npm run format` | Formats codebase using Prettier |
| `npm run format:check` | Checks formatting without writing changes |

### Server Commands (`server/`)

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express API server with file watching enabled |
| `npm start` | Runs the Express API server in production mode |

---

## 🎨 UI Component Operations (shadcn/ui)

To add additional shadcn/ui components to the `web` workspace:

```bash
npx shadcn@latest add <component-name>
```

Example:

```bash
npx shadcn@latest add button
```

Import components into your app:

```tsx
import { Button } from "@/components/ui/button"
```
