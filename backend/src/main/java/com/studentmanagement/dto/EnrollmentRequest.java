package com.studentmanagement.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record EnrollmentRequest(
    @NotNull(message = "Student ID is required")
    Long studentId,

    @NotNull(message = "Course ID is required")
    Long courseId,

    LocalDate enrollmentDate
) {}
