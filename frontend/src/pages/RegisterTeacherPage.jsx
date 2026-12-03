import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, AlertCircle, CheckCircle2 } from 'lucide-react';
import { authService } from '../services/authService';
import { departmentService } from '../services/departmentService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';

const FALLBACK_DEPTS = ['Computer Science', 'Information Technology', 'Data Science', 'Electronics', 'Mathematics'];

export default function RegisterTeacherPage() {
  const [departments, setDepartments] = useState(FALLBACK_DEPTS);
  const [form, setForm] = useState({
    fullName: '',
    facultyNumber: '',
    email: '',
    phone: '',
    department: 'Computer Science',
    designation: 'Assistant Professor',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    departmentService
      .getAll(true)
      .then((list) => {
        if (list?.length) {
          setDepartments(list.map((d) => d.name));
        }
      })
      .catch(() => {});
  }, []);

  const validate = () => {
    const errs = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) errs.fullName = 'Full name is required';
    if (!form.facultyNumber.trim() || form.facultyNumber.trim().length < 3) errs.facultyNumber = 'Employee / Teacher ID is required';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Valid email is required';
    if (!form.phone.trim() || !/^[+]?[0-9\s-]{7,20}$/.test(form.phone.trim())) errs.phone = 'Valid phone number is required';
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
      await authService.registerTeacher({
        ...form,
        fullName: form.fullName.trim(),
        facultyNumber: form.facultyNumber.trim(),
        email: form.email.trim(),
        phone: form.phone.trim()
      });
      toast.success('Teacher registration submitted! Your account awaits Administrator approval.');
      navigate('/login', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to submit teacher registration');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-center-page">
      <div className="auth-card auth-card-wide">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <div className="brand-icon">
            <GraduationCap size={22} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>Teacher Account Request</h2>
            <p style={{ margin: '3px 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              Controlled registration — accounts require Administrator approval before sign-in
            </p>
          </div>
        </div>

        <div className="alert-success" style={{ background: 'var(--primary-light)', color: '#1e3a8a', borderColor: 'var(--primary-border)' }}>
          <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
          <span>Once submitted, an Administrator can activate your Teacher account from Teachers or System Settings.</span>
        </div>

        {errorMsg && (
          <div className="alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="Dr. Arjun Nair"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            {fieldErrors.fullName && <span className="form-error">{fieldErrors.fullName}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Teacher / Employee ID *</label>
            <input
              type="text"
              className="form-control"
              placeholder="FAC-201"
              value={form.facultyNumber}
              onChange={(e) => setForm({ ...form, facultyNumber: e.target.value })}
            />
            {fieldErrors.facultyNumber && <span className="form-error">{fieldErrors.facultyNumber}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Official Email *</label>
            <input
              type="email"
              className="form-control"
              placeholder="teacher@college.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number *</label>
            <input
              type="tel"
              className="form-control"
              placeholder="+91-9876543210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            {fieldErrors.phone && <span className="form-error">{fieldErrors.phone}</span>}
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
            <label className="form-label">Designation</label>
            <input
              type="text"
              className="form-control"
              placeholder="Assistant Professor / Lecturer"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password *</label>
            <div className="password-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                style={{ paddingRight: 40 }}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((p) => !p)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Confirm Password *</label>
            <input
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            />
            {fieldErrors.confirmPassword && <span className="form-error">{fieldErrors.confirmPassword}</span>}
          </div>

          <div className="form-group full-width" style={{ marginTop: 8 }}>
            <button type="submit" className="btn btn-primary" style={{ padding: 11 }} disabled={submitting}>
              {submitting ? 'Submitting Request...' : 'Submit Teacher Registration'}
            </button>
          </div>
        </form>

        <p style={{ marginTop: 18, marginBottom: 0, textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Already approved? <Link to="/login" className="text-link">Sign in to Teacher Portal</Link>
        </p>
      </div>
    </div>
  );
}
