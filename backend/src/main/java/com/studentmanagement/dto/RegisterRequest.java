package com.studentmanagement.dto;

import com.studentmanagement.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 150, message = "Full name must be between 2 and 150 characters")
    String fullName,

    @NotBlank(message = "Student ID / admission number is required")
    @Size(min = 3, max = 50, message = "Student ID must be between 3 and 50 characters")
    String studentNumber,

    @NotBlank(message = "Email address is required")
    @Email(message = "Please enter a valid email address")
    String email,

    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^[+]?[0-9\\s-]{7,20}$", message = "Please enter a valid phone number (7 to 20 digits)")
    String phone,

    @NotBlank(message = "Department is required")
    @Size(max = 100, message = "Department must not exceed 100 characters")
    String department,

    @NotBlank(message = "Academic year is required")
    @Size(max = 30, message = "Academic year must not exceed 30 characters")
    String academicYear,

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
    @Pattern(
        regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$",
        message = "Password must include uppercase, lowercase, number, and special character"
    )
    String password,

    @NotBlank(message = "Please confirm your password")
    String confirmPassword,

    Role role
) {}
