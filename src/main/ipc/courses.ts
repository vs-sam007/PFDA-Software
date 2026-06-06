import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerCourseHandlers(): void {
  const db = getDatabase();

  // Courses
  ipcMain.handle('courses:getAll', () => {
    return db.prepare('SELECT * FROM courses ORDER BY name').all();
  });

  ipcMain.handle('courses:create', (_event, data: any) => {
    const stmt = db.prepare(`
      INSERT INTO courses (name, description, fee_amount, fee_type, duration_months, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.name,
      data.description || '',
      data.fee_amount || 0,
      data.fee_type || 'monthly',
      data.duration_months || 12,
      data.status || 'active'
    );
    return db.prepare('SELECT * FROM courses WHERE id = ?').get(info.lastInsertRowid);
  });

  ipcMain.handle('courses:update', (_event, id: number, data: any) => {
    const fields: string[] = [];
    const values: any[] = [];
    const allowedFields = ['name', 'description', 'fee_amount', 'fee_type', 'duration_months', 'status'];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (fields.length === 0) return null;
    values.push(id);

    db.prepare(`UPDATE courses SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
  });

  ipcMain.handle('courses:delete', (_event, id: number) => {
    db.prepare('DELETE FROM courses WHERE id = ?').run(id);
  });

  // Batches
  ipcMain.handle('batches:getAll', (_event, courseId?: number) => {
    if (courseId) {
      return db.prepare(`
        SELECT b.*, c.name as course_name 
        FROM batches b 
        LEFT JOIN courses c ON b.course_id = c.id 
        WHERE b.course_id = ? 
        ORDER BY b.name
      `).all(courseId);
    }
    return db.prepare(`
      SELECT b.*, c.name as course_name 
      FROM batches b 
      LEFT JOIN courses c ON b.course_id = c.id 
      ORDER BY b.name
    `).all();
  });

  ipcMain.handle('batches:create', (_event, data: any) => {
    const stmt = db.prepare(`
      INSERT INTO batches (name, course_id, timing, status)
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.name,
      data.course_id,
      data.timing || '',
      data.status || 'active'
    );
    return db.prepare(`
      SELECT b.*, c.name as course_name 
      FROM batches b 
      LEFT JOIN courses c ON b.course_id = c.id 
      WHERE b.id = ?
    `).get(info.lastInsertRowid);
  });

  ipcMain.handle('batches:update', (_event, id: number, data: any) => {
    const fields: string[] = [];
    const values: any[] = [];
    const allowedFields = ['name', 'course_id', 'timing', 'status'];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (fields.length === 0) return null;
    values.push(id);

    db.prepare(`UPDATE batches SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return db.prepare(`
      SELECT b.*, c.name as course_name 
      FROM batches b 
      LEFT JOIN courses c ON b.course_id = c.id 
      WHERE b.id = ?
    `).get(id);
  });

  ipcMain.handle('batches:delete', (_event, id: number) => {
    db.prepare('DELETE FROM batches WHERE id = ?').run(id);
  });
}
