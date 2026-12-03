import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Building2,
  Calendar,
  Award,
  CalendarCheck,
  BookOpen,
  ArrowLeft,
  ShieldCheck
} from 'lucide-react';
import { studentService } from '../services/studentService';
import { enrollmentService } from '../services/enrollmentService';
import { attendanceService } from '../services/attendanceService';
import { marksService } from '../services/marksService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

export default function StudentProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const toast = useToast();

  const [student, setStudent] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [marksSummary, setMarksSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setLoading(true);
      setError('');
      try {
        const studentObj = id ? await studentService.getById(id) : await studentService.getMyProfile();
        const [enr, att, mrk] = await Promise.all([
          enrollmentService.getByStudent(studentObj.id),
          attendanceService.getByStudent(studentObj.id),
          marksService.getByStudent(studentObj.id)
        ]);
        if (active) {
          setStudent(studentObj);
          setEnrollments(enr);
          setAttendanceSummary(att);
          setMarksSummary(mrk);
        }
      } catch (err) {
        if (active) {
          const msg = getErrorMessage(err, 'Failed to load student profile');
          setError(msg);
          toast.error(msg);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, [id, toast]);

  if (loading) return <LoadingSpinner label="Loading student academic record..." />;
  if (error) return <div className="alert-error">{error}</div>;
  if (!student) return <EmptyState title="Profile unavailable" />;

  const initials = (student.fullName || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div>
      {!isStudent && (
        <Link
          to="/students"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--primary-color)',
            fontSize: '0.86rem',
            fontWeight: 600,
            marginBottom: 12
          }}
        >
          <ArrowLeft size={14} /> Back to Students
        </Link>
      )}

      <div className="portal-banner student-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {student.photoUrl ? (
            <img
              src={student.photoUrl}
              alt={student.fullName}
              style={{ width: 62, height: 62, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,0.6)' }}
            />
          ) : (
            <div
              style={{
                width: 62,
                height: 62,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)',
                display: 'grid',
                placeItems: 'center',
                fontSize: '1.35rem',
                fontWeight: 800
              }}
            >
              {initials}
            </div>
          )}
          <div>
            <h2>{student.fullName}</h2>
            <p>
              Student ID: <strong>{student.studentNumber}</strong> · {student.department} · {student.academicYear}
              {student.semester ? ` · ${student.semester}` : ''}
            </p>
          </div>
        </div>
        <StatusBadge status={student.accountEnabled ? 'ACTIVE' : 'DISABLED'} />
      </div>

      <div className="stats-grid-4">
        <StatCard
          title="Attendance Rate"
          value={`${attendanceSummary?.attendancePercentage ?? 0}%`}
          subtitle={`${attendanceSummary?.presentCount ?? 0} Present · ${attendanceSummary?.lateCount ?? 0} Late · ${attendanceSummary?.absentCount ?? 0} Absent`}
          icon={CalendarCheck}
          accent="green"
        />
        <StatCard
          title="Overall Marks"
          value={`${marksSummary?.overallPercentage ?? 0}%`}
          subtitle={`Grade: ${marksSummary?.overallGrade ?? 'N/A'} (${marksSummary?.totalMarksObtained ?? 0}/${marksSummary?.totalMaximumMarks ?? 0})`}
          icon={Award}
          accent="blue"
        />
        <StatCard
          title="Enrolled Courses"
          value={enrollments.length}
          subtitle="Active semester courses"
          icon={BookOpen}
          accent="indigo"
        />
        <StatCard
          title="Academic Standing"
          value={student.academicYear}
          subtitle={`Admitted ${student.admissionDate}`}
          icon={User}
          accent="amber"
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Personal &amp; Guardian Details</h3>
          </div>
          <div style={{ display: 'grid', gap: 12, fontSize: '0.91rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Mail size={16} color="var(--text-muted)" />
              <span>{student.email}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Phone size={16} color="var(--text-muted)" />
              <span>{student.phone || 'Not provided'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <User size={16} color="var(--text-muted)" />
              <span>Gender: {student.gender || 'Not specified'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Building2 size={16} color="var(--text-muted)" />
              <span>{student.department} ({student.academicYear}{student.semester ? ` · ${student.semester}` : ''})</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Calendar size={16} color="var(--text-muted)" />
              <span>DOB: {student.dateOfBirth || 'Not provided'} · Admitted: {student.admissionDate}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <MapPin size={16} color="var(--text-muted)" />
              <span>{student.address || 'Address not on file'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 8, borderTop: '1px solid var(--border-color)' }}>
              <ShieldCheck size={16} color="var(--primary-color)" />
              <span>
                Guardian: <strong>{student.guardianName || 'Not provided'}</strong>
                {student.guardianPhone ? ` (${student.guardianPhone})` : ''}
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Enrolled Courses &amp; Attendance</h3>
          </div>
          {enrollments.length === 0 ? (
            <EmptyState title="No enrolled courses" description="No courses found for this student." />
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Credits</th>
                    <th>Teacher</th>
                    <th>Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {enrollments.map((e) => {
                    const stats = attendanceSummary?.courseBreakdown?.find((b) => b.courseId === e.courseId);
                    return (
                      <tr key={e.id}>
                        <td>
                          <strong>{e.courseCode}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{e.courseName}</div>
                        </td>
                        <td>{e.credits}</td>
                        <td>{e.facultyName || 'Unassigned'}</td>
                        <td>
                          <span className={`badge ${(stats?.attendancePercentage ?? 0) >= 75 ? 'badge-green' : 'badge-amber'}`}>
                            {stats ? `${stats.attendancePercentage}% (${stats.presentCount + stats.lateCount}/${stats.totalClasses})` : 'No records'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Examination Results</h3>
            <p className="card-subtitle">Course-wise assessment marks, percentages, and grades</p>
          </div>
        </div>
        {!marksSummary?.records?.length ? (
          <EmptyState title="No examination results yet" description="Marks will appear here once published." />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Exam Type</th>
                  <th>Marks Obtained</th>
                  <th>Maximum Marks</th>
                  <th>Percentage</th>
                  <th>Grade</th>
                  <th>Exam Date</th>
                </tr>
              </thead>
              <tbody>
                {marksSummary.records.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.courseCode}</strong> — {m.courseName}</td>
                    <td><span className="badge badge-blue">{m.examType}</span></td>
                    <td><strong>{m.marksObtained}</strong></td>
                    <td>{m.maximumMarks}</td>
                    <td>{m.percentage}%</td>
                    <td><StatusBadge status={m.grade} /></td>
                    <td>{m.examDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Attendance History</h3>
            <p className="card-subtitle">Chronological daily attendance logs</p>
          </div>
        </div>
        {!attendanceSummary?.records?.length ? (
          <EmptyState title="No attendance history" description="Attendance logs will appear here once recorded." />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendanceSummary.records.map((r) => (
                  <tr key={r.id}>
                    <td>{r.attendanceDate}</td>
                    <td><strong>{r.courseCode}</strong></td>
                    <td>{r.courseName}</td>
                    <td><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
