import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerAttendanceHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('attendance:getDaily', (_event, filters: { date: string; batch_id?: number; branchIds?: string[] }) => {
    let query = `
      SELECT a.*, s.full_name as student_name, s.student_id as student_code
      FROM attendance a
      JOIN students s ON a.student_id = s.id
      WHERE a.attendance_date = ?
    `;
    const params: any[] = [filters.date];

    if (filters.batch_id) {
      query += ` AND a.batch_id = ?`;
      params.push(filters.batch_id);
    }

    if (filters.branchIds && filters.branchIds.length > 0 && !filters.branchIds.includes('*')) {
      const placeholders = filters.branchIds.map(() => '?').join(',');
      query += ` AND a.branch_id IN (${placeholders})`;
      params.push(...filters.branchIds);
    }

    return db.prepare(query).all(...params);
  });

  ipcMain.handle('attendance:markBulk', (_event, records: any[]) => {
    if (!records || records.length === 0) return { success: true, count: 0 };

    const stmt = db.prepare(`
      INSERT INTO attendance (student_id, branch_id, batch_id, attendance_date, status, remarks)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(student_id, attendance_date) DO UPDATE SET
        status = excluded.status,
        remarks = excluded.remarks
    `);

    let count = 0;
    try {
      db.exec('BEGIN TRANSACTION');
      for (const rec of records) {
        stmt.run(rec.student_id, rec.branch_id, rec.batch_id, rec.attendance_date, rec.status, rec.remarks || '');
        count++;
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    return { success: true, count };
  });

  ipcMain.handle('attendance:getStats', (_event, filters: { date: string; branchIds?: string[] }) => {
    // Today's Stats
    let todayQuery = `SELECT status, COUNT(*) as count FROM attendance WHERE attendance_date = ?`;
    const todayParams: any[] = [filters.date];

    if (filters.branchIds && filters.branchIds.length > 0 && !filters.branchIds.includes('*')) {
      const placeholders = filters.branchIds.map(() => '?').join(',');
      todayQuery += ` AND branch_id IN (${placeholders})`;
      todayParams.push(...filters.branchIds);
    }
    todayQuery += ` GROUP BY status`;
    
    const todayRecords = db.prepare(todayQuery).all(...todayParams) as any[];
    
    const today = { present: 0, absent: 0, leave: 0, late: 0, total: 0 };
    todayRecords.forEach(r => {
      const status = r.status.toLowerCase() as keyof typeof today;
      if (today[status] !== undefined) {
        today[status] = r.count;
      }
      today.total += r.count;
    });

    // 7-day trend
    const dateObj = new Date(filters.date);
    dateObj.setDate(dateObj.getDate() - 6);
    const startDate = dateObj.toISOString().split('T')[0];

    let trendQuery = `
      SELECT attendance_date, status, COUNT(*) as count 
      FROM attendance 
      WHERE attendance_date BETWEEN ? AND ?
    `;
    const trendParams: any[] = [startDate, filters.date];

    if (filters.branchIds && filters.branchIds.length > 0 && !filters.branchIds.includes('*')) {
      const placeholders = filters.branchIds.map(() => '?').join(',');
      trendQuery += ` AND branch_id IN (${placeholders})`;
      trendParams.push(...filters.branchIds);
    }
    trendQuery += ` GROUP BY attendance_date, status ORDER BY attendance_date ASC`;

    const trendRecords = db.prepare(trendQuery).all(...trendParams) as any[];
    const weeklyTrend: Record<string, { present: number; absent: number; leave: number; late: number; total: number }> = {};
    
    // Initialize last 7 days
    for(let i=0; i<7; i++) {
      const d = new Date(dateObj);
      d.setDate(d.getDate() + i);
      const dStr = d.toISOString().split('T')[0];
      weeklyTrend[dStr] = { present: 0, absent: 0, leave: 0, late: 0, total: 0 };
    }

    trendRecords.forEach(r => {
      const date = r.attendance_date;
      const status = r.status.toLowerCase();
      if (weeklyTrend[date] && weeklyTrend[date][status as keyof typeof today] !== undefined) {
        (weeklyTrend[date] as any)[status] = r.count;
        weeklyTrend[date].total += r.count;
      }
    });

    return {
      today,
      weeklyTrend: Object.entries(weeklyTrend).map(([date, stats]) => ({ date, ...stats }))
    };
  });

  ipcMain.handle('attendance:getStudentHistory', (_event, studentId: number) => {
    return db.prepare(`
      SELECT * FROM attendance 
      WHERE student_id = ? 
      ORDER BY attendance_date DESC
    `).all(studentId);
  });

  ipcMain.handle('attendance:getReports', (_event, filters: { startDate: string; endDate: string; batch_id?: number; branchIds?: string[] }) => {
    let query = `
      SELECT a.attendance_date, a.status, s.full_name, s.student_id as student_code, b.name as batch_name, a.branch_id
      FROM attendance a
      JOIN students s ON a.student_id = s.id
      LEFT JOIN batches b ON a.batch_id = b.id
      WHERE a.attendance_date BETWEEN ? AND ?
    `;
    const params: any[] = [filters.startDate, filters.endDate];

    if (filters.batch_id) {
      query += ` AND a.batch_id = ?`;
      params.push(filters.batch_id);
    }

    if (filters.branchIds && filters.branchIds.length > 0 && !filters.branchIds.includes('*')) {
      const placeholders = filters.branchIds.map(() => '?').join(',');
      query += ` AND a.branch_id IN (${placeholders})`;
      params.push(...filters.branchIds);
    }

    query += ` ORDER BY a.attendance_date DESC, s.full_name ASC`;
    return db.prepare(query).all(...params);
  });

  ipcMain.handle('attendance:getTeacherAttendance', (_event, filters: { date: string }) => {
    return db.prepare(`
      SELECT * FROM teacher_attendance WHERE date = ?
    `).all(filters.date);
  });

  ipcMain.handle('attendance:markTeacher', (_event, records: any[]) => {
    if (!records || records.length === 0) return { success: true, count: 0 };

    const stmt = db.prepare(`
      INSERT INTO teacher_attendance (teacher_id, date, status)
      VALUES (?, ?, ?)
      ON CONFLICT(teacher_id, date) DO UPDATE SET
        status = excluded.status
    `);

    let count = 0;
    try {
      db.exec('BEGIN TRANSACTION');
      for (const rec of records) {
        stmt.run(rec.entity_id, rec.date, rec.status);
        count++;
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    return { success: true, count };
  });
}
