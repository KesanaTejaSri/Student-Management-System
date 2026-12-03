package com.studentmanagement.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MarksResponse(
    Long id,
    Long studentId,
    String studentNumber,
    String studentName,
    Long courseId,
    String courseCode,
    String courseName,
    String examType,
    BigDecimal marksObtained,
    BigDecimal maximumMarks,
    double percentage,
    String grade,
    LocalDate examDate
) {}
