import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, Eye, Edit2, Trash2, X, Users as UsersIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { authService } from '../../services/authService';
import { formatDate } from '../../utils/formatDate';
import type { Student, Course, Batch, Branch } from '../../types';

const StudentListPage: React.FC = () => {
  const { user } = useAuthStore();
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [search, setSearch] = useState('');
  const [filterCourse, setFilterCourse] = useState<number | ''>('');
  const [filterBatch, setFilterBatch] = useState<number | ''>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterBranch, setFilterBranch] = useState<string>('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const filters: any = {};
      if (search) filters.search = search;
      if (filterCourse) filters.course_id = filterCourse;
      if (filterBatch) filters.batch_id = filterBatch;
      if (filterStatus) filters.status = filterStatus;
      
      const permissions = authService.getBranchPermissions(user);
      // If owner chose a specific branch filter, use that, else use their view permissions
      if (user.role === 'owner' && filterBranch) {
        filters.branchIds = [filterBranch];
      } else {
        filters.branchIds = permissions.view;
      }

      const promises: Promise<any>[] = [
        window.api.students.getAll(filters),
        window.api.courses.getAll(),
        window.api.batches.getAll(),
      ];
      if (user.role === 'owner') {
        promises.push(window.api.sync.getBranches());
      }

      const [studentsData, coursesData, batchesData, branchesData] = await Promise.all(promises);
      
      setStudents(studentsData);
      setCourses(coursesData);
      setBatches(batchesData);
      if (branchesData) setBranches(branchesData);
      
      // Reset to page 1 on filter change
      setCurrentPage(1);
    } catch (err) {
      console.error('Load error:', err);
    } finally {
      setLoading(false);
    }
  }, [search, filterCourse, filterBatch, filterStatus, filterBranch, user]);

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

  // Pagination logic
  const totalPages = Math.ceil(students.length / itemsPerPage);
  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return students.slice(start, start + itemsPerPage);
  }, [students, currentPage]);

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
          {user?.role === 'owner' && (
            <select value={filterBranch} onChange={(e) => setFilterBranch(e.target.value)} className="input-field w-36">
              <option value="">All Branches</option>
              {branches.map(b => <option key={b.branch_code} value={b.branch_code}>{b.branch_code}</option>)}
            </select>
          )}
          <select value={filterCourse} onChange={(e) => setFilterCourse(e.target.value ? Number(e.target.value) : '')} className="input-field w-40">
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={filterBatch} onChange={(e) => setFilterBatch(e.target.value ? Number(e.target.value) : '')} className="input-field w-40">
            <option value="">All Batches</option>
            {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input-field w-32">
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
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Attendance</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Joining</th>
                  <th className="text-left text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Status</th>
                  <th className="text-right text-xs font-semibold px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedStudents.map((student) => (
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
                    <td className="px-4 py-3">
                      {(() => {
                        const total = student.total_attendance || 0;
                        const present = student.present_attendance || 0;
                        if (total === 0) return <span className="text-xs text-secondary">—</span>;
                        const pct = Math.round((present / total) * 100);
                        return (
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{pct}%</span>
                            {pct < 60 && <span className="w-2 h-2 rounded-full bg-danger" title="Critical Attendance" />}
                            {pct >= 60 && pct < 75 && <span className="w-2 h-2 rounded-full bg-warning" title="Warning Attendance" />}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>{formatDate(student.joining_date)}</td>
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
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
                <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                  Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, students.length)} of {students.length}
                </span>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="w-8 h-8 rounded flex items-center justify-center disabled:opacity-50 hover:bg-surface-hover transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`w-8 h-8 rounded text-sm font-medium transition-colors ${
                          currentPage === i + 1 ? 'bg-primary text-white' : 'hover:bg-surface-hover'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <button 
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="w-8 h-8 rounded flex items-center justify-center disabled:opacity-50 hover:bg-surface-hover transition-colors"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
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
