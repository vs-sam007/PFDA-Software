import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, MessageSquare, Phone, Edit2, Trash2, Calendar } from 'lucide-react';
import type { Enquiry } from '../../types';

const statusColors: Record<string, string> = {
  new: 'badge-info', contacted: 'badge-primary', follow_up: 'badge-warning',
  demo_scheduled: 'badge-info', interested: 'badge-success', converted: 'badge-success', rejected: 'badge-danger',
};
const statusLabels: Record<string, string> = {
  new: 'New', contacted: 'Contacted', follow_up: 'Follow Up', demo_scheduled: 'Demo Scheduled',
  interested: 'Interested', converted: 'Converted', rejected: 'Rejected',
};
const sourceLabels: Record<string, string> = {
  instagram: 'Instagram', facebook: 'Facebook', website: 'Website', whatsapp: 'WhatsApp',
  referral: 'Referral', walk_in: 'Walk-In', other: 'Other',
};

const EnquiryListPage: React.FC = () => {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Enquiry | null>(null);
  const [form, setForm] = useState({ name: '', mobile: '', course_interested: '', source: 'walk_in', status: 'new', follow_up_date: '', notes: '' });
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      const filters: any = {};
      if (search) filters.search = search;
      if (filterStatus) filters.status = filterStatus;
      setEnquiries(await window.api.enquiries.getAll(filters));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [search, filterStatus]);

  const handleSave = async () => {
    if (!form.name.trim()) return;
    if (editing) { await window.api.enquiries.update(editing.id, form); }
    else { await window.api.enquiries.create(form as any); }
    setShowForm(false); setEditing(null);
    setForm({ name: '', mobile: '', course_interested: '', source: 'walk_in', status: 'new', follow_up_date: '', notes: '' });
    loadData();
  };

  const handleDelete = async (id: number) => { await window.api.enquiries.delete(id); loadData(); };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div><h1 className="page-title">Enquiries</h1><p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>{enquiries.length} enquiries</p></div>
        <button onClick={() => { setEditing(null); setForm({ name: '', mobile: '', course_interested: '', source: 'walk_in', status: 'new', follow_up_date: '', notes: '' }); setShowForm(true); }} className="btn-primary flex items-center gap-2"><Plus size={18} />Add Enquiry</button>
      </div>

      <div className="card p-4"><div className="flex gap-3">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-secondary)' }} /><input type="text" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-9" /></div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input-field w-48">
          <option value="">All Status</option>
          {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div></div>

      <div className="card overflow-hidden">
        {enquiries.length === 0 ? (
          <div className="text-center py-20"><MessageSquare size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--color-text-secondary)' }} /><p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No enquiries found</p></div>
        ) : (
          <table className="w-full">
            <thead><tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Enquiry</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Mobile</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Course</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Source</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Status</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Follow-up</th>
              <th className="text-right text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Actions</th>
            </tr></thead>
            <tbody>{enquiries.map(e => (
              <tr key={e.id} className="table-row">
                <td className="px-4 py-3"><p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{e.name}</p><p className="text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>{e.enquiry_id}</p></td>
                <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-primary)' }}>{e.mobile || '—'}</td>
                <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-primary)' }}>{e.course_interested || '—'}</td>
                <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{sourceLabels[e.source] || e.source}</td>
                <td className="px-4 py-3"><span className={`badge ${statusColors[e.status] || ''}`}>{statusLabels[e.status] || e.status}</span></td>
                <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{e.follow_up_date || '—'}</td>
                <td className="px-4 py-3"><div className="flex items-center justify-end gap-1">
                  <button onClick={() => { setEditing(e); setForm({ name: e.name, mobile: e.mobile, course_interested: e.course_interested, source: e.source, status: e.status, follow_up_date: e.follow_up_date || '', notes: e.notes }); setShowForm(true); }} className="w-7 h-7 rounded flex items-center justify-center hover:bg-surface-hover"><Edit2 size={14} style={{ color: 'var(--color-text-secondary)' }} /></button>
                  <button onClick={() => handleDelete(e.id)} className="w-7 h-7 rounded flex items-center justify-center hover:bg-surface-hover"><Trash2 size={14} className="text-danger" /></button>
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="card p-6 w-[520px] animate-scale-in">
            <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>{editing ? 'Edit Enquiry' : 'New Enquiry'}</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Name *</label><input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" /></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Mobile</label><input type="tel" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="input-field" /></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Course Interested</label><input type="text" value={form.course_interested} onChange={(e) => setForm({ ...form, course_interested: e.target.value })} className="input-field" /></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Source</label><select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="input-field">{Object.entries(sourceLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Status</label><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-field">{Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Follow-up Date</label><input type="date" value={form.follow_up_date} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} className="input-field" /></div>
              </div>
              <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Notes</label><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field min-h-[60px] resize-none" /></div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} className="btn-primary">{editing ? 'Update' : 'Add Enquiry'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnquiryListPage;
