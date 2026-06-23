import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Camera } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import type { Course, Batch, StudentFormData, Branch } from '../../types';
import { calculateAge } from '../../utils/formatDate';

const StudentForm: React.FC = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [filteredBatches, setFilteredBatches] = useState<Batch[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [saving, setSaving] = useState(false);
  const [nextId, setNextId] = useState('');

  const [form, setForm] = useState<StudentFormData>({
    full_name: '', father_name: '', mother_name: '', mobile: '', alternate_mobile: '', alternate_mobile_relation: 'Other', attempts: 1,
    email: '', address: '', dob: '', gender: 'other', branch_id: user?.role === 'owner' ? '' : (user?.branch_id || ''),
    course_id: 0, batch_id: 0,
    joining_date: new Date().toISOString().split('T')[0], photo: null, aadhaar: '', notes: '',
  });

  useEffect(() => {
    const init = async () => {
      const [coursesData, batchesData] = await Promise.all([
        window.api.courses.getAll(),
        window.api.batches.getAll(),
      ]);
      setCourses(coursesData);
      setBatches(batchesData);
      
      if (user?.role === 'owner') {
        const branchesData = await window.api.sync.getBranches();
        setBranches(branchesData);
      }

      if (isEdit) {
        const student = await window.api.students.getById(Number(id));
        if (student) {
          setForm({
            full_name: student.full_name, father_name: student.father_name, mother_name: student.mother_name,
            mobile: student.mobile, alternate_mobile: student.alternate_mobile, alternate_mobile_relation: student.alternate_mobile_relation || 'Other', attempts: student.attempts || 1, email: student.email,
            address: student.address, dob: student.dob, gender: student.gender || 'other', branch_id: student.branch_id || (user?.role === 'owner' ? '' : user?.branch_id) || '',
            course_id: student.course_id || 0, batch_id: student.batch_id || 0,
            joining_date: student.joining_date, photo: student.photo, aadhaar: student.aadhaar, notes: student.notes,
          });
          setFilteredBatches(batchesData.filter((b: Batch) => b.course_id === student.course_id));
        }
      } else {
        const nextStudentId = await window.api.students.getNextId();
        setNextId(nextStudentId);
      }
    };
    init();
  }, [id, isEdit]);

  const handleCourseChange = (courseId: number) => {
    setForm({ ...form, course_id: courseId, batch_id: 0 });
    setFilteredBatches(batches.filter(b => b.course_id === courseId));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm({ ...form, photo: reader.result as string });
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) return;
    setSaving(true);

    try {
      // Enforce branch_id for owners
      if (user?.role === 'owner' && !form.branch_id) {
        alert("Please select a branch.");
        return;
      }

      if (isEdit) {
        await window.api.students.update(Number(id), form);
      } else {
        await window.api.students.create(form);
      }
      navigate('/students');
    } catch (err) {
      console.error('Save error:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/students')} className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-surface-hover transition-colors">
          <ArrowLeft size={20} style={{ color: 'var(--color-text-secondary)' }} />
        </button>
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Student' : 'New Student'}</h1>
          {!isEdit && nextId && (
            <p className="text-sm mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>Student ID: {nextId}</p>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Photo & Basic Info */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Basic Information</h2>
          <div className="flex gap-6">
            {/* Photo Upload */}
            <div className="flex flex-col items-center gap-2">
              <label className="w-28 h-28 rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-colors overflow-hidden"
                style={{ borderColor: 'var(--color-border)' }}>
                {form.photo ? (
                  <img src={form.photo} alt="Student" className="w-full h-full object-cover" />
                ) : (
                  <>
                    <Camera size={24} style={{ color: 'var(--color-text-secondary)' }} />
                    <span className="text-[10px] mt-1" style={{ color: 'var(--color-text-secondary)' }}>Upload Photo</span>
                  </>
                )}
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>

            {/* Name Fields */}
            <div className="flex-1 grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Full Name *</label>
                <input type="text" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input-field" placeholder="Enter full name" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Father's Name</label>
                <input type="text" value={form.father_name} onChange={(e) => setForm({ ...form, father_name: e.target.value })} className="input-field" placeholder="Enter father's name" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Mother's Name</label>
                <input type="text" value={form.mother_name} onChange={(e) => setForm({ ...form, mother_name: e.target.value })} className="input-field" placeholder="Enter mother's name" />
              </div>
              <div>
                <div className="flex justify-between items-end mb-1.5">
                  <label className="text-xs font-medium block" style={{ color: 'var(--color-text-secondary)' }}>Date of Birth</label>
                  {form.dob && (
                    <span className="text-xs font-semibold" style={{ color: 'var(--color-primary)' }}>
                      Age: {calculateAge(form.dob)}
                    </span>
                  )}
                </div>
                <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Gender</label>
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as any })} className="input-field">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              {user?.role === 'owner' && (
                <div>
                  <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Branch *</label>
                  <select required value={form.branch_id || ''} onChange={(e) => setForm({ ...form, branch_id: e.target.value })} className="input-field">
                    <option value="">Select Branch</option>
                    {branches.map(b => <option key={b.branch_code} value={b.branch_code}>{b.branch_name}</option>)}
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Contact Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Student Mobile Number</label>
              <input type="tel" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="input-field" placeholder="Enter mobile number" />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Alternate Mobile</label>
                <input type="tel" value={form.alternate_mobile} onChange={(e) => setForm({ ...form, alternate_mobile: e.target.value })} className="input-field" placeholder="Enter alternate number" />
              </div>
              <div className="w-1/3">
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Relation</label>
                <select value={form.alternate_mobile_relation} onChange={(e) => setForm({ ...form, alternate_mobile_relation: e.target.value })} className="input-field">
                  <option value="Father">Father</option>
                  <option value="Mother">Mother</option>
                  <option value="Brother">Brother</option>
                  <option value="Sister">Sister</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Aadhaar Number</label>
              <div className="flex gap-2 items-center">
                <input type="text" maxLength={4} value={form.aadhaar.substring(0, 4)} onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setForm({ ...form, aadhaar: val + form.aadhaar.substring(4) });
                  if (val.length === 4) document.getElementById('aadhaar-2')?.focus();
                }} className="input-field text-center font-mono" placeholder="XXXX" id="aadhaar-1" />
                <span style={{ color: 'var(--color-text-secondary)' }}>-</span>
                <input type="text" maxLength={4} value={form.aadhaar.substring(4, 8)} onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setForm({ ...form, aadhaar: form.aadhaar.substring(0, 4) + val + form.aadhaar.substring(8) });
                  if (val.length === 4) document.getElementById('aadhaar-3')?.focus();
                  if (val.length === 0) document.getElementById('aadhaar-1')?.focus();
                }} className="input-field text-center font-mono" placeholder="XXXX" id="aadhaar-2" />
                <span style={{ color: 'var(--color-text-secondary)' }}>-</span>
                <input type="text" maxLength={4} value={form.aadhaar.substring(8, 12)} onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setForm({ ...form, aadhaar: form.aadhaar.substring(0, 8) + val });
                  if (val.length === 0) document.getElementById('aadhaar-2')?.focus();
                }} className="input-field text-center font-mono" placeholder="XXXX" id="aadhaar-3" />
              </div>
            </div>
            <div className="col-span-2">
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Address</label>
              <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field min-h-[80px] resize-none" placeholder="Enter address" />
            </div>
          </div>
        </div>

        {/* Academic */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Academic Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Course</label>
              <select value={form.course_id} onChange={(e) => handleCourseChange(Number(e.target.value))} className="input-field">
                <option value={0}>Select Course</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Batch</label>
              <select value={form.batch_id} onChange={(e) => setForm({ ...form, batch_id: Number(e.target.value) })} className="input-field">
                <option value={0}>Select Batch</option>
                {filteredBatches.map(b => <option key={b.id} value={b.id}>{b.name} {b.timing ? `(${b.timing})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Joining Date</label>
              <input type="date" value={form.joining_date} onChange={(e) => setForm({ ...form, joining_date: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Number of Attempts</label>
              <div className="flex gap-2">
                <input 
                  type={form.attempts === 'TILL' ? 'text' : 'number'} 
                  min={1} 
                  value={form.attempts} 
                  disabled={form.attempts === 'TILL'}
                  onChange={(e) => setForm({ ...form, attempts: parseInt(e.target.value) || 1 })} 
                  className="input-field flex-1" 
                />
                <button 
                  type="button" 
                  className="btn-secondary whitespace-nowrap px-3"
                  onClick={() => setForm({ ...form, attempts: form.attempts === 'TILL' ? 1 : 'TILL' })}
                >
                  {form.attempts === 'TILL' ? 'Enter Number' : 'Set TILL'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Additional Notes</h2>
          <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field min-h-[100px] resize-none" placeholder="Any additional notes..." />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/students')} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            <Save size={16} />
            {saving ? 'Saving...' : isEdit ? 'Update Student' : 'Register Student'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default StudentForm;
