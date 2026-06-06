import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerReportHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('reports:generate', (_event, filter: { type: string; start_date?: string; end_date?: string; course_id?: number; batch_id?: number }) => {
    const { type, start_date, end_date, course_id, batch_id } = filter;

    switch (type) {
      case 'student': {
        let query = `
          SELECT s.student_id, s.full_name, s.father_name, s.mobile, s.email,
                 c.name as course_name, b.name as batch_name, s.joining_date, s.status
          FROM students s
          LEFT JOIN courses c ON s.course_id = c.id
          LEFT JOIN batches b ON s.batch_id = b.id
          WHERE 1=1
        `;
        const params: any[] = [];
        if (course_id) { query += ' AND s.course_id = ?'; params.push(course_id); }
        if (batch_id) { query += ' AND s.batch_id = ?'; params.push(batch_id); }
        if (start_date) { query += ' AND s.joining_date >= ?'; params.push(start_date); }
        if (end_date) { query += ' AND s.joining_date <= ?'; params.push(end_date); }
        query += ' ORDER BY s.full_name';
        return db.prepare(query).all(...params);
      }

      case 'fee_collection': {
        let query = `
          SELECT r.receipt_number, s.student_id as student_code, s.full_name as student_name,
                 c.name as course_name, r.amount, r.payment_mode, r.payment_date
          FROM receipts r
          JOIN students s ON r.student_id = s.id
          LEFT JOIN courses c ON s.course_id = c.id
          WHERE 1=1
        `;
        const params: any[] = [];
        if (start_date) { query += ' AND r.payment_date >= ?'; params.push(start_date); }
        if (end_date) { query += ' AND r.payment_date <= ?'; params.push(end_date); }
        query += ' ORDER BY r.payment_date DESC';
        return db.prepare(query).all(...params);
      }

      case 'pending_fee': {
        return db.prepare(`
          SELECT f.id, s.student_id as student_code, s.full_name as student_name, s.mobile,
                 c.name as course_name, f.amount, f.paid_amount, (f.amount - f.paid_amount) as balance,
                 f.due_date, f.status
          FROM fee_records f
          JOIN students s ON f.student_id = s.id
          LEFT JOIN courses c ON s.course_id = c.id
          WHERE f.status IN ('pending', 'partial')
          ORDER BY f.due_date ASC
        `).all();
      }

      case 'defaulter': {
        const today = new Date().toISOString().split('T')[0];
        return db.prepare(`
          SELECT s.student_id as student_code, s.full_name as student_name, s.mobile,
                 c.name as course_name, f.amount, f.paid_amount, (f.amount - f.paid_amount) as balance,
                 f.due_date, CAST(julianday(?) - julianday(f.due_date) AS INTEGER) as days_overdue
          FROM fee_records f
          JOIN students s ON f.student_id = s.id
          LEFT JOIN courses c ON s.course_id = c.id
          WHERE f.status = 'overdue'
          ORDER BY days_overdue DESC
        `).all(today);
      }

      case 'teacher_attendance': {
        let query = `
          SELECT t.teacher_id, t.name, ta.date, ta.status
          FROM teacher_attendance ta
          JOIN teachers t ON ta.teacher_id = t.id
          WHERE 1=1
        `;
        const params: any[] = [];
        if (start_date) { query += ' AND ta.date >= ?'; params.push(start_date); }
        if (end_date) { query += ' AND ta.date <= ?'; params.push(end_date); }
        query += ' ORDER BY ta.date DESC, t.name';
        return db.prepare(query).all(...params);
      }

      case 'student_attendance': {
        let query = `
          SELECT s.student_id as student_code, s.full_name as student_name, 
                 b.name as batch_name, sa.date, sa.status
          FROM student_attendance sa
          JOIN students s ON sa.student_id = s.id
          LEFT JOIN batches b ON s.batch_id = b.id
          WHERE 1=1
        `;
        const params: any[] = [];
        if (batch_id) { query += ' AND s.batch_id = ?'; params.push(batch_id); }
        if (start_date) { query += ' AND sa.date >= ?'; params.push(start_date); }
        if (end_date) { query += ' AND sa.date <= ?'; params.push(end_date); }
        query += ' ORDER BY sa.date DESC, s.full_name';
        return db.prepare(query).all(...params);
      }

      case 'enquiry': {
        let query = `
          SELECT enquiry_id, name, mobile, course_interested, source, status, follow_up_date, created_at
          FROM enquiries WHERE 1=1
        `;
        const params: any[] = [];
        if (start_date) { query += ' AND created_at >= ?'; params.push(start_date); }
        if (end_date) { query += ' AND created_at <= ?'; params.push(end_date); }
        query += ' ORDER BY created_at DESC';
        return db.prepare(query).all(...params);
      }

      case 'revenue': {
        let query = `
          SELECT strftime('%Y-%m', r.payment_date) as month,
                 COUNT(*) as transactions,
                 SUM(r.amount) as total_revenue,
                 SUM(CASE WHEN r.payment_mode = 'cash' THEN r.amount ELSE 0 END) as cash,
                 SUM(CASE WHEN r.payment_mode = 'upi' THEN r.amount ELSE 0 END) as upi,
                 SUM(CASE WHEN r.payment_mode = 'bank_transfer' THEN r.amount ELSE 0 END) as bank_transfer
          FROM receipts r WHERE 1=1
        `;
        const params: any[] = [];
        if (start_date) { query += ' AND r.payment_date >= ?'; params.push(start_date); }
        if (end_date) { query += ' AND r.payment_date <= ?'; params.push(end_date); }
        query += ' GROUP BY month ORDER BY month DESC';
        return db.prepare(query).all(...params);
      }

      default:
        return [];
    }
  });
}
