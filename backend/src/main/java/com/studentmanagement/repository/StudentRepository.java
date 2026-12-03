package com.studentmanagement.repository;

import com.studentmanagement.entity.Student;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {

    Optional<Student> findByUserId(Long userId);
    Optional<Student> findByEmailIgnoreCase(String email);
    Optional<Student> findByStudentNumberIgnoreCase(String studentNumber);

    boolean existsByEmailIgnoreCase(String email);
    boolean existsByStudentNumberIgnoreCase(String studentNumber);
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);
    boolean existsByStudentNumberIgnoreCaseAndIdNot(String studentNumber, Long id);

    @Query("""
        SELECT s FROM Student s
        WHERE (:search IS NULL OR :search = ''
            OR LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(s.studentNumber) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(s.email) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(s.department) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:department IS NULL OR :department = '' OR LOWER(s.department) = LOWER(:department))
          AND (:academicYear IS NULL OR :academicYear = '' OR LOWER(s.academicYear) = LOWER(:academicYear))
          AND (:semester IS NULL OR :semester = '' OR LOWER(s.semester) = LOWER(:semester))
    """)
    Page<Student> searchStudents(
        @Param("search") String search,
        @Param("department") String department,
        @Param("academicYear") String academicYear,
        @Param("semester") String semester,
        Pageable pageable
    );

    List<Student> findTop5ByOrderByAdmissionDateDescIdDesc();

    @Query("SELECT s.department, COUNT(s) FROM Student s GROUP BY s.department ORDER BY COUNT(s) DESC")
    List<Object[]> countStudentsByDepartment();

    @Query("SELECT DISTINCT s.department FROM Student s ORDER BY s.department")
    List<String> findDistinctDepartments();

    @Query("SELECT DISTINCT s.academicYear FROM Student s ORDER BY s.academicYear")
    List<String> findDistinctAcademicYears();

    @Query("SELECT COUNT(s) FROM Student s LEFT JOIN s.user u WHERE u IS NULL OR u.enabled = true")
    long countActiveStudents();

    @Query("SELECT COUNT(DISTINCT s.department) FROM Student s")
    long countDistinctDepartments();

    @Query("SELECT s.admissionDate, COUNT(s) FROM Student s GROUP BY s.admissionDate ORDER BY s.admissionDate ASC")
    List<Object[]> countAdmissionsByDate();
}
