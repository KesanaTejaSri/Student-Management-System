import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { studentService } from '../services/studentService';
import { facultyService } from '../services/facultyService';
import { courseService } from '../services/courseService';
import { departmentService } from '../services/departmentService';
import { attendanceService } from '../services/attendanceService';
import { marksService } from '../services/marksService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

export default function ReportsPage() {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const isAdmin = user?.role === 'ADMIN';
  const toast = useToast();

  const [activeTab, setActiveTab] = useState(isStudent ? 'attendance' : 'students');
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      if (isStudent) {
        const profile = await studentService.getMyProfile();
        const [attSummary, marksSummary] = await Promise.all([
          attendanceService.getByStudent(profile.id),
          marksService.getByStudent(profile.id)
        ]);
        setStudents([profile]);
        setAttendance(attSummary.records || []);
        setMarks(marksSummary.records || []);
      } else {
        const [studentPage, teacherList, courseList, deptList, attList, marksList] = await Promise.all([
          studentService.getAll({ page: 0, size: 200 }),
          isAdmin ? facultyService.getAll() : Promise.resolve([]),
          courseService.getAll(),
          departmentService.getAll(),
          attendanceService.getAll(),
          marksService.getAll()
        ]);
        setStudents(studentPage.content || []);
        setTeachers(teacherList);
        setCourses(courseList);
        setDepartments(deptList);
        setAttendance(attList);
        setMarks(marksList);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load report data'));
    } finally {
      setLoading(false);
    }
  }, [isStudent, isAdmin, toast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const departmentReportRows = useMemo(() => {
    return departments.map((d) => {
      const deptStudents = students.filter((s) => s.department?.toLowerCase() === d.name.toLowerCase());
      const deptTeachers = teachers.filter((t) => t.department?.toLowerCase() === d.name.toLowerCase());
      const deptCourses = courses.filter((c) => c.department?.toLowerCase() === d.name.toLowerCase());
      const avgAtt = deptStudents.length
        ? Math.round((deptStudents.reduce((acc, s) => acc + (s.attendancePercentage || 0), 0) / deptStudents.length) * 100) / 100
        : 0;
      return {
        code: d.code,
        name: d.name,
        head: d.headOfDepartment || '—',
        studentsCount: deptStudents.length,
        teachersCount: deptTeachers.length,
        coursesCount: deptCourses.length,
        avgAttendance: avgAtt
      };
    });
  }, [departments, students, teachers, courses]);

  const courseReportRows = useMemo(() => {
    return courses.map((c) => {
      const courseAtt = attendance.filter((a) => a.courseId === c.id);
      const attended = courseAtt.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
      const attRate = courseAtt.length ? Math.round((attended * 10000) / courseAtt.length) / 100 : 0;
      const courseMarks = marks.filter((m) => m.courseId === c.id);
      const avgMarks = courseMarks.length
        ? Math.round((courseMarks.reduce((acc, m) => acc + Number(m.percentage || 0), 0) / courseMarks.length) * 100) / 100
        : 0;
      return {
        courseCode: c.courseCode,
        courseName: c.courseName,
        department: c.department,
        teacherName: c.facultyName || 'Unassigned',
        enrolled: c.enrolledStudentsCount,
        attendanceRate: attRate,
        avgScore: avgMarks
      };
    });
  }, [courses, attendance, marks]);

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('EduCore Student Management System', 14, 18);
    doc.setFontSize(11);
    doc.text(`Report Type: ${activeTab.toUpperCase()} | Generated: ${new Date().toLocaleDateString()}`, 14, 26);

    const configs = {
      students: {
        head: [['Student ID', 'Full Name', 'Email', 'Department', 'Year', 'Attendance %']],
        body: students.map((s) => [s.studentNumber, s.fullName, s.email, s.department, s.academicYear, `${s.attendancePercentage ?? 0}%`])
      },
      teachers: {
        head: [['Teacher ID', 'Full Name', 'Email', 'Department', 'Designation', 'Courses']],
        body: teachers.map((t) => [t.facultyNumber, t.fullName, t.email, t.department, t.designation || 'Faculty', t.assignedCoursesCount])
      },
      departments: {
        head: [['Code', 'Department', 'HOD', 'Students', 'Teachers', 'Courses', 'Avg Att %']],
        body: departmentReportRows.map((d) => [d.code, d.name, d.head, d.studentsCount, d.teachersCount, d.coursesCount, `${d.avgAttendance}%`])
      },
      courses: {
        head: [['Code', 'Course Name', 'Department', 'Teacher', 'Enrolled', 'Att %', 'Avg Score %']],
        body: courseReportRows.map((c) => [c.courseCode, c.courseName, c.department, c.teacherName, c.enrolled, `${c.attendanceRate}%`, `${c.avgScore}%`])
      },
      attendance: {
        head: [['Date', 'Course', 'Student ID', 'Student Name', 'Status']],
        body: attendance.map((a) => [a.attendanceDate, `${a.courseCode} - ${a.courseName}`, a.studentNumber, a.studentName, a.status])
      },
      academic: {
        head: [['Student ID', 'Student Name', 'Course', 'Exam', 'Score', 'Percentage', 'Grade']],
        body: marks.map((m) => [m.studentNumber, m.studentName, m.courseCode, m.examType, `${m.marksObtained}/${m.maximumMarks}`, `${m.percentage}%`, m.grade])
      }
    };

    const cfg = configs[activeTab];
    autoTable(doc, { startY: 32, head: cfg.head, body: cfg.body });
    doc.save(`educore-${activeTab}-report.pdf`);
    toast.success('PDF report exported successfully');
  };

  const exportExcel = () => {
    const datasets = {
      students: students.map((s) => ({
        'Student ID': s.studentNumber,
        'Full Name': s.fullName,
        Email: s.email,
        Phone: s.phone || '',
        Department: s.department,
        'Academic Year': s.academicYear,
        Semester: s.semester || '',
        'Attendance %': s.attendancePercentage ?? 0
      })),
      teachers: teachers.map((t) => ({
        'Teacher ID': t.facultyNumber,
        'Full Name': t.fullName,
        Email: t.email,
        Phone: t.phone || '',
        Department: t.department,
        Designation: t.designation || '',
        'Assigned Courses': t.assignedCoursesCount
      })),
      departments: departmentReportRows.map((d) => ({
        Code: d.code,
        Department: d.name,
        Head: d.head,
        Students: d.studentsCount,
        Teachers: d.teachersCount,
        Courses: d.coursesCount,
        'Avg Attendance %': d.avgAttendance
      })),
      courses: courseReportRows.map((c) => ({
        Code: c.courseCode,
        'Course Name': c.courseName,
        Department: c.department,
        Teacher: c.teacherName,
        Enrolled: c.enrolled,
        'Attendance %': c.attendanceRate,
        'Average Score %': c.avgScore
      })),
      attendance: attendance.map((a) => ({
        Date: a.attendanceDate,
        'Course Code': a.courseCode,
        'Course Name': a.courseName,
        'Student ID': a.studentNumber,
        'Student Name': a.studentName,
        Status: a.status
      })),
      academic: marks.map((m) => ({
        'Student ID': m.studentNumber,
        'Student Name': m.studentName,
        'Course Code': m.courseCode,
        'Exam Type': m.examType,
        'Marks Obtained': m.marksObtained,
        'Maximum Marks': m.maximumMarks,
        Percentage: m.percentage,
        Grade: m.grade,
        'Exam Date': m.examDate
      }))
    };

    const worksheet = XLSX.utils.json_to_sheet(datasets[activeTab] || []);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, activeTab.toUpperCase());
    XLSX.writeFile(workbook, `educore-${activeTab}-report.xlsx`);
    toast.success('Excel report exported successfully');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Reports &amp; Institutional Analytics</h2>
          <p>Generate and export student, teacher, department, course, attendance, and academic reports</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={exportExcel} disabled={loading}>
            <FileSpreadsheet size={16} />
            <span>Export Excel</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={exportPdf} disabled={loading}>
            <FileDown size={16} />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      <div className="tabs">
        {!isStudent && (
          <button type="button" className={`tab-btn ${activeTab === 'students' ? 'active' : ''}`} onClick={() => setActiveTab('students')}>
            Student Reports ({students.length})
          </button>
        )}
        {isAdmin && (
          <button type="button" className={`tab-btn ${activeTab === 'teachers' ? 'active' : ''}`} onClick={() => setActiveTab('teachers')}>
            Teacher Reports ({teachers.length})
          </button>
        )}
        {!isStudent && (
          <>
            <button type="button" className={`tab-btn ${activeTab === 'departments' ? 'active' : ''}`} onClick={() => setActiveTab('departments')}>
              Department-Wise ({departmentReportRows.length})
            </button>
            <button type="button" className={`tab-btn ${activeTab === 'courses' ? 'active' : ''}`} onClick={() => setActiveTab('courses')}>
              Course-Wise ({courseReportRows.length})
            </button>
          </>
        )}
        <button type="button" className={`tab-btn ${activeTab === 'attendance' ? 'active' : ''}`} onClick={() => setActiveTab('attendance')}>
          Attendance Reports ({attendance.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === 'academic' ? 'active' : ''}`} onClick={() => setActiveTab('academic')}>
          Academic Performance ({marks.length})
        </button>
      </div>

      <div className="card">
        {loading ? (
          <LoadingSpinner label="Preparing report data..." />
        ) : activeTab === 'students' ? (
          students.length === 0 ? <EmptyState /> : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Year / Sem</th>
                    <th>Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id}>
                      <td><strong>{s.studentNumber}</strong></td>
                      <td>{s.fullName}</td>
                      <td>{s.email}</td>
                      <td>{s.department}</td>
                      <td>{s.academicYear}{s.semester ? ` · ${s.semester}` : ''}</td>
                      <td>{s.attendancePercentage ?? 0}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === 'teachers' ? (
          teachers.length === 0 ? <EmptyState /> : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Teacher ID</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Designation</th>
                    <th>Assigned Courses</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((t) => (
                    <tr key={t.id}>
                      <td><strong>{t.facultyNumber}</strong></td>
                      <td>{t.fullName}</td>
                      <td>{t.email}</td>
                      <td>{t.department}</td>
                      <td>{t.designation || 'Faculty'}</td>
                      <td>{t.assignedCoursesCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === 'departments' ? (
          departmentReportRows.length === 0 ? <EmptyState /> : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Department</th>
                    <th>Head of Dept</th>
                    <th>Students</th>
                    <th>Teachers</th>
                    <th>Courses</th>
                    <th>Avg Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {departmentReportRows.map((d) => (
                    <tr key={d.code}>
                      <td><strong>{d.code}</strong></td>
                      <td>{d.name}</td>
                      <td>{d.head}</td>
                      <td>{d.studentsCount}</td>
                      <td>{d.teachersCount}</td>
                      <td>{d.coursesCount}</td>
                      <td>{d.avgAttendance}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === 'courses' ? (
          courseReportRows.length === 0 ? <EmptyState /> : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Course Name</th>
                    <th>Department</th>
                    <th>Teacher</th>
                    <th>Enrolled</th>
                    <th>Attendance Rate</th>
                    <th>Avg Score</th>
                  </tr>
                </thead>
                <tbody>
                  {courseReportRows.map((c) => (
                    <tr key={c.courseCode}>
                      <td><strong>{c.courseCode}</strong></td>
                      <td>{c.courseName}</td>
                      <td>{c.department}</td>
                      <td>{c.teacherName}</td>
                      <td>{c.enrolled}</td>
                      <td>{c.attendanceRate}%</td>
                      <td>{c.avgScore}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === 'attendance' ? (
          attendance.length === 0 ? <EmptyState /> : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Course</th>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.map((a) => (
                    <tr key={a.id}>
                      <td>{a.attendanceDate}</td>
                      <td><strong>{a.courseCode}</strong> — {a.courseName}</td>
                      <td>{a.studentNumber}</td>
                      <td>{a.studentName}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : marks.length === 0 ? <EmptyState /> : (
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
                </tr>
              </thead>
              <tbody>
                {marks.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.studentNumber}</strong></td>
                    <td>{m.studentName}</td>
                    <td><strong>{m.courseCode}</strong></td>
                    <td>{m.examType}</td>
                    <td>{m.marksObtained} / {m.maximumMarks}</td>
                    <td>{m.percentage}%</td>
                    <td><StatusBadge status={m.grade} /></td>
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
