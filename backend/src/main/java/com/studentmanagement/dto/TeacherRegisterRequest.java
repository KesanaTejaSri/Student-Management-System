package com.studentmanagement.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record TeacherRegisterRequest(
    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 150, message = "Full name must be between 2 and 150 characters")
    String fullName,

    @NotBlank(message = "Employee / Faculty ID is required")
    @Size(min = 3, max = 50, message = "Teacher ID must be between 3 and 50 characters")
    String facultyNumber,

    @NotBlank(message = "Email address is required")
    @Email(message = "Please enter a valid email address")
    String email,

    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^[+]?[0-9\\s-]{7,20}$", message = "Please enter a valid phone number")
    String phone,

    @NotBlank(message = "Department is required")
    String department,

    String designation,

    @NotBlank(message = "Password is required")
    @Pattern(
        regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$",
        message = "Password must be 8+ characters with uppercase, lowercase, number, and symbol"
    )
    String password,

    @NotBlank(message = "Please confirm your password")
    String confirmPassword
) {}
