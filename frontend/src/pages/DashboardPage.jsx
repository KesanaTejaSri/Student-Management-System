import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  GraduationCap,
  BookOpen,
  Building2,
  CalendarCheck,
  ArrowRight,
  Activity,
  UserPlus,
  Award,
  Settings,
  Search
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { dashboardService } from '../services/dashboardService';
import { courseService } from '../services/courseService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [stats, setStats] = useState(null);
  const [trend, setTrend] = useState([]);
  const [recentStudents, setRecentStudents] = useState([]);
  const [assignedCourses, setAssignedCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useToast();

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const [statsData, trendData, recentData, coursesData] = await Promise.all([
          dashboardService.getStatistics(),
          dashboardService.getAttendanceTrend(14),
          dashboardService.getRecentStudents(),
          !isAdmin ? courseService.getAll() : Promise.resolve([])
        ]);
        if (active) {
          setStats(statsData);
          setTrend(trendData);
          setRecentStudents(recentData);
          setAssignedCourses(coursesData);
        }
      } catch (err) {
        if (active) {
          const msg = getErrorMessage(err, 'Failed to load dashboard data');
          setError(msg);
          toast.error(msg);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [isAdmin, toast]);

  if (loading) {
    return (
      <div>
        <div className="skeleton" style={{ height: 96, marginBottom: 22 }} />
        <div className="stats-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card" style={{ height: 112 }}>
              <div className="skeleton skeleton-line" style={{ width: '45%' }} />
              <div className="skeleton skeleton-line" style={{ width: '30%', height: 28 }} />
              <div className="skeleton skeleton-line" style={{ width: '65%' }} />
            </div>
          ))}
        </div>
        <div className="grid-2">
          <div className="card" style={{ height: 320 }}><div className="skeleton" style={{ height: '100%' }} /></div>
          <div className="card" style={{ height: 320 }}><div className="skeleton" style={{ height: '100%' }} /></div>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="alert-error">{error}</div>;
  }

  return (
    <div>
      {/* Role-specific Banner */}
      <div className={`portal-banner ${isAdmin ? 'admin-banner' : 'teacher-banner'}`}>
        <div>
          <h2>
            {isAdmin
              ? 'Administrator Control Center'
              : `Welcome, ${user?.fullName || user?.username} — Teacher Workspace`}
          </h2>
          <p>
            {isAdmin
              ? 'Complete institutional oversight across students, teachers, courses, departments, and audit logs'
              : 'Manage student registrations, update student profiles, track attendance, and record exam marks'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/students" className="btn btn-secondary">
            <UserPlus size={16} /> {isAdmin ? 'Manage Students' : 'Register / Edit Students'}
          </Link>
          {isAdmin ? (
            <Link to="/settings" className="btn btn-primary">
              <Settings size={16} /> System Settings
            </Link>
          ) : (
            <Link to="/attendance" className="btn btn-primary">
              <CalendarCheck size={16} /> Mark Attendance
            </Link>
          )}
        </div>
      </div>

      {/* Teacher Quick Actions */}
      {!isAdmin && (
        <div className="quick-actions-grid">
          <Link to="/students?action=add" className="quick-action-btn">
            <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb', width: 38, height: 38 }}>
              <UserPlus size={18} />
            </div>
            <div>
              <div>Register Student</div>
              <small style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Create new student record</small>
            </div>
          </Link>
          <Link to="/students" className="quick-action-btn">
            <div className="stat-icon" style={{ background: '#eef2ff', color: '#4f46e5', width: 38, height: 38 }}>
              <Search size={18} />
            </div>
            <div>
              <div>Search &amp; Edit Students</div>
              <small style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Update student profiles</small>
            </div>
          </Link>
          <Link to="/attendance" className="quick-action-btn">
            <div className="stat-icon" style={{ background: '#dcfce7', color: '#16a34a', width: 38, height: 38 }}>
              <CalendarCheck size={18} />
            </div>
            <div>
              <div>Daily Attendance</div>
              <small style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Mark class check-ins</small>
            </div>
          </Link>
          <Link to="/marks" className="quick-action-btn">
            <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706', width: 38, height: 38 }}>
              <Award size={18} />
            </div>
            <div>
              <div>Enter Exam Marks</div>
              <small style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Grade student exams</small>
            </div>
          </Link>
        </div>
      )}

      {/* Statistic Cards */}
      {isAdmin ? (
        <div className="stats-grid">
          <StatCard
            title="Total Students"
            value={stats?.totalStudents ?? 0}
            subtitle={`${stats?.totalEnrollments ?? 0} active course enrollments`}
            icon={Users}
            accent="blue"
          />
          <StatCard
            title="Active Students"
            value={stats?.activeStudents ?? 0}
            subtitle="Enabled student accounts"
            icon={UserCheck}
            accent="green"
          />
          <StatCard
            title="Total Teachers"
            value={stats?.totalFaculty ?? 0}
            subtitle="Registered teaching faculty"
            icon={GraduationCap}
            accent="indigo"
          />
          <StatCard
            title="Total Courses"
            value={stats?.totalCourses ?? 0}
            subtitle="Across all academic programs"
            icon={BookOpen}
            accent="amber"
          />
          <StatCard
            title="Total Departments"
            value={stats?.totalDepartments ?? 0}
            subtitle="Configured academic units"
            icon={Building2}
            accent="indigo"
          />
          <StatCard
            title="Today's Attendance"
            value={`${stats?.todayAttendanceRate ?? 0}%`}
            subtitle={`${stats?.todayPresentCount ?? 0} Present · ${stats?.todayLateCount ?? 0} Late · ${stats?.todayAbsentCount ?? 0} Absent`}
            icon={CalendarCheck}
            accent="green"
          />
        </div>
      ) : (
        <div className="stats-grid-4">
          <StatCard
            title="Total Students"
            value={stats?.totalStudents ?? 0}
            subtitle={`${stats?.activeStudents ?? 0} active student accounts`}
            icon={Users}
            accent="blue"
          />
          <StatCard
            title="My Assigned Courses"
            value={stats?.assignedCoursesCount ?? assignedCourses.length}
            subtitle="Courses assigned to you"
            icon={BookOpen}
            accent="indigo"
          />
          <StatCard
            title="Departments"
            value={stats?.totalDepartments ?? 0}
            subtitle="Across the institution"
            icon={Building2}
            accent="amber"
          />
          <StatCard
            title="Today's Attendance"
            value={`${stats?.todayAttendanceRate ?? 0}%`}
            subtitle={`${stats?.todayPresentCount ?? 0} Present · ${stats?.todayLateCount ?? 0} Late`}
            icon={CalendarCheck}
            accent="green"
          />
        </div>
      )}

      {/* Teacher Assigned Courses Preview */}
      {!isAdmin && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">My Assigned Courses</h3>
              <p className="card-subtitle">Courses you currently instruct</p>
            </div>
            <Link to="/courses" className="btn btn-secondary btn-sm">
              Manage Rosters <ArrowRight size={14} />
            </Link>
          </div>
          {assignedCourses.length === 0 ? (
            <EmptyState title="No courses assigned yet" description="Ask an administrator to assign courses to your profile." />
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Course Name</th>
                    <th>Department</th>
                    <th>Credits</th>
                    <th>Enrolled Students</th>
                  </tr>
                </thead>
                <tbody>
                  {assignedCourses.map((c) => (
                    <tr key={c.id}>
                      <td><strong>{c.courseCode}</strong></td>
                      <td style={{ fontWeight: 600 }}>{c.courseName}</td>
                      <td>{c.department}</td>
                      <td>{c.credits}</td>
                      <td><span className="badge badge-blue">{c.enrolledStudentsCount} Students</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Attendance Statistics (Last 14 Days)</h3>
              <p className="card-subtitle">Daily Present, Late, and Absent student check-ins</p>
            </div>
          </div>
          {trend.length === 0 ? (
            <EmptyState title="No attendance data yet" description="Mark attendance to populate attendance charts." />
          ) : (
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <AreaChart data={trend} margin={{ top: 10, right: 12, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="presentCount" name="Present" stroke="#2563eb" fillOpacity={1} fill="url(#colorPresent)" strokeWidth={2} />
                  <Area type="monotone" dataKey="lateCount" name="Late" stroke="#d97706" fill="#fef3c7" strokeWidth={2} />
                  <Area type="monotone" dataKey="absentCount" name="Absent" stroke="#dc2626" fill="#fee2e2" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Department Statistics</h3>
              <p className="card-subtitle">Student distribution by academic department</p>
            </div>
          </div>
          {!stats?.departmentStats?.length ? (
            <EmptyState title="No student registrations" description="Register students to view department distribution." />
          ) : (
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={stats.departmentStats} margin={{ top: 10, right: 12, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="studentCount" name="Students" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Admin: Academic Performance Overview + System Activity */}
      {isAdmin && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Academic Performance Overview</h3>
                <p className="card-subtitle">Average examination score (%) per course</p>
              </div>
            </div>
            {!stats?.coursePerformance?.length ? (
              <EmptyState title="No exam marks recorded" description="Enter exam marks to visualize course averages." />
            ) : (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={stats.coursePerformance} margin={{ top: 10, right: 12, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="courseCode" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="avgPercentage" name="Average %" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">System Activity &amp; Audit Feed</h3>
                <p className="card-subtitle">Live audit logs, admissions, enrollments &amp; grades</p>
              </div>
              <Activity size={18} color="var(--primary-color)" />
            </div>
            {!stats?.recentActivities?.length ? (
              <EmptyState title="No recent activities" />
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {stats.recentActivities.map((act) => (
                  <div
                    key={act.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className={`badge ${act.type === 'SYSTEM' ? 'badge-blue' : act.type === 'MARKS' ? 'badge-green' : 'badge-amber'}`}>
                          {act.type}
                        </span>
                        <strong style={{ fontSize: '0.85rem' }}>{act.title}</strong>
                      </div>
                      <div style={{ fontSize: '0.81rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {act.description}
                      </div>
                    </div>
                    <small style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{act.date}</small>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Registration Trends (Admin) + Recent Registrations */}
      <div className={isAdmin ? 'grid-2' : ''}>
        {isAdmin && (
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Student Registration Trends</h3>
                <p className="card-subtitle">Admission dates recorded in MySQL</p>
              </div>
            </div>
            {!stats?.registrationTrends?.length ? (
              <EmptyState title="No registration history" />
            ) : (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <LineChart data={stats.registrationTrends} margin={{ top: 10, right: 12, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="registrations" name="Admissions" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recently Registered Students</h3>
              <p className="card-subtitle">Latest admissions across departments</p>
            </div>
            <Link to="/students" className="btn btn-secondary btn-sm">
              View All Students <ArrowRight size={14} />
            </Link>
          </div>

          {recentStudents.length === 0 ? (
            <EmptyState title="No recent students" description="Registered students will appear here." />
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Full Name</th>
                    <th>Department</th>
                    <th>Year / Sem</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentStudents.map((s) => (
                    <tr key={s.id}>
                      <td><strong>{s.studentNumber}</strong></td>
                      <td>
                        <div>{s.fullName}</div>
                        <small style={{ color: 'var(--text-muted)' }}>{s.email}</small>
                      </td>
                      <td>{s.department}</td>
                      <td>
                        {s.academicYear}
                        {s.semester ? ` · ${s.semester}` : ''}
                      </td>
                      <td>
                        <Link to={`/students/${s.id}`} className="btn btn-secondary btn-sm">
                          Profile
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
