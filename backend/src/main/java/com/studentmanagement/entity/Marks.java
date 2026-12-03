package com.studentmanagement.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(
    name = "marks",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_marks_student_course_exam", columnNames = {"student_id", "course_id", "exam_type"})
    },
    indexes = {
        @Index(name = "idx_marks_student_id", columnList = "student_id"),
        @Index(name = "idx_marks_course_id", columnList = "course_id"),
        @Index(name = "idx_marks_exam_type", columnList = "exam_type")
    }
)
public class Marks {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false, foreignKey = @ForeignKey(name = "fk_marks_student"))
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false, foreignKey = @ForeignKey(name = "fk_marks_course"))
    private Course course;

    @Column(name = "exam_type", nullable = false, length = 50)
    private String examType;

    @Column(name = "marks_obtained", nullable = false, precision = 6, scale = 2)
    private BigDecimal marksObtained;

    @Column(name = "maximum_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal maximumMarks;

    @Column(name = "exam_date", nullable = false)
    private LocalDate examDate;

    public Marks() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Student getStudent() { return student; }
    public void setStudent(Student student) { this.student = student; }

    public Course getCourse() { return course; }
    public void setCourse(Course course) { this.course = course; }

    public String getExamType() { return examType; }
    public void setExamType(String examType) { this.examType = examType; }

    public BigDecimal getMarksObtained() { return marksObtained; }
    public void setMarksObtained(BigDecimal marksObtained) { this.marksObtained = marksObtained; }

    public BigDecimal getMaximumMarks() { return maximumMarks; }
    public void setMaximumMarks(BigDecimal maximumMarks) { this.maximumMarks = maximumMarks; }

    public LocalDate getExamDate() { return examDate; }
    public void setExamDate(LocalDate examDate) { this.examDate = examDate; }
}
