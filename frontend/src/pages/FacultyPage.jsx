import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Eye, Power } from 'lucide-react';
import { facultyService } from '../services/facultyService';
import { courseService } from '../services/courseService';
import { departmentService } from '../services/departmentService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

const FALLBACK_DEPARTMENTS = ['Computer Science', 'Information Technology', 'Data Science', 'Electronics', 'Mathematics'];

const EMPTY_FORM = {
  facultyNumber: '',
  fullName: '',
  email: '',
  phone: '',
  designation: 'Assistant Professor',
  department: 'Computer Science',
  password: ''
};

export default function FacultyPage() {
  const toast = useToast();
  const [teacherList, setTeacherList] = useState([]);
  const [departments, setDepartments] = useState(FALLBACK_DEPARTMENTS);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [detailTeacher, setDetailTeacher] = useState(null);
  const [detailCourses, setDetailCourses] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    departmentService
      .getAll(true)
      .then((list) => {
        if (list?.length) setDepartments(list.map((d) => d.name));
      })
      .catch(() => {});
  }, []);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await facultyService.getAll({
        search: search.trim() || undefined,
        department: department || undefined
      });
      setTeacherList(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load teachers'));
    } finally {
      setLoading(false);
    }
  }, [search, department, toast]);

  useEffect(() => {
    const timer = setTimeout(loadTeachers, 200);
    return () => clearTimeout(timer);
  }, [loadTeachers]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, department: departments[0] || 'Computer Science' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditingId(t.id);
    setForm({
      facultyNumber: t.facultyNumber,
      fullName: t.fullName,
      email: t.email,
      phone: t.phone || '',
      designation: t.designation || 'Assistant Professor',
      department: t.department,
      password: ''
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const openDetails = async (t) => {
    setDetailTeacher(t);
    try {
      const courses = await courseService.getAll({ facultyId: t.id });
      setDetailCourses(courses);
    } catch {
      setDetailCourses([]);
    }
  };

  const handleToggleStatus = async (t) => {
    try {
      await facultyService.updateStatus(t.id, !t.enabled);
      toast.success(`Teacher ${t.fullName} ${!t.enabled ? 'activated / approved' : 'deactivated'}`);
      loadTeachers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update teacher account status'));
    }
  };

  const validate = () => {
    const errs = {};
    if (!form.facultyNumber.trim()) errs.facultyNumber = 'Teacher ID is required';
    if (!form.fullName.trim()) errs.fullName = 'Full name is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Invalid email address';
    if (!form.department.trim()) errs.department = 'Department is required';
    if (!editingId && form.password && form.password.length < 8) {
      errs.password = 'Password must be at least 8 characters';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form, password: form.password || undefined };
      if (editingId) {
        await facultyService.update(editingId, payload);
        toast.success('Teacher information updated');
      } else {
        await facultyService.create(payload);
        toast.success('Teacher account created');
      }
      setModalOpen(false);
      loadTeachers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save teacher'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await facultyService.remove(deleteTarget.id);
      toast.success(`Removed teacher ${deleteTarget.fullName}`);
      setDeleteTarget(null);
      loadTeachers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete teacher'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Teacher Management</h2>
          <p>Create, approve, edit, and assign teachers to departments and courses</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={17} />
          <span>Add Teacher</span>
        </button>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="form-control"
              placeholder="Search teachers by name, ID, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control"
            style={{ width: 220 }}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : teacherList.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Teacher ID</th>
                  <th>Name &amp; Designation</th>
                  <th>Email &amp; Phone</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Courses</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {teacherList.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.facultyNumber}</strong></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{t.fullName}</div>
                      <small style={{ color: 'var(--text-muted)' }}>{t.designation || 'Faculty'}</small>
                    </td>
                    <td>
                      <div>{t.email}</div>
                      <small style={{ color: 'var(--text-muted)' }}>{t.phone || '—'}</small>
                    </td>
                    <td>{t.department}</td>
                    <td>
                      <StatusBadge status={t.enabled ? 'ACTIVE' : 'DISABLED'} />
                    </td>
                    <td>
                      <span className="badge badge-blue">{t.assignedCoursesCount} Courses</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openDetails(t)} title="View Teacher Profile">
                          <Eye size={14} />
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(t)} title="Edit Teacher">
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${t.enabled ? 'btn-secondary' : 'btn-success'}`}
                          onClick={() => handleToggleStatus(t)}
                          title={t.enabled ? 'Deactivate Teacher' : 'Approve / Activate Teacher'}
                        >
                          <Power size={14} />
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(t)} title="Delete Teacher">
                          <Trash2 size={14} />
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Teacher Details' : 'Add New Teacher'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="teacher-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Teacher' : 'Create Teacher'}
            </button>
          </>
        }
      >
        <form id="teacher-form" onSubmit={handleSave} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label">Teacher / Employee ID *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. FAC-104"
              value={form.facultyNumber}
              onChange={(e) => setForm({ ...form, facultyNumber: e.target.value })}
            />
            {formErrors.facultyNumber && <span className="form-error">{formErrors.facultyNumber}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="Dr. Jane Doe"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            {formErrors.fullName && <span className="form-error">{formErrors.fullName}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Email *</label>
            <input
              type="email"
              className="form-control"
              placeholder="teacher@college.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {formErrors.email && <span className="form-error">{formErrors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Phone</label>
            <input
              type="tel"
              className="form-control"
              placeholder="+91-9876543210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Department *</label>
            <select
              className="form-control"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Designation</label>
            <input
              type="text"
              className="form-control"
              placeholder="Assistant Professor"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
            />
          </div>

          {!editingId && (
            <div className="form-group full-width">
              <label className="form-label">Initial Portal Password (optional, defaults to Teacher@123)</label>
              <input
                type="password"
                className="form-control"
                placeholder="Min 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              {formErrors.password && <span className="form-error">{formErrors.password}</span>}
            </div>
          )}
        </form>
      </Modal>

      <Modal
        isOpen={!!detailTeacher}
        onClose={() => setDetailTeacher(null)}
        title={`Teacher Profile — ${detailTeacher?.fullName || ''}`}
      >
        {detailTeacher && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="grid-2" style={{ marginBottom: 0 }}>
              <div>
                <small style={{ color: 'var(--text-muted)' }}>Teacher ID</small>
                <div style={{ fontWeight: 700 }}>{detailTeacher.facultyNumber}</div>
              </div>
              <div>
                <small style={{ color: 'var(--text-muted)' }}>Department</small>
                <div style={{ fontWeight: 700 }}>{detailTeacher.department}</div>
              </div>
              <div>
                <small style={{ color: 'var(--text-muted)' }}>Email</small>
                <div>{detailTeacher.email}</div>
              </div>
              <div>
                <small style={{ color: 'var(--text-muted)' }}>Phone &amp; Designation</small>
                <div>{detailTeacher.phone || '—'} · {detailTeacher.designation || 'Faculty'}</div>
              </div>
            </div>
            <div>
              <h4 style={{ margin: '8px 0' }}>Assigned Courses</h4>
              {detailCourses.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>No courses assigned yet.</p>
              ) : (
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Course Name</th>
                        <th>Credits</th>
                        <th>Enrolled</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailCourses.map((c) => (
                        <tr key={c.id}>
                          <td><strong>{c.courseCode}</strong></td>
                          <td>{c.courseName}</td>
                          <td>{c.credits}</td>
                          <td>{c.enrolledStudentsCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Teacher Account"
        message={`Delete ${deleteTarget?.fullName}? Any assigned courses will become unassigned.`}
        loading={deleting}
      />
    </div>
  );
}
