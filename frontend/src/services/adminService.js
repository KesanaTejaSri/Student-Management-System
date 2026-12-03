import api from './api';

export const adminService = {
  getAuditLogs: async () => {
    const { data } = await api.get('/admin/audit-logs');
    return data;
  },
  getRolesMatrix: async () => {
    const { data } = await api.get('/admin/roles');
    return data;
  }
};
