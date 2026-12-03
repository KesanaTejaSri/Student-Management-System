package com.studentmanagement.dto;

import com.studentmanagement.entity.AttendanceStatus;
import java.time.LocalDate;

public record AttendanceResponse(
    Long id,
    Long studentId,
    String studentNumber,
    String studentName,
    Long courseId,
    String courseCode,
    String courseName,
    LocalDate attendanceDate,
    AttendanceStatus status
) {}
