import React, { useEffect, useState } from 'react';
import { UserCheck, Check, X, Clock, Calendar, Users as UsersIcon, CheckCircle2, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';
import type { Student, Batch, AttendanceStats, AttendanceRecord, AttendanceStatus } from '../../types';

const StudentAttendancePage: React.FC = () => {
  const { user } = useAuthStore();
  const [students, setStudents] = useState<Student[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<number>(0);
  const [date, setDate] = useState(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  });
  const [attendance, setAttendance] = useState<Record<number, string>>({});
  const [existingAttendance, setExistingAttendance] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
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
    if (!user) return;
    const loadStats = async () => {
      const permissions = authService.getBranchPermissions(user);
      const statsData = await window.api.attendance.getStats({ date, branchIds: permissions.view });
      setStats(statsData);
    };
    loadStats();

    if (!selectedBatch) {
      setStudents([]);
      setAttendance({});
      return;
    }

    const loadData = async () => {
      const permissions = authService.getBranchPermissions(user);
      const [studentsData, attendanceData] = await Promise.all([
        window.api.students.getAll({ batch_id: selectedBatch, status: 'active', branchIds: permissions.view }),
        window.api.attendance.getDaily({ date, batch_id: selectedBatch, branchIds: permissions.view }),
      ]);
      setStudents(studentsData);
      setExistingAttendance(attendanceData);
      const existing: Record<number, string> = {};
      attendanceData.forEach(a => { existing[a.student_id] = a.status; });
      setAttendance(existing);
    };
    loadData();
  }, [selectedBatch, date, user]);

  const markAll = (status: string) => {
    const newAttendance: Record<number, string> = {};
    students.forEach(s => { newAttendance[s.id] = status; });
    setAttendance(newAttendance);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const records = Object.entries(attendance).map(([id, status]) => {
        const student = students.find(s => s.id === Number(id));
        return {
          student_id: Number(id),
          branch_id: student?.branch_id || user.branch_id || '001',
          batch_id: selectedBatch,
          attendance_date: date,
          status: status as AttendanceStatus,
          remarks: ''
        };
      });
      await window.api.attendance.markBulk(records);
      setSaved(true);
      
      // Reload stats
      const permissions = authService.getBranchPermissions(user);
      setStats(await window.api.attendance.getStats({ date, branchIds: permissions.view }));
      
      setTimeout(() => setSaved(false), 3000);
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const statusConfig: Record<string, { icon: React.ReactNode; color: string; bg: string }> = {
    Present: { icon: <Check size={14} />, color: 'text-success', bg: 'bg-success/10' },
    Absent: { icon: <X size={14} />, color: 'text-danger', bg: 'bg-danger/10' },
    Leave: { icon: <Calendar size={14} />, color: 'text-warning', bg: 'bg-warning/10' },
    Late: { icon: <Clock size={14} />, color: 'text-info', bg: 'bg-info/10' },
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Attendance Dashboard</h1>
        {saved && <span className="badge badge-success animate-fade-in">✓ Saved successfully</span>}
      </div>

      {stats && (
        <div className="grid grid-cols-4 gap-4">
          <div className="card p-4 gradient-primary text-white flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">Present</p>
              <h3 className="text-2xl font-bold">{stats.today.present}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center"><CheckCircle2 size={20} /></div>
          </div>
          <div className="card p-4 flex items-center justify-between border-l-4 border-danger">
            <div>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Absent</p>
              <h3 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{stats.today.absent}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-danger/10 flex items-center justify-center"><AlertCircle size={20} className="text-danger" /></div>
          </div>
          <div className="card p-4 flex items-center justify-between border-l-4 border-warning">
            <div>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>On Leave</p>
              <h3 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{stats.today.leave}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center"><Calendar size={20} className="text-warning" /></div>
          </div>
          <div className="card p-4 flex items-center justify-between border-l-4 border-info">
            <div>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Late</p>
              <h3 className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{stats.today.late}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-info/10 flex items-center justify-center"><Clock size={20} className="text-info" /></div>
          </div>
        </div>
      )}

      {stats && stats.weeklyTrend && stats.weeklyTrend.length > 0 && (
        <div className="card p-4">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>7-Day Present Trend</h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.weeklyTrend}>
                <XAxis dataKey="date" tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} axisLine={{ stroke: 'var(--color-border)' }} tickFormatter={(val) => val.split('-').slice(1).join('/')} />
                <YAxis tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} axisLine={{ stroke: 'var(--color-border)' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--color-surface-elevated)', borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }} 
                  labelStyle={{ color: 'var(--color-text-secondary)' }}
                />
                <Line type="monotone" dataKey="present" stroke="var(--color-primary)" strokeWidth={3} dot={{ fill: 'var(--color-primary)' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text-primary)' }}>Mark Attendance</h2>

      <div className="card p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <select value={selectedBatch} onChange={(e) => setSelectedBatch(Number(e.target.value))} className="input-field w-56">
            <option value={0}>Select Batch</option>
            {batches.map(b => <option key={b.id} value={b.id}>{b.name} {b.course_name ? `(${b.course_name})` : ''}</option>)}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field w-44" />
          <div className="flex gap-2 ml-auto">
            <button onClick={() => markAll('Present')} className="btn-secondary text-xs">Mark All Present</button>
            <button onClick={() => markAll('Absent')} className="btn-secondary text-xs">Mark All Absent</button>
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
                      {(['Present', 'Absent', 'Leave', 'Late'] as const).map(status => {
                        const config = statusConfig[status];
                        const isSelected = attendance[student.id] === status;
                        return (
                          <button key={status} onClick={() => setAttendance({ ...attendance, [student.id]: status })}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-all ${isSelected ? `${config.bg} ${config.color} ring-1 ring-current` : 'hover:bg-surface-hover'}`}
                            style={!isSelected ? { color: 'var(--color-text-secondary)' } : {}}>
                            {config.icon}
                            {status}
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
