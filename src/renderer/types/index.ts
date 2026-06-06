// ============================================================
// PFDA Academy Management System — Type Definitions
// ============================================================

// ---- Academy Settings ----
export interface AcademySettings {
  id: number;
  academy_name: string;
  logo: string | null; // base64 encoded
  address: string;
  mobile: string;
  email: string;
  website: string;
  updated_at: string;
}

// ---- Courses & Batches ----
export type FeeType = 'one_time' | 'monthly' | 'quarterly' | 'custom';

export interface Course {
  id: number;
  name: string;
  description: string;
  fee_amount: number;
  fee_type: FeeType;
  duration_months: number;
  status: 'active' | 'inactive';
  created_at: string;
}

export interface Batch {
  id: number;
  name: string;
  course_id: number;
  course_name?: string;
  timing: string;
  status: 'active' | 'inactive';
  created_at: string;
}

// ---- Students ----
export type StudentStatus = 'active' | 'inactive' | 'alumni';

export interface Student {
  id: number;
  student_id: string;
  full_name: string;
  father_name: string;
  mother_name: string;
  mobile: string;
  alternate_mobile: string;
  email: string;
  address: string;
  dob: string;
  course_id: number;
  course_name?: string;
  batch_id: number;
  batch_name?: string;
  joining_date: string;
  photo: string | null; // base64 encoded
  aadhaar: string;
  notes: string;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}

export interface StudentFormData {
  full_name: string;
  father_name: string;
  mother_name: string;
  mobile: string;
  alternate_mobile: string;
  email: string;
  address: string;
  dob: string;
  course_id: number;
  batch_id: number;
  joining_date: string;
  photo: string | null;
  aadhaar: string;
  notes: string;
}

// ---- Fee Management ----
export type PaymentMode = 'cash' | 'upi' | 'bank_transfer';
export type FeeStatus = 'paid' | 'partial' | 'pending' | 'overdue';

export interface FeeRecord {
  id: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  course_name?: string;
  amount: number;
  paid_amount: number;
  payment_mode: PaymentMode | null;
  payment_date: string | null;
  due_date: string;
  status: FeeStatus;
  remarks: string;
  created_at: string;
}

export interface FeeCollectionData {
  student_id: number;
  amount: number;
  payment_mode: PaymentMode;
  payment_date: string;
  due_date: string;
  remarks: string;
}

export interface Receipt {
  id: number;
  receipt_number: string;
  fee_record_id: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  course_name?: string;
  amount: number;
  payment_mode?: PaymentMode;
  payment_date: string;
  created_at: string;
}

// ---- Teachers ----
export interface Teacher {
  id: number;
  teacher_id: string;
  name: string;
  mobile: string;
  subject: string;
  qualification: string;
  joining_date: string;
  salary: number;
  address: string;
  photo: string | null;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface TeacherFormData {
  name: string;
  mobile: string;
  subject: string;
  qualification: string;
  joining_date: string;
  salary: number;
  address: string;
  photo: string | null;
}

// ---- Attendance ----
export type AttendanceStatus = 'present' | 'absent' | 'leave' | 'half_day';

export interface StudentAttendance {
  id: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  date: string;
  status: AttendanceStatus;
  created_at: string;
}

export interface TeacherAttendance {
  id: number;
  teacher_id: number;
  teacher_name?: string;
  teacher_code?: string;
  date: string;
  status: AttendanceStatus;
  created_at: string;
}

export interface AttendanceMarkData {
  entity_id: number;
  date: string;
  status: AttendanceStatus;
}

// ---- Enquiries ----
export type EnquirySource = 'instagram' | 'facebook' | 'website' | 'whatsapp' | 'referral' | 'walk_in' | 'other';
export type EnquiryStatus = 'new' | 'contacted' | 'follow_up' | 'demo_scheduled' | 'interested' | 'converted' | 'rejected';

export interface Enquiry {
  id: number;
  enquiry_id: string;
  name: string;
  mobile: string;
  course_interested: string;
  source: EnquirySource;
  status: EnquiryStatus;
  follow_up_date: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface EnquiryFormData {
  name: string;
  mobile: string;
  course_interested: string;
  source: EnquirySource;
  status: EnquiryStatus;
  follow_up_date: string | null;
  notes: string;
}

export interface FollowUp {
  id: number;
  enquiry_id: number;
  date: string;
  notes: string;
  next_follow_up: string | null;
  created_at: string;
}

// ---- Notifications ----
export type NotificationType = 'fee_upcoming' | 'fee_overdue' | 'follow_up' | 'new_admission' | 'teacher_absent';

export interface Notification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  reference_id: number | null;
  reference_type: string | null;
  is_read: number;
  created_at: string;
}

// ---- Users ----
export type UserRole = 'admin' | 'teacher';

export interface User {
  id: number;
  username: string;
  password_hash: string;
  role: UserRole;
  name: string;
  created_at: string;
}

// ---- Dashboard ----
export interface DashboardStats {
  total_students: number;
  active_students: number;
  new_admissions_month: number;
  today_fee_collection: number;
  monthly_revenue: number;
  pending_fees: number;
  overdue_fees: number;
  today_follow_ups: number;
  new_enquiries: number;
  teachers_present_today: number;
  students_present_today: number;
}

// ---- Reports ----
export type ReportType = 
  | 'student' 
  | 'fee_collection' 
  | 'pending_fee' 
  | 'defaulter' 
  | 'teacher_attendance' 
  | 'student_attendance' 
  | 'enquiry' 
  | 'revenue';

export interface ReportFilter {
  type: ReportType;
  start_date?: string;
  end_date?: string;
  course_id?: number;
  batch_id?: number;
}

// ---- Global Search ----
export interface SearchResult {
  type: 'student' | 'teacher' | 'enquiry';
  id: number;
  title: string;
  subtitle: string;
  code: string;
}

// ---- IPC API Types ----
export interface ElectronAPI {
  // Dashboard
  dashboard: {
    getStats: () => Promise<DashboardStats>;
    getRecentActivity: () => Promise<any[]>;
  };

  // Students
  students: {
    getAll: (filters?: { course_id?: number; batch_id?: number; status?: string; search?: string }) => Promise<Student[]>;
    getById: (id: number) => Promise<Student | null>;
    create: (data: StudentFormData) => Promise<Student>;
    update: (id: number, data: Partial<StudentFormData>) => Promise<Student>;
    delete: (id: number) => Promise<void>;
    getNextId: () => Promise<string>;
  };

  // Courses
  courses: {
    getAll: () => Promise<Course[]>;
    create: (data: Partial<Course>) => Promise<Course>;
    update: (id: number, data: Partial<Course>) => Promise<Course>;
    delete: (id: number) => Promise<void>;
  };

  // Batches
  batches: {
    getAll: (courseId?: number) => Promise<Batch[]>;
    create: (data: Partial<Batch>) => Promise<Batch>;
    update: (id: number, data: Partial<Batch>) => Promise<Batch>;
    delete: (id: number) => Promise<void>;
  };

  // Fees
  fees: {
    getAll: (filters?: { student_id?: number; status?: string }) => Promise<FeeRecord[]>;
    collect: (data: FeeCollectionData) => Promise<Receipt>;
    getReceipt: (id: number) => Promise<Receipt | null>;
    getDefaulters: () => Promise<FeeRecord[]>;
    getDueSoon: (days: number) => Promise<FeeRecord[]>;
    createFeeRecord: (data: Partial<FeeRecord>) => Promise<FeeRecord>;
  };

  // Teachers
  teachers: {
    getAll: (search?: string) => Promise<Teacher[]>;
    getById: (id: number) => Promise<Teacher | null>;
    create: (data: TeacherFormData) => Promise<Teacher>;
    update: (id: number, data: Partial<TeacherFormData>) => Promise<Teacher>;
    delete: (id: number) => Promise<void>;
  };

  // Attendance
  attendance: {
    markStudent: (data: AttendanceMarkData[]) => Promise<void>;
    markTeacher: (data: AttendanceMarkData[]) => Promise<void>;
    getStudentAttendance: (filters: { student_id?: number; batch_id?: number; date?: string; month?: string }) => Promise<StudentAttendance[]>;
    getTeacherAttendance: (filters: { teacher_id?: number; date?: string; month?: string }) => Promise<TeacherAttendance[]>;
    getStudentMonthlyReport: (studentId: number, month: string) => Promise<any>;
    getTeacherMonthlyReport: (teacherId: number, month: string) => Promise<any>;
  };

  // Enquiries
  enquiries: {
    getAll: (filters?: { status?: string; source?: string; search?: string }) => Promise<Enquiry[]>;
    getById: (id: number) => Promise<Enquiry | null>;
    create: (data: EnquiryFormData) => Promise<Enquiry>;
    update: (id: number, data: Partial<EnquiryFormData>) => Promise<Enquiry>;
    delete: (id: number) => Promise<void>;
    addFollowUp: (enquiryId: number, data: { notes: string; next_follow_up: string | null }) => Promise<FollowUp>;
    getFollowUps: (enquiryId: number) => Promise<FollowUp[]>;
    getTodayFollowUps: () => Promise<Enquiry[]>;
    getAnalytics: () => Promise<any>;
  };

  // Notifications
  notifications: {
    getAll: () => Promise<Notification[]>;
    getUnreadCount: () => Promise<number>;
    markAsRead: (id: number) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    clear: () => Promise<void>;
  };

  // Reports
  reports: {
    generate: (filter: ReportFilter) => Promise<any[]>;
  };

  // Settings
  settings: {
    get: () => Promise<AcademySettings | null>;
    update: (data: Partial<AcademySettings>) => Promise<AcademySettings>;
  };

  // Backup
  backup: {
    create: () => Promise<string>;
    restore: (filePath: string) => Promise<void>;
    selectBackupFile: () => Promise<string | null>;
    selectSaveLocation: () => Promise<string | null>;
    exportTo: (filePath: string) => Promise<void>;
  };

  // Users
  users: {
    getAll: () => Promise<User[]>;
    create: (data: { username: string; password: string; role: UserRole; name: string }) => Promise<User>;
    update: (id: number, data: Partial<User>) => Promise<User>;
    delete: (id: number) => Promise<void>;
    login: (username: string, password: string) => Promise<User | null>;
  };

  // Search
  search: {
    global: (query: string) => Promise<SearchResult[]>;
  };
}

declare global {
  interface Window {
    api: ElectronAPI;
  }
}
