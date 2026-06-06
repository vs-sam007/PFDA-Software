import fs from 'node:fs';
import path from 'node:path';
import { getDatabase, getDatabasePath } from '../database/connection';

const BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_BACKUP_AGE_DAYS = 30;

export function runAutoBackup(): void {
  try {
    const dbPath = getDatabasePath();
    const backupDir = path.join(path.dirname(dbPath), 'backups', 'auto');

    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    // 1. Check when the last backup was made
    const files = fs.readdirSync(backupDir).filter(f => f.startsWith('auto-backup-') && f.endsWith('.db'));
    
    let shouldBackup = true;
    if (files.length > 0) {
      // Sort to get the most recent one
      files.sort((a, b) => {
        const timeA = fs.statSync(path.join(backupDir, a)).mtimeMs;
        const timeB = fs.statSync(path.join(backupDir, b)).mtimeMs;
        return timeB - timeA;
      });

      const mostRecentFile = path.join(backupDir, files[0]);
      const lastBackupTime = fs.statSync(mostRecentFile).mtimeMs;
      const now = Date.now();

      if (now - lastBackupTime < BACKUP_INTERVAL_MS) {
        shouldBackup = false;
        console.log('[AutoBackup] Skipped: Last backup is less than 24 hours old.');
      }
    }

    // 2. Perform backup if needed
    if (shouldBackup) {
      console.log('[AutoBackup] Initiating daily automated backup...');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupName = `auto-backup-${timestamp}.db`;
      const backupPath = path.join(backupDir, backupName);

      // Safe live backup
      const db = getDatabase();
      db.exec(`VACUUM INTO '${backupPath}'`);
      console.log(`[AutoBackup] Successfully created: ${backupName}`);
    }

    // 3. Prune old backups (older than 30 days)
    const now = Date.now();
    const maxAgeMs = MAX_BACKUP_AGE_DAYS * 24 * 60 * 60 * 1000;
    const allBackups = fs.readdirSync(backupDir);

    let deletedCount = 0;
    for (const file of allBackups) {
      const filePath = path.join(backupDir, file);
      const stat = fs.statSync(filePath);
      
      if (now - stat.mtimeMs > maxAgeMs) {
        fs.unlinkSync(filePath);
        deletedCount++;
      }
    }

    if (deletedCount > 0) {
      console.log(`[AutoBackup] Pruned ${deletedCount} old backup(s) exceeding ${MAX_BACKUP_AGE_DAYS} days limit.`);
    }

  } catch (error) {
    console.error('[AutoBackup] Failed to run automated backup routine:', error);
  }
}
