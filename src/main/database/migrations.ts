import { getDatabase } from './connection';
import crypto from 'node:crypto';

export function runMigrations(): void {
  const db = getDatabase();
  console.log('[Migrations] Running database migrations...');

  // Pre-migration: Upgrade users table CHECK constraint if needed
  // SQLite cannot ALTER CHECK constraints, so we must recreate the table
  try {
    const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'").get() as any;
    if (tableInfo && tableInfo.sql && !tableInfo.sql.includes('owner')) {
      console.log('[Migrations] Upgrading users table for multi-branch roles...');
      db.exec(`
        CREATE TABLE IF NOT EXISTS users_backup AS SELECT * FROM users;
        DROP TABLE IF EXISTS users;
      `);
    }
  } catch (err) {
    console.log('[Migrations] Users table pre-migration skipped:', (err as Error).message);
  }

  // Pre-migration: Add new columns to students table if they don't exist
  try {
    const studentsTableInfo = db.prepare("PRAGMA table_info(students)").all() as any[];
    if (studentsTableInfo && studentsTableInfo.length > 0) {
      const hasGender = studentsTableInfo.some(col => col.name === 'gender');
      const hasBranchId = studentsTableInfo.some(col => col.name === 'branch_id');
      
      if (!hasGender) {
        console.log('[Migrations] Adding gender column to students table...');
        db.exec("ALTER TABLE students ADD COLUMN gender TEXT NOT NULL DEFAULT 'other'");
      }
      if (!hasBranchId) {
        console.log('[Migrations] Adding branch_id column to students table...');
        db.exec("ALTER TABLE students ADD COLUMN branch_id TEXT");
      }
      
      const hasAlternateRelation = studentsTableInfo.some(col => col.name === 'alternate_mobile_relation');
      const hasAttempts = studentsTableInfo.some(col => col.name === 'attempts');

      if (!hasAlternateRelation) {
        console.log('[Migrations] Adding alternate_mobile_relation column to students table...');
        db.exec("ALTER TABLE students ADD COLUMN alternate_mobile_relation TEXT NOT NULL DEFAULT ''");
      }
      if (!hasAttempts) {
        console.log('[Migrations] Adding attempts column to students table...');
        db.exec("ALTER TABLE students ADD COLUMN attempts INTEGER NOT NULL DEFAULT 1");
      }
    }
  } catch (err) {
    console.log('[Migrations] Students table column addition skipped:', (err as Error).message);
  }

  // Pre-migration: Add branch_id to teachers table if it doesn't exist
  try {
    const teachersTableInfo = db.prepare("PRAGMA table_info(teachers)").all() as any[];
    if (teachersTableInfo && teachersTableInfo.length > 0) {
      const hasBranchId = teachersTableInfo.some(col => col.name === 'branch_id');
      if (!hasBranchId) {
        console.log('[Migrations] Adding branch_id column to teachers table...');
        db.exec("ALTER TABLE teachers ADD COLUMN branch_id TEXT");
      }
    }
  } catch (err) {
    console.log('[Migrations] Teachers table column addition skipped:', (err as Error).message);
  }

  // Pre-migration: Upgrade enquiries table for new CRM schema
  try {
    const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='enquiries'").get() as any;
    if (tableInfo && tableInfo.sql && !tableInfo.sql.includes('branch_id')) {
      console.log('[Migrations] Upgrading enquiries table for new CRM schema...');
      db.exec(`
        CREATE TABLE IF NOT EXISTS enquiries_backup AS SELECT * FROM enquiries;
        DROP TABLE IF EXISTS follow_ups;
        DROP TABLE IF EXISTS enquiries;
      `);
    }
  } catch (err) {
    console.log('[Migrations] Enquiries table pre-migration skipped:', (err as Error).message);
  }

  db.exec(`
    -- Academy Settings
    CREATE TABLE IF NOT EXISTS academy_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      academy_name TEXT NOT NULL DEFAULT 'PFDA Academy',
      logo TEXT,
      address TEXT NOT NULL DEFAULT '',
      mobile TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      website TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Courses
    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      fee_amount REAL NOT NULL DEFAULT 0,
      fee_type TEXT NOT NULL DEFAULT 'monthly' CHECK(fee_type IN ('one_time', 'monthly', 'quarterly', 'custom')),
      duration_months INTEGER NOT NULL DEFAULT 12,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Batches
    CREATE TABLE IF NOT EXISTS batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      course_id INTEGER NOT NULL,
      timing TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    -- Students
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      father_name TEXT NOT NULL DEFAULT '',
      mother_name TEXT NOT NULL DEFAULT '',
      mobile TEXT NOT NULL DEFAULT '',
      alternate_mobile TEXT NOT NULL DEFAULT '',
      alternate_mobile_relation TEXT NOT NULL DEFAULT '',
      attempts INTEGER NOT NULL DEFAULT 1,
      email TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      dob TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT 'other',
      branch_id TEXT,
      course_id INTEGER,
      batch_id INTEGER,
      joining_date TEXT NOT NULL DEFAULT (date('now')),
      photo TEXT,
      aadhaar TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'alumni')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
      FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE SET NULL
    );

    -- Fee Records
    CREATE TABLE IF NOT EXISTS fee_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      payment_mode TEXT CHECK(payment_mode IN ('cash', 'upi', 'bank_transfer')),
      payment_date TEXT,
      due_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('paid', 'partial', 'pending', 'overdue')),
      remarks TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    -- Receipts
    CREATE TABLE IF NOT EXISTS receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT NOT NULL UNIQUE,
      fee_record_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_mode TEXT CHECK(payment_mode IN ('cash', 'upi', 'bank_transfer')),
      payment_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (fee_record_id) REFERENCES fee_records(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    -- Teachers
    CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      mobile TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      qualification TEXT NOT NULL DEFAULT '',
      joining_date TEXT NOT NULL DEFAULT (date('now')),
      salary REAL NOT NULL DEFAULT 0,
      address TEXT NOT NULL DEFAULT '',
      photo TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
      branch_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Student Attendance (New Schema)
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      branch_id TEXT NOT NULL,
      batch_id INTEGER NOT NULL,
      attendance_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Present', 'Absent', 'Leave', 'Late')),
      remarks TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      UNIQUE(student_id, attendance_date)
    );

    -- Teacher Attendance
    CREATE TABLE IF NOT EXISTS teacher_attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('present', 'absent', 'leave', 'half_day')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
      UNIQUE(teacher_id, date)
    );

    -- Enquiries
    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enquiry_id TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      mobile TEXT NOT NULL,
      alternate_mobile TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      course_interest TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL CHECK(source IN ('Walk In', 'Facebook', 'Instagram', 'WhatsApp', 'Referral', 'Website', 'Other')),
      status TEXT NOT NULL CHECK(status IN ('New', 'Contacted', 'Follow Up', 'Demo Scheduled', 'Demo Attended', 'Interested', 'Not Interested', 'Admission Done')),
      assigned_counsellor TEXT NOT NULL DEFAULT '',
      follow_up_date TEXT,
      remarks TEXT NOT NULL DEFAULT '',
      branch_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Follow Ups
    CREATE TABLE IF NOT EXISTS follow_ups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enquiry_id INTEGER NOT NULL,
      date TEXT NOT NULL DEFAULT (date('now')),
      notes TEXT NOT NULL DEFAULT '',
      next_follow_up TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE
    );

    -- Create Indexes for Performance Optimization
    CREATE INDEX IF NOT EXISTS idx_students_branch_status ON students(branch_id, status);
    CREATE INDEX IF NOT EXISTS idx_students_joining_date ON students(joining_date);
    CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date, branch_id);
    CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status, branch_id);
    
    -- Notifications
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('fee_upcoming', 'fee_overdue', 'follow_up', 'new_admission', 'teacher_absent')),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      reference_id INTEGER,
      reference_type TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Users (updated: added branch_id, updated_at, expanded roles)
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin' CHECK(role IN ('owner', 'branch_admin', 'admin', 'teacher')),
      name TEXT NOT NULL,
      branch_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Branches
    CREATE TABLE IF NOT EXISTS branches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_code TEXT NOT NULL UNIQUE,
      branch_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Fee Transactions (synced to Supabase)
    CREATE TABLE IF NOT EXISTS fee_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch_id TEXT NOT NULL,
      student_id INTEGER NOT NULL,
      student_name TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_mode TEXT NOT NULL,
      receipt_no TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      sync_status TEXT NOT NULL DEFAULT 'pending' CHECK(sync_status IN ('pending', 'synced', 'failed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Create indexes for performance
    CREATE INDEX IF NOT EXISTS idx_fee_tx_date ON fee_transactions(payment_date, branch_id);
    CREATE INDEX IF NOT EXISTS idx_fee_tx_created ON fee_transactions(created_at);
    CREATE INDEX IF NOT EXISTS idx_students_course ON students(course_id);
    CREATE INDEX IF NOT EXISTS idx_students_batch ON students(batch_id);
    CREATE INDEX IF NOT EXISTS idx_students_status ON students(status);
    CREATE INDEX IF NOT EXISTS idx_students_mobile ON students(mobile);
    CREATE INDEX IF NOT EXISTS idx_students_branch ON students(branch_id);
    CREATE INDEX IF NOT EXISTS idx_fee_records_student ON fee_records(student_id);
    CREATE INDEX IF NOT EXISTS idx_fee_records_status ON fee_records(status);
    CREATE INDEX IF NOT EXISTS idx_fee_records_due_date ON fee_records(due_date);
    CREATE INDEX IF NOT EXISTS idx_receipts_student ON receipts(student_id);
    CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date);
    CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance(student_id);
    CREATE INDEX IF NOT EXISTS idx_attendance_branch ON attendance(branch_id);
    CREATE INDEX IF NOT EXISTS idx_teacher_attendance_date ON teacher_attendance(date);
    CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status);
    CREATE INDEX IF NOT EXISTS idx_enquiries_follow_up ON enquiries(follow_up_date);
    CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
    CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
    CREATE INDEX IF NOT EXISTS idx_fee_transactions_branch ON fee_transactions(branch_id);
    CREATE INDEX IF NOT EXISTS idx_fee_transactions_sync ON fee_transactions(sync_status);
    CREATE INDEX IF NOT EXISTS idx_fee_transactions_date ON fee_transactions(payment_date);
    CREATE INDEX IF NOT EXISTS idx_branches_code ON branches(branch_code);
    CREATE INDEX IF NOT EXISTS idx_users_branch ON users(branch_id);
  `);

  // Seed default academy settings if none exist
  const settingsCount = db.prepare('SELECT COUNT(*) as count FROM academy_settings').get() as any;
  if (settingsCount.count === 0) {
    db.prepare(`
      INSERT INTO academy_settings (academy_name, address, mobile, email, website)
      VALUES ('PFDA Academy', '', '', '', '')
    `).run();
  }

  // Seed default courses and batches if none exist
  const coursesCount = db.prepare('SELECT COUNT(*) as count FROM courses').get() as any;
  if (coursesCount.count === 0) {
    db.prepare("INSERT INTO courses (name, fee_amount) VALUES ('NDA', 25000)").run();
    db.prepare("INSERT INTO courses (name, fee_amount) VALUES ('CDS', 20000)").run();
    db.prepare("INSERT INTO courses (name, fee_amount) VALUES ('Foundation', 15000)").run();

    const ndaId = (db.prepare("SELECT id FROM courses WHERE name = 'NDA'").get() as any).id;
    const cdsId = (db.prepare("SELECT id FROM courses WHERE name = 'CDS'").get() as any).id;
    const foundationId = (db.prepare("SELECT id FROM courses WHERE name = 'Foundation'").get() as any).id;

    db.prepare("INSERT INTO batches (name, course_id, timing) VALUES ('NDA Batch 1', ?, 'Morning')").run(ndaId);
    db.prepare("INSERT INTO batches (name, course_id, timing) VALUES ('CDS Batch 1', ?, 'Evening')").run(cdsId);
    db.prepare("INSERT INTO batches (name, course_id, timing) VALUES ('Foundation Batch 1', ?, 'Morning')").run(foundationId);
  }

  // Seed default branches if none exist
  const branchCount = db.prepare('SELECT COUNT(*) as count FROM branches').get() as any;
  if (branchCount.count === 0) {
    db.prepare("INSERT INTO branches (branch_code, branch_name) VALUES ('001', 'Main Branch')").run();
    db.prepare("INSERT INTO branches (branch_code, branch_name) VALUES ('002', 'Sub Branch')").run();
  }

  // Seed default users with roles if none exist
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
  if (userCount.count === 0) {
    // Hash passwords using SHA-256 (same as existing hashPassword in users.ts)
    const hash = (pw: string) => crypto.createHash('sha256').update(pw).digest('hex');

    db.prepare(
      "INSERT INTO users (username, password_hash, role, name, branch_id) VALUES ('owner', ?, 'owner', 'Owner', NULL)"
    ).run(hash('PFDA@Admin2026'));
    db.prepare(
      "INSERT INTO users (username, password_hash, role, name, branch_id) VALUES ('branch001', ?, 'branch_admin', 'Branch 001 Admin', '001')"
    ).run(hash('Branch001@2026'));
    db.prepare(
      "INSERT INTO users (username, password_hash, role, name, branch_id) VALUES ('branch002', ?, 'branch_admin', 'Branch 002 Admin', '002')"
    ).run(hash('Branch002@2026'));
  }

  // Restore old users from backup if upgrade happened
  try {
    const backupExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users_backup'").get() as any;
    if (backupExists) {
      // Restore old users (map old roles to 'admin' since they don't have branch_id)
      const oldUsers = db.prepare('SELECT * FROM users_backup').all() as any[];
      for (const u of oldUsers) {
        const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(u.username);
        if (!exists) {
          db.prepare(
            "INSERT INTO users (username, password_hash, role, name, branch_id) VALUES (?, ?, 'admin', ?, NULL)"
          ).run(u.username, u.password_hash, u.name);
        }
      }
      db.exec('DROP TABLE IF EXISTS users_backup');
      console.log('[Migrations] Restored old users from backup');
    }
  } catch (err) {
    console.log('[Migrations] User backup restore skipped:', (err as Error).message);
  }

  console.log('[Migrations] All migrations completed successfully');
}
