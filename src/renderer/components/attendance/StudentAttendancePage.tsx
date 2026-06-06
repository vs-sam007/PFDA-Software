import React, { useEffect, useState } from 'react';
import { UserCheck, Check, X, Clock, Calendar } from 'lucide-react';
import type { Student, Batch } from '../../types';

const StudentAttendancePage: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<number>(0);
  const [date, setDate] = useState(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  });
  const [attendance, setAttendance] = useState<Record<number, string>>({});
  const [existingAttendance, setExistingAttendance] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const init = async () => {
      const [batchesData] = await Promise.all([window.api.batches.getAll()]);
      setBatches(batchesData);
      if (batchesData.length > 0) setSelectedBatch(batchesData[0].id);
    };
    init();
  }, []);

  useEffect(() => {
    if (!selectedBatch) return;
    const load = async () => {
      const [studentsData, attendanceData] = await Promise.all([
        window.api.students.getAll({ batch_id: selectedBatch, status: 'active' }),
        window.api.attendance.getStudentAttendance({ batch_id: selectedBatch, date }),
      ]);
      setStudents(studentsData);
      setExistingAttendance(attendanceData);
      const existing: Record<number, string> = {};
      attendanceData.forEach((a: any) => { existing[a.student_id] = a.status; });
      setAttendance(existing);
    };
    load();
  }, [selectedBatch, date]);

  const markAll = (status: string) => {
    const newAttendance: Record<number, string> = {};
    students.forEach(s => { newAttendance[s.id] = status; });
    setAttendance(newAttendance);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const records = Object.entries(attendance).map(([id, status]) => ({
        entity_id: Number(id), date, status,
      }));
      await window.api.attendance.markStudent(records);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const statusConfig: Record<string, { icon: React.ReactNode; color: string; bg: string }> = {
    present: { icon: <Check size={14} />, color: 'text-success', bg: 'bg-success/10' },
    absent: { icon: <X size={14} />, color: 'text-danger', bg: 'bg-danger/10' },
    leave: { icon: <Calendar size={14} />, color: 'text-warning', bg: 'bg-warning/10' },
    half_day: { icon: <Clock size={14} />, color: 'text-info', bg: 'bg-info/10' },
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Student Attendance</h1>
        {saved && <span className="badge badge-success animate-fade-in">✓ Saved successfully</span>}
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <select value={selectedBatch} onChange={(e) => setSelectedBatch(Number(e.target.value))} className="input-field w-56">
            <option value={0}>Select Batch</option>
            {batches.map(b => <option key={b.id} value={b.id}>{b.name} {b.course_name ? `(${b.course_name})` : ''}</option>)}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field w-44" />
          <div className="flex gap-2 ml-auto">
            <button onClick={() => markAll('present')} className="btn-secondary text-xs">Mark All Present</button>
            <button onClick={() => markAll('absent')} className="btn-secondary text-xs">Mark All Absent</button>
            <button onClick={handleSave} disabled={saving || Object.keys(attendance).length === 0} className="btn-primary text-xs flex items-center gap-1">
              <Check size={14} />{saving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {students.length === 0 ? (
          <div className="text-center py-20">
            <UserCheck size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--color-text-secondary)' }} />
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{selectedBatch ? 'No active students in this batch' : 'Select a batch to mark attendance'}</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>#</th>
                <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Student</th>
                <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>ID</th>
                <th className="text-center text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, idx) => (
                <tr key={student.id} className="table-row">
                  <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{idx + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center text-white text-xs font-semibold">{student.full_name.charAt(0)}</div>
                      <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{student.full_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>{student.student_id}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1.5">
                      {(['present', 'absent', 'leave', 'half_day'] as const).map(status => {
                        const config = statusConfig[status];
                        const isSelected = attendance[student.id] === status;
                        return (
                          <button key={status} onClick={() => setAttendance({ ...attendance, [student.id]: status })}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-all ${isSelected ? `${config.bg} ${config.color} ring-1 ring-current` : 'hover:bg-surface-hover'}`}
                            style={!isSelected ? { color: 'var(--color-text-secondary)' } : {}}>
                            {config.icon}
                            {status === 'half_day' ? 'Half' : status.charAt(0).toUpperCase() + status.slice(1)}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default StudentAttendancePage;
