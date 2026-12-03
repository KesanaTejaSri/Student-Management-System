import api from './api';

export const courseService = {
  getAll: async (params = {}) => {
    const { data } = await api.get('/courses', { params });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/courses/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/courses', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/courses/${id}`, payload);
    return data;
  },
  assignFaculty: async (courseId, facultyId) => {
    const { data } = await api.put(`/courses/${courseId}/assign-faculty`, { facultyId });
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/courses/${id}`);
    return data;
  }
};
