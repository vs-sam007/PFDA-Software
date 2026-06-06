import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerAttendanceHandlers(): void {
  const db = getDatabase();

  // Mark student attendance (bulk)
  ipcMain.handle('attendance:markStudent', (_event, records: { entity_id: number; date: string; status: string }[]) => {
    const stmt = db.prepare(`
      INSERT INTO student_attendance (student_id, date, status) 
      VALUES (?, ?, ?)
      ON CONFLICT(student_id, date) DO UPDATE SET status = excluded.status
    `);

    try {
      db.exec('BEGIN');
      for (const record of records) {
        stmt.run(record.entity_id, record.date, record.status);
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  });

  // Mark teacher attendance (bulk)
  ipcMain.handle('attendance:markTeacher', (_event, records: { entity_id: number; date: string; status: string }[]) => {
    const stmt = db.prepare(`
      INSERT INTO teacher_attendance (teacher_id, date, status) 
      VALUES (?, ?, ?)
      ON CONFLICT(teacher_id, date) DO UPDATE SET status = excluded.status
    `);

    try {
      db.exec('BEGIN');
      for (const record of records) {
        stmt.run(record.entity_id, record.date, record.status);
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  });

  // Get student attendance
  ipcMain.handle('attendance:getStudentAttendance', (_event, filters: { student_id?: number; batch_id?: number; date?: string; month?: string }) => {
    let query = `
      SELECT sa.*, s.full_name as student_name, s.student_id as student_code
      FROM student_attendance sa
      JOIN students s ON sa.student_id = s.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filters.student_id) {
      query += ' AND sa.student_id = ?';
      params.push(filters.student_id);
    }
    if (filters.batch_id) {
      query += ' AND s.batch_id = ?';
      params.push(filters.batch_id);
    }
    if (filters.date) {
      query += ' AND sa.date = ?';
      params.push(filters.date);
    }
    if (filters.month) {
      query += " AND strftime('%Y-%m', sa.date) = ?";
      params.push(filters.month);
    }

    query += ' ORDER BY sa.date DESC, s.full_name';
    return db.prepare(query).all(...params);
  });

  // Get teacher attendance
  ipcMain.handle('attendance:getTeacherAttendance', (_event, filters: { teacher_id?: number; date?: string; month?: string }) => {
    let query = `
      SELECT ta.*, t.name as teacher_name, t.teacher_id as teacher_code
      FROM teacher_attendance ta
      JOIN teachers t ON ta.teacher_id = t.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filters.teacher_id) {
      query += ' AND ta.teacher_id = ?';
      params.push(filters.teacher_id);
    }
    if (filters.date) {
      query += ' AND ta.date = ?';
      params.push(filters.date);
    }
    if (filters.month) {
      query += " AND strftime('%Y-%m', ta.date) = ?";
      params.push(filters.month);
    }

    query += ' ORDER BY ta.date DESC, t.name';
    return db.prepare(query).all(...params);
  });

  // Monthly report for a student
  ipcMain.handle('attendance:getStudentMonthlyReport', (_event, studentId: number, month: string) => {
    const records = db.prepare(`
      SELECT date, status FROM student_attendance 
      WHERE student_id = ? AND strftime('%Y-%m', date) = ?
      ORDER BY date
    `).all(studentId, month);

    const total = records.length;
    const present = records.filter((r: any) => r.status === 'present').length;
    const absent = records.filter((r: any) => r.status === 'absent').length;
    const leave = records.filter((r: any) => r.status === 'leave').length;
    const halfDay = records.filter((r: any) => r.status === 'half_day').length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    return { records, total, present, absent, leave, half_day: halfDay, percentage };
  });

  // Monthly report for a teacher
  ipcMain.handle('attendance:getTeacherMonthlyReport', (_event, teacherId: number, month: string) => {
    const records = db.prepare(`
      SELECT date, status FROM teacher_attendance 
      WHERE teacher_id = ? AND strftime('%Y-%m', date) = ?
      ORDER BY date
    `).all(teacherId, month);

    const total = records.length;
    const present = records.filter((r: any) => r.status === 'present').length;
    const absent = records.filter((r: any) => r.status === 'absent').length;
    const leave = records.filter((r: any) => r.status === 'leave').length;
    const halfDay = records.filter((r: any) => r.status === 'half_day').length;
    const workingDays = present + halfDay;

    return { records, total, present, absent, leave, half_day: halfDay, working_days: workingDays };
  });
}
