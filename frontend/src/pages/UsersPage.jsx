import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Shield, Power } from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

const EMPTY_USER = {
  username: '',
  email: '',
  password: '',
  role: 'ADMIN',
  fullName: '',
  department: 'Computer Science'
};

export default function UsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_USER);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authService.getUsers();
      setUsers(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to fetch user accounts'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleStatus = async (u) => {
    try {
      await authService.updateUserStatus(u.id, !u.enabled);
      toast.success(`Account ${u.username} ${!u.enabled ? 'enabled' : 'disabled'}`);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update user status'));
    }
  };

  const validate = () => {
    const errs = {};
    if (!form.username.trim() || form.username.trim().length < 3) errs.username = 'Username must be at least 3 characters';
    if (!form.email.trim()) errs.email = 'Email is required';
    if (!form.password || form.password.length < 8) errs.password = 'Password must be at least 8 characters';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await authService.createUser(form);
      toast.success(`User account ${form.username} created`);
      setModalOpen(false);
      setForm(EMPTY_USER);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create user'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>User Account Management</h2>
          <p>Manage login credentials, role assignments, and account access status</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <UserPlus size={17} />
          <span>Create Account</span>
        </button>
      </div>

      <div className="card">
        {loading ? (
          <LoadingSpinner />
        ) : users.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.username}</strong></td>
                    <td>{u.email}</td>
                    <td><StatusBadge status={u.role} /></td>
                    <td><StatusBadge status={u.enabled ? 'ACTIVE' : 'DISABLED'} /></td>
                    <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${u.enabled ? 'btn-secondary' : 'btn-success'}`}
                        onClick={() => toggleStatus(u)}
                      >
                        <Power size={13} />
                        <span>{u.enabled ? 'Disable' : 'Enable'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create New User Account"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="user-form" className="btn btn-primary" disabled={saving}>
              <Shield size={15} /> {saving ? 'Creating...' : 'Create User'}
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleCreate} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label">Username *</label>
            <input
              type="text"
              className="form-control"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
            {formErrors.username && <span className="form-error">{formErrors.username}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Role *</label>
            <select
              className="form-control"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="ADMIN">ADMIN</option>
              <option value="FACULTY">FACULTY</option>
              <option value="STUDENT">STUDENT</option>
            </select>
          </div>

          <div className="form-group full-width">
            <label className="form-label">Email *</label>
            <input
              type="email"
              className="form-control"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {formErrors.email && <span className="form-error">{formErrors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-control"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Department</label>
            <input
              type="text"
              className="form-control"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </div>

          <div className="form-group full-width">
            <label className="form-label">Password *</label>
            <input
              type="password"
              className="form-control"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            {formErrors.password && <span className="form-error">{formErrors.password}</span>}
          </div>
        </form>
      </Modal>
    </div>
  );
}
