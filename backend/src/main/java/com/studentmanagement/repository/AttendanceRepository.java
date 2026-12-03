package com.studentmanagement.repository;

import com.studentmanagement.entity.Attendance;
import com.studentmanagement.entity.AttendanceStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    boolean existsByStudentIdAndCourseIdAndAttendanceDate(Long studentId, Long courseId, LocalDate attendanceDate);
    Optional<Attendance> findByStudentIdAndCourseIdAndAttendanceDate(Long studentId, Long courseId, LocalDate attendanceDate);

    @Query("""
        SELECT a FROM Attendance a
        JOIN FETCH a.student s
        JOIN FETCH a.course c
        LEFT JOIN FETCH c.faculty
        WHERE (:courseId IS NULL OR c.id = :courseId)
          AND (:studentId IS NULL OR s.id = :studentId)
          AND (:date IS NULL OR a.attendanceDate = :date)
        ORDER BY a.attendanceDate DESC, c.courseCode ASC, s.studentNumber ASC
    """)
    List<Attendance> findFiltered(
        @Param("courseId") Long courseId,
        @Param("studentId") Long studentId,
        @Param("date") LocalDate date
    );

    @Query("SELECT a FROM Attendance a JOIN FETCH a.student JOIN FETCH a.course WHERE a.student.id = :studentId ORDER BY a.attendanceDate DESC")
    List<Attendance> findByStudentIdWithDetails(@Param("studentId") Long studentId);

    @Query("SELECT a FROM Attendance a JOIN FETCH a.student JOIN FETCH a.course WHERE a.course.id = :courseId AND (:date IS NULL OR a.attendanceDate = :date) ORDER BY a.attendanceDate DESC, a.student.studentNumber ASC")
    List<Attendance> findByCourseIdWithDetails(@Param("courseId") Long courseId, @Param("date") LocalDate date);

    long countByAttendanceDate(LocalDate date);
    long countByAttendanceDateAndStatus(LocalDate date, AttendanceStatus status);

    @Query("""
        SELECT a.attendanceDate,
               SUM(CASE WHEN a.status = 'PRESENT' THEN 1 ELSE 0 END),
               SUM(CASE WHEN a.status = 'ABSENT' THEN 1 ELSE 0 END),
               SUM(CASE WHEN a.status = 'LATE' THEN 1 ELSE 0 END)
        FROM Attendance a
        WHERE a.attendanceDate >= :fromDate
        GROUP BY a.attendanceDate
        ORDER BY a.attendanceDate ASC
    """)
    List<Object[]> getDailyAttendanceSummary(@Param("fromDate") LocalDate fromDate);

    @Query("""
        SELECT a.attendanceDate,
               SUM(CASE WHEN a.status = 'PRESENT' THEN 1 ELSE 0 END),
               SUM(CASE WHEN a.status = 'ABSENT' THEN 1 ELSE 0 END),
               SUM(CASE WHEN a.status = 'LATE' THEN 1 ELSE 0 END)
        FROM Attendance a
        WHERE a.attendanceDate >= :fromDate
          AND a.course.faculty.id = :facultyId
        GROUP BY a.attendanceDate
        ORDER BY a.attendanceDate ASC
    """)
    List<Object[]> getDailyAttendanceSummaryForFaculty(@Param("fromDate") LocalDate fromDate, @Param("facultyId") Long facultyId);
}
