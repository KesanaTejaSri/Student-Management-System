package com.studentmanagement.dto;

public record FacultyResponse(
    Long id,
    Long userId,
    String facultyNumber,
    String fullName,
    String email,
    String department,
    String phone,
    String designation,
    boolean enabled,
    Long assignedCoursesCount
) {}
