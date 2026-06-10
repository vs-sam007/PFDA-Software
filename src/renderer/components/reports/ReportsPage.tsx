import React, { useState, useEffect } from 'react';
import { FileText, Download, FileSpreadsheet } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';
import type { ReportType, Batch, Branch } from '../../types';

const reportTypes: { type: ReportType; label: string; description: string }[] = [
  { type: 'student', label: 'Student Report', description: 'List of all students with details' },
  { type: 'fee_collection', label: 'Fee Collection Report', description: 'All fee receipts and payments' },
  { type: 'pending_fee', label: 'Pending Fee Report', description: 'Students with pending fees' },
  { type: 'defaulter', label: 'Defaulter Report', description: 'Students with overdue fees' },
  { type: 'teacher_attendance', label: 'Teacher Attendance', description: 'Teacher attendance records' },
  { type: 'student_attendance', label: 'Student Attendance', description: 'Student attendance records' },
  { type: 'enquiry', label: 'Enquiry Report', description: 'All enquiries and their status' },
  { type: 'revenue', label: 'Revenue Report', description: 'Monthly revenue breakdown' },
];

const ReportsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [selectedType, setSelectedType] = useState<ReportType>('student');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [batchId, setBatchId] = useState<number | ''>('');
  const [batches, setBatches] = useState<Batch[]>([]);
  const [branchId, setBranchId] = useState<string>('');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [reportData, setReportData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (user?.role === 'owner') {
        const b = await window.api.sync.getBranches();
        setBranches(b || []);
      }
      setBatches(await window.api.batches.getAll());
    };
    init();
  }, [user]);

  const generateReport = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const permissions = authService.getBranchPermissions(user);
      const branchIds = user.role === 'owner' && branchId ? [branchId] : permissions.view;
      
      let data: any[];
      if (selectedType === 'student_attendance') {
        data = await window.api.attendance.getReports({
          startDate: startDate || new Date().toISOString().split('T')[0],
          endDate: endDate || new Date().toISOString().split('T')[0],
          batch_id: batchId ? Number(batchId) : undefined,
          branchIds
        });
      } else {
        data = await window.api.reports.generate({ 
          type: selectedType, 
          start_date: startDate || undefined, 
          end_date: endDate || undefined 
        });
      }
      
      setReportData(data);
      setGenerated(true);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const getColumns = (): string[] => {
    if (reportData.length === 0) return [];
    return Object.keys(reportData[0]);
  };

  const exportToCSV = () => {
    if (reportData.length === 0) return;
    const columns = getColumns();
    const csvRows = [];
    csvRows.push(columns.map(c => c.replace(/_/g, ' ')).join(','));
    for (const row of reportData) {
      const values = columns.map(col => {
        const val = row[col];
        if (val === null || val === undefined) return '""';
        return `"${String(val).replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(','));
    }
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedType}_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="page-title">Reports</h1>

      <div className="grid grid-cols-4 gap-3">
        {reportTypes.map(rt => (
          <button key={rt.type} onClick={() => { setSelectedType(rt.type); setGenerated(false); }}
            className={`p-4 rounded-xl border text-left transition-all ${selectedType === rt.type ? 'border-primary bg-primary-light' : 'hover:border-primary/50'}`}
            style={{ borderColor: selectedType !== rt.type ? 'var(--color-border)' : undefined, background: selectedType !== rt.type ? 'var(--color-surface)' : undefined }}>
            <FileText size={18} className={selectedType === rt.type ? 'text-primary mb-2' : 'mb-2'} style={selectedType !== rt.type ? { color: 'var(--color-text-secondary)' } : {}} />
            <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{rt.label}</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>{rt.description}</p>
          </button>
        ))}
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Start Date</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field w-40" /></div>
          <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>End Date</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field w-40" /></div>
          
          {selectedType === 'student_attendance' && (
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Batch</label>
              <select value={batchId} onChange={(e) => setBatchId(e.target.value ? Number(e.target.value) : '')} className="input-field w-40">
                <option value="">All Batches</option>
                {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
          )}

          {user?.role === 'owner' && (
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Branch</label>
              <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="input-field w-40">
                <option value="">All Branches</option>
                {branches.map(b => <option key={b.branch_code} value={b.branch_code}>{b.branch_code}</option>)}
              </select>
            </div>
          )}

          <button onClick={generateReport} disabled={loading} className="btn-primary flex items-center gap-2 ml-auto">{loading ? 'Generating...' : 'Generate Report'}</button>
        </div>
      </div>

      {generated && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{reportData.length} records found</p>
            {reportData.length > 0 && (
              <button onClick={exportToCSV} className="btn-secondary text-xs flex items-center gap-1">
                <FileSpreadsheet size={14} /> Export CSV
              </button>
            )}
          </div>
          {reportData.length === 0 ? (
            <div className="text-center py-20"><p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No data found for the selected criteria</p></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                  {getColumns().map(col => <th key={col} className="text-left text-xs font-semibold px-4 py-3 whitespace-nowrap" style={{ color: 'var(--color-text-secondary)' }}>{col.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</th>)}
                </tr></thead>
                <tbody>{reportData.map((row, idx) => (
                  <tr key={idx} className="table-row">{getColumns().map(col => (
                    <td key={col} className="px-4 py-3 text-sm whitespace-nowrap" style={{ color: 'var(--color-text-primary)' }}>
                      {typeof row[col] === 'number' ? row[col].toLocaleString('en-IN') : row[col] || '—'}
                    </td>
                  ))}</tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
