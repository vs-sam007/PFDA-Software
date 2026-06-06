import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, IndianRupee } from 'lucide-react';
import type { Student } from '../../types';

const FeeCollectionForm: React.FC = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState<any>(null);
  const [form, setForm] = useState({
    student_id: 0, amount: 0, payment_mode: 'cash' as string,
    payment_date: new Date().toISOString().split('T')[0],
    due_date: new Date().toISOString().split('T')[0], remarks: '',
  });

  useEffect(() => {
    window.api.students.getAll({ status: 'active' }).then(setStudents);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.student_id || !form.amount) return;
    setSaving(true);
    try {
      const result = await window.api.fees.collect(form);
      setReceipt(result);
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  if (receipt) {
    const student = students.find(s => s.id === form.student_id);
    return (
      <div className="max-w-lg mx-auto animate-fade-in">
        <div className="card p-8 text-center">
          <div className="w-16 h-16 rounded-full gradient-success flex items-center justify-center text-white mx-auto mb-4">
            <IndianRupee size={28} />
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>Payment Collected!</h2>
          <p className="text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>Receipt #{receipt.receipt_number}</p>
          <div className="text-left space-y-3 p-4 rounded-lg mb-6" style={{ background: 'var(--color-surface-elevated)' }}>
            <div className="flex justify-between text-sm"><span style={{ color: 'var(--color-text-secondary)' }}>Student</span><span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{receipt.student_name}</span></div>
            <div className="flex justify-between text-sm"><span style={{ color: 'var(--color-text-secondary)' }}>Amount</span><span className="font-medium" style={{ color: 'var(--color-success)' }}>₹{receipt.amount.toLocaleString('en-IN')}</span></div>
            <div className="flex justify-between text-sm"><span style={{ color: 'var(--color-text-secondary)' }}>Mode</span><span className="font-medium capitalize" style={{ color: 'var(--color-text-primary)' }}>{receipt.payment_mode?.replace('_', ' ')}</span></div>
            <div className="flex justify-between text-sm"><span style={{ color: 'var(--color-text-secondary)' }}>Date</span><span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{receipt.payment_date}</span></div>
          </div>
          <div className="flex gap-3 justify-center">
            <button onClick={() => navigate('/fees')} className="btn-secondary">Back to Fees</button>
            <button onClick={() => { setReceipt(null); setForm({ ...form, student_id: 0, amount: 0, remarks: '' }); }} className="btn-primary">Collect Another</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/fees')} className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-surface-hover transition-colors">
          <ArrowLeft size={20} style={{ color: 'var(--color-text-secondary)' }} />
        </button>
        <h1 className="page-title">Collect Fee</h1>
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
            <input type="number" required min={1} value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="input-field" placeholder="Enter amount" />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Payment Mode *</label>
            <select value={form.payment_mode} onChange={(e) => setForm({ ...form, payment_mode: e.target.value })} className="input-field">
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Payment Date</label>
            <input type="date" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Due Date</label>
            <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="input-field" />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Remarks</label>
          <textarea value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className="input-field min-h-[80px] resize-none" placeholder="Any notes..." />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate('/fees')} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            <Save size={16} />{saving ? 'Processing...' : 'Collect Payment'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FeeCollectionForm;
