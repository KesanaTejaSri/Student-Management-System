package com.studentmanagement.repository;

import com.studentmanagement.entity.Marks;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MarksRepository extends JpaRepository<Marks, Long> {

    boolean existsByStudentIdAndCourseIdAndExamTypeIgnoreCase(Long studentId, Long courseId, String examType);
    boolean existsByStudentIdAndCourseIdAndExamTypeIgnoreCaseAndIdNot(Long studentId, Long courseId, String examType, Long id);
    Optional<Marks> findByStudentIdAndCourseIdAndExamTypeIgnoreCase(Long studentId, Long courseId, String examType);

    @Query("""
        SELECT m FROM Marks m
        JOIN FETCH m.student s
        JOIN FETCH m.course c
        LEFT JOIN FETCH c.faculty
        WHERE (:courseId IS NULL OR c.id = :courseId)
          AND (:studentId IS NULL OR s.id = :studentId)
          AND (:examType IS NULL OR :examType = '' OR LOWER(m.examType) = LOWER(:examType))
        ORDER BY m.examDate DESC, c.courseCode ASC, s.studentNumber ASC
    """)
    List<Marks> findFiltered(
        @Param("courseId") Long courseId,
        @Param("studentId") Long studentId,
        @Param("examType") String examType
    );

    @Query("SELECT m FROM Marks m JOIN FETCH m.student JOIN FETCH m.course WHERE m.student.id = :studentId ORDER BY m.examDate DESC, m.course.courseCode ASC")
    List<Marks> findByStudentIdWithDetails(@Param("studentId") Long studentId);
}
