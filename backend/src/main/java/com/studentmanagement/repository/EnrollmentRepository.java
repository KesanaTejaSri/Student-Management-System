package com.studentmanagement.repository;

import com.studentmanagement.entity.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    boolean existsByStudentIdAndCourseId(Long studentId, Long courseId);
    Optional<Enrollment> findByStudentIdAndCourseId(Long studentId, Long courseId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.faculty WHERE e.course.id = :courseId ORDER BY e.student.studentNumber ASC")
    List<Enrollment> findByCourseIdWithDetails(@Param("courseId") Long courseId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.faculty WHERE e.student.id = :studentId ORDER BY c.courseCode ASC")
    List<Enrollment> findByStudentIdWithDetails(@Param("studentId") Long studentId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.student JOIN FETCH e.course c LEFT JOIN FETCH c.faculty ORDER BY e.enrollmentDate DESC, e.id DESC")
    List<Enrollment> findAllWithDetails();

    long countByCourseId(Long courseId);
    long countByStudentId(Long studentId);
}
