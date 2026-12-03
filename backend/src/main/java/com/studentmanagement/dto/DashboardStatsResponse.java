package com.studentmanagement.dto;

import java.time.LocalDate;
import java.util.List;

public record DashboardStatsResponse(
    long totalStudents,
    long activeStudents,
    long totalFaculty,
    long totalCourses,
    long assignedCoursesCount,
    long totalDepartments,
    long totalEnrollments,
    long todayPresentCount,
    long todayAbsentCount,
    long todayLateCount,
    long todayTotalMarked,
    double todayAttendanceRate,
    List<DepartmentCount> departmentStats,
    List<RegistrationTrendPoint> registrationTrends,
    List<CoursePerformancePoint> coursePerformance,
    List<ActivityItem> recentActivities
) {
    public record DepartmentCount(
        String department,
        long studentCount
    ) {}

    public record RegistrationTrendPoint(
        LocalDate date,
        long registrations
    ) {}

    public record CoursePerformancePoint(
        String courseCode,
        String courseName,
        double avgPercentage
    ) {}

    public record ActivityItem(
        String id,
        String type,
        String title,
        String description,
        LocalDate date
    ) {}
}
