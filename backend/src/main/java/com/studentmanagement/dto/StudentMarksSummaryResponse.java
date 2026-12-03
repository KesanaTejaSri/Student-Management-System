package com.studentmanagement.dto;

import java.math.BigDecimal;
import java.util.List;

public record StudentMarksSummaryResponse(
    Long studentId,
    String studentNumber,
    String studentName,
    BigDecimal totalMarksObtained,
    BigDecimal totalMaximumMarks,
    double overallPercentage,
    String overallGrade,
    List<MarksResponse> records
) {}
