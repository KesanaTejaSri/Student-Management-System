import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  Award,
  FileBarChart2,
  UserCircle,
  Settings,
  LogOut,
  School,
  Menu,
  X,
  Bell,
  ChevronDown,
  Check
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { dashboardService } from '../services/dashboardService';

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const role = user?.role === 'FACULTY' ? 'TEACHER' : user?.role;
  const isTeacherOrAdmin = role === 'ADMIN' || role === 'TEACHER';

  const loadNotifs = useCallback(async () => {
    try {
      const list = await dashboardService.getNotifications();
      setNotifications(list || []);
    } catch {
      setNotifications([]);
    }
  }, []);

  useEffect(() => {
    loadNotifs();
  }, [loadNotifs]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = [
    ...(isTeacherOrAdmin
      ? [
          { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/students', label: 'Students', icon: Users }
        ]
      : []),
    ...(role === 'ADMIN' ? [{ to: '/teachers', label: 'Teachers', icon: GraduationCap }] : []),
    { to: '/courses', label: role === 'STUDENT' ? 'My Courses' : 'Courses', icon: BookOpen },
    ...(isTeacherOrAdmin
      ? [
          { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
          { to: '/marks', label: 'Marks', icon: Award }
        ]
      : []),
    ...(role === 'STUDENT' ? [{ to: '/profile', label: 'Dashboard', icon: UserCircle }] : []),
    { to: '/reports', label: 'Reports', icon: FileBarChart2 },
    ...(role === 'ADMIN' ? [{ to: '/settings', label: 'Settings', icon: Settings }] : [])
  ];

  const handleLogout = async () => {
    setProfileOpen(false);
    setNotifOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const handleMarkRead = async (n) => {
    if (!n.persistentId || n.read) return;
    try {
      await dashboardService.markNotificationRead(n.persistentId);
      setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
    } catch {
      // ignore transient error
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const initials = (user?.fullName || user?.username || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="topnav-wrapper">
      <div className="topnav">
        <div className="topnav-left">
          <NavLink to={role === 'STUDENT' ? '/profile' : '/dashboard'} className="topnav-brand">
            <div className="brand-icon">
              <School size={20} />
            </div>
            <div>
              <div className="brand-title">EduCore SMS</div>
              <span className="brand-subtitle">
                {role === 'ADMIN' ? 'Admin Portal' : role === 'TEACHER' ? 'Teacher Portal' : 'Student Portal'}
              </span>
            </div>
          </NavLink>

          <nav className="topnav-links" aria-label="Main navigation">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `topnav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={15} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="topnav-right">
          {/* Notifications Dropdown */}
          <div className="dropdown-anchor" ref={notifRef}>
            <button
              type="button"
              className="icon-pill-btn"
              onClick={() => {
                setNotifOpen((p) => !p);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && <span className="notif-dot">{unreadCount}</span>}
            </button>

            {notifOpen && (
              <div className="dropdown-menu">
                <div className="dropdown-header">
                  <strong style={{ fontSize: '0.88rem' }}>Notifications</strong>
                  <span className="badge badge-blue">{unreadCount} Unread</span>
                </div>
                {notifications.length === 0 ? (
                  <div className="notif-item" style={{ color: 'var(--text-muted)' }}>
                    No new notifications.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="notif-item"
                      style={{ opacity: n.read ? 0.65 : 1 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                        <strong style={{ fontSize: '0.82rem' }}>{n.title}</strong>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <small style={{ color: 'var(--text-muted)' }}>{n.date}</small>
                          {n.persistentId && !n.read && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ padding: 2 }}
                              title="Mark as read"
                              onClick={() => handleMarkRead(n)}
                            >
                              <Check size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* User Profile Dropdown */}
          <div className="dropdown-anchor" ref={profileRef}>
            <button
              type="button"
              className="topnav-user-btn"
              onClick={() => {
                setProfileOpen((p) => !p);
                setNotifOpen(false);
              }}
            >
              <div className="user-avatar">{initials}</div>
              <div className="user-meta">
                <span className="user-name">{user?.fullName || user?.username}</span>
                <span className="user-role">{role}</span>
              </div>
              <ChevronDown size={14} color="#cbd5e1" />
            </button>

            {profileOpen && (
              <div className="dropdown-menu dropdown-sm">
                <div className="dropdown-header" style={{ display: 'block' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{user?.fullName || user?.username}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{user?.email}</div>
                </div>
                {role === 'STUDENT' && (
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/profile');
                    }}
                  >
                    <UserCircle size={16} /> My Academic Profile
                  </button>
                )}
                {role === 'ADMIN' && (
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                  >
                    <Settings size={16} /> System Settings
                  </button>
                )}
                <button type="button" className="dropdown-item danger" onClick={handleLogout}>
                  <LogOut size={16} /> Sign Out
                </button>
              </div>
            )}
          </div>

          <button type="button" className="topnav-logout-btn" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Logout</span>
          </button>

          <button
            type="button"
            className="topnav-mobile-btn"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav className="topnav-mobile-menu" aria-label="Mobile navigation">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) => `topnav-mobile-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
