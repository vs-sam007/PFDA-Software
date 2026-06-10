import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, IndianRupee, Plus } from 'lucide-react';
import type { Student, FeeStatus } from '../../types';

const FeeAddPage: React.FC = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    student_id: 0, amount: 0, due_date: '', status: 'pending' as FeeStatus, remarks: '',
  });

  useEffect(() => {
    window.api.students.getAll({ status: 'active' }).then(setStudents);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.student_id || !form.amount || !form.due_date) return;
    setSaving(true);
    try {
      await window.api.fees.createFeeRecord(form);
      navigate('/fees');
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/fees')} className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-surface-hover transition-colors">
          <ArrowLeft size={20} style={{ color: 'var(--color-text-secondary)' }} />
        </button>
        <h1 className="page-title">Create Fee Record</h1>
      </div>
      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        <div>
          <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Student *</label>
          <select required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: Number(e.target.value) })} className="input-field">
            <option value={0}>Select Student</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.full_name} ({s.student_id})</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Amount (₹) *</label>
            <input type="number" required min={1} value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="input-field" />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Due Date *</label>
            <input type="date" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="input-field" />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Remarks</label>
          <textarea value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className="input-field min-h-[80px] resize-none" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate('/fees')} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2"><Save size={16} />{saving ? 'Saving...' : 'Create Fee Record'}</button>
        </div>
      </form>
    </div>
  );
};

export default FeeAddPage;
