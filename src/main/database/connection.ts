import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { app } from 'electron';

let db: DatabaseSync | null = null;

export function getDatabase(): DatabaseSync {
  if (db) return db;

  const dbPath = path.join(app.getPath('userData'), 'pfda.db');
  console.log('[Database] Opening database at:', dbPath);

  db = new DatabaseSync(dbPath);

  // Enable WAL mode for better concurrent read performance
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');

  console.log('[Database] Database opened successfully');
  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    console.log('[Database] Database closed');
  }
}

export function getDatabasePath(): string {
  return path.join(app.getPath('userData'), 'pfda.db');
}
