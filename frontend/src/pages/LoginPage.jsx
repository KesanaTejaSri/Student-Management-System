import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  School,
  ShieldCheck,
  GraduationCap,
  UserCircle,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';

const ROLE_OPTIONS = [
  {
    key: 'ADMIN',
    label: 'Admin Login',
    short: 'Admin',
    desc: 'System & academic control',
    icon: ShieldCheck,
    accent: '#4f46e5'
  },
  {
    key: 'TEACHER',
    label: 'Teacher Login',
    short: 'Teacher',
    desc: 'Students, courses & grades',
    icon: GraduationCap,
    accent: '#2563eb'
  },
  {
    key: 'STUDENT',
    label: 'Student Login',
    short: 'Student',
    desc: 'Courses, attendance & results',
    icon: UserCircle,
    accent: '#0ea5e9'
  }
];

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState('STUDENT');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.key === selectedRole);

  const validate = () => {
    const errs = {};
    if (!email.trim()) {
      errs.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address';
    }
    if (!password) {
      errs.password = 'Password is required';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password, rememberMe, selectedRole);
      toast.success(`Signed in to ${activeRoleMeta.short} Portal as ${user.fullName || user.username}`);
      navigate(user.role === 'STUDENT' ? '/profile' : '/dashboard', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid email or password');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <div className="auth-hero">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-icon" style={{ width: 46, height: 46 }}>
              <School size={24} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.2rem' }}>EduCore SMS</div>
              <div style={{ fontSize: '0.82rem', color: '#93c5fd' }}>College Management Platform</div>
            </div>
          </div>

          <h1>Unified Role-Based College Management System</h1>
          <p>
            Dedicated portals for Administrators, Teachers, and Students — backed by Spring Security,
            BCrypt encryption, HttpOnly JWT sessions, and MySQL 8.
          </p>

          <div style={{ margin: '26px 0' }}>
            <svg viewBox="0 0 420 185" width="100%" style={{ maxWidth: 400 }} aria-hidden="true">
              <rect x="10" y="20" width="400" height="150" rx="16" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" />
              <rect x="34" y="42" width="110" height="44" rx="10" fill="rgba(79,70,229,0.45)" />
              <rect x="46" y="54" width="52" height="8" rx="4" fill="#c7d2fe" />
              <rect x="46" y="68" width="76" height="6" rx="3" fill="rgba(255,255,255,0.5)" />
              <rect x="155" y="42" width="110" height="44" rx="10" fill="rgba(37,99,235,0.45)" />
              <rect x="167" y="54" width="60" height="8" rx="4" fill="#bfdbfe" />
              <rect x="167" y="68" width="76" height="6" rx="3" fill="rgba(255,255,255,0.5)" />
              <rect x="276" y="42" width="110" height="44" rx="10" fill="rgba(14,165,233,0.45)" />
              <rect x="288" y="54" width="58" height="8" rx="4" fill="#bae6fd" />
              <rect x="288" y="68" width="76" height="6" rx="3" fill="rgba(255,255,255,0.5)" />
              <rect x="34" y="102" width="352" height="50" rx="10" fill="rgba(255,255,255,0.07)" />
              <path d="M52 138 L92 120 L132 128 L172 112 L218 122 L272 108 L330 116 L366 106" fill="none" stroke="#60a5fa" strokeWidth="3" strokeLinecap="round" />
              <circle cx="172" cy="112" r="4" fill="#93c5fd" />
              <circle cx="272" cy="108" r="4" fill="#93c5fd" />
              <circle cx="366" cy="106" r="4" fill="#34d399" />
            </svg>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <CheckCircle2 size={18} color="#60a5fa" />
              <span>Strict backend role verification prevents unauthorized portal access</span>
            </div>
            <div className="auth-feature-item">
              <CheckCircle2 size={18} color="#60a5fa" />
              <span>Teacher workspace for student registration, profiles, attendance &amp; marks</span>
            </div>
            <div className="auth-feature-item">
              <CheckCircle2 size={18} color="#60a5fa" />
              <span>Admin control center for teachers, departments, audit logs &amp; reports</span>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
          <ShieldCheck size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Secured with Spring Security, BCrypt, HttpOnly JWT Cookies &amp; CSRF Protection
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card" style={{ maxWidth: 500 }}>
          <div style={{ marginBottom: 18 }}>
            <h2 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 800 }}>Sign In to EduCore SMS</h2>
            <p style={{ margin: '6px 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Select your portal role and enter your credentials
            </p>
          </div>

          {/* 3 Role Selection Cards */}
          <div className="role-selector-grid" role="tablist" aria-label="Select login role">
            {ROLE_OPTIONS.map((roleOpt) => {
              const Icon = roleOpt.icon;
              const isSelected = selectedRole === roleOpt.key;
              return (
                <button
                  key={roleOpt.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`role-card ${isSelected ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedRole(roleOpt.key);
                    setErrorMsg('');
                  }}
                >
                  <div className="role-card-icon" style={{ color: isSelected ? '#ffffff' : roleOpt.accent, background: isSelected ? roleOpt.accent : 'var(--primary-light)' }}>
                    <Icon size={18} />
                  </div>
                  <div className="role-card-title">{roleOpt.short}</div>
                  <div className="role-card-desc">{roleOpt.desc}</div>
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <div className="alert-error" role="alert">
              <AlertCircle size={17} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label" htmlFor="login-email">
                {activeRoleMeta.short} Email Address
              </label>
              <div className="search-box" style={{ minWidth: '100%' }}>
                <Mail size={16} />
                <input
                  id="login-email"
                  type="email"
                  className="form-control"
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div className="password-input-wrap">
                <Lock
                  size={16}
                  style={{
                    position: 'absolute',
                    left: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)'
                  }}
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  style={{ paddingLeft: 38, paddingRight: 40 }}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
            </div>

            <div className="auth-links-row">
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, cursor: 'pointer', color: 'var(--text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me (7 days)</span>
              </label>
              <Link to="/forgot-password" className="text-link">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px' }}
              disabled={submitting}
            >
              {submitting && <Loader2 size={17} className="spinner" style={{ width: 17, height: 17, border: 'none' }} />}
              <span>{submitting ? `Signing in to ${activeRoleMeta.short} Portal...` : `Secure ${activeRoleMeta.label}`}</span>
            </button>
          </form>

          {/* Role-appropriate Registration Link */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-color)', textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            {selectedRole === 'STUDENT' && (
              <>
                New student?{' '}
                <Link to="/register" className="text-link">
                  Register for a Student Account
                </Link>
              </>
            )}
            {selectedRole === 'TEACHER' && (
              <>
                New faculty member?{' '}
                <Link to="/register-teacher" className="text-link">
                  Request a Teacher Account (Admin Approval)
                </Link>
              </>
            )}
            {selectedRole === 'ADMIN' && (
              <span style={{ color: 'var(--text-muted)' }}>
                Administrator accounts are provisioned strictly by existing system administrators.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
