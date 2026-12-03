package com.studentmanagement.entity;

public enum Role {
    ADMIN,
    TEACHER,
    FACULTY,
    STUDENT;

    public boolean isTeacher() {
        return this == TEACHER || this == FACULTY;
    }
}
