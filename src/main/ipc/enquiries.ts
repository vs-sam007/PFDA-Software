import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerEnquiryHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('enquiries:getAll', (_event, filters?: { status?: string; source?: string; search?: string; branchIds?: string[] }) => {
    let query = 'SELECT * FROM enquiries WHERE 1=1';
    const params: any[] = [];

    if (filters?.branchIds && filters.branchIds.length > 0 && !filters.branchIds.includes('*')) {
      const placeholders = filters.branchIds.map(() => '?').join(',');
      query += ` AND branch_id IN (${placeholders})`;
      params.push(...filters.branchIds);
    }

    if (filters?.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }
    if (filters?.source) {
      query += ' AND source = ?';
      params.push(filters.source);
    }
    if (filters?.search) {
      const searchTerm = `%${filters.search}%`;
      query += ' AND (full_name LIKE ? OR enquiry_id LIKE ? OR mobile LIKE ? OR alternate_mobile LIKE ?)';
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY updated_at DESC LIMIT 500';
    return db.prepare(query).all(...params);
  });

  ipcMain.handle('enquiries:getById', (_event, id: number) => {
    return db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id);
  });

  ipcMain.handle('enquiries:create', (_event, data: any) => {
    const year = new Date().getFullYear();
    const prefix = `ENQ-${year}-`;
    const result = db.prepare(
      "SELECT enquiry_id FROM enquiries WHERE enquiry_id LIKE ? ORDER BY enquiry_id DESC LIMIT 1"
    ).get(`${prefix}%`) as any;

    let enquiryId: string;
    if (result) {
      const lastNum = parseInt(result.enquiry_id.split('-').pop(), 10);
      enquiryId = `${prefix}${String(lastNum + 1).padStart(3, '0')}`;
    } else {
      enquiryId = `${prefix}001`;
    }

    const stmt = db.prepare(`
      INSERT INTO enquiries (enquiry_id, full_name, mobile, alternate_mobile, city, course_interest, source, status, assigned_counsellor, follow_up_date, remarks, branch_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      enquiryId, 
      data.full_name, 
      data.mobile || '', 
      data.alternate_mobile || '',
      data.city || '',
      data.course_interest || '',
      data.source || 'Walk In', 
      data.status || 'New', 
      data.assigned_counsellor || '',
      data.follow_up_date || null, 
      data.remarks || '',
      data.branch_id || '001'
    );

    return db.prepare('SELECT * FROM enquiries WHERE id = ?').get(info.lastInsertRowid);
  });

  ipcMain.handle('enquiries:update', (_event, id: number, data: any) => {
    const fields: string[] = [];
    const values: any[] = [];
    const allowedFields = ['full_name', 'mobile', 'alternate_mobile', 'city', 'course_interest', 'source', 'status', 'assigned_counsellor', 'follow_up_date', 'remarks', 'branch_id'];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (fields.length === 0) return null;
    fields.push("updated_at = datetime('now')");
    values.push(id);

    db.prepare(`UPDATE enquiries SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id);
  });

  ipcMain.handle('enquiries:updateStatus', (_event, id: number, status: string) => {
    db.prepare("UPDATE enquiries SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    return true;
  });

  ipcMain.handle('enquiries:delete', (_event, id: number) => {
    db.prepare('DELETE FROM enquiries WHERE id = ?').run(id);
    return true;
  });

  ipcMain.handle('enquiries:addFollowUp', (_event, enquiryId: number, data: { notes: string; next_follow_up: string | null }) => {
    const stmt = db.prepare(`
      INSERT INTO follow_ups (enquiry_id, notes, next_follow_up) VALUES (?, ?, ?)
    `);
    const info = stmt.run(enquiryId, data.notes, data.next_follow_up);

    if (data.next_follow_up) {
      db.prepare("UPDATE enquiries SET follow_up_date = ?, status = 'Follow Up', updated_at = datetime('now') WHERE id = ?")
        .run(data.next_follow_up, enquiryId);
    }

    return db.prepare('SELECT * FROM follow_ups WHERE id = ?').get(info.lastInsertRowid);
  });

  ipcMain.handle('enquiries:getFollowUps', (_event, enquiryId: number) => {
    return db.prepare('SELECT * FROM follow_ups WHERE enquiry_id = ? ORDER BY created_at DESC').all(enquiryId);
  });

  ipcMain.handle('enquiries:getFollowUpsDashboard', (_event, branchIds?: string[]) => {
    const today = new Date().toISOString().split('T')[0];
    
    let baseQuery = "SELECT * FROM enquiries WHERE status NOT IN ('Admission Done', 'Not Interested')";
    const params: any[] = [];
    
    if (branchIds && branchIds.length > 0 && !branchIds.includes('*')) {
      const placeholders = branchIds.map(() => '?').join(',');
      baseQuery += ` AND branch_id IN (${placeholders})`;
      params.push(...branchIds);
    }

    const allActive = db.prepare(baseQuery).all(...params) as any[];

    const todayFollowUps = allActive.filter(e => e.follow_up_date === today);
    const overdueFollowUps = allActive.filter(e => e.follow_up_date && e.follow_up_date < today);
    const upcomingFollowUps = allActive.filter(e => e.follow_up_date && e.follow_up_date > today);

    // Sort appropriately
    overdueFollowUps.sort((a, b) => a.follow_up_date.localeCompare(b.follow_up_date));
    upcomingFollowUps.sort((a, b) => a.follow_up_date.localeCompare(b.follow_up_date));

    return {
      today: todayFollowUps,
      overdue: overdueFollowUps,
      upcoming: upcomingFollowUps
    };
  });

  ipcMain.handle('enquiries:convertToStudent', (_event, id: number) => {
    const enquiry = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id) as any;
    if (!enquiry) throw new Error('Enquiry not found');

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

    try {
      db.exec('BEGIN TRANSACTION');

      const dateStr = new Date().toISOString().split('T')[0];
      
      const insertResult = db.prepare(`
        INSERT INTO students (
          student_id, full_name, mobile, alternate_mobile, address, 
          course_id, joining_date, status, branch_id
        ) VALUES (?, ?, ?, ?, ?, NULL, ?, 'active', ?)
      `).run(
        studentId,
        enquiry.full_name,
        enquiry.mobile,
        enquiry.alternate_mobile || '',
        enquiry.city || '',
        dateStr,
        enquiry.branch_id
      );

      const newStudentId = insertResult.lastInsertRowid;

      db.prepare("UPDATE enquiries SET status = 'Admission Done', updated_at = datetime('now') WHERE id = ?")
        .run(id);

      db.exec('COMMIT');
      return db.prepare('SELECT * FROM students WHERE id = ?').get(newStudentId);
    } catch (error) {
      db.exec('ROLLBACK');
      console.error('[Enquiries] Convert to student failed:', error);
      throw error;
    }
  });

  ipcMain.handle('enquiries:getAnalytics', (_event, branchIds?: string[]) => {
    let branchFilter = '';
    const params: any[] = [];
    
    if (branchIds && branchIds.length > 0 && !branchIds.includes('*')) {
      const placeholders = branchIds.map(() => '?').join(',');
      branchFilter = ` AND branch_id IN (${placeholders})`;
      params.push(...branchIds);
    }

    const totalEnquiries = (db.prepare(`SELECT COUNT(*) as count FROM enquiries WHERE 1=1 ${branchFilter}`).get(...params) as any).count;
    const convertedEnquiries = (db.prepare(`SELECT COUNT(*) as count FROM enquiries WHERE status = 'Admission Done' ${branchFilter}`).get(...params) as any).count;
    const conversionRate = totalEnquiries > 0 ? Math.round((convertedEnquiries / totalEnquiries) * 100) : 0;

    const sourceWise = db.prepare(`
      SELECT source, COUNT(*) as total,
             SUM(CASE WHEN status = 'Admission Done' THEN 1 ELSE 0 END) as converted
      FROM enquiries WHERE 1=1 ${branchFilter} GROUP BY source ORDER BY total DESC
    `).all(...params);

    const funnel = db.prepare(`
      SELECT status as name, COUNT(*) as value
      FROM enquiries WHERE 1=1 ${branchFilter} GROUP BY status ORDER BY value DESC
    `).all(...params);

    const monthlyLeads = db.prepare(`
      SELECT strftime('%Y-%m', created_at) as month, COUNT(*) as count
      FROM enquiries WHERE 1=1 ${branchFilter} GROUP BY month ORDER BY month DESC LIMIT 12
    `).all(...params);

    const monthlyAdmissions = db.prepare(`
      SELECT strftime('%Y-%m', updated_at) as month, COUNT(*) as count
      FROM enquiries WHERE status = 'Admission Done' ${branchFilter} GROUP BY month ORDER BY month DESC LIMIT 12
    `).all(...params);

    return {
      total_enquiries: totalEnquiries,
      converted_enquiries: convertedEnquiries,
      conversion_rate: conversionRate,
      source_wise: sourceWise,
      funnel,
      monthly_leads: monthlyLeads,
      monthly_admissions: monthlyAdmissions,
    };
  });
}
