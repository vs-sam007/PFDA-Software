import React, { useEffect, useState } from 'react';
import { Phone, PhoneMissed, PhoneForwarded, Users, PieChart as PieChartIcon, BarChart2, CheckCircle } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';
import type { Enquiry } from '../../types';
import EnquiryFormModal from './EnquiryFormModal';
import { formatDate } from '../../utils/formatDate';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#64748b'];

const EnquiriesDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [todayList, setTodayList] = useState<Enquiry[]>([]);
  const [overdueList, setOverdueList] = useState<Enquiry[]>([]);
  const [upcomingList, setUpcomingList] = useState<Enquiry[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [editingEnquiry, setEditingEnquiry] = useState<Enquiry | null>(null);

  const loadData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const permissions = authService.getBranchPermissions(user);
      const [dash, stats] = await Promise.all([
        window.api.enquiries.getFollowUpsDashboard(permissions.view),
        window.api.enquiries.getAnalytics(permissions.view)
      ]);
      setTodayList(dash.today);
      setOverdueList(dash.overdue);
      setUpcomingList(dash.upcoming);
      setAnalytics(stats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [user]);

  if (loading || !analytics) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-primary rounded-full animate-spin" style={{ borderTopColor: 'transparent' }} />
      </div>
    );
  }

  const renderEnquiryList = (list: Enquiry[], type: 'overdue' | 'today' | 'upcoming') => {
    if (list.length === 0) {
      return <div className="text-sm p-4 text-center" style={{ color: 'var(--color-text-secondary)' }}>No records</div>;
    }
    const colorClass = type === 'overdue' ? 'text-danger' : type === 'today' ? 'text-warning' : 'text-primary';
    const bgClass = type === 'overdue' ? 'bg-danger/10' : type === 'today' ? 'bg-warning/10' : 'bg-primary/10';

    return (
      <div className="space-y-2">
        {list.map(e => (
          <div key={e.id} onClick={() => setEditingEnquiry(e)} className="p-3 rounded-lg border cursor-pointer hover:border-primary/50 transition-colors" style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}>
            <div className="flex justify-between items-start mb-1">
              <span className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-primary)' }}>{e.full_name}</span>
              <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${colorClass} ${bgClass}`}>{formatDate(e.follow_up_date)}</span>
            </div>
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              <Phone size={12} /> {e.mobile}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <h1 className="page-title">Follow-up Dashboard & Analytics</h1>

      {/* Top Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center text-white"><Users size={24} /></div>
          <div><p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Total Enquiries</p><p className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{analytics.total_enquiries}</p></div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center text-success"><CheckCircle size={24} /></div>
          <div><p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Admissions</p><p className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{analytics.converted_enquiries}</p></div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center text-warning"><PieChartIcon size={24} /></div>
          <div><p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Conversion Rate</p><p className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{analytics.conversion_rate}%</p></div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-danger/10 flex items-center justify-center text-danger"><PhoneMissed size={24} /></div>
          <div><p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Overdue Follow-ups</p><p className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{overdueList.length}</p></div>
        </div>
      </div>

      {/* Follow Up Panels */}
      <div className="grid grid-cols-3 gap-6">
        <div className="card overflow-hidden flex flex-col h-[400px]">
          <div className="p-4 border-b bg-danger/5 flex items-center gap-2" style={{ borderColor: 'var(--color-border)' }}>
            <PhoneMissed size={18} className="text-danger" />
            <h2 className="font-semibold text-danger">Overdue</h2>
            <span className="ml-auto text-xs font-bold bg-danger/20 text-danger px-2 py-0.5 rounded-full">{overdueList.length}</span>
          </div>
          <div className="p-4 overflow-y-auto custom-scrollbar flex-1 bg-danger/5">
            {renderEnquiryList(overdueList, 'overdue')}
          </div>
        </div>

        <div className="card overflow-hidden flex flex-col h-[400px]">
          <div className="p-4 border-b bg-warning/5 flex items-center gap-2" style={{ borderColor: 'var(--color-border)' }}>
            <Phone size={18} className="text-warning" />
            <h2 className="font-semibold text-warning">Today</h2>
            <span className="ml-auto text-xs font-bold bg-warning/20 text-warning px-2 py-0.5 rounded-full">{todayList.length}</span>
          </div>
          <div className="p-4 overflow-y-auto custom-scrollbar flex-1 bg-warning/5">
            {renderEnquiryList(todayList, 'today')}
          </div>
        </div>

        <div className="card overflow-hidden flex flex-col h-[400px]">
          <div className="p-4 border-b bg-primary/5 flex items-center gap-2" style={{ borderColor: 'var(--color-border)' }}>
            <PhoneForwarded size={18} className="text-primary" />
            <h2 className="font-semibold text-primary">Upcoming</h2>
            <span className="ml-auto text-xs font-bold bg-primary/20 text-primary px-2 py-0.5 rounded-full">{upcomingList.length}</span>
          </div>
          <div className="p-4 overflow-y-auto custom-scrollbar flex-1 bg-primary/5">
            {renderEnquiryList(upcomingList, 'upcoming')}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6">
        <div className="card p-6 h-[350px]">
          <h2 className="text-lg font-semibold mb-6" style={{ color: 'var(--color-text-primary)' }}>Lead Sources</h2>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={analytics.source_wise} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="total" nameKey="source">
                {analytics.source_wise.map((entry: any, index: number) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <RechartsTooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6 h-[350px]">
          <h2 className="text-lg font-semibold mb-6" style={{ color: 'var(--color-text-primary)' }}>Conversion Funnel</h2>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.funnel} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
              <XAxis type="number" stroke="var(--color-text-secondary)" />
              <YAxis type="category" dataKey="name" stroke="var(--color-text-secondary)" width={100} />
              <RechartsTooltip />
              <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6 h-[350px] col-span-2">
          <h2 className="text-lg font-semibold mb-6" style={{ color: 'var(--color-text-primary)' }}>Monthly Lead & Admission Trend</h2>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
              <XAxis dataKey="month" stroke="var(--color-text-secondary)" allowDuplicatedCategory={false} />
              <YAxis stroke="var(--color-text-secondary)" />
              <RechartsTooltip />
              <Legend />
              <Line data={analytics.monthly_leads} type="monotone" dataKey="count" name="New Leads" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} />
              <Line data={analytics.monthly_admissions} type="monotone" dataKey="count" name="Admissions" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {editingEnquiry && (
        <EnquiryFormModal 
          enquiry={editingEnquiry}
          onClose={() => setEditingEnquiry(null)}
          onSave={() => { setEditingEnquiry(null); loadData(); }}
        />
      )}
    </div>
  );
};

export default EnquiriesDashboard;
