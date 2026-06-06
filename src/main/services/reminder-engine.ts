import { getDatabase } from '../database/connection';

/**
 * Smart Fee Reminder Engine
 * Monitors fee due dates and creates color-coded notifications:
 * - 7 days before: Yellow (upcoming)
 * - 5 days before: Orange (upcoming)
 * - 3 days before: High priority
 * - 1 day before: Red alert
 * - Due date: Mark as due
 * - After due: 1, 3, 7, 15, 30 days late — Defaulter list
 */
export function runReminderEngine(): void {
  const db = getDatabase();
  const today = new Date().toISOString().split('T')[0];

  console.log('[ReminderEngine] Running fee reminder checks for', today);

  // Update overdue status for past-due fees
  db.prepare(`
    UPDATE fee_records SET status = 'overdue' 
    WHERE status = 'pending' AND due_date < ?
  `).run(today);

  // Clear old reminder notifications from today (avoid duplicates)
  db.prepare(`
    DELETE FROM notifications 
    WHERE type IN ('fee_upcoming', 'fee_overdue') 
    AND date(created_at) = ?
  `).run(today);

  // Get fees due in next 7 days
  const upcomingFees = db.prepare(`
    SELECT f.*, s.full_name as student_name, s.student_id as student_code,
           CAST(julianday(f.due_date) - julianday(?) AS INTEGER) as days_until_due
    FROM fee_records f
    JOIN students s ON f.student_id = s.id
    WHERE f.status = 'pending' AND f.due_date BETWEEN ? AND date(?, '+7 days')
    ORDER BY f.due_date ASC
  `).all(today, today, today) as any[];

  for (const fee of upcomingFees) {
    let priority = '';
    if (fee.days_until_due <= 1) priority = '🔴 URGENT';
    else if (fee.days_until_due <= 3) priority = '🟠 High Priority';
    else if (fee.days_until_due <= 5) priority = '🟡 Reminder';
    else priority = '📋 Upcoming';

    db.prepare(`
      INSERT INTO notifications (type, title, message, reference_id, reference_type)
      VALUES ('fee_upcoming', ?, ?, ?, 'fee_record')
    `).run(
      `${priority}: Fee due in ${fee.days_until_due} day(s)`,
      `${fee.student_name} (${fee.student_code}) — ₹${fee.amount} due on ${fee.due_date}`,
      fee.id
    );
  }

  // Get overdue fees
  const overdueFees = db.prepare(`
    SELECT f.*, s.full_name as student_name, s.student_id as student_code,
           CAST(julianday(?) - julianday(f.due_date) AS INTEGER) as days_overdue
    FROM fee_records f
    JOIN students s ON f.student_id = s.id
    WHERE f.status = 'overdue'
    ORDER BY days_overdue DESC
  `).all(today) as any[];

  for (const fee of overdueFees) {
    // Only create notifications for specific milestones: 1, 3, 7, 15, 30 days
    const milestones = [1, 3, 7, 15, 30];
    if (milestones.includes(fee.days_overdue) || fee.days_overdue === 0) {
      db.prepare(`
        INSERT INTO notifications (type, title, message, reference_id, reference_type)
        VALUES ('fee_overdue', ?, ?, ?, 'fee_record')
      `).run(
        `🔴 Fee Overdue by ${fee.days_overdue} day(s)`,
        `${fee.student_name} (${fee.student_code}) — ₹${fee.amount} was due on ${fee.due_date}`,
        fee.id
      );
    }
  }

  // Check today's follow-ups and create notifications
  const followUps = db.prepare(`
    SELECT * FROM enquiries 
    WHERE follow_up_date = ? AND status NOT IN ('converted', 'rejected')
  `).all(today) as any[];

  for (const enquiry of followUps) {
    db.prepare(`
      INSERT INTO notifications (type, title, message, reference_id, reference_type)
      VALUES ('follow_up', ?, ?, ?, 'enquiry')
    `).run(
      `📞 Follow-up due today`,
      `${enquiry.name} — ${enquiry.course_interested} (${enquiry.source})`,
      enquiry.id
    );
  }

  console.log(`[ReminderEngine] Created notifications: ${upcomingFees.length} upcoming, ${overdueFees.length} overdue, ${followUps.length} follow-ups`);
}
