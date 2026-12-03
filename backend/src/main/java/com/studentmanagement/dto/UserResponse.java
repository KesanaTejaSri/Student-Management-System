package com.studentmanagement.dto;

import com.studentmanagement.entity.Role;
import java.time.Instant;

public record UserResponse(
    Long id,
    String username,
    String email,
    Role role,
    boolean enabled,
    Instant createdAt
) {}
