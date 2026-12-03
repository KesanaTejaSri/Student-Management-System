package com.studentmanagement.service;

import com.studentmanagement.dto.PagedResponse;
import com.studentmanagement.dto.StudentRequest;
import com.studentmanagement.dto.StudentResponse;
import com.studentmanagement.entity.*;
import com.studentmanagement.exception.BadRequestException;
import com.studentmanagement.exception.DuplicateResourceException;
import com.studentmanagement.exception.ResourceNotFoundException;
import com.studentmanagement.repository.*;
import com.studentmanagement.security.CustomUserDetails;
import com.studentmanagement.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Year;
import java.util.List;

@Service
public class StudentService {

    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final AttendanceRepository attendanceRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;

    public StudentService(
        StudentRepository studentRepository,
        UserRepository userRepository,
        AttendanceRepository attendanceRepository,
        EnrollmentRepository enrollmentRepository,
        CourseRepository courseRepository,
        PasswordEncoder passwordEncoder,
        AuditLogService auditLogService,
        NotificationService notificationService
    ) {
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.attendanceRepository = attendanceRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.courseRepository = courseRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        this.notificationService = notificationService;
    }

    @Transactional
    public StudentResponse createStudent(StudentRequest request) {
        String studentNumber = (request.studentNumber() != null && !request.studentNumber().isBlank())
            ? request.studentNumber().trim().toUpperCase()
            : generateUniqueStudentNumber();
        String email = request.email().trim().toLowerCase();

        if (studentRepository.existsByStudentNumberIgnoreCase(studentNumber)) {
            throw new DuplicateResourceException("Student number already exists: " + studentNumber);
        }
        if (studentRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("A student with this email already exists: " + email);
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("A user account with this email already exists: " + email);
        }

        String rawPassword = (request.password() != null && !request.password().isBlank())
            ? request.password()
            : "Student@123";

        String username = buildUniqueUsername(studentNumber.toLowerCase());
        User user = new User(username, email, passwordEncoder.encode(rawPassword), Role.STUDENT, true);
        user = userRepository.save(user);

        CustomUserDetails actor = SecurityUtils.getCurrentUserOrNull();

        Student student = new Student();
        applyRequest(student, request, studentNumber, email);
        student.setUser(user);
        if (actor != null) {
            student.setRegisteredByUserId(actor.getId());
        }
        student = studentRepository.save(student);

        if (request.courseId() != null) {
            Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new ResourceNotFoundException("Selected course not found with id: " + request.courseId()));
            Enrollment enrollment = new Enrollment();
            enrollment.setStudent(student);
            enrollment.setCourse(course);
            enrollment.setEnrollmentDate(LocalDate.now());
            enrollmentRepository.save(enrollment);
        }

        auditLogService.log(
            "STUDENT_CREATED",
            "STUDENT",
            String.valueOf(student.getId()),
            "Registered student " + student.getFullName() + " (" + studentNumber + ")"
        );
        notificationService.notifyRole(
            "ADMIN",
            "info",
            "Student Registered",
            student.getFullName() + " (" + studentNumber + ") was registered in " + student.getDepartment()
        );

        return toResponse(student);
    }

    @Transactional(readOnly = true)
    public PagedResponse<StudentResponse> getStudents(
        String search,
        String department,
        String academicYear,
        String semester,
        int page,
        int size,
        String sortBy,
        String sortDir
    ) {
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        String safeSort = switch (sortBy != null ? sortBy : "id") {
            case "fullName", "studentNumber", "department", "academicYear", "semester", "admissionDate", "email" -> sortBy;
            default -> "id";
        };
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 200), Sort.by(direction, safeSort));
        Page<Student> result = studentRepository.searchStudents(search, department, academicYear, semester, pageable);

        List<StudentResponse> content = result.getContent().stream().map(this::toResponse).toList();
        return new PagedResponse<>(
            content,
            result.getNumber(),
            result.getSize(),
            result.getTotalElements(),
            result.getTotalPages(),
            result.isLast()
        );
    }

    @Transactional(readOnly = true)
    public StudentResponse getStudentById(Long id) {
        Student student = findStudentOrThrow(id);
        enforceStudentReadAccess(student);
        return toResponse(student);
    }

    @Transactional(readOnly = true)
    public StudentResponse getCurrentStudentProfile() {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        Student student = studentRepository.findByUserId(current.getId())
            .orElseThrow(() -> new ResourceNotFoundException("Student profile not found for current user"));
        return toResponse(student);
    }

    @Transactional
    public StudentResponse updateStudent(Long id, StudentRequest request) {
        Student student = findStudentOrThrow(id);
        String studentNumber = (request.studentNumber() != null && !request.studentNumber().isBlank())
            ? request.studentNumber().trim().toUpperCase()
            : student.getStudentNumber();
        String email = request.email().trim().toLowerCase();

        if (studentRepository.existsByStudentNumberIgnoreCaseAndIdNot(studentNumber, id)) {
            throw new DuplicateResourceException("Student number already exists: " + studentNumber);
        }
        if (studentRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new DuplicateResourceException("Another student already uses email: " + email);
        }

        if (student.getUser() != null && !student.getEmail().equalsIgnoreCase(email)) {
            if (userRepository.existsByEmailIgnoreCase(email)) {
                throw new DuplicateResourceException("A user account already uses email: " + email);
            }
            student.getUser().setEmail(email);
            userRepository.save(student.getUser());
        }

        applyRequest(student, request, studentNumber, email);
        student = studentRepository.save(student);

        if (request.courseId() != null && !enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), request.courseId())) {
            Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.courseId()));
            Enrollment enrollment = new Enrollment();
            enrollment.setStudent(student);
            enrollment.setCourse(course);
            enrollment.setEnrollmentDate(LocalDate.now());
            enrollmentRepository.save(enrollment);
        }

        auditLogService.log("STUDENT_UPDATED", "STUDENT", String.valueOf(id), "Updated student " + student.getFullName() + " (" + studentNumber + ")");
        return toResponse(student);
    }

    @Transactional
    public StudentResponse updateStudentStatus(Long id, boolean enabled) {
        Student student = findStudentOrThrow(id);
        User user = student.getUser();
        if (user == null) {
            throw new BadRequestException("Student does not have a linked login account.");
        }
        user.setEnabled(enabled);
        userRepository.save(user);
        auditLogService.log("STUDENT_STATUS_CHANGED", "STUDENT", String.valueOf(id), (enabled ? "Activated" : "Deactivated") + " student account " + student.getStudentNumber());
        return toResponse(student);
    }

    @Transactional
    public void resetStudentPasswordByAdmin(Long id, String newPassword) {
        if (newPassword == null || newPassword.length() < 8) {
            throw new BadRequestException("New password must be at least 8 characters long.");
        }
        Student student = findStudentOrThrow(id);
        User user = student.getUser();
        if (user == null) {
            throw new BadRequestException("Student does not have a linked login account.");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        auditLogService.log("STUDENT_PASSWORD_RESET", "STUDENT", String.valueOf(id), "Admin reset password for " + student.getEmail());
    }

    @Transactional
    public void deleteStudent(Long id) {
        Student student = findStudentOrThrow(id);
        User linkedUser = student.getUser();
        String label = student.getFullName() + " (" + student.getStudentNumber() + ")";
        studentRepository.delete(student);
        if (linkedUser != null) {
            userRepository.delete(linkedUser);
        }
        auditLogService.log("STUDENT_DELETED", "STUDENT", String.valueOf(id), "Deleted student " + label);
    }

    public Student findStudentOrThrow(Long id) {
        return studentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
    }

    public void enforceStudentReadAccess(Student student) {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        if (current.getRole() == Role.STUDENT) {
            if (student.getUser() == null || !student.getUser().getId().equals(current.getId())) {
                throw new AccessDeniedException("Students can only view their own profile and academic records.");
            }
        }
    }

    private void applyRequest(Student student, StudentRequest request, String studentNumber, String email) {
        student.setStudentNumber(studentNumber);
        student.setFullName(request.fullName().trim());
        student.setEmail(email);
        student.setPhone(request.phone() != null ? request.phone().trim() : null);
        student.setDepartment(request.department().trim());
        student.setAcademicYear(request.academicYear().trim());
        student.setSemester(request.semester() != null && !request.semester().isBlank() ? request.semester().trim() : null);
        student.setGender(request.gender() != null && !request.gender().isBlank() ? request.gender().trim() : null);
        student.setDateOfBirth(request.dateOfBirth());
        student.setAddress(request.address() != null ? request.address().trim() : null);
        student.setAdmissionDate(request.admissionDate() != null ? request.admissionDate() : (student.getAdmissionDate() != null ? student.getAdmissionDate() : LocalDate.now()));
        student.setGuardianName(request.guardianName() != null && !request.guardianName().isBlank() ? request.guardianName().trim() : null);
        student.setGuardianPhone(request.guardianPhone() != null && !request.guardianPhone().isBlank() ? request.guardianPhone().trim() : null);
        if (request.photoUrl() != null) {
            student.setPhotoUrl(request.photoUrl().isBlank() ? null : request.photoUrl().trim());
        }
    }

    private String generateUniqueStudentNumber() {
        int year = Year.now().getValue();
        long seq = studentRepository.count() + 1;
        String candidate = String.format("STU-%d-%03d", year, seq);
        while (studentRepository.existsByStudentNumberIgnoreCase(candidate)) {
            seq++;
            candidate = String.format("STU-%d-%03d", year, seq);
        }
        return candidate;
    }

    private String buildUniqueUsername(String base) {
        String candidate = base.replaceAll("[^a-z0-9._-]", "");
        if (candidate.length() < 3) {
            candidate = "student_" + candidate;
        }
        if (!userRepository.existsByUsernameIgnoreCase(candidate)) {
            return candidate;
        }
        int suffix = 1;
        while (userRepository.existsByUsernameIgnoreCase(candidate + "_" + suffix)) {
            suffix++;
        }
        return candidate + "_" + suffix;
    }

    public StudentResponse toResponse(Student s) {
        List<Attendance> attendanceList = attendanceRepository.findByStudentIdWithDetails(s.getId());
        double pct = calculateAttendancePercentage(attendanceList);
        long enrolledCount = enrollmentRepository.countByStudentId(s.getId());
        boolean enabled = s.getUser() == null || s.getUser().isEnabled();
        return new StudentResponse(
            s.getId(),
            s.getUser() != null ? s.getUser().getId() : null,
            s.getStudentNumber(),
            s.getFullName(),
            s.getEmail(),
            s.getPhone(),
            s.getDepartment(),
            s.getAcademicYear(),
            s.getSemester(),
            s.getGender(),
            s.getDateOfBirth(),
            s.getAddress(),
            s.getAdmissionDate(),
            s.getGuardianName(),
            s.getGuardianPhone(),
            s.getPhotoUrl(),
            enabled,
            s.getRegisteredByUserId(),
            pct,
            enrolledCount
        );
    }

    public static double calculateAttendancePercentage(List<Attendance> records) {
        if (records == null || records.isEmpty()) {
            return 0.0;
        }
        long attended = records.stream()
            .filter(a -> a.getStatus() == AttendanceStatus.PRESENT || a.getStatus() == AttendanceStatus.LATE)
            .count();
        return Math.round((attended * 10000.0) / records.size()) / 100.0;
    }
}
