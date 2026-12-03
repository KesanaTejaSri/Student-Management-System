package com.studentmanagement.dto;

import java.time.LocalDate;

public record EnrollmentResponse(
    Long id,
    Long studentId,
    String studentNumber,
    String studentName,
    String studentEmail,
    String department,
    Long courseId,
    String courseCode,
    String courseName,
    Integer credits,
    String facultyName,
    LocalDate enrollmentDate
) {}
