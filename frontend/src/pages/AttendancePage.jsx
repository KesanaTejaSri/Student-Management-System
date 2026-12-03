import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Check, Clock, X, Save } from 'lucide-react';
import { courseService } from '../services/courseService';
import { enrollmentService } from '../services/enrollmentService';
import { attendanceService } from '../services/attendanceService';
import { studentService } from '../services/studentService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

export default function AttendancePage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('mark');

  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);

  // History & Summary tab
  const [historyCourseId, setHistoryCourseId] = useState('');
  const [historyStudentId, setHistoryStudentId] = useState('');
  const [historyDate, setHistoryDate] = useState('');
  const [historyRecords, setHistoryRecords] = useState([]);
  const [studentsList, setStudentsList] = useState([]);
  const [studentSummary, setStudentSummary] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    const loadInit = async () => {
      try {
        const [courseData, studentData] = await Promise.all([
          courseService.getAll(),
          studentService.getAll({ page: 0, size: 200 })
        ]);
        setCourses(courseData);
        setStudentsList(studentData.content || []);
        if (courseData.length > 0) {
          setSelectedCourseId(String(courseData[0].id));
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load courses'));
      }
    };
    loadInit();
  }, [toast]);

  const loadRosterAndExisting = useCallback(async () => {
    if (!selectedCourseId || !selectedDate) return;
    setLoadingRoster(true);
    try {
      const [enrollments, existing] = await Promise.all([
        enrollmentService.getByCourse(Number(selectedCourseId)),
        attendanceService.getByCourse(Number(selectedCourseId), selectedDate)
      ]);
      setEnrolledStudents(enrollments);
      const existingByStudent = {};
      existing.forEach((a) => {
        existingByStudent[a.studentId] = a.status;
      });
      const initialMap = {};
      enrollments.forEach((e) => {
        initialMap[e.studentId] = existingByStudent[e.studentId] || 'PRESENT';
      });
      setStatusMap(initialMap);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load enrolled students'));
    } finally {
      setLoadingRoster(false);
    }
  }, [selectedCourseId, selectedDate, toast]);

  useEffect(() => {
    if (activeTab === 'mark') {
      loadRosterAndExisting();
    }
  }, [activeTab, loadRosterAndExisting]);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const data = await attendanceService.getAll({
        courseId: historyCourseId ? Number(historyCourseId) : undefined,
        studentId: historyStudentId ? Number(historyStudentId) : undefined,
        date: historyDate || undefined
      });
      setHistoryRecords(data);
      if (historyStudentId) {
        const summary = await attendanceService.getByStudent(Number(historyStudentId));
        setStudentSummary(summary);
      } else {
        setStudentSummary(null);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load attendance history'));
    } finally {
      setLoadingHistory(false);
    }
  }, [historyCourseId, historyStudentId, historyDate, toast]);

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory();
    }
  }, [activeTab, loadHistory]);

  const markAll = (status) => {
    const next = {};
    enrolledStudents.forEach((e) => {
      next[e.studentId] = status;
    });
    setStatusMap(next);
  };

  const handleSaveAttendance = async () => {
    if (!selectedCourseId || !selectedDate || enrolledStudents.length === 0) return;
    setSaving(true);
    try {
      const entries = enrolledStudents.map((e) => ({
        studentId: e.studentId,
        status: statusMap[e.studentId] || 'PRESENT'
      }));
      await attendanceService.recordBulk({
        courseId: Number(selectedCourseId),
        attendanceDate: selectedDate,
        entries
      });
      toast.success(`Attendance saved for ${entries.length} students on ${selectedDate}`);
      loadRosterAndExisting();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save attendance'));
    } finally {
      setSaving(false);
    }
  };

  const handleInlineUpdate = async (recordId, newStatus) => {
    try {
      await attendanceService.updateStatus(recordId, newStatus);
      toast.success('Attendance status updated');
      loadHistory();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update attendance'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Attendance Management</h2>
          <p>Mark daily course attendance, update records, and monitor attendance percentages</p>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'mark' ? 'active' : ''}`}
          onClick={() => setActiveTab('mark')}
        >
          Mark Daily Attendance
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          Attendance History &amp; Percentages
        </button>
      </div>

      {activeTab === 'mark' ? (
        <div className="card">
          <div className="toolbar">
            <div className="form-group" style={{ minWidth: 260, flex: 1 }}>
              <label className="form-label">Select Course</label>
              <select
                className="form-control"
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
              >
                <option value="">Choose a course...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.courseCode} — {c.courseName}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ width: 200 }}>
              <label className="form-label">Attendance Date</label>
              <input
                type="date"
                className="form-control"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>

            {enrolledStudents.length > 0 && (
              <div style={{ display: 'flex', gap: 8, alignSelf: 'flex-end' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => markAll('PRESENT')}>
                  All Present
                </button>
                <button type="button" className="btn btn-primary" onClick={handleSaveAttendance} disabled={saving}>
                  <Save size={16} />
                  <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
                </button>
              </div>
            )}
          </div>

          {loadingRoster ? (
            <LoadingSpinner label="Loading enrolled students..." />
          ) : !selectedCourseId ? (
            <EmptyState title="Select a course" description="Choose a course to view enrolled students." />
          ) : enrolledStudents.length === 0 ? (
            <EmptyState
              title="No students enrolled"
              description="Enroll students in this course from the Courses page before marking attendance."
            />
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Department</th>
                    <th>Attendance Status</th>
                  </tr>
                </thead>
                <tbody>
                  {enrolledStudents.map((e) => {
                    const currentStatus = statusMap[e.studentId] || 'PRESENT';
                    return (
                      <tr key={e.studentId}>
                        <td><strong>{e.studentNumber}</strong></td>
                        <td style={{ fontWeight: 600 }}>{e.studentName}</td>
                        <td>{e.department}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${currentStatus === 'PRESENT' ? 'btn-success' : 'btn-secondary'}`}
                              onClick={() => setStatusMap((prev) => ({ ...prev, [e.studentId]: 'PRESENT' }))}
                            >
                              <Check size={14} /> Present
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${currentStatus === 'LATE' ? 'btn-primary' : 'btn-secondary'}`}
                              style={
                                currentStatus === 'LATE'
                                  ? { background: 'var(--warning)', borderColor: 'var(--warning)' }
                                  : undefined
                              }
                              onClick={() => setStatusMap((prev) => ({ ...prev, [e.studentId]: 'LATE' }))}
                            >
                              <Clock size={14} /> Late
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${currentStatus === 'ABSENT' ? 'btn-danger' : 'btn-secondary'}`}
                              onClick={() => setStatusMap((prev) => ({ ...prev, [e.studentId]: 'ABSENT' }))}
                            >
                              <X size={14} /> Absent
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 18 }}>
          {(() => {
            const total = historyRecords.length;
            const present = historyRecords.filter((r) => r.status === 'PRESENT').length;
            const late = historyRecords.filter((r) => r.status === 'LATE').length;
            const absent = historyRecords.filter((r) => r.status === 'ABSENT').length;
            const rate = total === 0 ? 0 : Math.round(((present + late) * 10000) / total) / 100;
            return (
              <div className="stats-grid-4" style={{ marginBottom: 0 }}>
                <StatCard title="Filtered Attendance Rate" value={`${rate}%`} subtitle={`${total} total records`} icon={CalendarCheck} accent="blue" />
                <StatCard title="Present" value={present} subtitle="On-time check-ins" icon={Check} accent="green" />
                <StatCard title="Late" value={late} subtitle="Late arrivals" icon={Clock} accent="amber" />
                <StatCard title="Absent" value={absent} subtitle="Missed sessions" icon={X} accent="rose" />
              </div>
            );
          })()}

          <div className="card">
            <div className="toolbar">
              <select
                className="form-control"
                style={{ width: 240 }}
                value={historyCourseId}
                onChange={(e) => setHistoryCourseId(e.target.value)}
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
                style={{ width: 240 }}
                value={historyStudentId}
                onChange={(e) => setHistoryStudentId(e.target.value)}
              >
                <option value="">All Students</option>
                {studentsList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.studentNumber} — {s.fullName}
                  </option>
                ))}
              </select>

              <input
                type="date"
                className="form-control"
                style={{ width: 170 }}
                value={historyDate}
                onChange={(e) => setHistoryDate(e.target.value)}
              />

              {(historyCourseId || historyStudentId || historyDate) && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setHistoryCourseId('');
                    setHistoryStudentId('');
                    setHistoryDate('');
                  }}
                >
                  Clear Filters
                </button>
              )}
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
                  flexWrap: 'wrap',
                  gap: 12
                }}
              >
                <div>
                  <strong style={{ fontSize: '1rem' }}>
                    {studentSummary.studentName} ({studentSummary.studentNumber})
                  </strong>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Present: {studentSummary.presentCount} · Late: {studentSummary.lateCount} · Absent:{' '}
                    {studentSummary.absentCount} · Total: {studentSummary.totalClasses} classes
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CalendarCheck size={20} color="var(--primary)" />
                  <span style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--primary)' }}>
                    {studentSummary.attendancePercentage}%
                  </span>
                </div>
              </div>
            )}

            {loadingHistory ? (
              <LoadingSpinner />
            ) : historyRecords.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Course</th>
                      <th>Student ID</th>
                      <th>Student Name</th>
                      <th>Status</th>
                      <th>Quick Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyRecords.map((r) => (
                      <tr key={r.id}>
                        <td>{r.attendanceDate}</td>
                        <td>
                          <strong>{r.courseCode}</strong> — {r.courseName}
                        </td>
                        <td>{r.studentNumber}</td>
                        <td>{r.studentName}</td>
                        <td>
                          <StatusBadge status={r.status} />
                        </td>
                        <td>
                          <select
                            className="form-control"
                            style={{ width: 130, padding: '4px 8px', fontSize: '0.82rem' }}
                            value={r.status}
                            onChange={(e) => handleInlineUpdate(r.id, e.target.value)}
                          >
                            <option value="PRESENT">PRESENT</option>
                            <option value="LATE">LATE</option>
                            <option value="ABSENT">ABSENT</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
