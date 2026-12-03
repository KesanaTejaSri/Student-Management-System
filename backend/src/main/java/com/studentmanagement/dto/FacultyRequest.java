package com.studentmanagement.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FacultyRequest(
    @NotBlank(message = "Teacher / Faculty number is required")
    @Size(max = 50, message = "Faculty number must not exceed 50 characters")
    String facultyNumber,

    @NotBlank(message = "Full name is required")
    @Size(max = 150, message = "Full name must not exceed 150 characters")
    String fullName,

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    String email,

    @NotBlank(message = "Department is required")
    @Size(max = 100, message = "Department must not exceed 100 characters")
    String department,

    @Size(max = 30, message = "Phone must not exceed 30 characters")
    String phone,

    @Size(max = 100, message = "Designation must not exceed 100 characters")
    String designation,

    String password
) {}
