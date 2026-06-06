import React, { useEffect, useState } from 'react';
import { ClipboardList, Check, X, Clock, Calendar } from 'lucide-react';
import type { Teacher } from '../../types';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';

const TeacherAttendancePage: React.FC = () => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [date, setDate] = useState(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  });
  const [attendance, setAttendance] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { user } = useAuthStore();

  useEffect(() => {
    const load = async () => {
      const permissions = user ? authService.getBranchPermissions(user) : { view: [], manage: [] };
      const [teachersData, attendanceData] = await Promise.all([
        window.api.teachers.getAll({ branchIds: permissions.view }),
        window.api.attendance.getTeacherAttendance({ date }),
      ]);
      setTeachers(teachersData.filter((t: Teacher) => t.status === 'active'));
      const existing: Record<number, string> = {};
      attendanceData.forEach((a: any) => { existing[a.teacher_id] = a.status; });
      setAttendance(existing);
    };
    load();
  }, [date]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const records = Object.entries(attendance).map(([id, status]) => ({ entity_id: Number(id), date, status }));
      await window.api.attendance.markTeacher(records);
      setSaved(true); setTimeout(() => setSaved(false), 3000);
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
        <h1 className="page-title">Teacher Attendance</h1>
        {saved && <span className="badge badge-success animate-fade-in">✓ Saved</span>}
      </div>

      <div className="card p-4">
        <div className="flex items-center gap-3">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field w-44" />
          <div className="ml-auto">
            <button onClick={handleSave} disabled={saving || Object.keys(attendance).length === 0} className="btn-primary text-xs flex items-center gap-1">
              <Check size={14} />{saving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {teachers.length === 0 ? (
          <div className="text-center py-20"><ClipboardList size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--color-text-secondary)' }} /><p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No active teachers found</p></div>
        ) : (
          <table className="w-full">
            <thead><tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>#</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Teacher</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Subject</th>
              <th className="text-center text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Status</th>
            </tr></thead>
            <tbody>
              {teachers.map((teacher, idx) => (
                <tr key={teacher.id} className="table-row">
                  <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{idx + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg gradient-success flex items-center justify-center text-white text-xs font-semibold">{teacher.name.charAt(0)}</div>
                      <div><span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{teacher.name}</span><p className="text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>{teacher.teacher_id}</p></div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{teacher.subject || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1.5">
                      {(['present', 'absent', 'leave', 'half_day'] as const).map(status => {
                        const config = statusConfig[status];
                        const isSelected = attendance[teacher.id] === status;
                        return (
                          <button key={status} onClick={() => setAttendance({ ...attendance, [teacher.id]: status })}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-all ${isSelected ? `${config.bg} ${config.color} ring-1 ring-current` : 'hover:bg-surface-hover'}`}
                            style={!isSelected ? { color: 'var(--color-text-secondary)' } : {}}>
                            {config.icon}{status === 'half_day' ? 'Half' : status.charAt(0).toUpperCase() + status.slice(1)}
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

export default TeacherAttendancePage;
