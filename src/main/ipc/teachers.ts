import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerTeacherHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('teachers:getAll', (_event, filters?: { search?: string; branchIds?: string[] }) => {
    let query = "SELECT * FROM teachers WHERE 1=1";
    const params: any[] = [];

    if (filters?.search) {
      const searchTerm = `%${filters.search}%`;
      query += " AND (name LIKE ? OR teacher_id LIKE ? OR mobile LIKE ?)";
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (filters?.branchIds && filters.branchIds.length > 0 && !filters.branchIds.includes('*')) {
      const placeholders = filters.branchIds.map(() => '?').join(',');
      query += ` AND branch_id IN (${placeholders})`;
      params.push(...filters.branchIds);
    }

    query += " ORDER BY name";
    return db.prepare(query).all(...params);
  });

  ipcMain.handle('teachers:getById', (_event, id: number) => {
    return db.prepare('SELECT * FROM teachers WHERE id = ?').get(id);
  });

  ipcMain.handle('teachers:create', (_event, data: any) => {
    const year = new Date().getFullYear();
    const prefix = `TCH-${year}-`;
    const result = db.prepare(
      "SELECT teacher_id FROM teachers WHERE teacher_id LIKE ? ORDER BY teacher_id DESC LIMIT 1"
    ).get(`${prefix}%`) as any;

    let teacherId: string;
    if (result) {
      const lastNum = parseInt(result.teacher_id.split('-').pop(), 10);
      teacherId = `${prefix}${String(lastNum + 1).padStart(3, '0')}`;
    } else {
      teacherId = `${prefix}001`;
    }

    const stmt = db.prepare(`
      INSERT INTO teachers (teacher_id, name, mobile, subject, qualification, joining_date, salary, address, photo, branch_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      teacherId,
      data.name,
      data.mobile || '',
      data.subject || '',
      data.qualification || '',
      data.joining_date || new Date().toISOString().split('T')[0],
      data.salary || 0,
      data.address || '',
      data.photo || null,
      data.branch_id || null
    );

    return db.prepare('SELECT * FROM teachers WHERE id = ?').get(info.lastInsertRowid);
  });

  ipcMain.handle('teachers:update', (_event, id: number, data: any) => {
    const fields: string[] = [];
    const values: any[] = [];
    const allowedFields = ['name', 'mobile', 'subject', 'qualification', 'joining_date', 'salary', 'address', 'photo', 'status', 'branch_id'];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (fields.length === 0) return null;
    fields.push("updated_at = datetime('now')");
    values.push(id);

    db.prepare(`UPDATE teachers SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return db.prepare('SELECT * FROM teachers WHERE id = ?').get(id);
  });

  ipcMain.handle('teachers:delete', (_event, id: number) => {
    db.prepare('DELETE FROM teachers WHERE id = ?').run(id);
  });
}
