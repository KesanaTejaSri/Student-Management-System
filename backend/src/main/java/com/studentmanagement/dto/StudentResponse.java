package com.studentmanagement.dto;

import java.time.LocalDate;

public record StudentResponse(
    Long id,
    Long userId,
    String studentNumber,
    String fullName,
    String email,
    String phone,
    String department,
    String academicYear,
    String semester,
    String gender,
    LocalDate dateOfBirth,
    String address,
    LocalDate admissionDate,
    String guardianName,
    String guardianPhone,
    String photoUrl,
    boolean accountEnabled,
    Long registeredByUserId,
    Double attendancePercentage,
    Long enrolledCoursesCount
) {}
