import React, { useState } from 'react';
import { FileText, Download, FileSpreadsheet } from 'lucide-react';
import type { ReportType } from '../../types';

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
  const [selectedType, setSelectedType] = useState<ReportType>('student');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportData, setReportData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);

  const generateReport = async () => {
    setLoading(true);
    try {
      const data = await window.api.reports.generate({ type: selectedType, start_date: startDate || undefined, end_date: endDate || undefined });
      setReportData(data);
      setGenerated(true);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const getColumns = (): string[] => {
    if (reportData.length === 0) return [];
    return Object.keys(reportData[0]);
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
        <div className="flex items-end gap-3">
          <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Start Date</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field w-44" /></div>
          <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>End Date</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field w-44" /></div>
          <button onClick={generateReport} disabled={loading} className="btn-primary flex items-center gap-2">{loading ? 'Generating...' : 'Generate Report'}</button>
        </div>
      </div>

      {generated && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{reportData.length} records found</p>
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
