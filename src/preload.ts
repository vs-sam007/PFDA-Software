import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  // Dashboard
  dashboard: {
    getStats: () => ipcRenderer.invoke('dashboard:getStats'),
    getRecentActivity: () => ipcRenderer.invoke('dashboard:getRecentActivity'),
  },

  // Students
  students: {
    getAll: (filters?: any) => ipcRenderer.invoke('students:getAll', filters),
    getById: (id: number) => ipcRenderer.invoke('students:getById', id),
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
    getDefaulters: () => ipcRenderer.invoke('fees:getDefaulters'),
    getDueSoon: (days: number) => ipcRenderer.invoke('fees:getDueSoon', days),
    createFeeRecord: (data: any) => ipcRenderer.invoke('fees:createFeeRecord', data),
  },

  // Teachers
  teachers: {
    getAll: (search?: string) => ipcRenderer.invoke('teachers:getAll', search),
    getById: (id: number) => ipcRenderer.invoke('teachers:getById', id),
    create: (data: any) => ipcRenderer.invoke('teachers:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('teachers:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('teachers:delete', id),
  },

  // Attendance
  attendance: {
    markStudent: (data: any[]) => ipcRenderer.invoke('attendance:markStudent', data),
    markTeacher: (data: any[]) => ipcRenderer.invoke('attendance:markTeacher', data),
    getStudentAttendance: (filters: any) => ipcRenderer.invoke('attendance:getStudentAttendance', filters),
    getTeacherAttendance: (filters: any) => ipcRenderer.invoke('attendance:getTeacherAttendance', filters),
    getStudentMonthlyReport: (studentId: number, month: string) => ipcRenderer.invoke('attendance:getStudentMonthlyReport', studentId, month),
    getTeacherMonthlyReport: (teacherId: number, month: string) => ipcRenderer.invoke('attendance:getTeacherMonthlyReport', teacherId, month),
  },

  // Enquiries
  enquiries: {
    getAll: (filters?: any) => ipcRenderer.invoke('enquiries:getAll', filters),
    getById: (id: number) => ipcRenderer.invoke('enquiries:getById', id),
    create: (data: any) => ipcRenderer.invoke('enquiries:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('enquiries:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('enquiries:delete', id),
    addFollowUp: (enquiryId: number, data: any) => ipcRenderer.invoke('enquiries:addFollowUp', enquiryId, data),
    getFollowUps: (enquiryId: number) => ipcRenderer.invoke('enquiries:getFollowUps', enquiryId),
    getTodayFollowUps: () => ipcRenderer.invoke('enquiries:getTodayFollowUps'),
    getAnalytics: () => ipcRenderer.invoke('enquiries:getAnalytics'),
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
});
