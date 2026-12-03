import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, School, AlertCircle, UserPlus } from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';

const DEPARTMENTS = ['Computer Science', 'Information Technology', 'Data Science', 'Electronics', 'Mathematics'];
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

function evaluateStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 2) return { score, label: 'Weak', color: 'var(--danger-color)', pct: `${score * 20}%` };
  if (score <= 4) return { score, label: 'Medium', color: 'var(--warning-color)', pct: `${score * 20}%` };
  return { score, label: 'Strong', color: 'var(--success-color)', pct: '100%' };
}

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '',
    studentNumber: '',
    email: '',
    phone: '',
    department: 'Computer Science',
    academicYear: '1st Year',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  const strength = useMemo(() => evaluateStrength(form.password), [form.password]);

  const validate = () => {
    const errs = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) errs.fullName = 'Full name is required (min 2 characters)';
    if (!form.studentNumber.trim() || form.studentNumber.trim().length < 3) errs.studentNumber = 'Student ID / admission number is required';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Valid email address is required';
    if (!form.phone.trim() || !/^[+]?[0-9\s-]{7,20}$/.test(form.phone.trim())) errs.phone = 'Valid phone number is required (7-20 digits)';
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(form.password)) {
      errs.password = 'Password must be 8+ chars with uppercase, lowercase, number, and symbol';
    }
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await authService.register({
        fullName: form.fullName.trim(),
        studentNumber: form.studentNumber.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        department: form.department,
        academicYear: form.academicYear,
        password: form.password,
        confirmPassword: form.confirmPassword
      });
      toast.success('Student account created successfully! Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Registration failed');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-center-page">
      <div className="auth-card auth-card-wide">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <div className="brand-icon">
            <School size={22} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>Student Registration</h2>
            <p style={{ margin: '3px 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              Create your official EduCore student account
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">Full Name *</label>
            <input
              id="reg-name"
              type="text"
              className="form-control"
              placeholder="Aarav Patel"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            {fieldErrors.fullName && <span className="form-error">{fieldErrors.fullName}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-stu-id">Student ID / Admission Number *</label>
            <input
              id="reg-stu-id"
              type="text"
              className="form-control"
              placeholder="STU-2026-101"
              value={form.studentNumber}
              onChange={(e) => setForm({ ...form, studentNumber: e.target.value })}
            />
            {fieldErrors.studentNumber && <span className="form-error">{fieldErrors.studentNumber}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Email Address *</label>
            <input
              id="reg-email"
              type="email"
              className="form-control"
              placeholder="student@college.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-phone">Phone Number *</label>
            <input
              id="reg-phone"
              type="tel"
              className="form-control"
              placeholder="+91-9876543210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            {fieldErrors.phone && <span className="form-error">{fieldErrors.phone}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-dept">Department *</label>
            <select
              id="reg-dept"
              className="form-control"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-year">Academic Year *</label>
            <select
              id="reg-year"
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
            <label className="form-label" htmlFor="reg-password">Password *</label>
            <div className="password-input-wrap">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                style={{ paddingRight: 40 }}
                placeholder="Min 8 chars, mixed case & symbol"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {form.password && (
              <div>
                <div className="strength-bar-track">
                  <div className="strength-bar-fill" style={{ width: strength.pct, backgroundColor: strength.color }} />
                </div>
                <small style={{ color: strength.color, fontWeight: 600 }}>Password strength: {strength.label}</small>
              </div>
            )}
            {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirm">Confirm Password *</label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              placeholder="Re-enter password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            />
            {fieldErrors.confirmPassword && <span className="form-error">{fieldErrors.confirmPassword}</span>}
          </div>

          <div className="form-group full-width" style={{ marginTop: 8 }}>
            <button type="submit" className="btn btn-primary" style={{ padding: 11 }} disabled={submitting}>
              <UserPlus size={17} />
              <span>{submitting ? 'Creating Student Account...' : 'Create Student Account'}</span>
            </button>
          </div>
        </form>

        <p style={{ marginTop: 18, marginBottom: 0, textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Already registered?{' '}
          <Link to="/login" className="text-link">Sign in to your account</Link>
        </p>
      </div>
    </div>
  );
}
