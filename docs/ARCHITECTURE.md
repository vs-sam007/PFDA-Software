# System Architecture — PFDA Academy Management System

## 1. High-Level Architecture

PFDA Academy Management System follows Electron's **multi-process security model** with strict context isolation:

```text
┌────────────────────────────────────────────────────────────────────┐
│                        Renderer Process                            │
│  React 19 + TypeScript + Zustand + Recharts + Tailwind CSS         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │ UI Pages &   │  │ Auth & Sync  │  │ Supabase Client          │  │
│  │ Components   │  │ Services     │  │ (Cloud Sync & Realtime)  │  │
│  └──────┬───────┘  └──────┬───────┘  └────────────┬─────────────┘  │
│         └─────────────────┴───────────────────────┘                │
│                           │ window.api (IPC Bridge)                │
├───────────────────────────┼────────────────────────────────────────┤
│                    Preload Script (src/preload.ts)                 │
│              contextBridge.exposeInMainWorld('api', ...)           │
├───────────────────────────┼────────────────────────────────────────┤
│                         Main Process                               │
│  ┌──────────────────────┐  ┌────────────────────────────────────┐  │
│  │ IPC Handlers         │  │ Background Engines (Hourly)        │  │
│  │ (src/main/ipc/*)     │  │ • Reminder Engine                  │  │
│  │                      │  │ • Auto-Backup Engine (24h / 30d)   │  │
│  └──────────┬───────────┘  └─────────────────┬──────────────────┘  │
│             └────────────────┬───────────────┘                     │
│                              ▼                                     │
│              SQLite Database (node:sqlite, WAL Mode)               │
│              Stored in Electron app.getPath('userData')/pfda.db    │
└────────────────────────────────────────────────────────────────────┘
```

### Security Boundaries
- `nodeIntegration: false` and `contextIsolation: true` are enforced in `BrowserWindow` (`src/main.ts`).
- The renderer process has no direct filesystem or SQLite access; all local persistence goes through typed `ipcRenderer.invoke` channels exposed via `src/preload.ts`.

---

## 2. Database Design

### Local Database (SQLite)
Defined in `src/main/database/migrations.ts` and opened in `src/main/database/connection.ts` with `PRAGMA journal_mode = WAL` and `PRAGMA foreign_keys = ON`.

Core tables:
- **Organization & Auth**: `academy_settings`, `branches`, `users` (`owner`, `branch_admin`, `admin`, `teacher`)
- **Academics**: `courses`, `batches`, `students`, `teachers`
- **Attendance**: `attendance` (student daily status), `teacher_attendance`
- **Finance**: `fee_records`, `receipts`, `fee_transactions` (includes `sync_status`: `pending` | `synced` | `failed`)
- **CRM & Alerts**: `enquiries`, `follow_ups`, `notifications`

### Cloud Database (Supabase PostgreSQL)
Defined in `supabase-schema.sql` for multi-branch synchronization:
- Mirrors `branches`, `users`, and `fee_transactions`.
- Enforces **Row Level Security (RLS)** using helper functions `get_user_role()` and `get_user_branch_id()`.
- Enables `supabase_realtime` publication on `fee_transactions` for live cross-branch updates.

---

## 3. Offline-First Sync Lifecycle

1. **Local Commit**: When a fee is collected, the transaction is written immediately to local SQLite (`fee_transactions`) with `sync_status = 'pending'`.
2. **Cloud Push**: `SyncService` (`src/renderer/services/syncService.ts`) attempts to push pending records to Supabase.
3. **Retry Loop**: If offline or if a push fails, the record remains `'pending'`/`'failed'` locally and is retried automatically every 30 seconds and upon browser `online` events.
4. **Realtime Updates**: `RealtimeService` (`src/renderer/services/realtimeService.ts`) subscribes to Supabase changes filtered by user role and branch permissions.

---

## 4. Background Automation & Data Protection

- **Smart Fee Reminder Engine** (`src/main/services/reminder-engine.ts`): Runs on startup and hourly to mark past-due fees as `overdue` and generate deduplicated notifications for upcoming (7, 5, 3, 1 days) and overdue (1, 3, 7, 15, 30 days) milestones.
- **Automated Backup Engine** (`src/main/services/auto-backup.ts`): Runs on startup and hourly; creates a live consistent snapshot using `VACUUM INTO` every 24 hours in `backups/auto/` and prunes backups older than 30 days.
- **Manual Backup & Restore** (`src/main/ipc/backup.ts`): Supports on-demand backup export and safe restore (automatically creating a `.pre-restore-backup` snapshot before overwriting the active database).
