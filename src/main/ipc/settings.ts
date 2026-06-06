import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerSettingsHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('settings:get', () => {
    return db.prepare('SELECT * FROM academy_settings LIMIT 1').get();
  });

  ipcMain.handle('settings:update', (_event, data: any) => {
    const fields: string[] = [];
    const values: any[] = [];
    const allowedFields = ['academy_name', 'logo', 'address', 'mobile', 'email', 'website'];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (fields.length === 0) return null;
    fields.push("updated_at = datetime('now')");

    db.prepare(`UPDATE academy_settings SET ${fields.join(', ')} WHERE id = 1`).run(...values);
    return db.prepare('SELECT * FROM academy_settings WHERE id = 1').get();
  });
}
