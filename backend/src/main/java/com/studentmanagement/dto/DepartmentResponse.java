package com.studentmanagement.dto;

import java.time.Instant;

public record DepartmentResponse(
    Long id,
    String code,
    String name,
    String headOfDepartment,
    String description,
    boolean active,
    Instant createdAt
) {}
