import api from './api';

export const facultyService = {
  getAll: async (params = {}) => {
    const { data } = await api.get('/teachers', { params });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/teachers/${id}`);
    return data;
  },
  getMyProfile: async () => {
    const { data } = await api.get('/teachers/me');
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/teachers', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/teachers/${id}`, payload);
    return data;
  },
  updateStatus: async (id, enabled) => {
    const { data } = await api.patch(`/teachers/${id}/status`, { enabled });
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/teachers/${id}`);
    return data;
  }
};
