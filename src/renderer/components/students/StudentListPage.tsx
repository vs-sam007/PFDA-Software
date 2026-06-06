import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, Eye, Edit2, Trash2, X, Users as UsersIcon } from 'lucide-react';
import type { Student, Course, Batch } from '../../types';

const StudentListPage: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCourse, setFilterCourse] = useState<number | ''>('');
  const [filterBatch, setFilterBatch] = useState<number | ''>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    try {
      const filters: any = {};
      if (search) filters.search = search;
      if (filterCourse) filters.course_id = filterCourse;
      if (filterBatch) filters.batch_id = filterBatch;
      if (filterStatus) filters.status = filterStatus;

      const [studentsData, coursesData, batchesData] = await Promise.all([
        window.api.students.getAll(filters),
        window.api.courses.getAll(),
        window.api.batches.getAll(),
      ]);
      setStudents(studentsData);
      setCourses(coursesData);
      setBatches(batchesData);
    } catch (err) {
      console.error('Load error:', err);
    } finally {
      setLoading(false);
    }
  }, [search, filterCourse, filterBatch, filterStatus]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDelete = async (id: number) => {
    try {
      await window.api.students.delete(id);
      setStudents(students.filter(s => s.id !== id));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return <span className="badge badge-success">Active</span>;
      case 'inactive': return <span className="badge badge-danger">Inactive</span>;
      case 'alumni': return <span className="badge badge-info">Alumni</span>;
      default: return <span className="badge">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            {students.length} students registered
          </p>
        </div>
        <button onClick={() => navigate('/students/new')} className="btn-primary flex items-center gap-2">
          <Plus size={18} />
          Add Student
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-secondary)' }} />
            <input
              type="text"
              placeholder="Search by name, ID, or mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>
          <select value={filterCourse} onChange={(e) => setFilterCourse(e.target.value ? Number(e.target.value) : '')} className="input-field w-48">
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={filterBatch} onChange={(e) => setFilterBatch(e.target.value ? Number(e.target.value) : '')} className="input-field w-48">
            <option value="">All Batches</option>
            {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input-field w-40">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="alumni">Alumni</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-primary rounded-full animate-spin" style={{ borderTopColor: 'transparent' }} />
          </div>
        ) : students.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: 'var(--color-surface-elevated)' }}>
              <UsersIcon size={28} style={{ color: 'var(--color-text-secondary)' }} />
            </div>
            <p className="text-base font-medium mb-1" style={{ color: 'var(--color-text-primary)' }}>No Students Found</p>
            <p className="text-sm mb-4" style={{ color: 'var(--color-text-secondary)' }}>
              {search || filterCourse || filterBatch || filterStatus ? 'Try adjusting your filters' : 'Get started by adding your first student'}
            </p>
            {!search && !filterCourse && !filterBatch && !filterStatus && (
              <button onClick={() => navigate('/students/new')} className="btn-primary">Add Student</button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Student</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>ID</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Mobile</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Course</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Batch</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Joining</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Status</th>
                  <th className="text-right text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id} className="table-row">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                          {student.full_name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{student.full_name}</p>
                          <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{student.father_name ? `S/o ${student.father_name}` : ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-mono px-2 py-1 rounded" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' }}>
                        {student.student_id}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-primary)' }}>{student.mobile || '—'}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-primary)' }}>{student.course_name || '—'}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-primary)' }}>{student.batch_name || '—'}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{student.joining_date}</td>
                    <td className="px-4 py-3">{getStatusBadge(student.status)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => navigate(`/students/${student.id}`)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-surface-hover transition-colors" title="View">
                          <Eye size={16} style={{ color: 'var(--color-text-secondary)' }} />
                        </button>
                        <button onClick={() => navigate(`/students/${student.id}/edit`)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-surface-hover transition-colors" title="Edit">
                          <Edit2 size={16} style={{ color: 'var(--color-text-secondary)' }} />
                        </button>
                        <button onClick={() => setDeleteConfirm(student.id)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-surface-hover transition-colors" title="Delete">
                          <Trash2 size={16} className="text-danger" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="card p-6 w-[400px] animate-scale-in">
            <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text-primary)' }}>Delete Student?</h3>
            <p className="text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>
              This action cannot be undone. All associated records (fees, attendance) will also be deleted.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="btn-secondary">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="btn-danger">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentListPage;
