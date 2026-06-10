import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  // Dashboard
  dashboard: {
    getStats: (branchIds: string[]) => ipcRenderer.invoke('dashboard:getStats', branchIds),
    getRecentActivity: (branchIds: string[]) => ipcRenderer.invoke('dashboard:getRecentActivity', branchIds),
  },

  // Students
  students: {
    getAll: (filters?: any) => ipcRenderer.invoke('students:getAll', filters),
    getById: (id: number) => ipcRenderer.invoke('students:getById', id),
    getProfile: (id: number) => ipcRenderer.invoke('students:getProfile', id),
    create: (data: any) => ipcRenderer.invoke('students:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('students:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('students:delete', id),
    getNextId: () => ipcRenderer.invoke('students:getNextId'),
  },

  // Courses
  courses: {
    getAll: () => ipcRenderer.invoke('courses:getAll'),
    create: (data: any) => ipcRenderer.invoke('courses:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('courses:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('courses:delete', id),
  },

  // Batches
  batches: {
    getAll: (courseId?: number) => ipcRenderer.invoke('batches:getAll', courseId),
    create: (data: any) => ipcRenderer.invoke('batches:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('batches:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('batches:delete', id),
  },

  // Fees
  fees: {
    getAll: (filters?: any) => ipcRenderer.invoke('fees:getAll', filters),
    collect: (data: any) => ipcRenderer.invoke('fees:collect', data),
    getReceipt: (id: number) => ipcRenderer.invoke('fees:getReceipt', id),
    getLatestReceiptForFee: (feeRecordId: number) => ipcRenderer.invoke('fees:getLatestReceiptForFee', feeRecordId),
    getReceiptByNo: (receiptNo: string) => ipcRenderer.invoke('fees:getReceiptByNo', receiptNo),
    getDefaulters: () => ipcRenderer.invoke('fees:getDefaulters'),
    getDueSoon: (days: number) => ipcRenderer.invoke('fees:getDueSoon', days),
    createFeeRecord: (data: any) => ipcRenderer.invoke('fees:createFeeRecord', data),
    getHistory: (branchIds: string[]) => ipcRenderer.invoke('fees:getHistory', branchIds),
  },

  // Teachers
  teachers: {
    getAll: (filters?: any) => ipcRenderer.invoke('teachers:getAll', filters),
    getById: (id: number) => ipcRenderer.invoke('teachers:getById', id),
    create: (data: any) => ipcRenderer.invoke('teachers:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('teachers:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('teachers:delete', id),
  },

  // Attendance
  attendance: {
    getDaily: (filters: { date: string; batch_id?: number; branchIds?: string[] }) => ipcRenderer.invoke('attendance:getDaily', filters),
    markBulk: (records: any[]) => ipcRenderer.invoke('attendance:markBulk', records),
    getStats: (filters: { date: string; branchIds?: string[] }) => ipcRenderer.invoke('attendance:getStats', filters),
    getStudentHistory: (studentId: number) => ipcRenderer.invoke('attendance:getStudentHistory', studentId),
    getReports: (filters: { startDate: string; endDate: string; batch_id?: number; branchIds?: string[] }) => ipcRenderer.invoke('attendance:getReports', filters),
    getTeacherAttendance: (filters: { date: string }) => ipcRenderer.invoke('attendance:getTeacherAttendance', filters),
    markTeacher: (records: any[]) => ipcRenderer.invoke('attendance:markTeacher', records),
  },

  // Enquiries
  enquiries: {
    getAll: (filters?: any) => ipcRenderer.invoke('enquiries:getAll', filters),
    getById: (id: number) => ipcRenderer.invoke('enquiries:getById', id),
    create: (data: any) => ipcRenderer.invoke('enquiries:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('enquiries:update', id, data),
    updateStatus: (id: number, status: string) => ipcRenderer.invoke('enquiries:updateStatus', id, status),
    delete: (id: number) => ipcRenderer.invoke('enquiries:delete', id),
    addFollowUp: (enquiryId: number, data: any) => ipcRenderer.invoke('enquiries:addFollowUp', enquiryId, data),
    getFollowUps: (enquiryId: number) => ipcRenderer.invoke('enquiries:getFollowUps', enquiryId),
    getFollowUpsDashboard: (branchIds?: string[]) => ipcRenderer.invoke('enquiries:getFollowUpsDashboard', branchIds),
    convertToStudent: (id: number) => ipcRenderer.invoke('enquiries:convertToStudent', id),
    getAnalytics: (branchIds?: string[]) => ipcRenderer.invoke('enquiries:getAnalytics', branchIds),
  },

  // Notifications
  notifications: {
    getAll: () => ipcRenderer.invoke('notifications:getAll'),
    getUnreadCount: () => ipcRenderer.invoke('notifications:getUnreadCount'),
    markAsRead: (id: number) => ipcRenderer.invoke('notifications:markAsRead', id),
    markAllAsRead: () => ipcRenderer.invoke('notifications:markAllAsRead'),
    clear: () => ipcRenderer.invoke('notifications:clear'),
  },

  // Reports
  reports: {
    generate: (filter: any) => ipcRenderer.invoke('reports:generate', filter),
  },

  // Settings
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (data: any) => ipcRenderer.invoke('settings:update', data),
  },

  // Backup
  backup: {
    create: () => ipcRenderer.invoke('backup:create'),
    restore: (filePath: string) => ipcRenderer.invoke('backup:restore', filePath),
    selectBackupFile: () => ipcRenderer.invoke('backup:selectBackupFile'),
    selectSaveLocation: () => ipcRenderer.invoke('backup:selectSaveLocation'),
    exportTo: (filePath: string) => ipcRenderer.invoke('backup:exportTo', filePath),
  },

  // Users
  users: {
    getAll: () => ipcRenderer.invoke('users:getAll'),
    create: (data: any) => ipcRenderer.invoke('users:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('users:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('users:delete', id),
    login: (username: string, password: string) => ipcRenderer.invoke('users:login', username, password),
  },

  // Search
  search: {
    global: (query: string) => ipcRenderer.invoke('search:global', query),
  },

  // Sync (Hybrid Fee Synchronization)
  sync: {
    saveFeeTransaction: (data: any) => ipcRenderer.invoke('sync:saveFeeTransaction', data),
    updateSyncStatus: (id: number, status: string) => ipcRenderer.invoke('sync:updateSyncStatus', id, status),
    getPendingTransactions: () => ipcRenderer.invoke('sync:getPendingTransactions'),
    getSyncStats: () => ipcRenderer.invoke('sync:getSyncStats'),
    resetFailedToRetry: () => ipcRenderer.invoke('sync:resetFailedToRetry'),
    getFeeTransactionsByBranch: (branchIds: string[]) => ipcRenderer.invoke('sync:getFeeTransactionsByBranch', branchIds),
    getBranchRevenue: (branchIds: string[]) => ipcRenderer.invoke('sync:getBranchRevenue', branchIds),
    getBranches: () => ipcRenderer.invoke('sync:getBranches'),
    insertRealtimeTransaction: (data: any) => ipcRenderer.invoke('sync:insertRealtimeTransaction', data),
  },

  // Analytics
  analytics: {
    getFullDashboard: (filters: any) => ipcRenderer.invoke('analytics:getFullDashboard', filters),
  },
});
