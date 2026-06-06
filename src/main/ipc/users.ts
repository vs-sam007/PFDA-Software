import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';
import crypto from 'node:crypto';

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function registerUserHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('users:getAll', () => {
    return db.prepare('SELECT id, username, role, name, branch_id, created_at FROM users ORDER BY name').all();
  });

  ipcMain.handle('users:create', (_event, data: { username: string; password: string; role: string; name: string; branch_id?: string }) => {
    const stmt = db.prepare(`
      INSERT INTO users (username, password_hash, role, name, branch_id) VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(data.username, hashPassword(data.password), data.role, data.name, data.branch_id || null);
    return db.prepare('SELECT id, username, role, name, branch_id, created_at FROM users WHERE id = ?').get(info.lastInsertRowid);
  });

  ipcMain.handle('users:update', (_event, id: number, data: any) => {
    const fields: string[] = [];
    const values: any[] = [];

    if (data.name) { fields.push('name = ?'); values.push(data.name); }
    if (data.role) { fields.push('role = ?'); values.push(data.role); }
    if (data.password) { fields.push('password_hash = ?'); values.push(hashPassword(data.password)); }
    if (data.branch_id !== undefined) { fields.push('branch_id = ?'); values.push(data.branch_id || null); }

    if (fields.length === 0) return null;
    fields.push("updated_at = datetime('now')");
    values.push(id);

    db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return db.prepare('SELECT id, username, role, name, branch_id, created_at FROM users WHERE id = ?').get(id);
  });

  ipcMain.handle('users:delete', (_event, id: number) => {
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
  });

  ipcMain.handle('users:login', (_event, username: string, password: string) => {
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
    if (!user) return null;
    if (user.password_hash !== hashPassword(password)) return null;
    return { id: user.id, username: user.username, role: user.role, name: user.name, branch_id: user.branch_id || null };
  });
}
