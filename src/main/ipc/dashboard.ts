import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerDashboardHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('dashboard:getStats', () => {
    // Get local date string for 'YYYY-MM-DD' instead of UTC to avoid timezone issues
    const now = new Date();
    const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
    const monthStart = today.substring(0, 7) + '-01';

    const totalStudents = (db.prepare('SELECT COUNT(*) as count FROM students').get() as any).count;
    const activeStudents = (db.prepare("SELECT COUNT(*) as count FROM students WHERE status = 'active'").get() as any).count;
    const newAdmissionsMonth = (db.prepare("SELECT COUNT(*) as count FROM students WHERE joining_date >= ?").get(monthStart) as any).count;
    
    const todayFeeCollection = (db.prepare(
      "SELECT COALESCE(SUM(amount), 0) as total FROM receipts WHERE payment_date = ?"
    ).get(today) as any).total;

    const monthlyRevenue = (db.prepare(
      "SELECT COALESCE(SUM(amount), 0) as total FROM receipts WHERE payment_date >= ?"
    ).get(monthStart) as any).total;

    const pendingFees = (db.prepare("SELECT COUNT(*) as count FROM fee_records WHERE status = 'pending'").get() as any).count;
    const overdueFees = (db.prepare("SELECT COUNT(*) as count FROM fee_records WHERE status = 'overdue'").get() as any).count;

    const todayFollowUps = (db.prepare(
      "SELECT COUNT(*) as count FROM enquiries WHERE follow_up_date = ? AND status NOT IN ('converted', 'rejected')"
    ).get(today) as any).count;

    const newEnquiries = (db.prepare(
      "SELECT COUNT(*) as count FROM enquiries WHERE created_at >= ? AND status = 'new'"
    ).get(monthStart) as any).count;

    const teachersPresentToday = (db.prepare(
      "SELECT COUNT(*) as count FROM teacher_attendance WHERE date = ? AND status = 'present'"
    ).get(today) as any).count;

    const studentsPresentToday = (db.prepare(
      "SELECT COUNT(*) as count FROM student_attendance WHERE date = ? AND status = 'present'"
    ).get(today) as any).count;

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

  ipcMain.handle('dashboard:getRecentActivity', () => {
    const activities: any[] = [];

    // Recent student registrations
    const recentStudents = db.prepare(
      "SELECT 'new_student' as type, full_name as title, created_at FROM students ORDER BY created_at DESC LIMIT 5"
    ).all();
    activities.push(...recentStudents);

    // Recent fee collections
    const recentFees = db.prepare(`
      SELECT 'fee_collected' as type, 
             s.full_name || ' - ₹' || r.amount as title, 
             r.created_at 
      FROM receipts r 
      JOIN students s ON r.student_id = s.id 
      ORDER BY r.created_at DESC LIMIT 5
    `).all();
    activities.push(...recentFees);

    // Recent enquiries
    const recentEnquiries = db.prepare(
      "SELECT 'new_enquiry' as type, name as title, created_at FROM enquiries ORDER BY created_at DESC LIMIT 5"
    ).all();
    activities.push(...recentEnquiries);

    // Sort by date and return top 10
    activities.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return activities.slice(0, 10);
  });
}
