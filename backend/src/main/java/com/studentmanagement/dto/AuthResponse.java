package com.studentmanagement.dto;

import com.studentmanagement.entity.Role;

public record AuthResponse(
    String token,
    String tokenType,
    Long userId,
    String username,
    String email,
    Role role,
    Long profileId,
    String fullName
) {}
