import api from './api';

export const dashboardService = {
  getStatistics: async () => {
    const { data } = await api.get('/dashboard/statistics');
    return data;
  },
  getAttendanceTrend: async (days = 14) => {
    const { data } = await api.get('/dashboard/attendance', { params: { days } });
    return data;
  },
  getRecentStudents: async () => {
    const { data } = await api.get('/dashboard/recent-students');
    return data;
  },
  getNotifications: async () => {
    const { data } = await api.get('/dashboard/notifications');
    return data;
  },
  markNotificationRead: async (id) => {
    const { data } = await api.patch(`/dashboard/notifications/${id}/read`);
    return data;
  }
};
