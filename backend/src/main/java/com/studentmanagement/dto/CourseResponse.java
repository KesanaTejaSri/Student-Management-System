package com.studentmanagement.dto;

public record CourseResponse(
    Long id,
    String courseCode,
    String courseName,
    Integer credits,
    String department,
    String description,
    Long facultyId,
    String facultyName,
    String facultyNumber,
    Long enrolledStudentsCount
) {}
