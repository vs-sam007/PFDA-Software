import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, GraduationCap, Edit2, Trash2, Eye } from 'lucide-react';
import type { Teacher } from '../../types';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';

const TeacherListPage: React.FC = () => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState({ name: '', mobile: '', subject: '', qualification: '', joining_date: new Date().toISOString().split('T')[0], salary: 0, address: '', photo: null as string | null, branch_id: '' });
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const loadData = async () => {
    try { 
      const permissions = user ? authService.getBranchPermissions(user) : { view: [], manage: [] };
      setTeachers(await window.api.teachers.getAll({ search: search || undefined, branchIds: permissions.view })); 
    }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [search]);

  const handleSave = async () => {
    if (!form.name.trim()) return;
    if (!form.branch_id && user?.role === 'owner') return;
    if (editing) { await window.api.teachers.update(editing.id, form); }
    else { await window.api.teachers.create(form); }
    setShowForm(false); setEditing(null);
    setForm({ name: '', mobile: '', subject: '', qualification: '', joining_date: new Date().toISOString().split('T')[0], salary: 0, address: '', photo: null, branch_id: user?.role === 'owner' ? '' : (user?.branch_id || '') });
    loadData();
  };

  const handleDelete = async (id: number) => { await window.api.teachers.delete(id); loadData(); };

  const openEdit = (t: Teacher) => {
    setEditing(t); setForm({ name: t.name, mobile: t.mobile, subject: t.subject, qualification: t.qualification, joining_date: t.joining_date, salary: t.salary, address: t.address, photo: t.photo, branch_id: t.branch_id || '' }); setShowForm(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div><h1 className="page-title">Teachers</h1><p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>{teachers.length} teachers</p></div>
        <button onClick={() => { setEditing(null); setForm({ name: '', mobile: '', subject: '', qualification: '', joining_date: new Date().toISOString().split('T')[0], salary: 0, address: '', photo: null, branch_id: user?.role === 'owner' ? '' : (user?.branch_id || '') }); setShowForm(true); }} className="btn-primary flex items-center gap-2"><Plus size={18} />Add Teacher</button>
      </div>

      <div className="card p-4">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-secondary)' }} />
          <input type="text" placeholder="Search teachers..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-9" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {teachers.map(teacher => (
          <div key={teacher.id} className="card p-5 hover:shadow-card-hover transition-all">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl gradient-success flex items-center justify-center text-white text-lg font-bold flex-shrink-0 overflow-hidden">
                {teacher.photo ? <img src={teacher.photo} alt="" className="w-full h-full object-cover" /> : teacher.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-primary)' }}>{teacher.name}</h3>
                <p className="text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>{teacher.teacher_id}</p>
                <div className="flex gap-2 mt-2">
                  {teacher.subject && <span className="badge badge-primary">{teacher.subject}</span>}
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-xs"><span style={{ color: 'var(--color-text-secondary)' }}>Mobile</span><span style={{ color: 'var(--color-text-primary)' }}>{teacher.mobile || '—'}</span></div>
              <div className="flex justify-between text-xs"><span style={{ color: 'var(--color-text-secondary)' }}>Salary</span><span style={{ color: 'var(--color-text-primary)' }}>₹{teacher.salary.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between text-xs"><span style={{ color: 'var(--color-text-secondary)' }}>Joined</span><span style={{ color: 'var(--color-text-primary)' }}>{teacher.joining_date}</span></div>
            </div>
            <div className="flex gap-2 mt-4 pt-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <button onClick={() => openEdit(teacher)} className="btn-secondary flex-1 text-xs py-1.5">Edit</button>
              <button onClick={() => handleDelete(teacher.id)} className="btn-danger flex-1 text-xs py-1.5">Delete</button>
            </div>
          </div>
        ))}
        {teachers.length === 0 && !loading && (
          <div className="col-span-full text-center py-20">
            <GraduationCap size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--color-text-secondary)' }} />
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No teachers found</p>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="card p-6 w-[520px] max-h-[90vh] overflow-y-auto animate-scale-in">
            <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>{editing ? 'Edit Teacher' : 'Add Teacher'}</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Name *</label><input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" /></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Mobile</label><input type="tel" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="input-field" /></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Subject</label><input type="text" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-field" /></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Qualification</label><input type="text" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="input-field" /></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Joining Date</label><input type="date" value={form.joining_date} onChange={(e) => setForm({ ...form, joining_date: e.target.value })} className="input-field" /></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Salary (₹)</label><input type="number" value={form.salary || ''} onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })} className="input-field" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Address</label><textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field min-h-[60px] resize-none" /></div>
                {user?.role === 'owner' && (
                  <div>
                    <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Branch *</label>
                    <select value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })} className="input-field">
                      <option value="">Select Branch</option>
                      <option value="001">Branch 001 - Main Branch</option>
                      <option value="002">Branch 002 - Sub Branch</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} className="btn-primary">{editing ? 'Update' : 'Add Teacher'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherListPage;
