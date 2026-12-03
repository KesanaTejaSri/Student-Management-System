import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Award, Search } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { courseService } from '../services/courseService';
import { enrollmentService } from '../services/enrollmentService';
import { marksService } from '../services/marksService';
import { studentService } from '../services/studentService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

const EXAM_TYPES = ['MIDTERM', 'FINAL', 'INTERNAL', 'ASSIGNMENT', 'LAB'];

const EMPTY_FORM = {
  studentId: '',
  courseId: '',
  examType: 'MIDTERM',
  marksObtained: '',
  maximumMarks: '100',
  examDate: new Date().toISOString().slice(0, 10)
};

export default function MarksPage() {
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [marksList, setMarksList] = useState([]);

  const [filterCourseId, setFilterCourseId] = useState('');
  const [filterExamType, setFilterExamType] = useState('');
  const [filterStudentId, setFilterStudentId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [studentSummary, setStudentSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [courseData, studentPage] = await Promise.all([
          courseService.getAll(),
          studentService.getAll({ page: 0, size: 200 })
        ]);
        setCourses(courseData);
        setStudents(studentPage.content || []);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load courses or students'));
      }
    };
    loadRefs();
  }, [toast]);

  const loadMarks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await marksService.getAll({
        courseId: filterCourseId ? Number(filterCourseId) : undefined,
        studentId: filterStudentId ? Number(filterStudentId) : undefined,
        examType: filterExamType || undefined
      });
      setMarksList(data);

      if (filterStudentId) {
        const summary = await marksService.getByStudent(Number(filterStudentId));
        setStudentSummary(summary);
      } else {
        setStudentSummary(null);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load examination marks'));
    } finally {
      setLoading(false);
    }
  }, [filterCourseId, filterStudentId, filterExamType, toast]);

  useEffect(() => {
    loadMarks();
  }, [loadMarks]);

  const loadEnrolledForCourse = async (courseId) => {
    if (!courseId) {
      setEnrolledStudents([]);
      return;
    }
    try {
      const list = await enrollmentService.getByCourse(Number(courseId));
      setEnrolledStudents(list);
    } catch {
      setEnrolledStudents([]);
    }
  };

  const openAddModal = () => {
    const defaultCourse = filterCourseId || (courses[0] ? String(courses[0].id) : '');
    setEditingId(null);
    setForm({ ...EMPTY_FORM, courseId: defaultCourse });
    setFormErrors({});
    setModalOpen(true);
    if (defaultCourse) loadEnrolledForCourse(defaultCourse);
  };

  const openEditModal = (m) => {
    setEditingId(m.id);
    setForm({
      studentId: String(m.studentId),
      courseId: String(m.courseId),
      examType: m.examType,
      marksObtained: String(m.marksObtained),
      maximumMarks: String(m.maximumMarks),
      examDate: m.examDate
    });
    setFormErrors({});
    setModalOpen(true);
    loadEnrolledForCourse(m.courseId);
  };

  const validate = () => {
    const errs = {};
    if (!form.courseId) errs.courseId = 'Course is required';
    if (!form.studentId) errs.studentId = 'Student is required';
    if (!form.examType) errs.examType = 'Exam type is required';
    const obtained = Number(form.marksObtained);
    const max = Number(form.maximumMarks);
    if (form.marksObtained === '' || Number.isNaN(obtained) || obtained < 0) {
      errs.marksObtained = 'Marks obtained must be 0 or greater';
    }
    if (!max || max <= 0) {
      errs.maximumMarks = 'Maximum marks must be greater than 0';
    } else if (!Number.isNaN(obtained) && obtained > max) {
      errs.marksObtained = 'Marks obtained cannot exceed maximum marks';
    }
    if (!form.examDate) errs.examDate = 'Exam date is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        studentId: Number(form.studentId),
        courseId: Number(form.courseId),
        examType: form.examType,
        marksObtained: Number(form.marksObtained),
        maximumMarks: Number(form.maximumMarks),
        examDate: form.examDate
      };
      if (editingId) {
        await marksService.update(editingId, payload);
        toast.success('Examination marks updated');
      } else {
        await marksService.create(payload);
        toast.success('Examination marks recorded');
      }
      setModalOpen(false);
      loadMarks();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save marks'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await marksService.remove(deleteTarget.id);
      toast.success('Marks record deleted');
      setDeleteTarget(null);
      loadMarks();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete marks'));
    } finally {
      setDeleting(false);
    }
  };

  const filteredMarks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return marksList;
    return marksList.filter(
      (m) =>
        m.studentName?.toLowerCase().includes(q) ||
        m.studentNumber?.toLowerCase().includes(q) ||
        m.courseCode?.toLowerCase().includes(q) ||
        m.courseName?.toLowerCase().includes(q)
    );
  }, [marksList, searchQuery]);

  const coursePerformanceChart = useMemo(() => {
    const grouped = {};
    filteredMarks.forEach((m) => {
      if (!grouped[m.courseCode]) {
        grouped[m.courseCode] = { courseCode: m.courseCode, totalPct: 0, count: 0 };
      }
      grouped[m.courseCode].totalPct += Number(m.percentage || 0);
      grouped[m.courseCode].count += 1;
    });
    return Object.values(grouped).map((g) => ({
      courseCode: g.courseCode,
      avgPercentage: Math.round((g.totalPct / g.count) * 100) / 100
    }));
  }, [filteredMarks]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Examination Marks &amp; Grades</h2>
          <p>Enter and update course exam scores with automatic percentage and grade calculation</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <Plus size={17} />
          <span>Enter Marks</span>
        </button>
      </div>

      {coursePerformanceChart.length > 0 && (
        <div className="card" style={{ marginBottom: 22 }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Course Academic Performance Overview</h3>
              <p className="card-subtitle">Average examination score percentage per course</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={coursePerformanceChart} margin={{ top: 10, right: 12, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="courseCode" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="avgPercentage" name="Average %" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="form-control"
              placeholder="Search by student or course..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            style={{ width: 220 }}
            value={filterCourseId}
            onChange={(e) => setFilterCourseId(e.target.value)}
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.courseCode} — {c.courseName}
              </option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ width: 170 }}
            value={filterExamType}
            onChange={(e) => setFilterExamType(e.target.value)}
          >
            <option value="">All Exam Types</option>
            {EXAM_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ width: 240 }}
            value={filterStudentId}
            onChange={(e) => setFilterStudentId(e.target.value)}
          >
            <option value="">All Students</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.studentNumber} — {s.fullName}
              </option>
            ))}
          </select>
        </div>

        {studentSummary && (
          <div
            style={{
              padding: 16,
              borderRadius: 'var(--radius-md)',
              background: 'var(--primary-light)',
              border: '1px solid var(--primary-border)',
              marginBottom: 18,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12
            }}
          >
            <div>
              <strong style={{ fontSize: '1rem' }}>
                {studentSummary.studentName} ({studentSummary.studentNumber})
              </strong>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Total Score: <strong>{studentSummary.totalMarksObtained}</strong> / {studentSummary.totalMaximumMarks}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Award size={20} color="var(--primary)" />
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)' }}>
                {studentSummary.overallPercentage}%
              </span>
              <StatusBadge status={studentSummary.overallGrade} />
            </div>
          </div>
        )}

        {loading ? (
          <LoadingSpinner />
        ) : filteredMarks.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Student Name</th>
                  <th>Course</th>
                  <th>Exam</th>
                  <th>Score</th>
                  <th>Percentage</th>
                  <th>Grade</th>
                  <th>Exam Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMarks.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.studentNumber}</strong></td>
                    <td style={{ fontWeight: 600 }}>{m.studentName}</td>
                    <td>
                      <strong>{m.courseCode}</strong> — {m.courseName}
                    </td>
                    <td>
                      <span className="badge badge-blue">{m.examType}</span>
                    </td>
                    <td>
                      <strong>{m.marksObtained}</strong> / {m.maximumMarks}
                    </td>
                    <td>{m.percentage}%</td>
                    <td>
                      <StatusBadge status={m.grade} />
                    </td>
                    <td>{m.examDate}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditModal(m)}>
                          <Pencil size={14} />
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(m)}>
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
        title={editingId ? 'Update Examination Marks' : 'Enter Examination Marks'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="marks-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Marks' : 'Save Marks'}
            </button>
          </>
        }
      >
        <form id="marks-form" onSubmit={handleSave} className="form-grid" noValidate>
          <div className="form-group full-width">
            <label className="form-label">Course *</label>
            <select
              className="form-control"
              disabled={!!editingId}
              value={form.courseId}
              onChange={(e) => {
                setForm({ ...form, courseId: e.target.value, studentId: '' });
                loadEnrolledForCourse(e.target.value);
              }}
            >
              <option value="">Select course...</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.courseCode} — {c.courseName}
                </option>
              ))}
            </select>
            {formErrors.courseId && <span className="form-error">{formErrors.courseId}</span>}
          </div>

          <div className="form-group full-width">
            <label className="form-label">Enrolled Student *</label>
            <select
              className="form-control"
              disabled={!!editingId}
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
            >
              <option value="">Select enrolled student...</option>
              {enrolledStudents.map((e) => (
                <option key={e.studentId} value={e.studentId}>
                  {e.studentNumber} — {e.studentName}
                </option>
              ))}
            </select>
            {formErrors.studentId && <span className="form-error">{formErrors.studentId}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Exam Type *</label>
            <select
              className="form-control"
              value={form.examType}
              onChange={(e) => setForm({ ...form, examType: e.target.value })}
            >
              {EXAM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Exam Date *</label>
            <input
              type="date"
              className="form-control"
              value={form.examDate}
              onChange={(e) => setForm({ ...form, examDate: e.target.value })}
            />
            {formErrors.examDate && <span className="form-error">{formErrors.examDate}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Marks Obtained *</label>
            <input
              type="number"
              step="0.5"
              min="0"
              className="form-control"
              value={form.marksObtained}
              onChange={(e) => setForm({ ...form, marksObtained: e.target.value })}
            />
            {formErrors.marksObtained && <span className="form-error">{formErrors.marksObtained}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Maximum Marks *</label>
            <input
              type="number"
              step="1"
              min="1"
              className="form-control"
              value={form.maximumMarks}
              onChange={(e) => setForm({ ...form, maximumMarks: e.target.value })}
            />
            {formErrors.maximumMarks && <span className="form-error">{formErrors.maximumMarks}</span>}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Marks Record"
        message={`Remove ${deleteTarget?.examType} marks for ${deleteTarget?.studentName} in ${deleteTarget?.courseCode}?`}
        loading={deleting}
      />
    </div>
  );
}
