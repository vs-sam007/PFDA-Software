import { ipcMain, dialog } from 'electron';
import { getDatabase, getDatabasePath } from '../database/connection';
import fs from 'node:fs';
import path from 'node:path';

export function registerBackupHandlers(): void {
  ipcMain.handle('backup:create', async () => {
    const dbPath = getDatabasePath();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupName = `pfda-backup-${timestamp}.db`;
    const backupDir = path.join(path.dirname(dbPath), 'backups');

    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const backupPath = path.join(backupDir, backupName);

    // Use VACUUM INTO to safely copy the database while it's running
    const db = getDatabase();
    db.exec(`VACUUM INTO '${backupPath}'`);

    return backupPath;
  });

  ipcMain.handle('backup:exportTo', async (_event, filePath: string) => {
    const db = getDatabase();
    db.exec(`VACUUM INTO '${filePath}'`);
  });

  ipcMain.handle('backup:restore', async (_event, filePath: string) => {
    if (!fs.existsSync(filePath)) {
      throw new Error('Backup file not found');
    }

    const dbPath = getDatabasePath();

    // Create a safety backup before restore
    const safetyBackup = dbPath + '.pre-restore-backup';
    fs.copyFileSync(dbPath, safetyBackup);

    // Close current db, copy backup, reopen
    const db = getDatabase();
    db.close();

    fs.copyFileSync(filePath, dbPath);
    
    // Note: getDatabase() will be called automatically when next query is run, 
    // but the app typically needs a restart to refresh state cleanly.
  });

  ipcMain.handle('backup:selectBackupFile', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Select Backup File',
      filters: [{ name: 'SQLite Database', extensions: ['db'] }],
      properties: ['openFile'],
    });

    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('backup:selectSaveLocation', async () => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const result = await dialog.showSaveDialog({
      title: 'Save Backup',
      defaultPath: `pfda-backup-${timestamp}.db`,
      filters: [{ name: 'SQLite Database', extensions: ['db'] }],
    });

    if (result.canceled || !result.filePath) return null;
    return result.filePath;
  });
}
