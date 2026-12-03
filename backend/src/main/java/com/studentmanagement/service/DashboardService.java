package com.studentmanagement.service;

import com.studentmanagement.dto.AttendanceTrendPoint;
import com.studentmanagement.dto.DashboardStatsResponse;
import com.studentmanagement.dto.NotificationItem;
import com.studentmanagement.dto.StudentResponse;
import com.studentmanagement.entity.*;
import com.studentmanagement.exception.ResourceNotFoundException;
import com.studentmanagement.repository.*;
import com.studentmanagement.security.CustomUserDetails;
import com.studentmanagement.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@Service
public class DashboardService {

    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AttendanceRepository attendanceRepository;
    private final MarksRepository marksRepository;
    private final DepartmentRepository departmentRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;
    private final StudentService studentService;

    public DashboardService(
        StudentRepository studentRepository,
        FacultyRepository facultyRepository,
        CourseRepository courseRepository,
        EnrollmentRepository enrollmentRepository,
        AttendanceRepository attendanceRepository,
        MarksRepository marksRepository,
        DepartmentRepository departmentRepository,
        NotificationRepository notificationRepository,
        AuditLogRepository auditLogRepository,
        StudentService studentService
    ) {
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attendanceRepository = attendanceRepository;
        this.marksRepository = marksRepository;
        this.departmentRepository = departmentRepository;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
        this.studentService = studentService;
    }

    @Transactional(readOnly = true)
    public DashboardStatsResponse getStatistics() {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        long totalStudents = studentRepository.count();
        long activeStudents = studentRepository.countActiveStudents();
        long totalFaculty = facultyRepository.count();
        long totalCourses = courseRepository.count();
        long deptCountFromTable = departmentRepository.count();
        long totalDepartments = deptCountFromTable > 0 ? deptCountFromTable : studentRepository.countDistinctDepartments();
        long totalEnrollments = enrollmentRepository.count();

        long assignedCoursesCount = totalCourses;
        if (current.getRole().isTeacher()) {
            assignedCoursesCount = facultyRepository.findByUserId(current.getId())
                .map(f -> (long) courseRepository.findByFacultyId(f.getId()).size())
                .orElse(0L);
        }

        LocalDate today = LocalDate.now();
        long present = attendanceRepository.countByAttendanceDateAndStatus(today, AttendanceStatus.PRESENT);
        long absent = attendanceRepository.countByAttendanceDateAndStatus(today, AttendanceStatus.ABSENT);
        long late = attendanceRepository.countByAttendanceDateAndStatus(today, AttendanceStatus.LATE);
        long totalMarked = present + absent + late;

        double rate = totalMarked == 0
            ? 0.0
            : Math.round(((present + late) * 10000.0) / totalMarked) / 100.0;

        List<DashboardStatsResponse.DepartmentCount> deptStats = studentRepository.countStudentsByDepartment().stream()
            .map(row -> new DashboardStatsResponse.DepartmentCount(
                (String) row[0],
                ((Number) row[1]).longValue()
            ))
            .toList();

        List<DashboardStatsResponse.RegistrationTrendPoint> registrationTrends = studentRepository.countAdmissionsByDate().stream()
            .map(row -> new DashboardStatsResponse.RegistrationTrendPoint(
                (LocalDate) row[0],
                ((Number) row[1]).longValue()
            ))
            .toList();

        List<DashboardStatsResponse.CoursePerformancePoint> coursePerformance = buildCoursePerformance();
        List<DashboardStatsResponse.ActivityItem> activities = buildRecentActivities(current);

        return new DashboardStatsResponse(
            totalStudents,
            activeStudents,
            totalFaculty,
            totalCourses,
            assignedCoursesCount,
            totalDepartments,
            totalEnrollments,
            present,
            absent,
            late,
            totalMarked,
            rate,
            deptStats,
            registrationTrends,
            coursePerformance,
            activities
        );
    }

    @Transactional(readOnly = true)
    public List<AttendanceTrendPoint> getAttendanceTrend(int days) {
        LocalDate fromDate = LocalDate.now().minusDays(Math.max(days, 1));
        CustomUserDetails current = SecurityUtils.getCurrentUser();

        List<Object[]> rows;
        if (current.getRole().isTeacher()) {
            Faculty faculty = facultyRepository.findByUserId(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
            rows = attendanceRepository.getDailyAttendanceSummaryForFaculty(fromDate, faculty.getId());
        } else {
            rows = attendanceRepository.getDailyAttendanceSummary(fromDate);
        }

        return rows.stream()
            .map(row -> {
                LocalDate date = (LocalDate) row[0];
                long p = ((Number) row[1]).longValue();
                long a = ((Number) row[2]).longValue();
                long l = ((Number) row[3]).longValue();
                long total = p + a + l;
                double rate = total == 0 ? 0.0 : Math.round(((p + l) * 10000.0) / total) / 100.0;
                return new AttendanceTrendPoint(date, p, a, l, rate);
            })
            .toList();
    }

    @Transactional(readOnly = true)
    public List<StudentResponse> getRecentStudents() {
        return studentRepository.findTop5ByOrderByAdmissionDateDescIdDesc().stream()
            .map(studentService::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<NotificationItem> getNotifications() {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        String normalizedRole = AuthService.normalizeRole(current.getRole()).name();
        List<NotificationItem> notifications = new ArrayList<>();

        notificationRepository.findForUser(current.getId(), normalizedRole).stream()
            .limit(6)
            .forEach(n -> notifications.add(new NotificationItem(
                "db-" + n.getId(),
                n.getId(),
                n.getSeverity(),
                n.getTitle(),
                n.getMessage(),
                n.getCreatedAt().atZone(ZoneId.systemDefault()).toLocalDate(),
                n.isRead()
            )));

        if (current.getRole() == Role.STUDENT) {
            studentRepository.findByUserId(current.getId()).ifPresent(student -> {
                List<Attendance> att = attendanceRepository.findByStudentIdWithDetails(student.getId());
                double pct = StudentService.calculateAttendancePercentage(att);
                if (!att.isEmpty() && pct < 75.0) {
                    notifications.add(new NotificationItem(
                        "att-low-" + student.getId(),
                        null,
                        "warning",
                        "Low Attendance Alert",
                        "Your current overall attendance is " + pct + "% (below 75% threshold).",
                        LocalDate.now(),
                        false
                    ));
                }
                marksRepository.findByStudentIdWithDetails(student.getId()).stream()
                    .limit(3)
                    .forEach(m -> notifications.add(new NotificationItem(
                        "mark-" + m.getId(),
                        null,
                        "info",
                        "Exam Result Published",
                        m.getCourse().getCourseCode() + " (" + m.getExamType() + "): " + m.getMarksObtained() + "/" + m.getMaximumMarks(),
                        m.getExamDate(),
                        false
                    )));
            });
        } else {
            studentRepository.findTop5ByOrderByAdmissionDateDescIdDesc().stream()
                .limit(3)
                .forEach(s -> notifications.add(new NotificationItem(
                    "stu-" + s.getId(),
                    null,
                    "info",
                    "Recent Student Registration",
                    s.getFullName() + " (" + s.getStudentNumber() + ") joined " + s.getDepartment(),
                    s.getAdmissionDate(),
                    false
                )));
        }

        return notifications.stream()
            .sorted(Comparator.comparing(NotificationItem::date).reversed())
            .limit(8)
            .toList();
    }

    private List<DashboardStatsResponse.CoursePerformancePoint> buildCoursePerformance() {
        List<Marks> allMarks = marksRepository.findFiltered(null, null, null);
        Map<String, List<Marks>> byCourse = new LinkedHashMap<>();
        for (Marks m : allMarks) {
            byCourse.computeIfAbsent(m.getCourse().getCourseCode(), k -> new ArrayList<>()).add(m);
        }
        return byCourse.values().stream()
            .map(list -> {
                Course c = list.get(0).getCourse();
                double avg = list.stream()
                    .mapToDouble(m -> MarksService.calculatePercentage(m.getMarksObtained(), m.getMaximumMarks()))
                    .average()
                    .orElse(0.0);
                return new DashboardStatsResponse.CoursePerformancePoint(
                    c.getCourseCode(),
                    c.getCourseName(),
                    Math.round(avg * 100.0) / 100.0
                );
            })
            .toList();
    }

    private List<DashboardStatsResponse.ActivityItem> buildRecentActivities(CustomUserDetails current) {
        List<DashboardStatsResponse.ActivityItem> list = new ArrayList<>();

        if (current.getRole() == Role.ADMIN) {
            auditLogRepository.findTop10ByOrderByCreatedAtDescIdDesc().stream()
                .limit(4)
                .forEach(log -> list.add(new DashboardStatsResponse.ActivityItem(
                    "aud-" + log.getId(),
                    "SYSTEM",
                    log.getAction().replace('_', ' '),
                    log.getDetails() != null ? log.getDetails() : log.getActorEmail(),
                    log.getCreatedAt().atZone(ZoneId.systemDefault()).toLocalDate()
                )));
        }

        enrollmentRepository.findAllWithDetails().stream()
            .limit(3)
            .forEach(e -> list.add(new DashboardStatsResponse.ActivityItem(
                "enr-" + e.getId(),
                "ENROLLMENT",
                "Course Enrollment",
                e.getStudent().getFullName() + " enrolled in " + e.getCourse().getCourseCode() + " — " + e.getCourse().getCourseName(),
                e.getEnrollmentDate()
            )));

        marksRepository.findFiltered(null, null, null).stream()
            .limit(3)
            .forEach(m -> list.add(new DashboardStatsResponse.ActivityItem(
                "mrk-" + m.getId(),
                "MARKS",
                "Assessment Graded",
                m.getStudent().getFullName() + " · " + m.getCourse().getCourseCode() + " (" + m.getExamType() + "): " + m.getMarksObtained() + "/" + m.getMaximumMarks(),
                m.getExamDate()
            )));

        studentRepository.findTop5ByOrderByAdmissionDateDescIdDesc().stream()
            .limit(3)
            .forEach(s -> list.add(new DashboardStatsResponse.ActivityItem(
                "adm-" + s.getId(),
                "ADMISSION",
                "Student Registration",
                s.getFullName() + " (" + s.getStudentNumber() + ") · " + s.getDepartment(),
                s.getAdmissionDate()
            )));

        return list.stream()
            .sorted(Comparator.comparing(DashboardStatsResponse.ActivityItem::date).reversed())
            .limit(8)
            .toList();
    }
}
