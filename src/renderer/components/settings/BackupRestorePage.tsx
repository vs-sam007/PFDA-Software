import React, { useState } from 'react';
import { Database, Download, Upload, Shield, Check, AlertTriangle } from 'lucide-react';

const BackupRestorePage: React.FC = () => {
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleBackup = async () => {
    setLoading(true);
    try {
      const savePath = await window.api.backup.selectSaveLocation();
      if (savePath) {
        await window.api.backup.exportTo(savePath);
        setStatus({ type: 'success', message: `Backup saved to ${savePath}` });
      }
    } catch (err: any) { setStatus({ type: 'error', message: err.message || 'Backup failed' }); }
    finally { setLoading(false); }
  };

  const handleQuickBackup = async () => {
    setLoading(true);
    try {
      const path = await window.api.backup.create();
      setStatus({ type: 'success', message: `Auto-backup saved to ${path}` });
    } catch (err: any) { setStatus({ type: 'error', message: err.message || 'Backup failed' }); }
    finally { setLoading(false); }
  };

  const handleRestore = async () => {
    setLoading(true);
    try {
      const filePath = await window.api.backup.selectBackupFile();
      if (filePath) {
        await window.api.backup.restore(filePath);
        setStatus({ type: 'success', message: 'Database restored successfully! Please restart the app.' });
      }
    } catch (err: any) { setStatus({ type: 'error', message: err.message || 'Restore failed' }); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in space-y-6">
      <h1 className="page-title">Backup & Restore</h1>

      {status && (
        <div className={`flex items-center gap-3 p-4 rounded-xl animate-fade-in ${status.type === 'success' ? 'bg-success/10' : 'bg-danger/10'}`}>
          {status.type === 'success' ? <Check size={18} className="text-success" /> : <AlertTriangle size={18} className="text-danger" />}
          <p className="text-sm" style={{ color: 'var(--color-text-primary)' }}>{status.message}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        <div className="card p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center text-white"><Database size={22} /></div>
            <div className="flex-1">
              <h3 className="text-base font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>Quick Backup</h3>
              <p className="text-sm mb-4" style={{ color: 'var(--color-text-secondary)' }}>Save a backup to the default backup location in app data.</p>
              <button onClick={handleQuickBackup} disabled={loading} className="btn-primary flex items-center gap-2"><Shield size={16} />{loading ? 'Saving...' : 'Create Backup'}</button>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl gradient-success flex items-center justify-center text-white"><Download size={22} /></div>
            <div className="flex-1">
              <h3 className="text-base font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>Export Backup</h3>
              <p className="text-sm mb-4" style={{ color: 'var(--color-text-secondary)' }}>Export the database to a file at a location of your choice.</p>
              <button onClick={handleBackup} disabled={loading} className="btn-primary flex items-center gap-2"><Download size={16} />{loading ? 'Exporting...' : 'Export Database'}</button>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl gradient-warning flex items-center justify-center text-white"><Upload size={22} /></div>
            <div className="flex-1">
              <h3 className="text-base font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>Restore Backup</h3>
              <p className="text-sm mb-4" style={{ color: 'var(--color-text-secondary)' }}>Restore a previously saved backup. The current data will be replaced.</p>
              <button onClick={handleRestore} disabled={loading} className="btn-danger flex items-center gap-2"><Upload size={16} />{loading ? 'Restoring...' : 'Restore from File'}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BackupRestorePage;
