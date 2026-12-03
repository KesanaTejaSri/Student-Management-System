package com.studentmanagement.dto;

import java.time.LocalDate;

public record AttendanceTrendPoint(
    LocalDate date,
    long presentCount,
    long absentCount,
    long lateCount,
    double attendanceRate
) {}
