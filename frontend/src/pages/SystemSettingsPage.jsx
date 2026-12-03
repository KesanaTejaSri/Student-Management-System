import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Shield, Power, Building2, Plus, Pencil, Trash2, CheckCircle2, Search } from 'lucide-react';
import { authService } from '../services/authService';
import { departmentService } from '../services/departmentService';
import { adminService } from '../services/adminService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

const EMPTY_USER = {
  username: '',
  email: '',
  password: '',
  role: 'TEACHER',
  fullName: '',
  department: 'Computer Science'
};

const EMPTY_DEPT = {
  code: '',
  name: '',
  headOfDepartment: '',
  description: '',
  active: true
};

export default function SystemSettingsPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('users');

  // Users tab
  const [users, setUsers] = useState([]);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState(EMPTY_USER);
  const [userErrors, setUserErrors] = useState({});

  // Departments tab
  const [departments, setDepartments] = useState([]);
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDeptId, setEditingDeptId] = useState(null);
  const [deptForm, setDeptForm] = useState(EMPTY_DEPT);
  const [deleteDeptTarget, setDeleteDeptTarget] = useState(null);

  // Audit logs & Roles
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [rolesMatrix, setRolesMatrix] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [uList, dList, logs, roles] = await Promise.all([
        authService.getUsers(),
        departmentService.getAll(),
        adminService.getAuditLogs(),
        adminService.getRolesMatrix()
      ]);
      setUsers(uList);
      setDepartments(dList);
      setAuditLogs(logs);
      setRolesMatrix(roles);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load system settings'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleUserStatus = async (u) => {
    try {
      await authService.updateUserStatus(u.id, !u.enabled);
      toast.success(`Account ${u.username} ${!u.enabled ? 'activated' : 'deactivated'}`);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update user status'));
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!userForm.username.trim() || userForm.username.trim().length < 3) errs.username = 'Min 3 characters';
    if (!userForm.email.trim()) errs.email = 'Email is required';
    if (!userForm.password || userForm.password.length < 8) errs.password = 'Min 8 characters';
    setUserErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      await authService.createUser(userForm);
      toast.success(`Created ${userForm.role} account for ${userForm.email}`);
      setUserModalOpen(false);
      setUserForm(EMPTY_USER);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create user'));
    } finally {
      setSaving(false);
    }
  };

  const openAddDept = () => {
    setEditingDeptId(null);
    setDeptForm(EMPTY_DEPT);
    setDeptModalOpen(true);
  };

  const openEditDept = (d) => {
    setEditingDeptId(d.id);
    setDeptForm({
      code: d.code,
      name: d.name,
      headOfDepartment: d.headOfDepartment || '',
      description: d.description || '',
      active: d.active
    });
    setDeptModalOpen(true);
  };

  const handleSaveDept = async (e) => {
    e.preventDefault();
    if (!deptForm.code.trim() || !deptForm.name.trim()) {
      toast.error('Department code and name are required');
      return;
    }
    setSaving(true);
    try {
      if (editingDeptId) {
        await departmentService.update(editingDeptId, deptForm);
        toast.success('Department updated');
      } else {
        await departmentService.create(deptForm);
        toast.success('Department created');
      }
      setDeptModalOpen(false);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save department'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDept = async () => {
    if (!deleteDeptTarget) return;
    setSaving(true);
    try {
      await departmentService.remove(deleteDeptTarget.id);
      toast.success(`Deleted department ${deleteDeptTarget.name}`);
      setDeleteDeptTarget(null);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete department'));
    } finally {
      setSaving(false);
    }
  };

  const filteredLogs = auditLogs.filter((l) => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      l.action?.toLowerCase().includes(q) ||
      l.actorEmail?.toLowerCase().includes(q) ||
      l.details?.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>System Settings &amp; Administration</h2>
          <p>Manage user accounts, academic departments, RBAC permissions, and audit logs</p>
        </div>
        {activeTab === 'users' && (
          <button type="button" className="btn btn-primary" onClick={() => setUserModalOpen(true)}>
            <UserPlus size={16} /> Create User Account
          </button>
        )}
        {activeTab === 'departments' && (
          <button type="button" className="btn btn-primary" onClick={openAddDept}>
            <Plus size={16} /> Add Department
          </button>
        )}
      </div>

      <div className="tabs">
        <button type="button" className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>
          User Accounts ({users.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === 'departments' ? 'active' : ''}`} onClick={() => setActiveTab('departments')}>
          Departments ({departments.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === 'audit' ? 'active' : ''}`} onClick={() => setActiveTab('audit')}>
          Audit Logs ({auditLogs.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === 'roles' ? 'active' : ''}`} onClick={() => setActiveTab('roles')}>
          Roles &amp; Permissions
        </button>
      </div>

      <div className="card">
        {loading ? (
          <LoadingSpinner />
        ) : activeTab === 'users' ? (
          users.length === 0 ? <EmptyState /> : (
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
                          onClick={() => toggleUserStatus(u)}
                        >
                          <Power size={13} />
                          <span>{u.enabled ? 'Deactivate' : 'Activate'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === 'departments' ? (
          departments.length === 0 ? <EmptyState /> : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Department Name</th>
                    <th>Head of Department</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((d) => (
                    <tr key={d.id}>
                      <td><strong>{d.code}</strong></td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{d.name}</div>
                        {d.description && <small style={{ color: 'var(--text-muted)' }}>{d.description}</small>}
                      </td>
                      <td>{d.headOfDepartment || '—'}</td>
                      <td><StatusBadge status={d.active ? 'ACTIVE' : 'DISABLED'} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditDept(d)}>
                            <Pencil size={14} />
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteDeptTarget(d)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === 'audit' ? (
          <div>
            <div className="toolbar">
              <div className="search-box">
                <Search size={16} />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Filter audit logs by action, actor email, or details..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                />
              </div>
            </div>
            {filteredLogs.length === 0 ? <EmptyState /> : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Action</th>
                      <th>Actor</th>
                      <th>Role</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.map((log) => (
                      <tr key={log.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>{new Date(log.createdAt).toLocaleString()}</td>
                        <td><span className="badge badge-blue">{log.action}</span></td>
                        <td>{log.actorEmail || 'system'}</td>
                        <td><StatusBadge status={log.actorRole || 'PUBLIC'} /></td>
                        <td>{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="grid-3">
            {rolesMatrix.map((r) => (
              <div key={r.role} className="card" style={{ background: 'var(--bg-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <strong style={{ fontSize: '1.05rem' }}>{r.title}</strong>
                  <StatusBadge status={r.role} />
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {(r.permissions || []).map((p) => (
                    <div key={p} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <CheckCircle2 size={15} color="var(--success-color)" style={{ flexShrink: 0, marginTop: 3 }} />
                      <span>{p}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create User Modal */}
      <Modal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title="Create User Account"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setUserModalOpen(false)}>Cancel</button>
            <button type="submit" form="admin-user-form" className="btn btn-primary" disabled={saving}>
              <Shield size={15} /> {saving ? 'Creating...' : 'Create User'}
            </button>
          </>
        }
      >
        <form id="admin-user-form" onSubmit={handleCreateUser} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label">Username *</label>
            <input type="text" className="form-control" value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} />
            {userErrors.username && <span className="form-error">{userErrors.username}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Role *</label>
            <select className="form-control" value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
              <option value="ADMIN">ADMIN</option>
              <option value="TEACHER">TEACHER</option>
              <option value="STUDENT">STUDENT</option>
            </select>
          </div>
          <div className="form-group full-width">
            <label className="form-label">Email *</label>
            <input type="email" className="form-control" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
            {userErrors.email && <span className="form-error">{userErrors.email}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input type="text" className="form-control" value={userForm.fullName} onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <select className="form-control" value={userForm.department} onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group full-width">
            <label className="form-label">Password *</label>
            <input type="password" className="form-control" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
            {userErrors.password && <span className="form-error">{userErrors.password}</span>}
          </div>
        </form>
      </Modal>

      {/* Department Modal */}
      <Modal
        isOpen={deptModalOpen}
        onClose={() => setDeptModalOpen(false)}
        title={editingDeptId ? 'Edit Department' : 'Add Department'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setDeptModalOpen(false)}>Cancel</button>
            <button type="submit" form="dept-form" className="btn btn-primary" disabled={saving}>
              <Building2 size={15} /> {saving ? 'Saving...' : 'Save Department'}
            </button>
          </>
        }
      >
        <form id="dept-form" onSubmit={handleSaveDept} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label">Department Code *</label>
            <input type="text" className="form-control" placeholder="e.g. AI" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Department Name *</label>
            <input type="text" className="form-control" placeholder="e.g. Artificial Intelligence" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Head of Department</label>
            <input type="text" className="form-control" value={deptForm.headOfDepartment} onChange={(e) => setDeptForm({ ...deptForm, headOfDepartment: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-control" value={deptForm.active ? 'true' : 'false'} onChange={(e) => setDeptForm({ ...deptForm, active: e.target.value === 'true' })}>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div className="form-group full-width">
            <label className="form-label">Description</label>
            <textarea rows={2} className="form-control" value={deptForm.description} onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteDeptTarget}
        onClose={() => setDeleteDeptTarget(null)}
        onConfirm={handleDeleteDept}
        title="Delete Department"
        message={`Delete department ${deleteDeptTarget?.name} (${deleteDeptTarget?.code})?`}
        loading={saving}
      />
    </div>
  );
}
