package com.studentmanagement.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record StudentRequest(
    @Size(max = 50, message = "Student number must not exceed 50 characters")
    String studentNumber,

    @NotBlank(message = "Full name is required")
    @Size(max = 150, message = "Full name must not exceed 150 characters")
    String fullName,

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    String email,

    @Size(max = 30, message = "Phone number must not exceed 30 characters")
    String phone,

    @NotBlank(message = "Department is required")
    @Size(max = 100, message = "Department must not exceed 100 characters")
    String department,

    @NotBlank(message = "Academic year is required")
    @Size(max = 30, message = "Academic year must not exceed 30 characters")
    String academicYear,

    @Size(max = 30, message = "Semester must not exceed 30 characters")
    String semester,

    @Size(max = 20, message = "Gender must not exceed 20 characters")
    String gender,

    LocalDate dateOfBirth,

    @Size(max = 500, message = "Address must not exceed 500 characters")
    String address,

    LocalDate admissionDate,

    @Size(max = 150, message = "Guardian name must not exceed 150 characters")
    String guardianName,

    @Size(max = 30, message = "Guardian phone must not exceed 30 characters")
    String guardianPhone,

    String photoUrl,

    Long courseId,

    String password
) {}
