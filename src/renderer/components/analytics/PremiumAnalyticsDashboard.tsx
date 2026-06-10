import React, { useEffect, useState, useMemo } from 'react';
import { 
  Users, IndianRupee, UserCheck, UserPlus, FileText, 
  ArrowUpRight, ArrowDownRight, Printer, Download, Filter, Target
} from 'lucide-react';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';
import type { Branch } from '../../types';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#64748b'];

const getDateRange = (range: string) => {
  const end = new Date();
  const start = new Date();
  if (range === 'today') {
    // start is already today
  } else if (range === '7d') {
    start.setDate(end.getDate() - 7);
  } else if (range === '30d') {
    start.setDate(end.getDate() - 30);
  } else if (range === 'month') {
    start.setDate(1);
  } else if (range === 'year') {
    start.setMonth(0); start.setDate(1);
  }
  return { 
    startDate: start.toISOString().split('T')[0], 
    endDate: end.toISOString().split('T')[0] 
  };
};

const formatCurrency = (num: number) => {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(num);
};

const PremiumAnalyticsDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  
  // Filters
  const [dateRangeType, setDateRangeType] = useState('30d');
  const [customDates, setCustomDates] = useState(getDateRange('30d'));
  const [selectedBranch, setSelectedBranch] = useState<string>('*');
  const [branches, setBranches] = useState<Branch[]>([]);

  useEffect(() => {
    const init = async () => {
      if (user?.role === 'owner') {
        const b = await window.api.sync.getBranches();
        setBranches(b || []);
      }
    };
    init();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const permissions = authService.getBranchPermissions(user);
      
      let branchFilters = permissions.view;
      if (user.role === 'owner' && selectedBranch !== '*') {
        branchFilters = [selectedBranch];
      }

      const filters = {
        startDate: customDates.startDate,
        endDate: customDates.endDate,
        branchIds: branchFilters
      };

      const result = await window.api.analytics.getFullDashboard(filters);
      setData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [customDates, selectedBranch, user]);

  const handleRangeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setDateRangeType(val);
    if (val !== 'custom') {
      setCustomDates(getDateRange(val));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (!data) return;
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Metric,Current,Previous\n"
      + `Total Students,${data.kpi.totalStudents.value},${data.kpi.totalStudents.prev}\n`
      + `Active Students,${data.kpi.activeStudents.value},${data.kpi.activeStudents.prev}\n`
      + `Admissions,${data.kpi.admissions.value},${data.kpi.admissions.prev}\n`
      + `Revenue,${data.kpi.revenue.value},${data.kpi.revenue.prev}\n`
      + `Pending Revenue,${data.kpi.pendingRevenue.value},${data.kpi.pendingRevenue.prev}\n`
      + `Enquiries,${data.kpi.enquiries.value},${data.kpi.enquiries.prev}\n`
      + `Conversion Rate,${data.kpi.conversionRate.value}%,${data.kpi.conversionRate.prev}%\n`
      + `Attendance %,${data.kpi.attendance.value}%,${data.kpi.attendance.prev}%\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `analytics_export_${customDates.startDate}_${customDates.endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };



  // Helper for KPI Cards
  const renderKPICard = (title: string, value: string | number, prev: number, icon: React.ReactNode, type: 'currency' | 'number' | 'percent' = 'number', reverseColor = false) => {
    let diff = 0;
    if (typeof value === 'number') {
      diff = value - prev;
    }
    
    let isPositive = diff >= 0;
    if (reverseColor) isPositive = !isPositive;

    const colorClass = isPositive ? 'text-success' : 'text-danger';
    const IconComponent = isPositive ? ArrowUpRight : ArrowDownRight;

    return (
      <div className="card p-5 relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
          {icon}
        </div>
        <p className="text-sm font-medium mb-1" style={{ color: 'var(--color-text-secondary)' }}>{title}</p>
        <h3 className="text-2xl font-bold tracking-tight mb-2" style={{ color: 'var(--color-text-primary)' }}>
          {type === 'currency' ? formatCurrency(value as number) : type === 'percent' ? `${value}%` : value}
        </h3>
        {diff !== 0 && (
          <div className={`flex items-center text-xs font-medium ${colorClass}`}>
            <IconComponent size={14} className="mr-1" />
            <span>{Math.abs(diff)} {type === 'percent' ? '%' : ''} vs prev period</span>
          </div>
        )}
      </div>
    );
  };

  const revenueTrendChart = useMemo(() => {
    if (!data) return null;
    return (
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data.revenue.trend}>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} vertical={false} />
          <XAxis dataKey="date" stroke="var(--color-text-secondary)" fontSize={12} tickMargin={10} />
          <YAxis stroke="var(--color-text-secondary)" fontSize={12} tickFormatter={(v) => `₹${v/1000}k`} />
          <Tooltip formatter={(value) => formatCurrency(value as number)} />
          <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    );
  }, [data?.revenue?.trend]);

  const collectionStatusChart = useMemo(() => {
    if (!data) return null;
    return (
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data.revenue.statusCollection} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5}>
            {data.revenue.statusCollection.map((_: any, idx: number) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    );
  }, [data?.revenue?.statusCollection]);

  const studentsByCourseChart = useMemo(() => {
    if (!data) return null;
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data.students.byCourse} layout="vertical" margin={{ left: 40 }}>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} horizontal={false} />
          <XAxis type="number" stroke="var(--color-text-secondary)" />
          <YAxis type="category" dataKey="name" stroke="var(--color-text-secondary)" fontSize={12} width={100} />
          <Tooltip />
          <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    );
  }, [data?.students?.byCourse]);

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-primary rounded-full animate-spin" style={{ borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10 animate-fade-in print-container">
      {/* Header & Filters */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print">
        <div>
          <h1 className="page-title">Executive Analytics</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            Real-time business insights and performance tracking
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user?.role === 'owner' && (
            <div className="flex items-center gap-2 bg-surface p-1 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
              <Filter size={16} className="ml-2" style={{ color: 'var(--color-text-secondary)' }} />
              <select 
                value={selectedBranch} 
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="bg-transparent text-sm border-none focus:ring-0"
                style={{ color: 'var(--color-text-primary)' }}
              >
                <option value="*">All Branches</option>
                {branches.map(b => <option key={b.id} value={b.branch_code}>{b.branch_code} - {b.branch_name}</option>)}
              </select>
            </div>
          )}
          
          <div className="flex items-center gap-2 bg-surface p-1 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
            <select 
              value={dateRangeType} 
              onChange={handleRangeChange}
              className="bg-transparent text-sm border-none focus:ring-0 px-2"
              style={{ color: 'var(--color-text-primary)' }}
            >
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
              <option value="custom">Custom Range</option>
            </select>
            {dateRangeType === 'custom' && (
              <div className="flex items-center gap-2 px-2 border-l" style={{ borderColor: 'var(--color-border)' }}>
                <input type="date" value={customDates.startDate} onChange={(e) => setCustomDates({...customDates, startDate: e.target.value})} className="bg-transparent text-sm" />
                <span>-</span>
                <input type="date" value={customDates.endDate} onChange={(e) => setCustomDates({...customDates, endDate: e.target.value})} className="bg-transparent text-sm" />
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button onClick={handleExportCsv} className="btn-secondary flex items-center gap-2" title="Export CSV">
              <Download size={16} />
            </button>
            <button onClick={handlePrint} className="btn-secondary flex items-center gap-2" title="Print/PDF Report">
              <Printer size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Section 1: KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {renderKPICard('Total Revenue', data.kpi.revenue.value, data.kpi.revenue.prev, <IndianRupee size={40} />, 'currency')}
        {renderKPICard('Pending Revenue', data.kpi.pendingRevenue.value, data.kpi.pendingRevenue.prev, <IndianRupee size={40} />, 'currency', true)}
        {renderKPICard('New Admissions', data.kpi.admissions.value, data.kpi.admissions.prev, <UserPlus size={40} />, 'number')}
        {renderKPICard('Total Students', data.kpi.totalStudents.value, data.kpi.totalStudents.prev, <Users size={40} />, 'number')}
        
        {renderKPICard('Avg Attendance', data.kpi.attendance.value, data.kpi.attendance.prev, <UserCheck size={40} />, 'percent')}
        {renderKPICard('Total Enquiries', data.kpi.enquiries.value, data.kpi.enquiries.prev, <FileText size={40} />, 'number')}
        {renderKPICard('Conversion Rate', data.kpi.conversionRate.value, data.kpi.conversionRate.prev, <Target size={40} />, 'percent')}
        {renderKPICard('Active Students', data.kpi.activeStudents.value, data.kpi.activeStudents.prev, <Users size={40} />, 'number')}
      </div>

      {/* Section 2: Revenue Analytics */}
      <h2 className="text-lg font-semibold pt-4" style={{ color: 'var(--color-text-primary)' }}>Revenue Analytics</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5 col-span-1 lg:col-span-2 flex flex-col">
          <h3 className="font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Revenue Trend</h3>
          <div className="flex-1 min-h-[300px]">
            {revenueTrendChart}
          </div>
        </div>

        <div className="card p-5 flex flex-col">
          <h3 className="font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Collection Status</h3>
          <div className="flex-1 min-h-[300px]">
            {collectionStatusChart}
          </div>
        </div>
      </div>

      {/* Section 3: Student Analytics */}
      <h2 className="text-lg font-semibold pt-4" style={{ color: 'var(--color-text-primary)' }}>Student Demographics</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5 flex flex-col">
          <h3 className="font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Students by Course</h3>
          <div className="flex-1 min-h-[300px]">
            {studentsByCourseChart}
          </div>
        </div>

        <div className="card p-5 flex flex-col">
          <h3 className="font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Students by Batch</h3>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.students.byBatch}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} vertical={false} />
                <XAxis dataKey="name" stroke="var(--color-text-secondary)" fontSize={12} />
                <YAxis stroke="var(--color-text-secondary)" />
                <Tooltip />
                <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Section 4: Attendance Analytics */}
      <h2 className="text-lg font-semibold pt-4" style={{ color: 'var(--color-text-primary)' }}>Attendance Insights</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5 col-span-1 lg:col-span-2 flex flex-col">
          <h3 className="font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Daily Attendance Trend</h3>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.attendanceAnalytics.trend}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} vertical={false} />
                <XAxis dataKey="date" stroke="var(--color-text-secondary)" fontSize={12} />
                <YAxis stroke="var(--color-text-secondary)" domain={[0, 100]} />
                <Tooltip formatter={(val) => `${val}%`} />
                <Line type="monotone" dataKey="percentage" stroke="#f59e0b" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-rows-2 gap-6">
          <div className="card p-5 flex items-center gap-4 bg-warning/5 border-warning/20">
            <div className="w-12 h-12 rounded-full bg-warning/20 text-warning flex items-center justify-center">
              <UserCheck size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-warning">Below 75% Attendance</p>
              <h3 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{data.attendanceAnalytics.below75}</h3>
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Students at risk</p>
            </div>
          </div>
          
          <div className="card p-5 flex items-center gap-4 bg-danger/5 border-danger/20">
            <div className="w-12 h-12 rounded-full bg-danger/20 text-danger flex items-center justify-center">
              <UserCheck size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-danger">Below 60% Attendance</p>
              <h3 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{data.attendanceAnalytics.below60}</h3>
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Critical students</p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 5: Owner Executive Summary */}
      {user?.role === 'owner' && data.ownerMetrics.rankings.length > 0 && (
        <>
          <h2 className="text-lg font-semibold pt-4" style={{ color: 'var(--color-text-primary)' }}>Branch Rankings</h2>
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface-elevated)' }}>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Branch</th>
                  <th className="text-right text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Revenue</th>
                  <th className="text-right text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Admissions</th>
                  <th className="text-center text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Performance</th>
                </tr>
              </thead>
              <tbody>
                {data.ownerMetrics.rankings.map((b: any, idx: number) => {
                  let badge = null;
                  if (idx === 0) badge = <span className="badge badge-success">Top Performer</span>;
                  if (idx === data.ownerMetrics.rankings.length - 1 && data.ownerMetrics.rankings.length > 1) badge = <span className="badge badge-danger">Needs Attention</span>;

                  return (
                    <tr key={b.branch_id} className="border-b last:border-0 hover:bg-surface-hover transition-colors" style={{ borderColor: 'var(--color-border)' }}>
                      <td className="px-4 py-4">
                        <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{b.branch_name}</p>
                        <p className="text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>{b.branch_id}</p>
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-success">
                        {formatCurrency(b.revenue)}
                      </td>
                      <td className="px-4 py-4 text-right font-medium" style={{ color: 'var(--color-text-primary)' }}>
                        {b.admissions}
                      </td>
                      <td className="px-4 py-4 text-center">
                        {badge || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default PremiumAnalyticsDashboard;
