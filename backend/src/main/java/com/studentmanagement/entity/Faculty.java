package com.studentmanagement.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "faculty",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_faculty_user_id", columnNames = "user_id"),
        @UniqueConstraint(name = "uk_faculty_faculty_number", columnNames = "faculty_number"),
        @UniqueConstraint(name = "uk_faculty_email", columnNames = "email")
    },
    indexes = {
        @Index(name = "idx_faculty_department", columnList = "department")
    }
)
public class Faculty {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", foreignKey = @ForeignKey(name = "fk_faculty_user"))
    private User user;

    @Column(name = "faculty_number", nullable = false, length = 50)
    private String facultyNumber;

    @Column(name = "full_name", nullable = false, length = 150)
    private String fullName;

    @Column(nullable = false, length = 150)
    private String email;

    @Column(nullable = false, length = 100)
    private String department;

    @Column(length = 30)
    private String phone;

    @Column(length = 100)
    private String designation;

    public Faculty() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getFacultyNumber() { return facultyNumber; }
    public void setFacultyNumber(String facultyNumber) { this.facultyNumber = facultyNumber; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getDesignation() { return designation; }
    public void setDesignation(String designation) { this.designation = designation; }
}
