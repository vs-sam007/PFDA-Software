import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerStudentHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('students:getAll', (_event, filters?: { course_id?: number; batch_id?: number; status?: string; search?: string }) => {
    let query = `
      SELECT s.*, c.name as course_name, b.name as batch_name 
      FROM students s 
      LEFT JOIN courses c ON s.course_id = c.id 
      LEFT JOIN batches b ON s.batch_id = b.id 
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filters?.course_id) {
      query += ' AND s.course_id = ?';
      params.push(filters.course_id);
    }
    if (filters?.batch_id) {
      query += ' AND s.batch_id = ?';
      params.push(filters.batch_id);
    }
    if (filters?.status) {
      query += ' AND s.status = ?';
      params.push(filters.status);
    }
    if (filters?.search) {
      query += ' AND (s.full_name LIKE ? OR s.student_id LIKE ? OR s.mobile LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY s.created_at DESC';
    return db.prepare(query).all(...params);
  });

  ipcMain.handle('students:getById', (_event, id: number) => {
    return db.prepare(`
      SELECT s.*, c.name as course_name, b.name as batch_name 
      FROM students s 
      LEFT JOIN courses c ON s.course_id = c.id 
      LEFT JOIN batches b ON s.batch_id = b.id 
      WHERE s.id = ?
    `).get(id);
  });

  ipcMain.handle('students:getNextId', () => {
    const year = new Date().getFullYear();
    const prefix = `PFDA-${year}-`;
    const result = db.prepare(
      "SELECT student_id FROM students WHERE student_id LIKE ? ORDER BY student_id DESC LIMIT 1"
    ).get(`${prefix}%`) as any;

    if (result) {
      const lastNum = parseInt(result.student_id.split('-').pop(), 10);
      return `${prefix}${String(lastNum + 1).padStart(3, '0')}`;
    }
    return `${prefix}001`;
  });

  ipcMain.handle('students:create', (_event, data: any) => {
    const year = new Date().getFullYear();
    const prefix = `PFDA-${year}-`;
    const result = db.prepare(
      "SELECT student_id FROM students WHERE student_id LIKE ? ORDER BY student_id DESC LIMIT 1"
    ).get(`${prefix}%`) as any;

    let studentId: string;
    if (result) {
      const lastNum = parseInt(result.student_id.split('-').pop(), 10);
      studentId = `${prefix}${String(lastNum + 1).padStart(3, '0')}`;
    } else {
      studentId = `${prefix}001`;
    }

    const stmt = db.prepare(`
      INSERT INTO students (student_id, full_name, father_name, mother_name, mobile, alternate_mobile, email, address, dob, course_id, batch_id, joining_date, photo, aadhaar, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      studentId,
      data.full_name,
      data.father_name || '',
      data.mother_name || '',
      data.mobile || '',
      data.alternate_mobile || '',
      data.email || '',
      data.address || '',
      data.dob || '',
      data.course_id || null,
      data.batch_id || null,
      data.joining_date || new Date().toISOString().split('T')[0],
      data.photo || null,
      data.aadhaar || '',
      data.notes || ''
    );

    return db.prepare(`
      SELECT s.*, c.name as course_name, b.name as batch_name 
      FROM students s 
      LEFT JOIN courses c ON s.course_id = c.id 
      LEFT JOIN batches b ON s.batch_id = b.id 
      WHERE s.id = ?
    `).get(info.lastInsertRowid);
  });

  ipcMain.handle('students:update', (_event, id: number, data: any) => {
    const fields: string[] = [];
    const values: any[] = [];

    const allowedFields = ['full_name', 'father_name', 'mother_name', 'mobile', 'alternate_mobile', 'email', 'address', 'dob', 'course_id', 'batch_id', 'joining_date', 'photo', 'aadhaar', 'notes', 'status'];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (fields.length === 0) return null;

    fields.push("updated_at = datetime('now')");
    values.push(id);

    db.prepare(`UPDATE students SET ${fields.join(', ')} WHERE id = ?`).run(...values);

    return db.prepare(`
      SELECT s.*, c.name as course_name, b.name as batch_name 
      FROM students s 
      LEFT JOIN courses c ON s.course_id = c.id 
      LEFT JOIN batches b ON s.batch_id = b.id 
      WHERE s.id = ?
    `).get(id);
  });

  ipcMain.handle('students:delete', (_event, id: number) => {
    db.prepare('DELETE FROM students WHERE id = ?').run(id);
  });
}
