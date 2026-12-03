import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, UserPlus, Users } from 'lucide-react';
import { courseService } from '../services/courseService';
import { facultyService } from '../services/facultyService';
import { studentService } from '../services/studentService';
import { enrollmentService } from '../services/enrollmentService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const DEPARTMENTS = ['Computer Science', 'Information Technology', 'Data Science', 'Electronics', 'Mathematics'];

const EMPTY_COURSE = {
  courseCode: '',
  courseName: '',
  credits: 4,
  department: 'Computer Science',
  description: '',
  facultyId: ''
};

export default function CoursesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isStaff = user?.role === 'ADMIN' || user?.role === 'TEACHER' || user?.role === 'FACULTY';
  const toast = useToast();

  const [courses, setCourses] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_COURSE);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [enrollCourse, setEnrollCourse] = useState(null);
  const [courseEnrollments, setCourseEnrollments] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const [courseData, facData] = await Promise.all([
        courseService.getAll({
          search: search.trim() || undefined,
          department: department || undefined
        }),
        isAdmin ? facultyService.getAll() : Promise.resolve([])
      ]);
      setCourses(courseData);
      setFacultyList(facData);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load courses'));
    } finally {
      setLoading(false);
    }
  }, [search, department, isAdmin, toast]);

  useEffect(() => {
    const timer = setTimeout(loadCourses, 200);
    return () => clearTimeout(timer);
  }, [loadCourses]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_COURSE);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (course) => {
    setEditingId(course.id);
    setForm({
      courseCode: course.courseCode,
      courseName: course.courseName,
      credits: course.credits,
      department: course.department,
      description: course.description || '',
      facultyId: course.facultyId ? String(course.facultyId) : ''
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.courseCode.trim()) errs.courseCode = 'Course code is required';
    if (!form.courseName.trim()) errs.courseName = 'Course name is required';
    const creditsNum = Number(form.credits);
    if (!creditsNum || creditsNum < 1 || creditsNum > 10) errs.credits = 'Credits must be between 1 and 10';
    if (!form.department.trim()) errs.department = 'Department is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        courseCode: form.courseCode.trim(),
        courseName: form.courseName.trim(),
        credits: Number(form.credits),
        department: form.department,
        description: form.description?.trim() || null,
        facultyId: form.facultyId ? Number(form.facultyId) : null
      };
      if (editingId) {
        await courseService.update(editingId, payload);
        toast.success('Course updated successfully');
      } else {
        await courseService.create(payload);
        toast.success('Course created successfully');
      }
      setModalOpen(false);
      loadCourses();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save course'));
    } finally {
      setSaving(false);
    }
  };

  const handleAssignFaculty = async (courseId, facultyId) => {
    try {
      await courseService.assignFaculty(courseId, facultyId ? Number(facultyId) : null);
      toast.success('Faculty assignment updated');
      loadCourses();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to assign faculty'));
    }
  };

  const openEnrollmentsModal = async (course) => {
    setEnrollCourse(course);
    setSelectedStudentId('');
    try {
      const [enrolled, studentsPage] = await Promise.all([
        enrollmentService.getByCourse(course.id),
        studentService.getAll({ page: 0, size: 200 })
      ]);
      setCourseEnrollments(enrolled);
      setAllStudents(studentsPage.content || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load course enrollments'));
    }
  };

  const handleEnrollStudent = async () => {
    if (!selectedStudentId || !enrollCourse) return;
    setEnrolling(true);
    try {
      await enrollmentService.enroll({
        studentId: Number(selectedStudentId),
        courseId: enrollCourse.id
      });
      toast.success('Student enrolled in course');
      setSelectedStudentId('');
      const updated = await enrollmentService.getByCourse(enrollCourse.id);
      setCourseEnrollments(updated);
      loadCourses();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to enroll student'));
    } finally {
      setEnrolling(false);
    }
  };

  const handleRemoveEnrollment = async (enrollmentId) => {
    try {
      await enrollmentService.remove(enrollmentId);
      toast.success('Enrollment removed');
      const updated = await enrollmentService.getByCourse(enrollCourse.id);
      setCourseEnrollments(updated);
      loadCourses();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to remove enrollment'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await courseService.remove(deleteTarget.id);
      toast.success(`Deleted course ${deleteTarget.courseCode}`);
      setDeleteTarget(null);
      loadCourses();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete course'));
    } finally {
      setDeleting(false);
    }
  };

  const enrolledIds = new Set(courseEnrollments.map((e) => e.studentId));
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id));

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{user?.role === 'STUDENT' ? 'My Enrolled Courses' : 'Course & Enrollment Management'}</h2>
          <p>
            {isAdmin
              ? 'Create courses, manage descriptions, assign teachers, and enroll students'
              : user?.role === 'TEACHER' || user?.role === 'FACULTY'
              ? 'View your assigned courses and manage enrolled students'
              : 'View your currently enrolled academic courses and instructors'}
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <Plus size={17} />
            <span>Add Course</span>
          </button>
        )}
      </div>

      <div className="card">
        {isStaff && (
          <div className="toolbar">
            <div className="search-box">
              <Search size={16} />
              <input
                type="text"
                className="form-control"
                placeholder="Search by course code or title..."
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
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}

        {loading ? (
          <LoadingSpinner />
        ) : courses.length === 0 ? (
          <EmptyState title="No courses found" description="No matching courses are available." />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Course Name</th>
                  <th>Credits</th>
                  <th>Department</th>
                  <th>Assigned Faculty</th>
                  <th>Enrolled</th>
                  {isStaff && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.courseCode}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.courseName}</div>
                      {c.description && <small style={{ color: 'var(--text-muted)' }}>{c.description}</small>}
                    </td>
                    <td>{c.credits}</td>
                    <td>{c.department}</td>
                    <td>
                      {isAdmin ? (
                        <select
                          className="form-control"
                          style={{ minWidth: 185, padding: '5px 8px', fontSize: '0.84rem' }}
                          value={c.facultyId || ''}
                          onChange={(e) => handleAssignFaculty(c.id, e.target.value)}
                        >
                          <option value="">Unassigned</option>
                          {facultyList.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.fullName}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span>{c.facultyName || 'Unassigned'}</span>
                      )}
                    </td>
                    <td>
                      <span className="badge badge-blue">{c.enrolledStudentsCount} Students</span>
                    </td>
                    {isStaff && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEnrollmentsModal(c)}
                            title="Manage Enrolled Students"
                          >
                            <Users size={14} /> Roster
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openEdit(c)}
                                title="Edit Course"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => setDeleteTarget(c)}
                                title="Delete Course"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    )}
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
        title={editingId ? 'Edit Course' : 'Add New Course'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="course-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Course' : 'Create Course'}
            </button>
          </>
        }
      >
        <form id="course-form" onSubmit={handleSave} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label">Course Code *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. CS401"
              value={form.courseCode}
              onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
            />
            {formErrors.courseCode && <span className="form-error">{formErrors.courseCode}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Credits *</label>
            <input
              type="number"
              min={1}
              max={10}
              className="form-control"
              value={form.credits}
              onChange={(e) => setForm({ ...form, credits: e.target.value })}
            />
            {formErrors.credits && <span className="form-error">{formErrors.credits}</span>}
          </div>

          <div className="form-group full-width">
            <label className="form-label">Course Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Operating Systems"
              value={form.courseName}
              onChange={(e) => setForm({ ...form, courseName: e.target.value })}
            />
            {formErrors.courseName && <span className="form-error">{formErrors.courseName}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Department *</label>
            <select
              className="form-control"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Assign Teacher</label>
            <select
              className="form-control"
              value={form.facultyId}
              onChange={(e) => setForm({ ...form, facultyId: e.target.value })}
            >
              <option value="">Unassigned</option>
              {facultyList.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.fullName} ({f.facultyNumber})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group full-width">
            <label className="form-label">Course Description</label>
            <textarea
              rows={2}
              className="form-control"
              placeholder="Brief syllabus and learning outcomes..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!enrollCourse}
        onClose={() => setEnrollCourse(null)}
        title={`Course Roster — ${enrollCourse?.courseCode || ''} ${enrollCourse?.courseName || ''}`}
      >
        {enrollCourse && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <select
                className="form-control"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
              >
                <option value="">Select student to enroll...</option>
                {availableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.studentNumber} — {s.fullName} ({s.department})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedStudentId || enrolling}
                onClick={handleEnrollStudent}
              >
                <UserPlus size={16} /> Enroll
              </button>
            </div>

            {courseEnrollments.length === 0 ? (
              <EmptyState title="No students enrolled" description="Use the selector above to enroll students." />
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Full Name</th>
                      <th>Department</th>
                      <th>Enrolled Date</th>
                      {isAdmin && <th>Remove</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {courseEnrollments.map((e) => (
                      <tr key={e.id}>
                        <td><strong>{e.studentNumber}</strong></td>
                        <td>{e.studentName}</td>
                        <td>{e.department}</td>
                        <td>{e.enrollmentDate}</td>
                        {isAdmin && (
                          <td>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleRemoveEnrollment(e.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Course"
        message={`Delete ${deleteTarget?.courseCode} — ${deleteTarget?.courseName}? Related enrollments, attendance, and marks will also be deleted.`}
        loading={deleting}
      />
    </div>
  );
}
