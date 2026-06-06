import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerNotificationHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('notifications:getAll', () => {
    return db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100').all();
  });

  ipcMain.handle('notifications:getUnreadCount', () => {
    return (db.prepare('SELECT COUNT(*) as count FROM notifications WHERE is_read = 0').get() as any).count;
  });

  ipcMain.handle('notifications:markAsRead', (_event, id: number) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(id);
  });

  ipcMain.handle('notifications:markAllAsRead', () => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE is_read = 0').run();
  });

  ipcMain.handle('notifications:clear', () => {
    db.prepare('DELETE FROM notifications WHERE is_read = 1').run();
  });
}
