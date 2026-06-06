const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const APPDATA = process.env.APPDATA || (process.platform === 'darwin' ? process.env.HOME + '/Library/Application Support' : process.env.HOME + '/.config');
const USER_DATA = path.join(APPDATA, 'pfda software');
const LIVE_DB = path.join(USER_DATA, 'pfda.db');
const DB_PATH = path.join(USER_DATA, 'pfda.testing.db');

// If a previous testing DB exists, delete it so we start fresh
if (fs.existsSync(DB_PATH)) {
  fs.unlinkSync(DB_PATH);
}

// Copy the current schema/data to testing.db to preserve structure
if (fs.existsSync(LIVE_DB)) {
  fs.copyFileSync(LIVE_DB, DB_PATH);
} else {
  console.error("Live DB not found to copy schema from!");
  process.exit(1);
}

const db = new DatabaseSync(DB_PATH);

console.log("Connected to testing database at:", DB_PATH);

db.exec('BEGIN TRANSACTION');

try {
  console.log("Generating 1,000 students...");
  const insertStudent = db.prepare(`
    INSERT INTO students (
      student_id, full_name, father_name, mobile, course_id, batch_id, 
      joining_date, address, aadhaar, photo, status, branch_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const courses = db.prepare('SELECT id FROM courses').all();
  const batches = db.prepare('SELECT id FROM batches').all();
  
  if (courses.length === 0 || batches.length === 0) {
    throw new Error("Must have at least one course and batch in the DB");
  }

  const generatedStudentIds = [];

  for (let i = 1; i <= 1000; i++) {
    const studentIdStr = `STU-TEST-${i.toString().padStart(4, '0')}`;
    const courseId = courses[i % courses.length].id;
    const batchId = batches[i % batches.length].id;
    const branchId = i % 2 === 0 ? '001' : '002'; // Alternate branches

    const result = insertStudent.run(
      studentIdStr,
      `Test Student ${i}`,
      `Father ${i}`,
      `99999${i.toString().padStart(5, '0')}`,
      courseId,
      batchId,
      '2026-06-01',
      `Address ${i}`,
      `12345678${i.toString().padStart(4, '0')}`,
      null, // photo
      'active',
      branchId
    );
    
    generatedStudentIds.push(result.lastInsertRowid);
  }

  console.log("Generating 10,000 fee transactions...");
  const insertFee = db.prepare(`
    INSERT INTO fee_transactions (
      branch_id, student_id, student_name, amount, payment_mode,
      receipt_no, payment_date, sync_status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (let i = 1; i <= 10000; i++) {
    const dbStudentId = generatedStudentIds[i % generatedStudentIds.length];
    const branchId = i % 2 === 0 ? '001' : '002';
    
    insertFee.run(
      branchId,
      dbStudentId,
      `Test Student ${dbStudentId}`,
      5000,
      'cash',
      `RCPT-TEST-${i}`,
      '2026-06-06',
      'pending',
      new Date().toISOString(),
      new Date().toISOString()
    );
  }

  console.log("Generating 10,000 attendance records...");
  const insertAttendance = db.prepare(`
    INSERT INTO attendance (
      student_id, attendance_date, status, remarks, batch_id, branch_id
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (let i = 1; i <= 10000; i++) {
    const dbStudentId = generatedStudentIds[i % generatedStudentIds.length];
    const batchId = batches[i % batches.length].id;
    const branchId = i % 2 === 0 ? '001' : '002';
    
    // Simulate past 10 days
    const date = new Date();
    date.setDate(date.getDate() - (i % 10));
    const dateStr = date.toISOString().split('T')[0];

    // Ignore unique constraint failures safely
    try {
      insertAttendance.run(
        dbStudentId,
        dateStr,
        i % 10 === 0 ? 'Absent' : 'Present', // 10% absence rate
        'Load test attendance',
        batchId,
        branchId
      );
    } catch (e) {
      // Ignore UNIQUE constraint failed errors
    }
  }

  db.exec('COMMIT');
  console.log("SUCCESS! All mock data inserted into testing.db");
  
  // Now measure performance on dashboard stats!
  console.log("\\n--- PERFORMANCE TEST ---");
  
  const startTime = performance.now();
  
  const stats = db.prepare(`
    SELECT 
      (SELECT COUNT(*) FROM students WHERE status = 'active' AND branch_id IN ('001', '002')) as active_students,
      (SELECT SUM(amount) FROM fee_transactions WHERE date(payment_date) = date('now', 'localtime') AND branch_id IN ('001', '002')) as today_fee_collection
  `).get();
  
  const endTime = performance.now();
  console.log(`Dashboard Stats Query Time: ${(endTime - startTime).toFixed(2)}ms`);
  
  if (endTime - startTime > 100) {
    console.log("WARNING: Query took longer than 100ms. Consider adding indices on 'branch_id' and 'transaction_date'.");
  }

} catch (e) {
  db.exec('ROLLBACK');
  console.error("Error generating mock data:", e);
} finally {
  db.close();
}
