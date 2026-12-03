import api from './api';

export const attendanceService = {
  getAll: async (params = {}) => {
    const { data } = await api.get('/attendance', { params });
    return data;
  },
  getByStudent: async (studentId) => {
    const { data } = await api.get(`/attendance/student/${studentId}`);
    return data;
  },
  getByCourse: async (courseId, date) => {
    const { data } = await api.get(`/attendance/course/${courseId}`, {
      params: date ? { date } : {}
    });
    return data;
  },
  recordSingle: async (payload) => {
    const { data } = await api.post('/attendance', payload);
    return data;
  },
  recordBulk: async (payload) => {
    const { data } = await api.post('/attendance/bulk', payload);
    return data;
  },
  updateStatus: async (id, status) => {
    const { data } = await api.put(`/attendance/${id}`, { status });
    return data;
  }
};
