import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, BookOpen, Clock } from 'lucide-react';
import type { Course, Batch, FeeType } from '../../types';

const CoursesPage: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [courseForm, setCourseForm] = useState({ name: '', description: '', fee_amount: 0, fee_type: 'monthly' as FeeType, duration_months: 12 });
  const [batchForm, setBatchForm] = useState({ name: '', course_id: 0, timing: '' });

  const loadData = async () => {
    const [c, b] = await Promise.all([window.api.courses.getAll(), window.api.batches.getAll()]);
    setCourses(c);
    setBatches(b);
  };

  useEffect(() => { loadData(); }, []);

  const handleSaveCourse = async () => {
    if (!courseForm.name.trim()) return;
    if (editingCourse) {
      await window.api.courses.update(editingCourse.id, courseForm);
    } else {
      await window.api.courses.create(courseForm);
    }
    setShowCourseModal(false);
    setEditingCourse(null);
    setCourseForm({ name: '', description: '', fee_amount: 0, fee_type: 'monthly', duration_months: 12 });
    loadData();
  };

  const handleSaveBatch = async () => {
    if (!batchForm.name.trim() || !batchForm.course_id) return;
    if (editingBatch) {
      await window.api.batches.update(editingBatch.id, batchForm);
    } else {
      await window.api.batches.create(batchForm);
    }
    setShowBatchModal(false);
    setEditingBatch(null);
    setBatchForm({ name: '', course_id: 0, timing: '' });
    loadData();
  };

  const handleDeleteCourse = async (id: number) => {
    await window.api.courses.delete(id);
    loadData();
  };

  const handleDeleteBatch = async (id: number) => {
    await window.api.batches.delete(id);
    loadData();
  };

  const openEditCourse = (course: Course) => {
    setEditingCourse(course);
    setCourseForm({ name: course.name, description: course.description, fee_amount: course.fee_amount, fee_type: course.fee_type, duration_months: course.duration_months });
    setShowCourseModal(true);
  };

  const openEditBatch = (batch: Batch) => {
    setEditingBatch(batch);
    setBatchForm({ name: batch.name, course_id: batch.course_id, timing: batch.timing });
    setShowBatchModal(true);
  };

  const feeTypeLabels: Record<string, string> = { one_time: 'One Time', monthly: 'Monthly', quarterly: 'Quarterly', custom: 'Custom' };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Courses & Batches</h1>
      </div>

      {/* Courses Section */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>Courses ({courses.length})</h2>
          <button onClick={() => { setEditingCourse(null); setCourseForm({ name: '', description: '', fee_amount: 0, fee_type: 'monthly', duration_months: 12 }); setShowCourseModal(true); }} className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={16} /> Add Course
          </button>
        </div>
        {courses.length === 0 ? (
          <div className="text-center py-12">
            <BookOpen size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--color-text-secondary)' }} />
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No courses yet. Add your first course to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map(course => (
              <div key={course.id} className="p-4 rounded-xl border transition-all hover:shadow-card-hover" style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface-elevated)' }}>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center text-white"><BookOpen size={18} /></div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditCourse(course)} className="w-7 h-7 rounded flex items-center justify-center hover:bg-surface-hover"><Edit2 size={14} style={{ color: 'var(--color-text-secondary)' }} /></button>
                    <button onClick={() => handleDeleteCourse(course.id)} className="w-7 h-7 rounded flex items-center justify-center hover:bg-surface-hover"><Trash2 size={14} className="text-danger" /></button>
                  </div>
                </div>
                <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>{course.name}</h3>
                {course.description && <p className="text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>{course.description}</p>}
                <div className="flex items-center gap-3 mt-2">
                  <span className="badge badge-primary">₹{course.fee_amount.toLocaleString('en-IN')}</span>
                  <span className="badge badge-info">{feeTypeLabels[course.fee_type]}</span>
                  <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{course.duration_months} months</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Batches Section */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>Batches ({batches.length})</h2>
          <button onClick={() => { setEditingBatch(null); setBatchForm({ name: '', course_id: courses[0]?.id || 0, timing: '' }); setShowBatchModal(true); }} className="btn-primary flex items-center gap-2 text-sm" disabled={courses.length === 0}>
            <Plus size={16} /> Add Batch
          </button>
        </div>
        {batches.length === 0 ? (
          <div className="text-center py-12">
            <Clock size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--color-text-secondary)' }} />
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No batches yet. Create a course first, then add batches.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Batch Name</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Course</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Timing</th>
                  <th className="text-right text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {batches.map(batch => (
                  <tr key={batch.id} className="table-row">
                    <td className="px-4 py-3 text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{batch.name}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{batch.course_name || '—'}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{batch.timing || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEditBatch(batch)} className="w-7 h-7 rounded flex items-center justify-center hover:bg-surface-hover"><Edit2 size={14} style={{ color: 'var(--color-text-secondary)' }} /></button>
                        <button onClick={() => handleDeleteBatch(batch.id)} className="w-7 h-7 rounded flex items-center justify-center hover:bg-surface-hover"><Trash2 size={14} className="text-danger" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Course Modal */}
      {showCourseModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="card p-6 w-[480px] animate-scale-in">
            <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>{editingCourse ? 'Edit Course' : 'Add Course'}</h3>
            <div className="space-y-4">
              <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Course Name *</label><input type="text" value={courseForm.name} onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })} className="input-field" placeholder="e.g. NEET Preparation" /></div>
              <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Description</label><textarea value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} className="input-field min-h-[60px] resize-none" /></div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Fee Amount</label><input type="number" value={courseForm.fee_amount} onChange={(e) => setCourseForm({ ...courseForm, fee_amount: Number(e.target.value) })} className="input-field" /></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Fee Type</label><select value={courseForm.fee_type} onChange={(e) => setCourseForm({ ...courseForm, fee_type: e.target.value as FeeType })} className="input-field"><option value="one_time">One Time</option><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="custom">Custom</option></select></div>
                <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Duration (Months)</label><input type="number" value={courseForm.duration_months} onChange={(e) => setCourseForm({ ...courseForm, duration_months: Number(e.target.value) })} className="input-field" /></div>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowCourseModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSaveCourse} className="btn-primary">{editingCourse ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="card p-6 w-[400px] animate-scale-in">
            <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>{editingBatch ? 'Edit Batch' : 'Add Batch'}</h3>
            <div className="space-y-4">
              <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Batch Name *</label><input type="text" value={batchForm.name} onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })} className="input-field" placeholder="e.g. Morning Batch A" /></div>
              <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Course *</label><select value={batchForm.course_id} onChange={(e) => setBatchForm({ ...batchForm, course_id: Number(e.target.value) })} className="input-field">{courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div><label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>Timing</label><input type="text" value={batchForm.timing} onChange={(e) => setBatchForm({ ...batchForm, timing: e.target.value })} className="input-field" placeholder="e.g. 9:00 AM - 12:00 PM" /></div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowBatchModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSaveBatch} className="btn-primary">{editingBatch ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoursesPage;
