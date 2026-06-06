import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import type { Enquiry, EnquiryFormData, Branch } from '../../types';

interface Props {
  enquiry?: Enquiry | null;
  onClose: () => void;
  onSave: () => void;
}

const sourceOptions = ['Walk In', 'Facebook', 'Instagram', 'WhatsApp', 'Referral', 'Website', 'Other'];
const statusOptions = ['New', 'Contacted', 'Follow Up', 'Demo Scheduled', 'Demo Attended', 'Interested', 'Not Interested', 'Admission Done'];

const EnquiryFormModal: React.FC<Props> = ({ enquiry, onClose, onSave }) => {
  const { user } = useAuthStore();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState<EnquiryFormData>({
    full_name: '',
    mobile: '',
    alternate_mobile: '',
    city: '',
    course_interest: '',
    source: 'Walk In',
    status: 'New',
    assigned_counsellor: '',
    follow_up_date: '',
    remarks: '',
    branch_id: user?.role === 'owner' ? '' : (user?.branch_id || '001')
  });

  useEffect(() => {
    const init = async () => {
      if (user?.role === 'owner') {
        const b = await window.api.sync.getBranches();
        setBranches(b || []);
      }
      if (enquiry) {
        setForm({
          full_name: enquiry.full_name,
          mobile: enquiry.mobile,
          alternate_mobile: enquiry.alternate_mobile,
          city: enquiry.city,
          course_interest: enquiry.course_interest,
          source: enquiry.source,
          status: enquiry.status,
          assigned_counsellor: enquiry.assigned_counsellor,
          follow_up_date: enquiry.follow_up_date || '',
          remarks: enquiry.remarks,
          branch_id: enquiry.branch_id
        });
      }
    };
    init();
  }, [enquiry, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.mobile.trim() || !form.branch_id) {
      alert('Name, Mobile, and Branch are required');
      return;
    }
    setLoading(true);
    try {
      if (enquiry) {
        await window.api.enquiries.update(enquiry.id, form);
      } else {
        await window.api.enquiries.create(form);
      }
      onSave();
    } catch (err) {
      console.error(err);
      alert('Failed to save enquiry');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in p-4">
      <div className="card w-full max-w-2xl max-h-[90vh] flex flex-col animate-scale-in">
        <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {enquiry ? 'Edit Enquiry' : 'New Enquiry'}
          </h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-surface-hover transition-colors">
            <X size={18} style={{ color: 'var(--color-text-secondary)' }} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar">
          <form id="enquiry-form" onSubmit={handleSubmit} className="space-y-4">
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Full Name *</label>
                <input required type="text" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input-field" placeholder="Student Name" />
              </div>
              
              {user?.role === 'owner' && (
                <div>
                  <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Branch *</label>
                  <select required value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })} className="input-field">
                    <option value="">Select Branch</option>
                    {branches.map(b => <option key={b.branch_code} value={b.branch_code}>{b.branch_code}</option>)}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Mobile *</label>
                <input required type="tel" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="input-field" placeholder="10-digit number" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Alternate Mobile</label>
                <input type="tel" value={form.alternate_mobile} onChange={(e) => setForm({ ...form, alternate_mobile: e.target.value })} className="input-field" placeholder="Optional" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>City</label>
                <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" placeholder="City / Area" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Course Interest</label>
                <input type="text" value={form.course_interest} onChange={(e) => setForm({ ...form, course_interest: e.target.value })} className="input-field" placeholder="e.g. NDA, CDS" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Source</label>
                <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as any })} className="input-field">
                  {sourceOptions.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })} className="input-field">
                  {statusOptions.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Assigned Counsellor</label>
                <input type="text" value={form.assigned_counsellor} onChange={(e) => setForm({ ...form, assigned_counsellor: e.target.value })} className="input-field" placeholder="Name of counsellor" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Follow-up Date</label>
                <input type="date" value={form.follow_up_date || ''} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} className="input-field" />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Remarks</label>
              <textarea value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className="input-field min-h-[80px] resize-none" placeholder="Any initial notes or discussion summary..." />
            </div>

          </form>
        </div>

        <div className="p-6 border-t flex justify-end gap-3" style={{ borderColor: 'var(--color-border)' }}>
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" form="enquiry-form" disabled={loading} className="btn-primary min-w-[100px]">
            {loading ? 'Saving...' : 'Save Enquiry'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EnquiryFormModal;
