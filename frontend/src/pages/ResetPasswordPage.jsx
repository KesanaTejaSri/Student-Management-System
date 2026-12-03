import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!token) {
      setErrorMsg('Reset token is missing from the link.');
      return;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(newPassword)) {
      setErrorMsg('Password must be 8+ characters with uppercase, lowercase, number, and special character.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.resetPassword({ token, newPassword, confirmPassword });
      toast.success(res.message);
      navigate('/login', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to reset password');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-center-page">
      <div className="auth-card">
        <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>Set New Password</h2>
        <p style={{ margin: '6px 0 20px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Choose a strong new password for your account.
        </p>

        {errorMsg && (
          <div className="alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group" style={{ marginBottom: 14 }}>
            <label className="form-label">New Password</label>
            <div className="password-input-wrap">
              <input
                type={showPw ? 'text' : 'password'}
                className="form-control"
                style={{ paddingRight: 40 }}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPw((p) => !p)}
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 18 }}>
            <label className="form-label">Confirm New Password</label>
            <input
              type={showPw ? 'text' : 'password'}
              className="form-control"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 11 }} disabled={submitting}>
            <KeyRound size={16} />
            <span>{submitting ? 'Updating Password...' : 'Reset Password'}</span>
          </button>
        </form>

        <p style={{ marginTop: 18, marginBottom: 0, textAlign: 'center', fontSize: '0.86rem' }}>
          <Link to="/login" className="text-link">Return to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
