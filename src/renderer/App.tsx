import React, { useEffect } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import DashboardPage from './components/dashboard/DashboardPage';
import StudentListPage from './components/students/StudentListPage';
import StudentForm from './components/students/StudentForm';
import StudentProfile from './components/students/StudentProfile';
import CoursesPage from './components/courses/CoursesPage';
import FeeListPage from './components/fees/FeeListPage';
import FeeCollectionForm from './components/fees/FeeCollectionForm';
import FeeAddPage from './components/fees/FeeAddPage';
import ReceiptPrinter from './components/fees/ReceiptPrinter';
import TeacherListPage from './components/teachers/TeacherListPage';
import StudentAttendancePage from './components/attendance/StudentAttendancePage';
import TeacherAttendancePage from './components/attendance/TeacherAttendancePage';
import EnquiriesKanbanPage from './components/enquiries/EnquiriesKanbanPage';
import EnquiriesDashboard from './components/enquiries/EnquiriesDashboard';
import PremiumAnalyticsDashboard from './components/analytics/PremiumAnalyticsDashboard';
import ReportsPage from './components/reports/ReportsPage';
import AcademySettingsPage from './components/settings/AcademySettingsPage';
import BackupRestorePage from './components/settings/BackupRestorePage';
import UserManagementPage from './components/settings/UserManagementPage';
import LoginPage from './components/auth/LoginPage';
import { useAuthStore } from './stores/useAuthStore';
import { syncService } from './services/syncService';
import { realtimeService } from './services/realtimeService';
import ErrorBoundary from './components/layout/ErrorBoundary';

const App: React.FC = () => {
  const { isAuthenticated, user } = useAuthStore();

  // Start/stop sync and realtime services based on auth state
  useEffect(() => {
    if (isAuthenticated && user) {
      syncService.start();
      realtimeService.subscribe();

      // When realtime events arrive, save to local SQLite
      const unsub = realtimeService.onEvent(async (event) => {
        if (event.type === 'fee_collected' || event.type === 'large_payment') {
          try {
            await window.api.sync.insertRealtimeTransaction(event.data);
          } catch (err) {
            console.warn('[App] Failed to insert realtime transaction:', err);
          }
        }
      });

      return () => {
        unsub();
        syncService.stop();
        realtimeService.unsubscribe();
      };
    }
  }, [isAuthenticated, user]);

  // Show login page if not authenticated
  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <ErrorBoundary fallbackTitle="Application Error">
    <HashRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          {/* Dashboard */}
          <Route index element={<DashboardPage />} />

          {/* Students */}
          <Route path="students" element={<StudentListPage />} />
          <Route path="students/new" element={<StudentForm />} />
          <Route path="students/:id" element={<StudentProfile />} />
          <Route path="students/:id/edit" element={<StudentForm />} />

          {/* Courses & Batches */}
          <Route path="courses" element={<CoursesPage />} />

          {/* Fees */}
          <Route path="fees" element={<FeeListPage />} />
          <Route path="fees/collect" element={<FeeCollectionForm />} />
          <Route path="fees/add" element={<FeeAddPage />} />
          <Route path="fees/print" element={<ReceiptPrinter />} />

          {/* Teachers */}
          <Route path="teachers" element={<TeacherListPage />} />

          {/* Attendance */}
          <Route path="student-attendance" element={<StudentAttendancePage />} />
          <Route path="teacher-attendance" element={<TeacherAttendancePage />} />

          {/* Enquiries & Analytics */}
          <Route path="enquiries" element={<EnquiriesKanbanPage />} />
          <Route path="enquiries/dashboard" element={<EnquiriesDashboard />} />
          <Route path="analytics" element={<PremiumAnalyticsDashboard />} />

          {/* Reports */}
          <Route path="reports" element={<ReportsPage />} />

          {/* Settings */}
          <Route path="settings" element={<AcademySettingsPage />} />
          <Route path="backup" element={<BackupRestorePage />} />
          <Route path="users" element={<UserManagementPage />} />
        </Route>
      </Routes>
    </HashRouter>
    </ErrorBoundary>
  );
};

export default App;
