package com.studentmanagement.dto;

import com.studentmanagement.entity.AttendanceStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.List;

public record BulkAttendanceRequest(
    @NotNull(message = "Course ID is required")
    Long courseId,

    @NotNull(message = "Attendance date is required")
    LocalDate attendanceDate,

    @NotEmpty(message = "Attendance entries are required")
    @Valid
    List<Entry> entries
) {
    public record Entry(
        @NotNull(message = "Student ID is required")
        Long studentId,

        @NotNull(message = "Attendance status is required")
        AttendanceStatus status
    ) {}
}
