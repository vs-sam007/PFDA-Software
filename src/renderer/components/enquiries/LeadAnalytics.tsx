import React, { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Users, Target } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

const COLORS = ['#6366F1', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EF4444'];

const LeadAnalytics: React.FC = () => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.api.enquiries.getAnalytics().then(data => { setAnalytics(data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary rounded-full animate-spin" style={{ borderTopColor: 'transparent' }} /></div>;
  if (!analytics) return null;

  const sourceData = (analytics.source_wise || []).map((s: any) => ({ name: s.source.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()), total: s.total, converted: s.converted }));
  const monthlyLeadsData = (analytics.monthly_leads || []).reverse().map((m: any) => ({ month: m.month.slice(5), leads: m.count }));

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="page-title">Lead Conversion Analytics</h1>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Enquiries', value: analytics.total_enquiries, icon: <Users size={20} />, gradient: 'gradient-primary' },
          { label: 'Converted', value: analytics.converted_enquiries, icon: <TrendingUp size={20} />, gradient: 'gradient-success' },
          { label: 'Conversion Rate', value: `${analytics.conversion_rate}%`, icon: <Target size={20} />, gradient: 'gradient-info' },
          { label: 'Active Leads', value: analytics.total_enquiries - analytics.converted_enquiries, icon: <BarChart3 size={20} />, gradient: 'gradient-warning' },
        ].map(stat => (
          <div key={stat.label} className="stat-card">
            <div className={`w-10 h-10 rounded-lg ${stat.gradient} flex items-center justify-center text-white mb-3`}>{stat.icon}</div>
            <p className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{stat.value}</p>
            <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Source-wise Leads</h3>
          {sourceData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={sourceData} cx="50%" cy="50%" outerRadius={100} dataKey="total" label={({ name, total }: any) => `${name}: ${total}`}>
                  {sourceData.map((_: any, idx: number) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-center py-10" style={{ color: 'var(--color-text-secondary)' }}>No data available</p>}
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Monthly Leads Trend</h3>
          {monthlyLeadsData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyLeadsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
                <Tooltip contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '8px' }} />
                <Bar dataKey="leads" fill="#6366F1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-center py-10" style={{ color: 'var(--color-text-secondary)' }}>No data available</p>}
        </div>
      </div>

      {sourceData.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Source-wise Conversion</h3>
          <table className="w-full">
            <thead><tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Source</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Total</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Converted</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Rate</th>
            </tr></thead>
            <tbody>{sourceData.map((s: any, idx: number) => (
              <tr key={idx} className="table-row">
                <td className="px-4 py-3 text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{s.name}</td>
                <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-primary)' }}>{s.total}</td>
                <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-success)' }}>{s.converted}</td>
                <td className="px-4 py-3"><span className="badge badge-primary">{s.total > 0 ? Math.round((s.converted / s.total) * 100) : 0}%</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default LeadAnalytics;
