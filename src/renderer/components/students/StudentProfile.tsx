import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, BookOpen, Hash } from 'lucide-react';
import type { Student } from '../../types';

const StudentProfile: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await window.api.students.getById(Number(id));
        setStudent(data);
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
            <div className="flex items-center gap-4 mt-3">
              <span className={`badge ${student.status === 'active' ? 'badge-success' : student.status === 'inactive' ? 'badge-danger' : 'badge-info'}`}>
                {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
              </span>
              {student.course_name && <span className="badge badge-primary">{student.course_name}</span>}
              {student.batch_name && <span className="badge badge-info">{student.batch_name}</span>}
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
              { icon: <Hash size={16} />, label: "Father's Name", value: student.father_name },
              { icon: <Hash size={16} />, label: "Mother's Name", value: student.mother_name },
              { icon: <Calendar size={16} />, label: 'Date of Birth', value: student.dob },
              { icon: <Hash size={16} />, label: 'Aadhaar', value: student.aadhaar },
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
              { icon: <Phone size={16} />, label: 'Mobile', value: student.mobile },
              { icon: <Phone size={16} />, label: 'Alternate', value: student.alternate_mobile },
              { icon: <Mail size={16} />, label: 'Email', value: student.email },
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
    </div>
  );
};

export default StudentProfile;
