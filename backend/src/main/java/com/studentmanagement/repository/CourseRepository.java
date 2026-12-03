package com.studentmanagement.repository;

import com.studentmanagement.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long> {

    boolean existsByCourseCodeIgnoreCase(String courseCode);
    boolean existsByCourseCodeIgnoreCaseAndIdNot(String courseCode, Long id);

    @Query("SELECT c FROM Course c LEFT JOIN FETCH c.faculty WHERE c.id = :id")
    Optional<Course> findByIdWithFaculty(@Param("id") Long id);

    @Query("""
        SELECT c FROM Course c LEFT JOIN FETCH c.faculty f
        WHERE (:search IS NULL OR :search = ''
            OR LOWER(c.courseCode) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(c.courseName) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:department IS NULL OR :department = '' OR LOWER(c.department) = LOWER(:department))
          AND (:facultyId IS NULL OR f.id = :facultyId)
        ORDER BY c.courseCode ASC
    """)
    List<Course> searchCourses(
        @Param("search") String search,
        @Param("department") String department,
        @Param("facultyId") Long facultyId
    );

    @Query("SELECT c FROM Course c LEFT JOIN FETCH c.faculty WHERE c.faculty.id = :facultyId ORDER BY c.courseCode ASC")
    List<Course> findByFacultyId(@Param("facultyId") Long facultyId);
}
