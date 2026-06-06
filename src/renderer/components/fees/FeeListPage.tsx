import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IndianRupee, Plus, AlertTriangle, Clock, Eye, FileText, History } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';
import type { FeeRecord, FeeTransaction } from '../../types';

const FeeListPage: React.FC = () => {
  const { user } = useAuthStore();
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [defaulters, setDefaulters] = useState<any[]>([]);
  const [history, setHistory] = useState<FeeTransaction[]>([]);
  const [tab, setTab] = useState<'all' | 'pending' | 'defaulters' | 'history'>('all');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      try {
        const branchIds = authService.getBranchPermissions(user).view;
        const [allFees, defaultersList, historyList] = await Promise.all([
          window.api.fees.getAll(),
          window.api.fees.getDefaulters(),
          window.api.fees.getHistory(branchIds)
        ]);
        setFees(allFees);
        setDefaulters(defaultersList);
        setHistory(historyList);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    load();
  }, [user]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid': return <span className="badge badge-success">Paid</span>;
      case 'partial': return <span className="badge badge-warning">Partial</span>;
      case 'pending': return <span className="badge badge-info">Pending</span>;
      case 'overdue': return <span className="badge badge-danger">Overdue</span>;
      case 'synced': return <span className="badge badge-success">Synced</span>;
      case 'failed': return <span className="badge badge-danger">Failed</span>;
      default: return <span className="badge">{status}</span>;
    }
  };

  const displayFees = tab === 'defaulters' ? defaulters : tab === 'pending' ? fees.filter(f => f.status === 'pending' || f.status === 'partial') : fees;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Fee Management</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>{fees.length} fee records</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/fees/add')} className="btn-secondary flex items-center gap-2"><Plus size={16} />Create Fee</button>
          <button onClick={() => navigate('/fees/collect')} className="btn-primary flex items-center gap-2"><IndianRupee size={16} />Collect Fee</button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="stat-card cursor-pointer" onClick={() => setTab('all')}>
          <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center text-white mb-3"><IndianRupee size={18} /></div>
          <p className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{fees.length}</p>
          <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Total Records</p>
        </div>
        <div className="stat-card cursor-pointer" onClick={() => setTab('pending')}>
          <div className="w-10 h-10 rounded-lg gradient-warning flex items-center justify-center text-white mb-3"><Clock size={18} /></div>
          <p className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{fees.filter(f => f.status === 'pending' || f.status === 'partial').length}</p>
          <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Pending</p>
        </div>
        <div className="stat-card cursor-pointer" onClick={() => setTab('defaulters')}>
          <div className="w-10 h-10 rounded-lg gradient-danger flex items-center justify-center text-white mb-3"><AlertTriangle size={18} /></div>
          <p className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{defaulters.length}</p>
          <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Defaulters</p>
        </div>
        <div className="stat-card cursor-pointer" onClick={() => setTab('history')}>
          <div className="w-10 h-10 rounded-lg gradient-success flex items-center justify-center text-white mb-3"><History size={18} /></div>
          <p className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{history.length}</p>
          <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>History & Sync</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-lg w-fit" style={{ background: 'var(--color-surface-elevated)' }}>
        {(['all', 'pending', 'defaulters', 'history'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${tab === t ? 'bg-primary text-white shadow-sm' : ''}`}
            style={tab !== t ? { color: 'var(--color-text-secondary)' } : {}}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-4 border-primary rounded-full animate-spin" style={{ borderTopColor: 'transparent' }} /></div>
        ) : tab === 'history' ? (
          history.length === 0 ? (
            <div className="text-center py-20">
              <History size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--color-text-secondary)' }} />
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No fee history found</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Date</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Receipt</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Student</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Amount</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Mode</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Branch</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Sync</th>
                </tr>
              </thead>
              <tbody>
                {history.map((tx: FeeTransaction) => (
                  <tr key={tx.id} className="table-row">
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{tx.payment_date}</td>
                    <td className="px-4 py-3 text-sm font-mono" style={{ color: 'var(--color-text-primary)' }}>{tx.receipt_no}</td>
                    <td className="px-4 py-3 text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{tx.student_name}</td>
                    <td className="px-4 py-3 text-sm font-semibold" style={{ color: 'var(--color-success)' }}>₹{tx.amount.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-sm capitalize" style={{ color: 'var(--color-text-secondary)' }}>{tx.payment_mode.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{tx.branch_id}</td>
                    <td className="px-4 py-3">{getStatusBadge(tx.sync_status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : displayFees.length === 0 ? (
          <div className="text-center py-20">
            <IndianRupee size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--color-text-secondary)' }} />
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No fee records found</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Student</th>
                <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Amount</th>
                <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Paid</th>
                <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Due Date</th>
                <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Mode</th>
                <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Status</th>
                {tab === 'defaulters' && <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Overdue</th>}
              </tr>
            </thead>
            <tbody>
              {displayFees.map((fee: any) => (
                <tr key={fee.id} className="table-row cursor-pointer" onClick={() => navigate('/fees/collect', { state: { feeRecord: fee } })}>
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{fee.student_name}</p>
                    <p className="text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>{fee.student_code}</p>
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>₹{fee.amount?.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-success)' }}>₹{fee.paid_amount?.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{fee.due_date}</td>
                  <td className="px-4 py-3 text-sm capitalize" style={{ color: 'var(--color-text-secondary)' }}>{fee.payment_mode?.replace('_', ' ') || '—'}</td>
                  <td className="px-4 py-3">{getStatusBadge(fee.status)}</td>
                  {tab === 'defaulters' && <td className="px-4 py-3"><span className="badge badge-danger">{fee.days_overdue} days</span></td>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default FeeListPage;
