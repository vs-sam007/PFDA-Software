# PFDA Academy Management System

<p align="center">
  <img src="src/assets/logo.jpg" alt="PFDA Academy Logo" width="110" />
</p>

<p align="center">
  <strong>Offline-First Multi-Branch Desktop Academy Management System</strong><br />
  Built with Electron, React, TypeScript, Tailwind CSS, SQLite, and Supabase
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Electron-42.3-47848F?logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/Supabase-Cloud%20Sync-3ECF8E?logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="MIT License" />
</p>

---

## Overview

**PFDA Academy Management System** is a cross-platform desktop application designed to streamline academic, administrative, and financial operations for multi-branch coaching academies (such as NDA, CDS, and Foundation programs).

It uses an **offline-first architecture**: all daily operations—student admissions, fee collection, receipt printing, attendance tracking, and CRM enquiry pipelines—work reliably without an internet connection using a local embedded SQLite database (`node:sqlite` in WAL mode). When connectivity is available, fee transactions automatically synchronize to **Supabase** with Row Level Security (RLS) and Realtime updates across branches.

---

## Key Features

### Multi-Branch & Role-Based Access Control (RBAC)
- **Owner Role**: Cross-branch executive dashboard, analytics, user management, academy settings, and database backup/restore.
- **Branch Admin Role**: Branch-scoped access to students, courses/batches, fee collection, teachers, attendance, CRM enquiries, and reports.
- **Cloud RLS**: Supabase Row Level Security policies enforce branch isolation (`001`, `002`, etc.) and owner-level visibility.

### Student & Course Management
- Complete student profiles with photos, guardian details, Aadhaar, attempt tracking (`1..N` or `TILL`), course/batch assignment, and attendance summary.
- Course & batch management with configurable fee structures (`one_time`, `monthly`, `quarterly`, `custom`) and timings.

### Fee Management, Installments & Receipts
- Fee collection supporting `cash`, `upi`, and `bank_transfer` modes.
- Automatic installment scheduling for partial payments.
- Printable fee receipts and PDF/Excel export (`jspdf`, `jspdf-autotable`, `xlsx`).
- **Smart Fee Reminder Engine**: Background scheduler generating priority-coded notifications for upcoming due dates (7, 5, 3, 1 day) and overdue milestones (1, 3, 7, 15, 30 days).

### Attendance & CRM Pipeline
- Daily **Student Attendance** (`Present`, `Absent`, `Leave`, `Late`) and **Teacher Attendance** (`present`, `absent`, `leave`, `half_day`).
- **Enquiries CRM Kanban & Dashboard**: Lead tracking across stages (`New`, `Contacted`, `Follow Up`, `Demo Scheduled`, `Demo Attended`, `Interested`, `Not Interested`, `Admission Done`) with follow-up history.

### Analytics, Reports & Data Protection
- Interactive executive charts powered by **Recharts** and custom report exports.
- **Automated Daily Backups**: Live non-blocking SQLite backups via `VACUUM INTO` with automatic 30-day retention pruning, plus manual backup export and restore with pre-restore safety snapshots.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Desktop Shell** | Electron 42, Electron Forge, Vite Plugin, Squirrel Windows Installer |
| **Frontend UI** | React 19, TypeScript, React Router DOM 7, Tailwind CSS 3, Lucide Icons |
| **State Management** | Zustand 5 |
| **Data Visualization & Export** | Recharts, jsPDF, jsPDF-AutoTable, SheetJS (`xlsx`) |
| **Local Database** | Embedded SQLite via Node.js `node:sqlite` (`DatabaseSync`, WAL mode) |
| **Cloud Sync & Auth** | Supabase (`@supabase/supabase-js`) with RLS & Realtime |

---

## Project Structure

```text
PFDA-Software/
├── docs/
│   └── ARCHITECTURE.md          # System architecture, IPC, sync & schema design
├── scripts/
│   ├── generate-test-data.js    # Generates sample dataset for load testing
│   ├── test-data-protection.js  # Verifies SQLite backup & restore integrity
│   └── verify-supabase.ts       # Verifies Supabase auth & RLS policies
├── src/
│   ├── assets/                  # App icons (icon.ico, icon.jpg, logo.jpg)
│   ├── main/
│   │   ├── database/            # SQLite connection & schema migrations
│   │   ├── ipc/                 # Electron IPC handlers (students, fees, sync, etc.)
│   │   └── services/            # Auto-backup & fee reminder background engines
│   ├── renderer/
│   │   ├── components/          # Modular React pages & UI components
│   │   ├── services/            # Supabase client, auth, sync & realtime services
│   │   ├── stores/              # Zustand stores (auth, notifications, theme)
│   │   ├── types/               # Shared TypeScript interfaces
│   │   └── utils/               # Date formatting & helper utilities
│   ├── main.ts                  # Electron main process entry point
│   └── preload.ts               # Context-isolated IPC bridge (window.api)
├── supabase-schema.sql          # Supabase PostgreSQL schema, RLS & Realtime setup
├── forge.config.ts              # Electron Forge & Windows Squirrel configuration
├── .env.example                 # Environment variable template
└── package.json
```

---

## Getting Started

### Prerequisites
- **Node.js** v22+ (with built-in `node:sqlite` support; tested on Node v26)
- **npm** v10+
- *(Optional)* A **Supabase** project if you want cloud sync and multi-branch realtime updates.

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/vs-sam007/PFDA-Software.git
cd PFDA-Software
npm install
```

### 2. Configure Environment (Optional for Offline Use)

Copy `.env.example` to `.env` and fill in your Supabase credentials:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-publishable-key
```

If using Supabase, run [supabase-schema.sql](supabase-schema.sql) in your Supabase SQL Editor to create the `branches`, `users`, and `fee_transactions` tables along with RLS policies and Realtime publication.

### 3. Run in Development

```bash
npm start
```

### 4. Type Check, Lint & Package

```bash
npm run typecheck   # Run TypeScript compiler check
npm run lint        # Run ESLint across .ts and .tsx files
npm run package     # Package the Electron application
npm run make        # Build platform installers (e.g. Windows Squirrel setup)
```

---

## Default Seeded Accounts

On first launch, the local SQLite migration automatically seeds default branches, courses (`NDA`, `CDS`, `Foundation`), and user accounts for evaluation:

| Role | Username | Default Password | Scope |
| :--- | :--- | :--- | :--- |
| **Owner** | `owner` | `PFDA@Admin2026` | All branches (Analytics, Users, Settings, Backups) |
| **Branch Admin (001)** | `branch001` | `Branch001@2026` | Main Branch (`001`) operations |
| **Branch Admin (002)** | `branch002` | `Branch002@2026` | Sub Branch (`002`) operations |

> **Note:** Change default passwords via **User Management** before deploying in a production environment.

---

## Documentation

For detailed technical documentation—including IPC architecture, offline-first sync lifecycle, SQLite schema, and backup/recovery design—see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
