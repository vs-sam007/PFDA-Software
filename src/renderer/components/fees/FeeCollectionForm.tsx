import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Save, IndianRupee } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';
import type { Student, Branch, PaymentMode } from '../../types';

const FeeCollectionForm: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [students, setStudents] = useState<Student[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<any>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [form, setForm] = useState({
    fee_record_id: location.state?.feeRecord?.id || 0,
    student_id: location.state?.feeRecord?.student_id || 0,
    amount: location.state?.feeRecord ? (location.state.feeRecord.amount - location.state.feeRecord.paid_amount) : 0,
    payment_mode: 'cash' as PaymentMode,
    payment_date: new Date().toISOString().split('T')[0],
    due_date: location.state?.feeRecord?.due_date || new Date().toISOString().split('T')[0], 
    remarks: '',
    branch_id: user?.role === 'owner' ? '' : (user?.branch_id || ''),
    total_fee: location.state?.feeRecord?.amount || 0,
    installments: 0,
    next_installment_date: ''
  });

  useEffect(() => {
    if (!user) return;
    const branchIds = authService.getBranchPermissions(user).view;
    
    window.api.students.getAll({ status: 'active', branchIds }).then(data => {
      setStudents(data);
      if (location.state?.feeRecord?.student_id) {
        const s = data.find((x: any) => x.id === location.state.feeRecord.student_id);
        if (s) setStudentSearch(`${s.full_name} (${s.student_id})`);
      }
    });
    if (user?.role === 'owner') {
      window.api.sync.getBranches().then(setBranches);
    }
  }, [user, location.state]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.student_id || !form.amount) return;
    setSaving(true);
    setError(null);
    try {
      const student = students.find(s => s.id === form.student_id);
      
      let finalBranchId = form.branch_id;
      if (user?.role === 'owner' && !finalBranchId) {
        throw new Error("Please select a branch to sync this fee to.");
      }
      if (!finalBranchId) finalBranchId = 'UNKNOWN';

      const payload = {
        ...form,
        branch_id: finalBranchId,
        student_name: student?.full_name || 'Unknown',
      };
      const result = await window.api.fees.collect(payload);
      setReceipt(result);
    } catch (err: any) { 
      console.error(err);
      setError(err.message || 'Failed to collect payment');
    }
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
            <button onClick={() => navigate('/fees/print', { state: { receiptId: receipt.id } })} className="btn-secondary">Print Receipt</button>
            <button onClick={() => navigate('/fees')} className="btn-secondary">Back to Fees</button>
            <button onClick={() => { setReceipt(null); setForm({ ...form, student_id: 0, amount: 0, total_fee: 0, remarks: '', installments: 0 }); }} className="btn-primary">Collect Another</button>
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
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4">
            {error}
          </div>
        )}
        {user?.role === 'owner' && (
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Branch for Sync *</label>
            <select required value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })} className="input-field">
              <option value="">Select Branch</option>
              {branches.map(b => <option key={b.branch_code} value={b.branch_code}>{b.branch_name} ({b.branch_code})</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Student *</label>
          <input 
            list="student-list"
            required
            disabled={!!form.fee_record_id}
            value={studentSearch}
            placeholder="Search by name or ID..."
            onChange={(e) => {
              const val = e.target.value;
              setStudentSearch(val);
              const matchedStudent = students.find(s => `${s.full_name} (${s.student_id})` === val);
              setForm({ ...form, student_id: matchedStudent ? matchedStudent.id : 0 });
            }}
            className="input-field disabled:opacity-50 w-full"
          />
          <datalist id="student-list">
            {students.map(s => <option key={s.id} value={`${s.full_name} (${s.student_id})`} />)}
          </datalist>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Total Fee (₹) *</label>
            <input type="number" required min={1} value={form.total_fee || ''} onChange={(e) => setForm({ ...form, total_fee: Number(e.target.value) })} className="input-field" disabled={!!form.fee_record_id} placeholder="Total course fee" />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Amount Paying Now (₹) *</label>
            <input type="number" required min={1} value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="input-field" placeholder="Amount being paid" />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Payment Mode *</label>
            <select value={form.payment_mode} onChange={(e) => setForm({ ...form, payment_mode: e.target.value as PaymentMode })} className="input-field">
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Payment Date</label>
            <input type="date" required value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Due Date</label>
            <input type="date" disabled={!!form.fee_record_id} required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="input-field disabled:opacity-50" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>No. of Future Installments</label>
            <input type="number" min={0} value={form.installments} onChange={(e) => setForm({ ...form, installments: parseInt(e.target.value) || 0 })} className="input-field" placeholder="0 for fully paid" />
          </div>
          {form.installments > 0 && (
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Next Installment Date</label>
              <input type="date" required value={form.next_installment_date} onChange={(e) => setForm({ ...form, next_installment_date: e.target.value })} className="input-field" />
            </div>
          )}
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
