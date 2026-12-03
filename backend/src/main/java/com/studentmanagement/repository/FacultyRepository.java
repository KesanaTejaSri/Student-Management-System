package com.studentmanagement.repository;

import com.studentmanagement.entity.Faculty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FacultyRepository extends JpaRepository<Faculty, Long> {

    Optional<Faculty> findByUserId(Long userId);
    Optional<Faculty> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByFacultyNumberIgnoreCase(String facultyNumber);
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);
    boolean existsByFacultyNumberIgnoreCaseAndIdNot(String facultyNumber, Long id);

    @Query("""
        SELECT f FROM Faculty f
        WHERE (:search IS NULL OR :search = ''
            OR LOWER(f.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(f.facultyNumber) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(f.email) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:department IS NULL OR :department = '' OR LOWER(f.department) = LOWER(:department))
        ORDER BY f.fullName ASC
    """)
    List<Faculty> searchFaculty(@Param("search") String search, @Param("department") String department);
}
