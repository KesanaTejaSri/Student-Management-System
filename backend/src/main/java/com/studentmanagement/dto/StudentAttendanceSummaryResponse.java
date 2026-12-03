package com.studentmanagement.dto;

import java.util.List;

public record StudentAttendanceSummaryResponse(
    Long studentId,
    String studentNumber,
    String studentName,
    long totalClasses,
    long presentCount,
    long lateCount,
    long absentCount,
    double attendancePercentage,
    List<CourseAttendanceBreakdown> courseBreakdown,
    List<AttendanceResponse> records
) {
    public record CourseAttendanceBreakdown(
        Long courseId,
        String courseCode,
        String courseName,
        long totalClasses,
        long presentCount,
        long lateCount,
        long absentCount,
        double attendancePercentage
    ) {}
}
