const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '..', 'test.db');
if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL');

// Basic schema creation for test data
db.exec(`
  CREATE TABLE IF NOT EXISTS courses (id INTEGER PRIMARY KEY, name TEXT, fee_amount REAL);
  CREATE TABLE IF NOT EXISTS batches (id INTEGER PRIMARY KEY, name TEXT, course_id INTEGER);
  CREATE TABLE IF NOT EXISTS students (id INTEGER PRIMARY KEY, student_id TEXT, full_name TEXT, branch_id TEXT, course_id INTEGER, batch_id INTEGER, joining_date TEXT, status TEXT);
  CREATE TABLE IF NOT EXISTS fee_records (id INTEGER PRIMARY KEY, student_id INTEGER, amount REAL, paid_amount REAL, due_date TEXT, status TEXT);
  CREATE TABLE IF NOT EXISTS attendance (id INTEGER PRIMARY KEY, student_id INTEGER, branch_id TEXT, batch_id INTEGER, attendance_date TEXT, status TEXT);
  CREATE TABLE IF NOT EXISTS fee_transactions (id INTEGER PRIMARY KEY, branch_id TEXT, student_id INTEGER, amount REAL, payment_date TEXT);
  CREATE TABLE IF NOT EXISTS branches (id INTEGER PRIMARY KEY, branch_code TEXT, branch_name TEXT);
  
  CREATE INDEX idx_students_branch ON students(branch_id);
  CREATE INDEX idx_fee_records_student ON fee_records(student_id);
  CREATE INDEX idx_attendance_date ON attendance(attendance_date);
  CREATE INDEX idx_fee_transactions_branch ON fee_transactions(branch_id);
`);

// Insert master data
db.prepare("INSERT INTO branches (branch_code, branch_name) VALUES ('001', 'Main Branch')").run();
db.prepare("INSERT INTO branches (branch_code, branch_name) VALUES ('002', 'Sub Branch')").run();
db.prepare("INSERT INTO courses (id, name, fee_amount) VALUES (1, 'NDA', 25000)").run();
db.prepare("INSERT INTO batches (id, name, course_id) VALUES (1, 'NDA Batch 1', 1)").run();

console.log('Generating 1,000 students...');
const insertStudent = db.prepare(`
  INSERT INTO students (student_id, full_name, branch_id, course_id, batch_id, joining_date, status) 
  VALUES (?, ?, ?, ?, ?, ?, 'active')
`);

for (let i = 1; i <= 1000; i++) {
  const branch = i % 2 === 0 ? '001' : '002';
  insertStudent.run(`PFDA-TEST-${i}`, `Student ${i}`, branch, 1, 1, '2026-05-01');
}

console.log('Generating 10,000 fee records & transactions...');
const insertFeeRecord = db.prepare(`
  INSERT INTO fee_records (student_id, amount, paid_amount, due_date, status) VALUES (?, 25000, ?, '2026-06-01', ?)
`);
const insertTransaction = db.prepare(`
  INSERT INTO fee_transactions (branch_id, student_id, amount, payment_date) VALUES (?, ?, ?, '2026-05-15')
`);

for (let i = 1; i <= 10000; i++) {
  const studentId = (i % 1000) + 1;
  const branch = studentId % 2 === 0 ? '001' : '002';
  const status = i % 3 === 0 ? 'paid' : (i % 2 === 0 ? 'partial' : 'pending');
  const paid = status === 'paid' ? 25000 : (status === 'partial' ? 10000 : 0);
  
  insertFeeRecord.run(studentId, paid, status);
  if (paid > 0) {
    insertTransaction.run(branch, studentId, paid);
  }
}

console.log('Generating 10,000 attendance records...');
const insertAttendance = db.prepare(`
  INSERT INTO attendance (student_id, branch_id, batch_id, attendance_date, status) VALUES (?, ?, 1, '2026-06-01', ?)
`);

for (let i = 1; i <= 10000; i++) {
  const studentId = (i % 1000) + 1;
  const branch = studentId % 2 === 0 ? '001' : '002';
  const status = i % 5 === 0 ? 'Absent' : 'Present';
  insertAttendance.run(studentId, branch, status);
}

console.log('Running Performance Benchmarks...');
console.time('Analytics Endpoint Query Time (All Branches)');
const res = db.prepare(`
  SELECT branch_id, COALESCE(SUM(amount), 0) as value
  FROM fee_transactions
  GROUP BY branch_id
`).all();
console.timeEnd('Analytics Endpoint Query Time (All Branches)');

console.time('Attendance Aggregation (10k rows)');
db.prepare(`
  SELECT student_id, COUNT(*) as total, SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present
  FROM attendance
  GROUP BY student_id
`).all();
console.timeEnd('Attendance Aggregation (10k rows)');

db.close();
console.log('Done!');
