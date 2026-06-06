import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerDashboardHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('dashboard:getStats', (_event, branchIds: string[]) => {
    // Get local date string for 'YYYY-MM-DD' instead of UTC to avoid timezone issues
    const now = new Date();
    const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
    const monthStart = today.substring(0, 7) + '-01';

    let branchFilter = '';
    const branchParams: any[] = [];
    if (!branchIds.includes('*') && branchIds.length > 0) {
      const placeholders = branchIds.map(() => '?').join(',');
      branchFilter = ` AND branch_id IN (${placeholders})`;
      branchParams.push(...branchIds);
    }

    const totalStudents = (db.prepare(`SELECT COUNT(*) as count FROM students WHERE 1=1 ${branchFilter}`).get(...branchParams) as any).count;
    const activeStudents = (db.prepare(`SELECT COUNT(*) as count FROM students WHERE status = 'active' ${branchFilter}`).get(...branchParams) as any).count;
    const newAdmissionsMonth = (db.prepare(`SELECT COUNT(*) as count FROM students WHERE joining_date >= ? ${branchFilter}`).get(monthStart, ...branchParams) as any).count;
    
    // Fees use fee_transactions and require branch filtering
    let todayFeeCollection = 0;
    let monthlyRevenue = 0;

    if (branchIds.includes('*')) {
      todayFeeCollection = (db.prepare(
        "SELECT COALESCE(SUM(amount), 0) as total FROM fee_transactions WHERE payment_date = ?"
      ).get(today) as any).total;
      monthlyRevenue = (db.prepare(
        "SELECT COALESCE(SUM(amount), 0) as total FROM fee_transactions WHERE payment_date >= ?"
      ).get(monthStart) as any).total;
    } else if (branchIds.length > 0) {
      const placeholders = branchIds.map(() => '?').join(',');
      todayFeeCollection = (db.prepare(
        `SELECT COALESCE(SUM(amount), 0) as total FROM fee_transactions WHERE payment_date = ? AND branch_id IN (${placeholders})`
      ).get(today, ...branchIds) as any).total;
      monthlyRevenue = (db.prepare(
        `SELECT COALESCE(SUM(amount), 0) as total FROM fee_transactions WHERE payment_date >= ? AND branch_id IN (${placeholders})`
      ).get(monthStart, ...branchIds) as any).total;
    }

    // Pending/Overdue fees need to join students to check branch_id
    let frBranchFilter = '';
    if (branchFilter !== '') {
      frBranchFilter = ` AND student_id IN (SELECT id FROM students WHERE 1=1 ${branchFilter})`;
    }

    const pendingFees = (db.prepare(`SELECT COUNT(*) as count FROM fee_records WHERE status = 'pending' ${frBranchFilter}`).get(...branchParams) as any).count;
    const overdueFees = (db.prepare(`SELECT COUNT(*) as count FROM fee_records WHERE status = 'overdue' ${frBranchFilter}`).get(...branchParams) as any).count;

    const todayFollowUps = (db.prepare(
      `SELECT COUNT(*) as count FROM enquiries WHERE follow_up_date = ? AND status NOT IN ('Admission Done', 'Not Interested') ${branchFilter}`
    ).get(today, ...branchParams) as any).count;

    const newEnquiries = (db.prepare(
      `SELECT COUNT(*) as count FROM enquiries WHERE date(created_at) >= ? AND status = 'New' ${branchFilter}`
    ).get(monthStart, ...branchParams) as any).count;

    // Teacher attendance now filters by branch using a JOIN
    const teachersPresentToday = (db.prepare(`
      SELECT COUNT(*) as count 
      FROM teacher_attendance ta
      JOIN teachers t ON ta.teacher_id = t.id
      WHERE ta.date = ? AND ta.status = 'present' ${branchFilter.replace(/branch_id/g, 't.branch_id')}
    `).get(today, ...branchParams) as any).count;

    const studentsPresentToday = (db.prepare(
      `SELECT COUNT(*) as count FROM attendance WHERE attendance_date = ? AND status = 'Present' ${branchFilter}`
    ).get(today, ...branchParams) as any).count;

    return {
      total_students: totalStudents,
      active_students: activeStudents,
      new_admissions_month: newAdmissionsMonth,
      today_fee_collection: todayFeeCollection,
      monthly_revenue: monthlyRevenue,
      pending_fees: pendingFees,
      overdue_fees: overdueFees,
      today_follow_ups: todayFollowUps,
      new_enquiries: newEnquiries,
      teachers_present_today: teachersPresentToday,
      students_present_today: studentsPresentToday,
    };
  });

  ipcMain.handle('dashboard:getRecentActivity', (_event, branchIds: string[]) => {
    const activities: any[] = [];

    let branchFilter = '';
    const branchParams: any[] = [];
    if (!branchIds.includes('*') && branchIds.length > 0) {
      const placeholders = branchIds.map(() => '?').join(',');
      branchFilter = ` AND branch_id IN (${placeholders})`;
      branchParams.push(...branchIds);
    }

    // Recent student registrations
    const recentStudents = db.prepare(
      `SELECT 'new_student' as type, full_name as title, created_at FROM students WHERE 1=1 ${branchFilter} ORDER BY created_at DESC LIMIT 5`
    ).all(...branchParams);
    activities.push(...recentStudents);

    // Recent fee collections (filtered by branch)
    let recentFees: any[] = [];
    if (branchIds.includes('*')) {
      recentFees = db.prepare(`
        SELECT 'fee_collected' as type, 
               student_name || ' - ₹' || amount as title, 
               created_at 
        FROM fee_transactions 
        ORDER BY created_at DESC LIMIT 5
      `).all();
    } else if (branchIds.length > 0) {
      const placeholders = branchIds.map(() => '?').join(',');
      recentFees = db.prepare(`
        SELECT 'fee_collected' as type, 
               student_name || ' - ₹' || amount as title, 
               created_at 
        FROM fee_transactions 
        WHERE branch_id IN (${placeholders})
        ORDER BY created_at DESC LIMIT 5
      `).all(...branchIds);
    }
    activities.push(...recentFees);

    // Recent enquiries
    const recentEnquiries = db.prepare(
      `SELECT 'new_enquiry' as type, full_name as title, created_at FROM enquiries WHERE 1=1 ${branchFilter} ORDER BY created_at DESC LIMIT 5`
    ).all(...branchParams);
    activities.push(...recentEnquiries);

    // Sort by date and return top 10
    activities.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return activities.slice(0, 10);
  });
}
