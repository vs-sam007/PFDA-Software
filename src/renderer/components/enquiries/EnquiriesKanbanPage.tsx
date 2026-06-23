import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Search, MapPin, Phone, Calendar, AlertCircle, ArrowRight } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';
import EnquiryFormModal from './EnquiryFormModal';
import type { Enquiry, EnquiryStatus } from '../../types';
import { formatDate } from '../../utils/formatDate';

const STATUS_COLUMNS: EnquiryStatus[] = [
  'New', 'Contacted', 'Follow Up', 'Demo Scheduled', 'Demo Attended', 'Interested', 'Admission Done'
];

const EnquiriesKanbanPage: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  const [isFormOpen, setIsFormOpen] = useState(location.state?.openNewModal || false);
  const [editingEnquiry, setEditingEnquiry] = useState<Enquiry | null>(null);

  useEffect(() => {
    if (location.state?.openNewModal) {
      setIsFormOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, navigate, location.pathname]);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const permissions = authService.getBranchPermissions(user);
      const data = await window.api.enquiries.getAll({ 
        branchIds: permissions.view,
        search: search || undefined
      });
      // We exclude "Not Interested" from the main board unless searched
      setEnquiries(data.filter(e => e.status !== 'Not Interested' || search));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user, search]);

  useEffect(() => { loadData(); }, [loadData]);

  // Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, id: number) => {
    e.dataTransfer.setData('text/plain', id.toString());
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, newStatus: EnquiryStatus) => {
    e.preventDefault();
    const idStr = e.dataTransfer.getData('text/plain');
    if (!idStr) return;
    const id = parseInt(idStr, 10);
    
    // Optimistic UI Update
    const updatedEnquiries = enquiries.map(eq => 
      eq.id === id ? { ...eq, status: newStatus } : eq
    );
    setEnquiries(updatedEnquiries);

    try {
      await window.api.enquiries.updateStatus(id, newStatus);
      if (newStatus === 'Admission Done') {
        const confirmConvert = window.confirm('Do you want to convert this enquiry to a Student record?');
        if (confirmConvert) {
          await window.api.enquiries.convertToStudent(id);
          navigate('/students'); // Navigate to students to see the new student
        }
      }
    } catch (err) {
      console.error('Failed to update status', err);
      loadData(); // revert
    }
  };

  const getUrgencyColor = (dateStr: string | null) => {
    if (!dateStr) return '';
    const today = new Date().toISOString().split('T')[0];
    if (dateStr < today) return 'text-danger bg-danger/10';
    if (dateStr === today) return 'text-warning bg-warning/10';
    return 'text-success bg-success/10';
  };

  return (
    <div className="flex flex-col h-full animate-fade-in">
      <div className="page-header shrink-0">
        <div>
          <h1 className="page-title">CRM Pipeline</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            Drag and drop leads to update status
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate('/enquiries/dashboard')} className="btn-secondary">
            Dashboard
          </button>
          <button onClick={() => { setEditingEnquiry(null); setIsFormOpen(true); }} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> New Lead
          </button>
        </div>
      </div>

      <div className="card p-4 shrink-0 mb-4">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search by name, mobile, id..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            className="input-field pl-9" 
          />
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-primary rounded-full animate-spin" style={{ borderTopColor: 'transparent' }} />
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto custom-scrollbar pb-4">
          <div className="flex gap-4 min-w-max h-full px-1">
            {STATUS_COLUMNS.map(status => {
              const columnEnquiries = enquiries.filter(e => e.status === status);
              return (
                <div 
                  key={status}
                  className="w-[300px] flex flex-col flex-shrink-0 h-full rounded-xl border"
                  style={{ 
                    borderColor: 'var(--color-border)', 
                    background: 'var(--color-surface)',
                  }}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, status)}
                >
                  <div className="p-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--color-border)' }}>
                    <h3 className="font-semibold text-sm" style={{ color: 'var(--color-text-primary)' }}>{status}</h3>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' }}>
                      {columnEnquiries.length}
                    </span>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar min-h-[150px]">
                    {columnEnquiries.map(enq => (
                      <div 
                        key={enq.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, enq.id)}
                        onClick={() => { setEditingEnquiry(enq); setIsFormOpen(true); }}
                        className="p-3 rounded-lg border shadow-sm cursor-grab active:cursor-grabbing hover:border-primary/50 transition-colors bg-white dark:bg-gray-800"
                        style={{ borderColor: 'var(--color-border)' }}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <p className="text-sm font-semibold truncate pr-2" style={{ color: 'var(--color-text-primary)' }}>{enq.full_name}</p>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' }}>{enq.enquiry_id.split('-').pop()}</span>
                        </div>
                        
                        <div className="space-y-1.5 mb-3">
                          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                            <Phone size={12} /> {enq.mobile}
                          </div>
                          {enq.course_interest && (
                            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                              <ArrowRight size={12} /> {enq.course_interest}
                            </div>
                          )}
                          {enq.city && (
                            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                              <MapPin size={12} /> {enq.city}
                            </div>
                          )}
                        </div>

                        {enq.follow_up_date && (
                          <div className={`flex items-center gap-1.5 text-[10px] font-medium px-2 py-1 rounded w-fit ${getUrgencyColor(enq.follow_up_date)}`}>
                            <Calendar size={12} />
                            {formatDate(enq.follow_up_date)}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isFormOpen && (
        <EnquiryFormModal 
          enquiry={editingEnquiry}
          onClose={() => setIsFormOpen(false)}
          onSave={() => {
            setIsFormOpen(false);
            loadData();
          }}
        />
      )}
    </div>
  );
};

export default EnquiriesKanbanPage;
