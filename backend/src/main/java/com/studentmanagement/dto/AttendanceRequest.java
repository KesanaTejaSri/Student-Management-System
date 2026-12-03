package com.studentmanagement.dto;

import com.studentmanagement.entity.AttendanceStatus;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record AttendanceRequest(
    @NotNull(message = "Student ID is required")
    Long studentId,

    @NotNull(message = "Course ID is required")
    Long courseId,

    @NotNull(message = "Attendance date is required")
    LocalDate attendanceDate,

    @NotNull(message = "Attendance status is required")
    AttendanceStatus status
) {}
