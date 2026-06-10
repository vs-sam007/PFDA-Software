import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Users, DollarSign, BookOpen, UserPlus, FileText, CheckCircle, AlertCircle, PhoneCall, UserCheck, IndianRupee, TrendingUp, AlertTriangle, Clock, MessageSquare, GraduationCap, ArrowUpRight, ClipboardList, Plus, BarChart3 } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import type { DashboardStats, BranchRevenue } from '../../types';

const CHART_COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#3B82F6'];

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  gradient: string;
  trend?: string;
  onClick?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, gradient, trend, onClick }) => {
  const [displayValue, setDisplayValue] = useState(0);
  const numValue = typeof value === 'number' ? value : parseFloat(value) || 0;

  useEffect(() => {
    if (typeof value !== 'number') { setDisplayValue(numValue); return; }
    let start = 0;
    const duration = 600;
    const stepTime = 16;
    const steps = duration / stepTime;
    const increment = numValue / steps;

    const timer = setInterval(() => {
      start += increment;
      if (start >= numValue) {
        setDisplayValue(numValue);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(start));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [numValue]);

  return (
    <div
      className="stat-card cursor-pointer group"
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`w-11 h-11 rounded-xl ${gradient} flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-300`}>
          {icon}
        </div>
        {trend && (
          <span className="flex items-center gap-1 text-xs font-medium text-success">
            <ArrowUpRight size={14} />
            {trend}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold tracking-tight mb-1 count-animate" style={{ color: 'var(--color-text-primary)' }}>
        {typeof value === 'string' && value.startsWith('₹') ? `₹${displayValue.toLocaleString('en-IN')}` : displayValue.toLocaleString('en-IN')}
      </p>
      <p className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>{title}</p>
    </div>
  );
};

const DashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const branchIds = authService.getBranchPermissions(user).view;
      const [statsData, activityData] = await Promise.all([
        window.api.dashboard.getStats(branchIds),
        window.api.dashboard.getRecentActivity(branchIds),
      ]);
      setStats(statsData);
      setRecentActivity(activityData);
    } catch (err) {
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { 
    loadData(); 
    
    // Auto-refresh the dashboard every 10 seconds to keep data completely live
    // (e.g. if another staff member marks attendance on the same PC)
    const intervalId = setInterval(() => {
      loadData();
    }, 10000);
    
    return () => clearInterval(intervalId);
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-10 h-10 border-4 border-primary rounded-full animate-spin" style={{ borderTopColor: 'transparent' }} />
      </div>
    );
  }

  const allStatCards = [
    { title: 'Total Students', value: stats?.total_students || 0, icon: <Users size={20} />, gradient: 'gradient-primary', onClick: () => navigate('/students') },
    { title: 'Active Students', value: stats?.active_students || 0, icon: <UserCheck size={20} />, gradient: 'gradient-success', onClick: () => navigate('/students') },
    { title: 'New Admissions (Month)', value: stats?.new_admissions_month || 0, icon: <UserPlus size={20} />, gradient: 'gradient-info', onClick: () => navigate('/students') },
    { title: "Today's Collection", value: stats?.today_fee_collection || 0, icon: <IndianRupee size={20} />, gradient: 'gradient-success', onClick: () => navigate('/fees') },
    { title: 'Monthly Revenue', value: stats?.monthly_revenue || 0, icon: <TrendingUp size={20} />, gradient: 'gradient-primary', onClick: () => navigate('/fees') },
    { title: 'Pending Fees', value: stats?.pending_fees || 0, icon: <Clock size={20} />, gradient: 'gradient-warning', onClick: () => navigate('/fees') },
    { title: 'Overdue Fees', value: stats?.overdue_fees || 0, icon: <AlertTriangle size={20} />, gradient: 'gradient-danger', onClick: () => navigate('/fees') },
    { title: "Today's Follow-ups", value: stats?.today_follow_ups || 0, icon: <MessageSquare size={20} />, gradient: 'gradient-info', onClick: () => navigate('/enquiries') },
    { title: 'New Enquiries', value: stats?.new_enquiries || 0, icon: <ClipboardList size={20} />, gradient: 'gradient-warning', onClick: () => navigate('/enquiries') },
    { title: 'Students Present', value: stats?.students_present_today || 0, icon: <Users size={20} />, gradient: 'gradient-primary', onClick: () => navigate('/student-attendance') },
    { title: 'Teachers Present', value: stats?.teachers_present_today || 0, icon: <GraduationCap size={20} />, gradient: 'gradient-success', onClick: () => navigate('/teacher-attendance') },
  ];

  const statCards = user?.role === 'owner' 
    ? allStatCards.filter(c => ['Today\'s Collection', 'Monthly Revenue'].includes(c.title)).map(c => ({ ...c, onClick: undefined }))
    : allStatCards;

  const quickActions = [
    { label: 'Add Student', icon: <UserPlus size={18} />, path: '/students/new', color: 'gradient-primary' },
    { label: 'Collect Fee', icon: <IndianRupee size={18} />, path: '/fees/collect', color: 'gradient-success' },
    { label: 'Add Enquiry', icon: <Plus size={18} />, path: '/enquiries', state: { openNewModal: true }, color: 'gradient-info' },
    { label: 'Mark Attendance', icon: <UserCheck size={18} />, path: '/student-attendance', color: 'gradient-warning' },
    { label: 'Generate Report', icon: <FileText size={18} />, path: '/reports', color: 'gradient-danger' },
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'new_student': return <UserPlus size={16} className="text-primary" />;
      case 'fee_collected': return <IndianRupee size={16} className="text-success" />;
      case 'new_enquiry': return <MessageSquare size={16} className="text-warning" />;
      default: return <Clock size={16} />;
    }
  };

  const getActivityLabel = (type: string) => {
    switch (type) {
      case 'new_student': return 'New Student';
      case 'fee_collected': return 'Fee Collected';
      case 'new_enquiry': return 'New Enquiry';
      default: return 'Activity';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            Welcome back! Here's what's happening at your academy today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium px-3 py-1.5 rounded-lg" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card, idx) => (
          <div key={card.title} className="animate-slide-up" style={{ animationDelay: `${idx * 50}ms` }}>
            <StatCard {...card} />
          </div>
        ))}
      </div>

      {/* Quick Actions (Hidden for Owner) */}
      {user?.role !== 'owner' && (
        <div className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Quick Actions</h2>
          <div className="flex flex-wrap gap-3">
            {quickActions.map((action) => (
              <button
                key={action.label}
                onClick={() => navigate(action.path, { state: action.state })}
                className={`${action.color} text-white px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm font-medium transition-all duration-200 hover:opacity-90 hover:shadow-lg hover:-translate-y-0.5`}
              >
                {action.icon}
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Row */}
      <div className={`grid grid-cols-1 ${user?.role === 'owner' ? '' : 'lg:grid-cols-2'} gap-6`}>
        {/* Fee Alerts (Hidden for Owner as they don't manage local fees) */}
        {user?.role !== 'owner' && (
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Fee Alerts</h2>
              <button onClick={() => navigate('/fees')} className="text-xs font-medium" style={{ color: 'var(--color-primary)' }}>View All →</button>
            </div>
            <div className="space-y-3">
              {(stats?.pending_fees || 0) > 0 && (
                <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'var(--color-warning-light)' }}>
                  <Clock size={18} className="text-warning flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{stats?.pending_fees} Fees Pending</p>
                    <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Due in the coming days</p>
                  </div>
                  <button onClick={() => navigate('/fees')} className="text-xs font-medium" style={{ color: 'var(--color-warning)' }}>View →</button>
                </div>
              )}
              {(stats?.overdue_fees || 0) > 0 && (
                <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'var(--color-danger-light)' }}>
                  <AlertTriangle size={18} className="text-danger flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{stats?.overdue_fees} Fees Overdue</p>
                    <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Action required immediately</p>
                  </div>
                  <button onClick={() => navigate('/fees')} className="text-xs font-medium" style={{ color: 'var(--color-danger)' }}>View →</button>
                </div>
              )}
              {(stats?.pending_fees || 0) === 0 && (stats?.overdue_fees || 0) === 0 && (
                <div className="text-center py-6">
                  <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center" style={{ background: 'var(--color-success-light)' }}>
                    <IndianRupee size={20} className="text-success" />
                  </div>
                  <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>All Fees Clear!</p>
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>No pending or overdue fees</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Recent Activity */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Recent Activity</h2>
          </div>
          <div className="space-y-1">
            {recentActivity.filter(a => user?.role === 'owner' ? a.type === 'fee_collected' : true).length === 0 ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center" style={{ background: 'var(--color-surface-elevated)' }}>
                  <BarChart3 size={20} style={{ color: 'var(--color-text-secondary)' }} />
                </div>
                <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>No Activity Yet</p>
                <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Start by adding students or collecting fees</p>
              </div>
            ) : (
              recentActivity.filter(a => user?.role === 'owner' ? a.type === 'fee_collected' : true).map((activity, idx) => (
                <div key={`${activity.type}-${activity.created_at}-${idx}`} className="flex items-center gap-3 py-2.5 px-2 rounded-lg hover:bg-surface-hover transition-colors">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-surface-elevated)' }}>
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>{activity.title}</p>
                    <p className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
                      {getActivityLabel(activity.type)} • {new Date(activity.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
