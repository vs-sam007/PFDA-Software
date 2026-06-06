import { getDatabase } from './connection';

export function runMigrations(): void {
  const db = getDatabase();
  console.log('[Migrations] Running database migrations...');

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
      email TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      dob TEXT NOT NULL DEFAULT '',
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
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Student Attendance
    CREATE TABLE IF NOT EXISTS student_attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('present', 'absent', 'leave', 'half_day')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      UNIQUE(student_id, date)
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
      name TEXT NOT NULL,
      mobile TEXT NOT NULL DEFAULT '',
      course_interested TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'walk_in' CHECK(source IN ('instagram', 'facebook', 'website', 'whatsapp', 'referral', 'walk_in', 'other')),
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'contacted', 'follow_up', 'demo_scheduled', 'interested', 'converted', 'rejected')),
      follow_up_date TEXT,
      notes TEXT NOT NULL DEFAULT '',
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

    -- Users
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin' CHECK(role IN ('admin', 'teacher')),
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Create indexes for performance
    CREATE INDEX IF NOT EXISTS idx_students_course ON students(course_id);
    CREATE INDEX IF NOT EXISTS idx_students_batch ON students(batch_id);
    CREATE INDEX IF NOT EXISTS idx_students_status ON students(status);
    CREATE INDEX IF NOT EXISTS idx_students_mobile ON students(mobile);
    CREATE INDEX IF NOT EXISTS idx_fee_records_student ON fee_records(student_id);
    CREATE INDEX IF NOT EXISTS idx_fee_records_status ON fee_records(status);
    CREATE INDEX IF NOT EXISTS idx_fee_records_due_date ON fee_records(due_date);
    CREATE INDEX IF NOT EXISTS idx_receipts_student ON receipts(student_id);
    CREATE INDEX IF NOT EXISTS idx_student_attendance_date ON student_attendance(date);
    CREATE INDEX IF NOT EXISTS idx_teacher_attendance_date ON teacher_attendance(date);
    CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status);
    CREATE INDEX IF NOT EXISTS idx_enquiries_follow_up ON enquiries(follow_up_date);
    CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
    CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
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

  console.log('[Migrations] All migrations completed successfully');
}
