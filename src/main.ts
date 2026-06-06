import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { runMigrations } from './main/database/migrations';
import { closeDatabase } from './main/database/connection';
import { registerDashboardHandlers } from './main/ipc/dashboard';
import { registerStudentHandlers } from './main/ipc/students';
import { registerCourseHandlers } from './main/ipc/courses';
import { registerFeeHandlers } from './main/ipc/fees';
import { registerTeacherHandlers } from './main/ipc/teachers';
import { registerAttendanceHandlers } from './main/ipc/attendance';
import { registerEnquiryHandlers } from './main/ipc/enquiries';
import { registerNotificationHandlers } from './main/ipc/notifications';
import { registerSettingsHandlers } from './main/ipc/settings';
import { registerBackupHandlers } from './main/ipc/backup';
import { registerReportHandlers } from './main/ipc/reports';
import { registerSearchHandlers } from './main/ipc/search';
import { registerUserHandlers } from './main/ipc/users';
import { registerSyncHandlers } from './main/ipc/sync';
import { registerAnalyticsHandlers } from './main/ipc/analytics';
import { runReminderEngine } from './main/services/reminder-engine';
import { runAutoBackup } from './main/services/auto-backup';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

let mainWindow: BrowserWindow | null = null;

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'PFDA Academy Management System',
    icon: path.join(__dirname, '../../src/assets/icon.jpg'),
    backgroundColor: '#141422',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Show window when ready to prevent flash
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.maximize();
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development' || MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.webContents.openDevTools();
  }
};

// Initialize database and register IPC handlers
function initializeApp() {
  console.log('[App] Initializing PFDA Academy Management System...');

  // Run database migrations
  runMigrations();

  // Register all IPC handlers
  registerDashboardHandlers();
  registerStudentHandlers();
  registerCourseHandlers();
  registerFeeHandlers();
  registerTeacherHandlers();
  registerAttendanceHandlers();
  registerEnquiryHandlers();
  registerNotificationHandlers();
  registerSettingsHandlers();
  registerBackupHandlers();
  registerReportHandlers();
  registerSearchHandlers();
  registerUserHandlers();
  registerSyncHandlers();
  registerAnalyticsHandlers();

  // Run reminder engine on startup
  try {
    runReminderEngine();
  } catch (err) {
    console.error('[App] Reminder engine error:', err);
  }

  // Run automated backup routine on startup
  runAutoBackup();

  console.log('[App] All handlers registered successfully');
}

app.on('ready', () => {
  initializeApp();
  createWindow();

  // Run reminder engine and backup check every hour
  setInterval(() => {
    try {
      runReminderEngine();
      runAutoBackup();
    } catch (err) {
      console.error('[App] Background task error:', err);
    }
  }, 60 * 60 * 1000);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    closeDatabase();
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  closeDatabase();
});
