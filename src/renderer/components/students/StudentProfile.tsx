import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, BookOpen, Hash, User, Building2, IndianRupee, Clock, CheckCircle } from 'lucide-react';
import type { StudentProfileData } from '../../types';
import { formatDate, calculateAge } from '../../utils/formatDate';

const StudentProfile: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentProfileData | null>(null);
  const [attendanceHistory, setAttendanceHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ledger' | 'attendance'>('ledger');

  useEffect(() => {
    const load = async () => {
      try {
        const [data, history] = await Promise.all([
          window.api.students.getProfile(Number(id)),
          window.api.attendance.getStudentHistory(Number(id))
        ]);
        setStudent(data);
        setAttendanceHistory(history);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-primary rounded-full animate-spin" style={{ borderTopColor: 'transparent' }} /></div>;
  if (!student) return <div className="text-center py-20"><p>Student not found</p></div>;

  return (
    <div className="max-w-4xl mx-auto animate-fade-in space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/students')} className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-surface-hover transition-colors">
          <ArrowLeft size={20} style={{ color: 'var(--color-text-secondary)' }} />
        </button>
        <h1 className="page-title">Student Profile</h1>
      </div>

      {/* Profile Card */}
      <div className="card p-6">
        <div className="flex items-start gap-6">
          <div className="w-24 h-24 rounded-xl gradient-primary flex items-center justify-center text-white text-3xl font-bold flex-shrink-0 overflow-hidden">
            {student.photo ? <img src={student.photo} alt={student.full_name} className="w-full h-full object-cover" /> : student.full_name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{student.full_name}</h2>
            <p className="text-sm font-mono mt-1" style={{ color: 'var(--color-text-secondary)' }}>{student.student_id}</p>
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <span className={`badge ${student.status === 'active' ? 'badge-success' : student.status === 'inactive' ? 'badge-danger' : 'badge-info'}`}>
                {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
              </span>
              {student.branch_id && (
                <span className="badge flex items-center gap-1" style={{ background: 'var(--color-surface-hover)', color: 'var(--color-text-primary)' }}>
                  <Building2 size={12} /> Branch {student.branch_id}
                </span>
              )}
              {student.course_name && <span className="badge badge-primary flex items-center gap-1"><BookOpen size={12} /> {student.course_name}</span>}
              {student.batch_name && <span className="badge badge-info flex items-center gap-1"><Clock size={12} /> {student.batch_name}</span>}
            </div>
          </div>
          <button onClick={() => navigate(`/students/${student.id}/edit`)} className="btn-primary">Edit Profile</button>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Personal Details</h3>
          <div className="space-y-3">
            {[
              { icon: <User size={16} />, label: "Gender", value: student.gender ? student.gender.charAt(0).toUpperCase() + student.gender.slice(1) : 'Other' },
              { icon: <Hash size={16} />, label: "Father's Name", value: student.father_name },
              { icon: <Hash size={16} />, label: "Mother's Name", value: student.mother_name },
              { icon: <Calendar size={16} />, label: 'Date of Birth', value: student.dob ? `${formatDate(student.dob)} (${calculateAge(student.dob)})` : '—' },
              { icon: <Hash size={16} />, label: 'Aadhaar', value: student.aadhaar ? student.aadhaar.replace(/(.{4})/g, '$1-').slice(0, -1) : '' },
              { icon: <BookOpen size={16} />, label: 'Number of Attempts', value: student.attempts?.toString() || '1' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <span style={{ color: 'var(--color-text-secondary)' }}>{item.icon}</span>
                <div>
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{item.label}</p>
                  <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{item.value || '—'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Contact Details</h3>
          <div className="space-y-3">
            {[
              { icon: <Phone size={16} />, label: 'Student Mobile Number', value: student.mobile },
              { icon: <Phone size={16} />, label: `Alternate (${student.alternate_mobile_relation || 'Other'})`, value: student.alternate_mobile },
              { icon: <MapPin size={16} />, label: 'Address', value: student.address },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <span style={{ color: 'var(--color-text-secondary)' }}>{item.icon}</span>
                <div>
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{item.label}</p>
                  <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{item.value || '—'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {student.notes && (
        <div className="card p-6">
          <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--color-text-primary)' }}>Notes</h3>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{student.notes}</p>
        </div>
      )}

      {/* Widgets Layer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6 gradient-primary text-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <IndianRupee size={20} />
            </div>
            <h3 className="font-semibold text-white/90">Fee Summary</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-white/70 text-sm">Total Fee</span>
              <span className="font-medium">₹{(student.fees || []).reduce((acc, f) => acc + f.amount, 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/70 text-sm">Paid</span>
              <span className="font-medium">₹{(student.fees || []).reduce((acc, f) => acc + f.paid_amount, 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/20">
              <span className="text-white/90 font-medium">Pending Dues</span>
              <span className="font-bold text-lg">
                ₹{(student.fees || []).reduce((acc, f) => acc + (f.amount - f.paid_amount), 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--color-surface-elevated)' }}>
              <CheckCircle size={20} className="text-primary" />
            </div>
            <h3 className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>Attendance</h3>
          </div>
          <div className="flex items-end gap-2 mb-4">
            <span className={`text-4xl font-bold ${(student.attendanceSummary?.percentage ?? 0) < 60 ? 'text-danger' : (student.attendanceSummary?.percentage ?? 0) < 75 ? 'text-warning' : ''}`} style={{ color: (student.attendanceSummary?.percentage ?? 0) >= 75 ? 'var(--color-text-primary)' : undefined }}>{student.attendanceSummary?.percentage ?? 0}%</span>
            <span className="text-sm pb-1" style={{ color: 'var(--color-text-secondary)' }}>Overall</span>
          </div>
          
          <div className="space-y-1 mt-2">
            <div className="flex justify-between text-xs">
              <span style={{ color: 'var(--color-text-secondary)' }}>Total Classes: {student.attendanceSummary?.total ?? 0}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-success">Present: {student.attendanceSummary?.present ?? 0}</span>
              <span className="text-danger">Absent: {student.attendanceSummary?.absent ?? 0}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-warning">Leave: {student.attendanceSummary?.leave ?? 0}</span>
              <span className="text-info">Late: {student.attendanceSummary?.late ?? 0}</span>
            </div>
          </div>
          
          {(student.attendanceSummary?.percentage ?? 0) < 60 ? (
            <div className="mt-3 px-3 py-1.5 rounded bg-danger/10 text-danger text-xs font-medium text-center">Critical Attendance Level</div>
          ) : (student.attendanceSummary?.percentage ?? 0) < 75 ? (
            <div className="mt-3 px-3 py-1.5 rounded bg-warning/10 text-warning text-xs font-medium text-center">Warning: Below 75%</div>
          ) : null}
        </div>
      </div>

      {/* Tabs Layer */}
      <div className="card overflow-hidden">
        <div className="flex border-b" style={{ borderColor: 'var(--color-border)' }}>
          <button 
            onClick={() => setActiveTab('ledger')}
            className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'ledger' ? 'border-primary text-primary' : 'border-transparent text-secondary hover:text-primary'}`}
          >
            Fee Ledger
          </button>
          <button 
            onClick={() => setActiveTab('attendance')}
            className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'attendance' ? 'border-primary text-primary' : 'border-transparent text-secondary hover:text-primary'}`}
          >
            Attendance History
          </button>
        </div>

        <div className="p-0">
          {activeTab === 'ledger' && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                    <th className="text-left text-xs font-semibold px-6 py-3" style={{ color: 'var(--color-text-secondary)' }}>Date</th>
                    <th className="text-left text-xs font-semibold px-6 py-3" style={{ color: 'var(--color-text-secondary)' }}>Mode</th>
                    <th className="text-right text-xs font-semibold px-6 py-3" style={{ color: 'var(--color-text-secondary)' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(student.transactions || []).length === 0 ? (
                    <tr><td colSpan={3} className="px-6 py-8 text-center text-sm" style={{ color: 'var(--color-text-secondary)' }}>No transactions found</td></tr>
                  ) : (
                    (student.transactions || []).map((t, idx) => (
                      <tr key={idx} className="border-b last:border-0" style={{ borderColor: 'var(--color-border)' }}>
                        <td className="px-6 py-3 text-sm" style={{ color: 'var(--color-text-primary)' }}>{t.payment_date}</td>
                        <td className="px-6 py-3 text-sm" style={{ color: 'var(--color-text-primary)' }}>
                          <span className="px-2 py-1 rounded text-xs uppercase" style={{ background: 'var(--color-surface-hover)' }}>{t.payment_mode}</span>
                        </td>
                        <td className="px-6 py-3 text-sm text-right font-medium text-success">₹{t.amount.toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                    <th className="text-left text-xs font-semibold px-6 py-3" style={{ color: 'var(--color-text-secondary)' }}>Date</th>
                    <th className="text-left text-xs font-semibold px-6 py-3" style={{ color: 'var(--color-text-secondary)' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceHistory.length === 0 ? (
                    <tr><td colSpan={2} className="px-6 py-8 text-center text-sm" style={{ color: 'var(--color-text-secondary)' }}>No attendance history found</td></tr>
                  ) : (
                    attendanceHistory.map((a, idx) => (
                      <tr key={idx} className="border-b last:border-0" style={{ borderColor: 'var(--color-border)' }}>
                        <td className="px-6 py-3 text-sm" style={{ color: 'var(--color-text-primary)' }}>{a.attendance_date}</td>
                        <td className="px-6 py-3 text-sm">
                          <span className={`px-2 py-1 rounded text-xs uppercase font-medium ${
                            a.status === 'Present' ? 'bg-success/10 text-success' : 
                            a.status === 'Absent' ? 'bg-danger/10 text-danger' : 
                            a.status === 'Leave' ? 'bg-warning/10 text-warning' : 
                            'bg-info/10 text-info'
                          }`}>
                            {a.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;
