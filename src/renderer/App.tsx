import React from 'react';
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
import TeacherListPage from './components/teachers/TeacherListPage';
import StudentAttendancePage from './components/attendance/StudentAttendancePage';
import TeacherAttendancePage from './components/attendance/TeacherAttendancePage';
import EnquiryListPage from './components/enquiries/EnquiryListPage';
import LeadAnalytics from './components/enquiries/LeadAnalytics';
import ReportsPage from './components/reports/ReportsPage';
import AcademySettingsPage from './components/settings/AcademySettingsPage';
import BackupRestorePage from './components/settings/BackupRestorePage';
import UserManagementPage from './components/settings/UserManagementPage';

const App: React.FC = () => {
  return (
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

          {/* Teachers */}
          <Route path="teachers" element={<TeacherListPage />} />

          {/* Attendance */}
          <Route path="student-attendance" element={<StudentAttendancePage />} />
          <Route path="teacher-attendance" element={<TeacherAttendancePage />} />

          {/* Enquiries & Analytics */}
          <Route path="enquiries" element={<EnquiryListPage />} />
          <Route path="enquiries/new" element={<EnquiryListPage />} />
          <Route path="analytics" element={<LeadAnalytics />} />

          {/* Reports */}
          <Route path="reports" element={<ReportsPage />} />

          {/* Settings */}
          <Route path="settings" element={<AcademySettingsPage />} />
          <Route path="backup" element={<BackupRestorePage />} />
          <Route path="users" element={<UserManagementPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
};

export default App;
