import api from './api';

export const authService = {
  ensureCsrf: async () => {
    await api.get('/auth/csrf');
  },
  login: async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    return data;
  },
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  registerTeacher: async (payload) => {
    const { data } = await api.post('/auth/register-teacher', payload);
    return data;
  },
  logout: async () => {
    const { data } = await api.post('/auth/logout');
    return data;
  },
  forgotPassword: async (email) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },
  resetPassword: async (payload) => {
    const { data } = await api.post('/auth/reset-password', payload);
    return data;
  },
  me: async () => {
    const { data } = await api.get('/auth/me');
    return data;
  },
  getUsers: async () => {
    const { data } = await api.get('/users');
    return data;
  },
  createUser: async (payload) => {
    const { data } = await api.post('/users', payload);
    return data;
  },
  updateUserStatus: async (id, enabled) => {
    const { data } = await api.patch(`/users/${id}/status`, { enabled });
    return data;
  }
};
