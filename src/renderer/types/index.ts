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
  alternate_mobile_relation: string;
  attempts: number | 'TILL';
  email: string;
  address: string;
  dob: string;
  gender: 'male' | 'female' | 'other';
  branch_id: string | null;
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
  total_attendance?: number;
  present_attendance?: number;
}

export interface StudentFormData {
  full_name: string;
  father_name: string;
  mother_name: string;
  mobile: string;
  alternate_mobile: string;
  alternate_mobile_relation: string;
  attempts: number | 'TILL';
  email: string;
  address: string;
  dob: string;
  gender: 'male' | 'female' | 'other';
  branch_id: string | null;
  course_id: number;
  batch_id: number;
  joining_date: string;
  photo: string | null;
  aadhaar: string;
  notes: string;
}

export interface StudentProfileData extends Student {
  fees: FeeRecord[];
  transactions: FeeTransaction[];
  attendanceSummary: {
    total: number;
    present: number;
    absent: number;
    leave: number;
    late: number;
    percentage: number;
  };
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
  branch_id?: string;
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
  branch_id?: string;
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
  branch_id?: string;
}

// ---- Attendance ----
export type AttendanceStatus = 'Present' | 'Absent' | 'Leave' | 'Late';

export interface AttendanceRecord {
  id: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  branch_id: string;
  batch_id: number;
  attendance_date: string;
  status: AttendanceStatus;
  remarks: string;
  created_at?: string;
}

export interface AttendanceStats {
  today: { present: number; absent: number; leave: number; late: number; total: number };
  weeklyTrend: { date: string; present: number; absent: number; leave: number; late: number; total: number }[];
}

export interface AttendanceReport {
  attendance_date: string;
  status: AttendanceStatus;
  full_name: string;
  student_code: string;
  batch_name: string;
  branch_id: string;
}

// ---- Enquiries ----
export type EnquirySource = 'Walk In' | 'Facebook' | 'Instagram' | 'WhatsApp' | 'Referral' | 'Website' | 'Other';
export type EnquiryStatus = 'New' | 'Contacted' | 'Follow Up' | 'Demo Scheduled' | 'Demo Attended' | 'Interested' | 'Not Interested' | 'Admission Done';

export interface Enquiry {
  id: number;
  enquiry_id: string;
  full_name: string;
  mobile: string;
  alternate_mobile: string;
  city: string;
  course_interest: string;
  source: EnquirySource;
  status: EnquiryStatus;
  assigned_counsellor: string;
  follow_up_date: string | null;
  remarks: string;
  branch_id: string;
  created_at: string;
  updated_at: string;
}

export interface EnquiryFormData {
  full_name: string;
  mobile: string;
  alternate_mobile: string;
  city: string;
  course_interest: string;
  source: EnquirySource;
  status: EnquiryStatus;
  assigned_counsellor: string;
  follow_up_date: string | null;
  remarks: string;
  branch_id: string;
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
export type UserRole = 'owner' | 'branch_admin' | 'admin' | 'teacher';

export interface User {
  id: number;
  username: string;
  password_hash: string;
  role: UserRole;
  name: string;
  branch_id: string | null;
  created_at: string;
  updated_at: string;
}

// ---- Branches ----
export interface Branch {
  id: number;
  branch_code: string;
  branch_name: string;
  created_at: string;
}

// ---- Fee Transactions (Synced) ----
export type SyncStatus = 'pending' | 'synced' | 'failed';

export interface FeeTransaction {
  id: number;
  branch_id: string;
  student_id: number;
  student_name: string;
  amount: number;
  payment_mode: string;
  receipt_no: string;
  payment_date: string;
  sync_status: SyncStatus;
  created_at: string;
  updated_at: string;
}

export interface SyncStats {
  pending: number;
  synced: number;
  failed: number;
  lastSyncAt: string | null;
}

export interface BranchRevenue {
  branch_id: string;
  total_revenue: number;
  today_collection: number;
  monthly_collection: number;
  total_transactions: number;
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
    getStats: (branchIds: string[]) => Promise<DashboardStats>;
    getRecentActivity: (branchIds: string[]) => Promise<any[]>;
  };

  // Students
  students: {
    getAll: (filters?: { course_id?: number; batch_id?: number; status?: string; search?: string; branchIds?: string[] }) => Promise<Student[]>;
    getById: (id: number) => Promise<Student | null>;
    getProfile: (id: number) => Promise<StudentProfileData | null>;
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
    getAll: (filters?: { student_id?: number; status?: string; branchIds?: string[] }) => Promise<FeeRecord[]>;
    collect: (data: FeeCollectionData & { branch_id?: string; student_name?: string }) => Promise<Receipt>;
    getReceipt: (id: number) => Promise<Receipt | null>;
    getLatestReceiptForFee: (feeRecordId: number) => Promise<{ id: number } | undefined>;
    getReceiptByNo: (receiptNo: string) => Promise<{ id: number } | undefined>;
    getDefaulters: (filters?: { branchIds?: string[] }) => Promise<FeeRecord[]>;
    getDueSoon: (days: number) => Promise<FeeRecord[]>;
    createFeeRecord: (data: Partial<FeeRecord>) => Promise<FeeRecord>;
    getHistory: (branchIds: string[]) => Promise<FeeTransaction[]>;
  };

  // Teachers
  teachers: {
    getAll: (filters?: { search?: string; branchIds?: string[] }) => Promise<Teacher[]>;
    getById: (id: number) => Promise<Teacher | null>;
    create: (data: TeacherFormData) => Promise<Teacher>;
    update: (id: number, data: Partial<TeacherFormData>) => Promise<Teacher>;
    delete: (id: number) => Promise<void>;
  };

  // Attendance
  attendance: {
    getDaily: (filters: { date: string; batch_id?: number; branchIds?: string[] }) => Promise<AttendanceRecord[]>;
    markBulk: (records: Partial<AttendanceRecord>[]) => Promise<{ success: boolean; count: number }>;
    getStats: (filters: { date: string; branchIds?: string[] }) => Promise<AttendanceStats>;
    getStudentHistory: (studentId: number) => Promise<AttendanceRecord[]>;
    getReports: (filters: { startDate: string; endDate: string; batch_id?: number; branchIds?: string[] }) => Promise<AttendanceReport[]>;
    getTeacherAttendance: (filters: { date: string; branchIds?: string[] }) => Promise<any[]>;
    markTeacher: (record: any) => Promise<boolean>;
  };

  // Enquiries
  enquiries: {
    getAll: (filters?: { status?: string; source?: string; search?: string; branchIds?: string[] }) => Promise<Enquiry[]>;
    getById: (id: number) => Promise<Enquiry | null>;
    create: (data: EnquiryFormData) => Promise<Enquiry>;
    update: (id: number, data: Partial<EnquiryFormData>) => Promise<Enquiry>;
    updateStatus: (id: number, status: EnquiryStatus) => Promise<boolean>;
    delete: (id: number) => Promise<boolean>;
    addFollowUp: (enquiryId: number, data: { notes: string; next_follow_up: string | null }) => Promise<FollowUp>;
    getFollowUps: (enquiryId: number) => Promise<FollowUp[]>;
    getFollowUpsDashboard: (branchIds?: string[]) => Promise<{ today: Enquiry[]; overdue: Enquiry[]; upcoming: Enquiry[] }>;
    convertToStudent: (id: number) => Promise<any>;
    getAnalytics: (branchIds?: string[]) => Promise<any>;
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

  // Sync (Hybrid Fee Synchronization)
  sync: {
    saveFeeTransaction: (data: any) => Promise<FeeTransaction>;
    updateSyncStatus: (id: number, status: string) => Promise<void>;
    getPendingTransactions: () => Promise<FeeTransaction[]>;
    getSyncStats: () => Promise<{ pending: number; synced: number; failed: number }>;
    resetFailedToRetry: () => Promise<void>;
    getFeeTransactionsByBranch: (branchIds: string[]) => Promise<FeeTransaction[]>;
    getBranchRevenue: (branchIds: string[]) => Promise<BranchRevenue[]>;
    getBranches: () => Promise<Branch[]>;
    insertRealtimeTransaction: (data: any) => Promise<FeeTransaction>;
  };

  // Analytics
  analytics: {
    getFullDashboard: (filters: { startDate: string; endDate: string; branchIds: string[] }) => Promise<any>;
  };
}

declare global {
  interface Window {
    api: ElectronAPI;
  }
}
