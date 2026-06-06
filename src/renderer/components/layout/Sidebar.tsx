import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, GraduationCap, IndianRupee, UserCheck,
  ClipboardList, MessageSquare, BarChart3, FileText, Settings,
  Database, ChevronLeft, ChevronRight, BookOpen, UserCog
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import logoImg from '../../../assets/logo.jpg';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/' },
  { id: 'students', label: 'Students', icon: <Users size={20} />, path: '/students' },
  { id: 'courses', label: 'Courses & Batches', icon: <BookOpen size={20} />, path: '/courses' },
  { id: 'fees', label: 'Fee Management', icon: <IndianRupee size={20} />, path: '/fees' },
  { id: 'teachers', label: 'Teachers', icon: <GraduationCap size={20} />, path: '/teachers' },
  { id: 'student-attendance', label: 'Student Attendance', icon: <UserCheck size={20} />, path: '/student-attendance' },
  { id: 'teacher-attendance', label: 'Teacher Attendance', icon: <ClipboardList size={20} />, path: '/teacher-attendance' },
  { id: 'enquiries', label: 'CRM Pipeline', icon: <MessageSquare size={20} />, path: '/enquiries' },
  { id: 'analytics', label: 'Executive Analytics', icon: <BarChart3 size={20} />, path: '/analytics' },
  { id: 'reports', label: 'Reports', icon: <FileText size={20} />, path: '/reports' },
  { id: 'users', label: 'User Management', icon: <UserCog size={20} />, path: '/users' },
  { id: 'settings', label: 'Settings', icon: <Settings size={20} />, path: '/settings' },
  { id: 'backup', label: 'Backup & Restore', icon: <Database size={20} />, path: '/backup' },
];

const Sidebar: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const filteredNavItems = navItems.filter(item => {
    if (user?.role === 'owner') {
      // Owner only sees Dashboard, Analytics, Users, Settings, Backup
      const ownerAllowed = ['dashboard', 'analytics', 'users', 'settings', 'backup'];
      return ownerAllowed.includes(item.id);
    } else {
      // Branch Admin sees operational modules, but not Users, Settings, Backup
      const branchHidden = ['users', 'settings', 'backup'];
      return !branchHidden.includes(item.id);
    }
  });

  return (
    <div
      className={`h-full flex flex-col transition-all duration-300 ease-in-out border-r ${
        collapsed ? 'w-[72px]' : 'w-[260px]'
      }`}
      style={{
        background: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
      }}
    >
      {/* Logo Area */}
      <div className="flex items-center gap-3 px-4 h-16 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <img src={logoImg} alt="Logo" className="w-9 h-9 rounded-xl object-cover flex-shrink-0" />
        {!collapsed && (
          <div className="animate-fade-in overflow-hidden">
            <h1 className="text-sm font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
              PFDA Academy
            </h1>
            <p className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
              Management System
            </p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5">
        {filteredNavItems.map((item) => {
          const isActive = item.path === '/' 
            ? location.pathname === '/' 
            : location.pathname.startsWith(item.path);

          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className={`sidebar-item w-full ${isActive ? 'active' : ''}`}
              title={collapsed ? item.label : undefined}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              {!collapsed && (
                <span className="truncate animate-fade-in">{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <div className="p-2.5 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="sidebar-item w-full justify-center"
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          {!collapsed && <span className="animate-fade-in">Collapse</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
