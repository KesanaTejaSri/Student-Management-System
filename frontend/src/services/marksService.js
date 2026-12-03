import api from './api';

export const marksService = {
  getAll: async (params = {}) => {
    const { data } = await api.get('/marks', { params });
    return data;
  },
  getByStudent: async (studentId) => {
    const { data } = await api.get(`/marks/student/${studentId}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/marks', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/marks/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/marks/${id}`);
    return data;
  }
};
