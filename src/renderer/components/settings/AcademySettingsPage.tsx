import React, { useEffect, useState } from 'react';
import { Save, Building2, Camera } from 'lucide-react';

const AcademySettingsPage: React.FC = () => {
  const [form, setForm] = useState({ academy_name: '', logo: null as string | null, address: '', mobile: '', email: '', website: '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    window.api.settings.get().then(settings => {
      if (settings) setForm({ academy_name: settings.academy_name, logo: settings.logo, address: settings.address, mobile: settings.mobile, email: settings.email, website: settings.website });
    });
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm({ ...form, logo: reader.result as string });
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    try { await window.api.settings.update(form); setSaved(true); setTimeout(() => setSaved(false), 3000); }
    catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in space-y-6">
      <div className="page-header">
        <h1 className="page-title">Academy Settings</h1>
        {saved && <span className="badge badge-success animate-fade-in">✓ Saved</span>}
      </div>

      <div className="card p-6 space-y-5">
        <div className="flex items-center gap-6">
          <label className="w-24 h-24 rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-colors overflow-hidden" style={{ borderColor: 'var(--color-border)' }}>
            {form.logo ? <img src={form.logo} alt="Logo" className="w-full h-full object-cover" /> : <><Camera size={24} style={{ color: 'var(--color-text-secondary)' }} /><span className="text-[10px] mt-1" style={{ color: 'var(--color-text-secondary)' }}>Upload Logo</span></>}
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          </label>
          <div className="flex-1">
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Academy Name</label>
            <input type="text" value={form.academy_name} onChange={(e) => setForm({ ...form, academy_name: e.target.value })} className="input-field" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Mobile</label><input type="tel" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="input-field" /></div>
          <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" /></div>
          <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Website</label><input type="text" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="input-field" /></div>
        </div>

        <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Address</label><textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field min-h-[80px] resize-none" /></div>

        <div className="flex justify-end">
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2"><Save size={16} />{saving ? 'Saving...' : 'Save Settings'}</button>
        </div>
      </div>
    </div>
  );
};

export default AcademySettingsPage;
