import api from './api';

export const enrollmentService = {
  getAll: async () => {
    const { data } = await api.get('/enrollments');
    return data;
  },
  getByCourse: async (courseId) => {
    const { data } = await api.get(`/enrollments/course/${courseId}`);
    return data;
  },
  getByStudent: async (studentId) => {
    const { data } = await api.get(`/enrollments/student/${studentId}`);
    return data;
  },
  enroll: async (payload) => {
    const { data } = await api.post('/enrollments', payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/enrollments/${id}`);
    return data;
  }
};
