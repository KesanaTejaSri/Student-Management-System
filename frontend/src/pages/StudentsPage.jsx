import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  Power,
  KeyRound,
  Sparkles,
  Upload
} from 'lucide-react';
import { studentService } from '../services/studentService';
import { departmentService } from '../services/departmentService';
import { courseService } from '../services/courseService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import TableSkeleton from '../components/TableSkeleton';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

const FALLBACK_DEPARTMENTS = ['Computer Science', 'Information Technology', 'Data Science', 'Electronics', 'Mathematics'];
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const SEMESTERS = ['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'];
const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];

const createEmptyForm = (defaultDept = 'Computer Science') => ({
  studentNumber: '',
  fullName: '',
  email: '',
  phone: '',
  gender: 'Male',
  dateOfBirth: '',
  address: '',
  department: defaultDept,
  academicYear: '1st Year',
  semester: 'Semester 1',
  courseId: '',
  guardianName: '',
  guardianPhone: '',
  photoUrl: '',
  admissionDate: new Date().toISOString().slice(0, 10),
  password: ''
});

export default function StudentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const canManageStudents = user?.role === 'ADMIN' || user?.role === 'TEACHER' || user?.role === 'FACULTY';
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState(FALLBACK_DEPARTMENTS);
  const [courses, setCourses] = useState([]);
  const [pageInfo, setPageInfo] = useState({ page: 0, size: 8, totalElements: 0, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [semester, setSemester] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => createEmptyForm());
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [newStudentPassword, setNewStudentPassword] = useState('');
  const [resettingPw, setResettingPw] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([
      departmentService.getAll(true).catch(() => []),
      courseService.getAll().catch(() => [])
    ]).then(([deptList, courseList]) => {
      if (deptList?.length) setDepartments(deptList.map((d) => d.name));
      setCourses(courseList || []);
    });
  }, []);

  const fetchStudents = useCallback(
    async (pageNum = 0) => {
      setLoading(true);
      try {
        const res = await studentService.getAll({
          search: search.trim() || undefined,
          department: department || undefined,
          academicYear: academicYear || undefined,
          semester: semester || undefined,
          page: pageNum,
          size: 8
        });
        setStudents(res.content || []);
        setPageInfo({
          page: res.page,
          size: res.size,
          totalElements: res.totalElements,
          totalPages: res.totalPages
        });
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to fetch students'));
      } finally {
        setLoading(false);
      }
    },
    [search, department, academicYear, semester, toast]
  );

  useEffect(() => {
    const timer = setTimeout(() => fetchStudents(0), 220);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const openAddModal = useCallback(() => {
    setEditingId(null);
    setForm(createEmptyForm(departments[0] || 'Computer Science'));
    setFormErrors({});
    setModalOpen(true);
  }, [departments]);

  useEffect(() => {
    if (searchParams.get('action') === 'add' && canManageStudents) {
      openAddModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, canManageStudents, openAddModal]);

  const openEditModal = (student) => {
    setEditingId(student.id);
    setForm({
      studentNumber: student.studentNumber || '',
      fullName: student.fullName || '',
      email: student.email || '',
      phone: student.phone || '',
      gender: student.gender || 'Male',
      dateOfBirth: student.dateOfBirth || '',
      address: student.address || '',
      department: student.department || departments[0] || 'Computer Science',
      academicYear: student.academicYear || '1st Year',
      semester: student.semester || 'Semester 1',
      courseId: '',
      guardianName: student.guardianName || '',
      guardianPhone: student.guardianPhone || '',
      photoUrl: student.photoUrl || '',
      admissionDate: student.admissionDate || new Date().toISOString().slice(0, 10),
      password: ''
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const generateStudentNumber = () => {
    const year = new Date().getFullYear();
    const rand = Math.floor(100 + Math.random() * 900);
    setForm((prev) => ({ ...prev, studentNumber: `STU-${year}-${rand}` }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      toast.error('Please select a profile image under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, photoUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = 'Full name is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Invalid email format';
    if (form.phone && !/^[+]?[0-9\s-]{7,20}$/.test(form.phone.trim())) errs.phone = 'Invalid phone number';
    if (form.guardianPhone && !/^[+]?[0-9\s-]{7,20}$/.test(form.guardianPhone.trim())) {
      errs.guardianPhone = 'Invalid guardian phone number';
    }
    if (!form.department.trim()) errs.department = 'Department is required';
    if (!form.academicYear.trim()) errs.academicYear = 'Academic year is required';
    if (!editingId && form.password && form.password.length < 8) {
      errs.password = 'Initial password must be at least 8 characters';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        studentNumber: form.studentNumber.trim() || undefined,
        dateOfBirth: form.dateOfBirth || null,
        admissionDate: form.admissionDate || null,
        courseId: form.courseId ? Number(form.courseId) : null,
        password: form.password || undefined
      };
      if (editingId) {
        await studentService.update(editingId, payload);
        toast.success('Student record updated in MySQL');
      } else {
        await studentService.create(payload);
        toast.success('New student registered and saved to MySQL');
      }
      setModalOpen(false);
      fetchStudents(pageInfo.page);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save student'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (student) => {
    try {
      await studentService.updateStatus(student.id, !student.accountEnabled);
      toast.success(`Student ${student.fullName} ${!student.accountEnabled ? 'activated' : 'deactivated'}`);
      fetchStudents(pageInfo.page);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update student status'));
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newStudentPassword || newStudentPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setResettingPw(true);
    try {
      await studentService.resetPassword(resetTarget.id, newStudentPassword);
      toast.success(`Password reset for ${resetTarget.fullName}`);
      setResetTarget(null);
      setNewStudentPassword('');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to reset student password'));
    } finally {
      setResettingPw(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await studentService.remove(deleteTarget.id);
      toast.success(`Deleted student ${deleteTarget.fullName}`);
      setDeleteTarget(null);
      fetchStudents(pageInfo.page);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete student'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Student Management</h2>
          <p>Register, search, filter, and manage student academic &amp; personal profiles</p>
        </div>
        {canManageStudents && (
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={17} />
            <span>Register Student</span>
          </button>
        )}
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="form-control"
              placeholder="Search by name, admission ID, department, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            style={{ width: 190 }}
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ width: 145 }}
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
          >
            <option value="">All Years</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ width: 155 }}
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
          >
            <option value="">All Semesters</option>
            {SEMESTERS.map((sem) => (
              <option key={sem} value={sem}>{sem}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={7} />
        ) : students.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Student</th>
                    <th>Department</th>
                    <th>Year / Semester</th>
                    <th>Status</th>
                    <th>Attendance</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => {
                    const initials = (s.fullName || 'S')
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <tr key={s.id}>
                        <td><strong>{s.studentNumber}</strong></td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {s.photoUrl ? (
                              <img src={s.photoUrl} alt={s.fullName} className="student-avatar-thumb" />
                            ) : (
                              <div className="student-avatar-thumb">{initials}</div>
                            )}
                            <div>
                              <div style={{ fontWeight: 600 }}>{s.fullName}</div>
                              <small style={{ color: 'var(--text-muted)' }}>{s.email}</small>
                            </div>
                          </div>
                        </td>
                        <td>{s.department}</td>
                        <td>
                          <span className="badge badge-blue">{s.academicYear}</span>
                          {s.semester && (
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 3 }}>{s.semester}</div>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={s.accountEnabled ? 'ACTIVE' : 'DISABLED'} />
                        </td>
                        <td>
                          <span className={`badge ${s.attendancePercentage >= 75 ? 'badge-green' : 'badge-amber'}`}>
                            {s.attendancePercentage ?? 0}%
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <Link
                              to={`/students/${s.id}`}
                              className="btn btn-secondary btn-sm"
                              title="View Student Profile"
                            >
                              <Eye size={14} />
                            </Link>
                            {canManageStudents && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openEditModal(s)}
                                title="Edit Student Details"
                              >
                                <Pencil size={14} />
                              </button>
                            )}
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  className={`btn btn-sm ${s.accountEnabled ? 'btn-secondary' : 'btn-success'}`}
                                  onClick={() => handleToggleStatus(s)}
                                  title={s.accountEnabled ? 'Deactivate Account' : 'Activate Account'}
                                >
                                  <Power size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => {
                                    setResetTarget(s);
                                    setNewStudentPassword('');
                                  }}
                                  title="Reset Password"
                                >
                                  <KeyRound size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => setDeleteTarget(s)}
                                  title="Delete Student"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span>
                Showing page <strong>{pageInfo.page + 1}</strong> of <strong>{Math.max(pageInfo.totalPages, 1)}</strong> (
                {pageInfo.totalElements} students)
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pageInfo.page <= 0}
                  onClick={() => fetchStudents(pageInfo.page - 1)}
                >
                  <ChevronLeft size={15} /> Prev
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pageInfo.page + 1 >= pageInfo.totalPages}
                  onClick={() => fetchStudents(pageInfo.page + 1)}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Student Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Student Information' : 'Register New Student'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="student-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Register Student'}
            </button>
          </>
        }
      >
        <form id="student-form" onSubmit={handleSave} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="Student full name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            {formErrors.fullName && <span className="form-error">{formErrors.fullName}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Student ID / Admission Number</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                className="form-control"
                placeholder="Auto-generated if blank"
                value={form.studentNumber}
                onChange={(e) => setForm({ ...form, studentNumber: e.target.value })}
              />
              {!editingId && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={generateStudentNumber} title="Auto-generate ID">
                  <Sparkles size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input
              type="email"
              className="form-control"
              placeholder="student@college.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {formErrors.email && <span className="form-error">{formErrors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              type="tel"
              className="form-control"
              placeholder="+91-9876543210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            {formErrors.phone && <span className="form-error">{formErrors.phone}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Gender</label>
            <select
              className="form-control"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              {GENDERS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Date of Birth</label>
            <input
              type="date"
              className="form-control"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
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
            <label className="form-label">Academic Year *</label>
            <select
              className="form-control"
              value={form.academicYear}
              onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Semester</label>
            <select
              className="form-control"
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value })}
            >
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>{sem}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Enroll in Course (Optional)</label>
            <select
              className="form-control"
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: e.target.value })}
            >
              <option value="">None / Enroll later</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.courseCode} — {c.courseName}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Parent / Guardian Name</label>
            <input
              type="text"
              className="form-control"
              placeholder="Guardian full name"
              value={form.guardianName}
              onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Parent / Guardian Phone</label>
            <input
              type="tel"
              className="form-control"
              placeholder="+91-9876543211"
              value={form.guardianPhone}
              onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
            />
            {formErrors.guardianPhone && <span className="form-error">{formErrors.guardianPhone}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Admission Date</label>
            <input
              type="date"
              className="form-control"
              value={form.admissionDate}
              onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Profile Photo (Optional, max 1MB)</label>
            <label className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start', cursor: 'pointer' }}>
              <Upload size={14} />
              <span>{form.photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
              <input type="file" accept="image/*" hidden onChange={handlePhotoUpload} />
            </label>
          </div>

          {!editingId && (
            <div className="form-group full-width">
              <label className="form-label">Initial Portal Password (optional, defaults to Student@123)</label>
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

          <div className="form-group full-width">
            <label className="form-label">Residential Address</label>
            <textarea
              rows={2}
              className="form-control"
              placeholder="Residential address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Admin: Reset Student Password Modal */}
      <Modal
        isOpen={!!resetTarget}
        onClose={() => setResetTarget(null)}
        title={`Reset Password — ${resetTarget?.fullName || ''}`}
        small
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setResetTarget(null)}>Cancel</button>
            <button type="submit" form="reset-student-pw-form" className="btn btn-primary" disabled={resettingPw}>
              {resettingPw ? 'Resetting...' : 'Reset Password'}
            </button>
          </>
        }
      >
        <form id="reset-student-pw-form" onSubmit={handleResetPassword}>
          <div className="form-group">
            <label className="form-label">New Password (min 8 characters) *</label>
            <input
              type="password"
              className="form-control"
              placeholder="Enter new strong password"
              value={newStudentPassword}
              onChange={(e) => setNewStudentPassword(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Admin: Delete Student Dialog */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Student Record"
        message={`Are you sure you want to delete ${deleteTarget?.fullName} (${deleteTarget?.studentNumber})? This will also remove their enrollments, attendance, and marks.`}
        loading={deleting}
      />
    </div>
  );
}
