import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerEnquiryHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('enquiries:getAll', (_event, filters?: { status?: string; source?: string; search?: string }) => {
    let query = 'SELECT * FROM enquiries WHERE 1=1';
    const params: any[] = [];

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
      query += ' AND (name LIKE ? OR enquiry_id LIKE ? OR mobile LIKE ?)';
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY created_at DESC';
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
      INSERT INTO enquiries (enquiry_id, name, mobile, course_interested, source, status, follow_up_date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      enquiryId, data.name, data.mobile || '', data.course_interested || '',
      data.source || 'walk_in', data.status || 'new', data.follow_up_date || null, data.notes || ''
    );

    return db.prepare('SELECT * FROM enquiries WHERE id = ?').get(info.lastInsertRowid);
  });

  ipcMain.handle('enquiries:update', (_event, id: number, data: any) => {
    const fields: string[] = [];
    const values: any[] = [];
    const allowedFields = ['name', 'mobile', 'course_interested', 'source', 'status', 'follow_up_date', 'notes'];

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

  ipcMain.handle('enquiries:delete', (_event, id: number) => {
    db.prepare('DELETE FROM enquiries WHERE id = ?').run(id);
  });

  ipcMain.handle('enquiries:addFollowUp', (_event, enquiryId: number, data: { notes: string; next_follow_up: string | null }) => {
    const stmt = db.prepare(`
      INSERT INTO follow_ups (enquiry_id, notes, next_follow_up) VALUES (?, ?, ?)
    `);
    const info = stmt.run(enquiryId, data.notes, data.next_follow_up);

    // Update enquiry follow_up_date
    if (data.next_follow_up) {
      db.prepare("UPDATE enquiries SET follow_up_date = ?, status = 'follow_up', updated_at = datetime('now') WHERE id = ?")
        .run(data.next_follow_up, enquiryId);
    }

    return db.prepare('SELECT * FROM follow_ups WHERE id = ?').get(info.lastInsertRowid);
  });

  ipcMain.handle('enquiries:getFollowUps', (_event, enquiryId: number) => {
    return db.prepare('SELECT * FROM follow_ups WHERE enquiry_id = ? ORDER BY created_at DESC').all(enquiryId);
  });

  ipcMain.handle('enquiries:getTodayFollowUps', () => {
    const today = new Date().toISOString().split('T')[0];
    return db.prepare(
      "SELECT * FROM enquiries WHERE follow_up_date = ? AND status NOT IN ('converted', 'rejected') ORDER BY name"
    ).all(today);
  });

  ipcMain.handle('enquiries:getAnalytics', () => {
    const totalEnquiries = (db.prepare('SELECT COUNT(*) as count FROM enquiries').get() as any).count;
    const convertedEnquiries = (db.prepare("SELECT COUNT(*) as count FROM enquiries WHERE status = 'converted'").get() as any).count;
    const conversionRate = totalEnquiries > 0 ? Math.round((convertedEnquiries / totalEnquiries) * 100) : 0;

    const sourceWise = db.prepare(`
      SELECT source, COUNT(*) as total,
             SUM(CASE WHEN status = 'converted' THEN 1 ELSE 0 END) as converted
      FROM enquiries GROUP BY source ORDER BY total DESC
    `).all();

    const monthlyLeads = db.prepare(`
      SELECT strftime('%Y-%m', created_at) as month, COUNT(*) as count
      FROM enquiries GROUP BY month ORDER BY month DESC LIMIT 12
    `).all();

    const monthlyAdmissions = db.prepare(`
      SELECT strftime('%Y-%m', updated_at) as month, COUNT(*) as count
      FROM enquiries WHERE status = 'converted' GROUP BY month ORDER BY month DESC LIMIT 12
    `).all();

    return {
      total_enquiries: totalEnquiries,
      converted_enquiries: convertedEnquiries,
      conversion_rate: conversionRate,
      source_wise: sourceWise,
      monthly_leads: monthlyLeads,
      monthly_admissions: monthlyAdmissions,
    };
  });
}
