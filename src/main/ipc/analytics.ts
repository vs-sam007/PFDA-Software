import { ipcMain } from 'electron';
import { getDatabase } from '../database/connection';

export function registerAnalyticsHandlers(): void {
  const db = getDatabase();

  ipcMain.handle('analytics:getFullDashboard', (_event, filters: { startDate: string; endDate: string; branchIds: string[] }) => {
    // Determine the previous period date bounds
    const startObj = new Date(filters.startDate);
    const endObj = new Date(filters.endDate);
    const durationMs = endObj.getTime() - startObj.getTime();
    
    const prevEndObj = new Date(startObj.getTime() - 86400000); // 1 day before start
    const prevStartObj = new Date(prevEndObj.getTime() - durationMs);
    
    const prevStartDate = prevStartObj.toISOString().split('T')[0];
    const prevEndDate = prevEndObj.toISOString().split('T')[0];

    const currentStart = filters.startDate;
    const currentEnd = filters.endDate;

    const bFilters = filters.branchIds;
    let branchFilterSql = '';
    const branchParams: any[] = [];
    if (bFilters && bFilters.length > 0 && !bFilters.includes('*')) {
      const placeholders = bFilters.map(() => '?').join(',');
      branchFilterSql = ` AND branch_id IN (${placeholders})`;
      branchParams.push(...bFilters);
    }

    // A helper for dates
    const inPeriodSql = ` BETWEEN ? AND ? `;
    const inPeriodParams = [currentStart, currentEnd];
    const prevPeriodParams = [prevStartDate, prevEndDate];

    // --- 1. STUDENTS ---
    // Students don't always have a branch_id accurately set in older DB states, so we rely on what we can.
    const totalStudentsQuery = `SELECT COUNT(*) as count FROM students WHERE 1=1 ${branchFilterSql}`;
    const totalStudents = (db.prepare(totalStudentsQuery).get(...branchParams) as any).count;
    
    const activeStudentsQuery = `SELECT COUNT(*) as count FROM students WHERE status = 'active' ${branchFilterSql}`;
    const activeStudents = (db.prepare(activeStudentsQuery).get(...branchParams) as any).count;
    const inactiveStudents = (db.prepare(`SELECT COUNT(*) as count FROM students WHERE status = 'inactive' ${branchFilterSql}`).get(...branchParams) as any).count;

    const admissionsCurrent = (db.prepare(`SELECT COUNT(*) as count FROM students WHERE joining_date ${inPeriodSql} ${branchFilterSql}`).get(...inPeriodParams, ...branchParams) as any).count;
    const admissionsPrev = (db.prepare(`SELECT COUNT(*) as count FROM students WHERE joining_date ${inPeriodSql} ${branchFilterSql}`).get(...prevPeriodParams, ...branchParams) as any).count;

    // Student Groupings
    const studentsByCourse = db.prepare(`
      SELECT c.name as name, COUNT(s.id) as value 
      FROM students s LEFT JOIN courses c ON s.course_id = c.id
      WHERE 1=1 ${branchFilterSql.replace(/branch_id/g, 's.branch_id')}
      GROUP BY c.name
    `).all(...branchParams);

    const studentsByBatch = db.prepare(`
      SELECT b.name as name, COUNT(s.id) as value 
      FROM students s LEFT JOIN batches b ON s.batch_id = b.id
      WHERE 1=1 ${branchFilterSql.replace(/branch_id/g, 's.branch_id')}
      GROUP BY b.name
    `).all(...branchParams);

    const studentsByBranch = db.prepare(`
      SELECT branch_id as name, COUNT(*) as value FROM students WHERE 1=1 ${branchFilterSql} GROUP BY branch_id
    `).all(...branchParams);

    // --- 2. REVENUE (FEE TRANSACTIONS) ---
    // Only fee_transactions has branch_id consistently mapped for revenue
    const revenueCurrent = (db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM fee_transactions WHERE payment_date ${inPeriodSql} ${branchFilterSql}`).get(...inPeriodParams, ...branchParams) as any).total;
    const revenuePrev = (db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM fee_transactions WHERE payment_date ${inPeriodSql} ${branchFilterSql}`).get(...prevPeriodParams, ...branchParams) as any).total;

    // Revenue Trend
    // Determine grouping based on duration
    const daysDiff = durationMs / 86400000;
    let timeGroup = "strftime('%Y-%m-%d', payment_date)";
    if (daysDiff > 90) timeGroup = "strftime('%Y-%m', payment_date)";
    
    const revenueTrend = db.prepare(`
      SELECT ${timeGroup} as date, COALESCE(SUM(amount), 0) as revenue
      FROM fee_transactions
      WHERE payment_date ${inPeriodSql} ${branchFilterSql}
      GROUP BY date ORDER BY date ASC
    `).all(...inPeriodParams, ...branchParams);

    const revenueByBranch = db.prepare(`
      SELECT branch_id as name, COALESCE(SUM(amount), 0) as value
      FROM fee_transactions
      WHERE payment_date ${inPeriodSql} ${branchFilterSql}
      GROUP BY branch_id ORDER BY value DESC
    `).all(...inPeriodParams, ...branchParams);

    // Expected / Pending via fee_records. fee_records joins students for branch
    const feeRecordsStats = db.prepare(`
      SELECT 
        COALESCE(SUM(fr.amount), 0) as expected,
        COALESCE(SUM(fr.paid_amount), 0) as collected,
        COALESCE(SUM(fr.amount - fr.paid_amount), 0) as pending
      FROM fee_records fr
      JOIN students s ON fr.student_id = s.id
      WHERE 1=1 ${branchFilterSql.replace(/branch_id/g, 's.branch_id')}
    `).get(...branchParams) as any;

    const feeCollectionStatus = db.prepare(`
      SELECT fr.status as name, COUNT(*) as value
      FROM fee_records fr
      JOIN students s ON fr.student_id = s.id
      WHERE 1=1 ${branchFilterSql.replace(/branch_id/g, 's.branch_id')}
      GROUP BY fr.status
    `).all(...branchParams);

    // --- 3. ENQUIRIES ---
    const enquiriesCurrent = (db.prepare(`SELECT COUNT(*) as count FROM enquiries WHERE date(created_at) ${inPeriodSql} ${branchFilterSql}`).get(...inPeriodParams, ...branchParams) as any).count;
    const enquiriesPrev = (db.prepare(`SELECT COUNT(*) as count FROM enquiries WHERE date(created_at) ${inPeriodSql} ${branchFilterSql}`).get(...prevPeriodParams, ...branchParams) as any).count;
    
    const convertedCurrent = (db.prepare(`SELECT COUNT(*) as count FROM enquiries WHERE status = 'Admission Done' AND date(updated_at) ${inPeriodSql} ${branchFilterSql}`).get(...inPeriodParams, ...branchParams) as any).count;
    const convertedPrev = (db.prepare(`SELECT COUNT(*) as count FROM enquiries WHERE status = 'Admission Done' AND date(updated_at) ${inPeriodSql} ${branchFilterSql}`).get(...prevPeriodParams, ...branchParams) as any).count;

    const convRateCurrent = enquiriesCurrent > 0 ? Math.round((convertedCurrent / enquiriesCurrent) * 100) : 0;
    const convRatePrev = enquiriesPrev > 0 ? Math.round((convertedPrev / enquiriesPrev) * 100) : 0;

    const sourcePerformance = db.prepare(`
      SELECT source as name, COUNT(*) as value
      FROM enquiries WHERE date(created_at) ${inPeriodSql} ${branchFilterSql}
      GROUP BY source ORDER BY value DESC
    `).all(...inPeriodParams, ...branchParams);

    // --- 4. ATTENDANCE ---
    const attendanceStats = db.prepare(`
      SELECT 
        COUNT(*) as total_records,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_records
      FROM attendance
      WHERE attendance_date ${inPeriodSql} ${branchFilterSql}
    `).get(...inPeriodParams, ...branchParams) as any;

    const prevAttendanceStats = db.prepare(`
      SELECT 
        COUNT(*) as total_records,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_records
      FROM attendance
      WHERE attendance_date ${inPeriodSql} ${branchFilterSql}
    `).get(...prevPeriodParams, ...branchParams) as any;

    const attPctCurrent = attendanceStats.total_records > 0 ? Math.round((attendanceStats.present_records / attendanceStats.total_records) * 100) : 0;
    const attPctPrev = prevAttendanceStats.total_records > 0 ? Math.round((prevAttendanceStats.present_records / prevAttendanceStats.total_records) * 100) : 0;

    const attendanceTrend = db.prepare(`
      SELECT attendance_date as date, 
             ROUND(CAST(SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*) * 100, 1) as percentage
      FROM attendance
      WHERE attendance_date ${inPeriodSql} ${branchFilterSql}
      GROUP BY attendance_date ORDER BY attendance_date ASC
    `).all(...inPeriodParams, ...branchParams);

    const batchAttendance = db.prepare(`
      SELECT b.name as name, 
             ROUND(CAST(SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*) * 100, 1) as value
      FROM attendance a
      JOIN batches b ON a.batch_id = b.id
      WHERE a.attendance_date ${inPeriodSql} ${branchFilterSql.replace(/branch_id/g, 'a.branch_id')}
      GROUP BY b.name
    `).all(...inPeriodParams, ...branchParams);

    // Critical Students Warning (Below 60% overall)
    // Calculate for active students in branch
    const studentAttendanceAverages = db.prepare(`
      SELECT a.student_id, COUNT(*) as total, SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as present
      FROM attendance a
      WHERE 1=1 ${branchFilterSql.replace(/branch_id/g, 'a.branch_id')}
      GROUP BY a.student_id
    `).all(...branchParams) as any[];

    let below75 = 0;
    let below60 = 0;
    studentAttendanceAverages.forEach(s => {
      const pct = (s.present / s.total) * 100;
      if (pct < 60) below60++;
      else if (pct < 75) below75++;
    });

    // --- 5. OWNER EXECUTIVE ---
    // If multiple branches are selected (e.g. Owner view), calculate branch rankings
    let branchRankings: any[] = [];
    if (!bFilters || bFilters.includes('*') || bFilters.length > 1) {
      branchRankings = db.prepare(`
        SELECT 
          b.branch_code as branch_id,
          b.branch_name,
          COALESCE((SELECT SUM(amount) FROM fee_transactions WHERE branch_id = b.branch_code AND payment_date ${inPeriodSql}), 0) as revenue,
          COALESCE((SELECT COUNT(*) FROM students WHERE branch_id = b.branch_code AND joining_date ${inPeriodSql}), 0) as admissions
        FROM branches b
        ORDER BY revenue DESC
      `).all(...inPeriodParams, ...inPeriodParams);
    }

    // Construct final payload
    return {
      kpi: {
        totalStudents: { value: totalStudents, prev: totalStudents }, // Static
        activeStudents: { value: activeStudents, prev: activeStudents }, // Static
        admissions: { value: admissionsCurrent, prev: admissionsPrev },
        revenue: { value: revenueCurrent, prev: revenuePrev },
        pendingRevenue: { value: feeRecordsStats.pending, prev: feeRecordsStats.pending }, // Static
        enquiries: { value: enquiriesCurrent, prev: enquiriesPrev },
        conversionRate: { value: convRateCurrent, prev: convRatePrev },
        attendance: { value: attPctCurrent, prev: attPctPrev },
      },
      revenue: {
        trend: revenueTrend,
        byBranch: revenueByBranch,
        statusCollection: feeCollectionStatus,
        expected: feeRecordsStats.expected,
        collected: feeRecordsStats.collected,
        pending: feeRecordsStats.pending
      },
      students: {
        byCourse: studentsByCourse,
        byBatch: studentsByBatch,
        byBranch: studentsByBranch,
        inactive: inactiveStudents
      },
      attendanceAnalytics: {
        trend: attendanceTrend,
        batchWise: batchAttendance,
        below75,
        below60
      },
      enquiries: {
        sources: sourcePerformance
      },
      ownerMetrics: {
        rankings: branchRankings
      }
    };
  });
}
