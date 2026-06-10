import React, { useEffect, useState } from 'react';
import { Plus, Trash2, UserCog, Shield, AlertTriangle } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import type { UserRole } from '../../types';

const UserManagementPage: React.FC = () => {
  const { user } = useAuthStore();
  const [users, setUsers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', role: 'admin' as UserRole, name: '' });

  const loadData = async () => { setUsers(await window.api.users.getAll()); };
  useEffect(() => { loadData(); }, []);

  const handleSave = async () => {
    if (!form.username.trim() || !form.password.trim() || !form.name.trim()) return;
    await window.api.users.create(form);
    setShowForm(false);
    setForm({ username: '', password: '', role: 'admin', name: '' });
    loadData();
  };

  const handleDelete = async (id: number) => { await window.api.users.delete(id); loadData(); };

  if (user?.role !== 'owner') {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-200px)] animate-fade-in">
        <AlertTriangle size={48} className="text-warning mb-4 opacity-80" />
        <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--color-text-primary)' }}>Access Denied</h2>
        <p className="text-sm text-center max-w-md" style={{ color: 'var(--color-text-secondary)' }}>
          Only the Academy Owner has permission to view, create, or delete users.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in space-y-6">
      <div className="page-header">
        <h1 className="page-title">User Management</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2"><Plus size={18} />Add User</button>
      </div>

      <div className="card overflow-hidden">
        {users.length === 0 ? (
          <div className="text-center py-20"><UserCog size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--color-text-secondary)' }} /><p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No users yet. Add an admin user to enable login.</p></div>
        ) : (
          <table className="w-full">
            <thead><tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Name</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Username</th>
              <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Role</th>
              <th className="text-right text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Actions</th>
            </tr></thead>
            <tbody>{users.map(user => (
              <tr key={user.id} className="table-row">
                <td className="px-4 py-3 text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{user.name}</td>
                <td className="px-4 py-3 text-sm font-mono" style={{ color: 'var(--color-text-secondary)' }}>{user.username}</td>
                <td className="px-4 py-3"><span className={`badge ${user.role === 'admin' ? 'badge-primary' : 'badge-info'}`}>{user.role === 'admin' ? 'Admin' : 'Teacher'}</span></td>
                <td className="px-4 py-3 text-right"><button onClick={() => handleDelete(user.id)} className="w-7 h-7 rounded flex items-center justify-center hover:bg-surface-hover ml-auto"><Trash2 size={14} className="text-danger" /></button></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="card p-6 w-[400px] animate-scale-in">
            <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Add User</h3>
            <div className="space-y-4">
              <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Name *</label><input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" /></div>
              <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Username *</label><input type="text" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="input-field" /></div>
              <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Password *</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field" /></div>
              <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Role</label><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })} className="input-field"><option value="admin">Admin</option><option value="teacher">Teacher</option></select></div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} className="btn-primary">Add User</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagementPage;
