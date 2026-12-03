import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Send } from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid registered email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setSuccessMsg(res.message);
      toast.success(res.message);
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to process password reset request');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-center-page">
      <div className="auth-card">
        <Link to="/login" className="text-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', marginBottom: 16 }}>
          <ArrowLeft size={15} /> Back to Sign In
        </Link>

        <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>Forgot Password</h2>
        <p style={{ margin: '6px 0 20px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Enter your registered email address to receive a password reset link.
        </p>

        {errorMsg && (
          <div className="alert-error" role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="alert-success">
            <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group" style={{ marginBottom: 18 }}>
            <label className="form-label" htmlFor="forgot-email">Registered Email</label>
            <div className="search-box" style={{ minWidth: '100%' }}>
              <Mail size={16} />
              <input
                id="forgot-email"
                type="email"
                className="form-control"
                placeholder="you@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 11 }} disabled={submitting}>
            <Send size={16} />
            <span>{submitting ? 'Sending Reset Link...' : 'Send Reset Link'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
