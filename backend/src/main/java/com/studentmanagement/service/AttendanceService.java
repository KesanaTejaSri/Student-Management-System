package com.studentmanagement.service;

import com.studentmanagement.dto.AttendanceRequest;
import com.studentmanagement.dto.AttendanceResponse;
import com.studentmanagement.dto.BulkAttendanceRequest;
import com.studentmanagement.dto.StudentAttendanceSummaryResponse;
import com.studentmanagement.entity.Attendance;
import com.studentmanagement.entity.AttendanceStatus;
import com.studentmanagement.entity.Course;
import com.studentmanagement.entity.Faculty;
import com.studentmanagement.entity.Role;
import com.studentmanagement.entity.Student;
import com.studentmanagement.exception.BadRequestException;
import com.studentmanagement.exception.DuplicateResourceException;
import com.studentmanagement.exception.ResourceNotFoundException;
import com.studentmanagement.repository.AttendanceRepository;
import com.studentmanagement.repository.CourseRepository;
import com.studentmanagement.repository.EnrollmentRepository;
import com.studentmanagement.repository.FacultyRepository;
import com.studentmanagement.repository.StudentRepository;
import com.studentmanagement.security.CustomUserDetails;
import com.studentmanagement.security.SecurityUtils;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final FacultyRepository facultyRepository;

    public AttendanceService(
        AttendanceRepository attendanceRepository,
        StudentRepository studentRepository,
        CourseRepository courseRepository,
        EnrollmentRepository enrollmentRepository,
        FacultyRepository facultyRepository
    ) {
        this.attendanceRepository = attendanceRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.facultyRepository = facultyRepository;
    }

    @Transactional
    public AttendanceResponse recordAttendance(AttendanceRequest request) {
        Student student = studentRepository.findById(request.studentId())
            .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + request.studentId()));
        Course course = courseRepository.findByIdWithFaculty(request.courseId())
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.courseId()));

        enforceFacultyOwnership(course);

        if (!enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
            throw new BadRequestException("Student " + student.getStudentNumber() + " is not enrolled in course " + course.getCourseCode());
        }

        if (attendanceRepository.existsByStudentIdAndCourseIdAndAttendanceDate(
            student.getId(), course.getId(), request.attendanceDate()
        )) {
            throw new DuplicateResourceException(
                "Attendance already recorded for student " + student.getStudentNumber()
                    + " in " + course.getCourseCode() + " on " + request.attendanceDate()
            );
        }

        Attendance attendance = new Attendance();
        attendance.setStudent(student);
        attendance.setCourse(course);
        attendance.setAttendanceDate(request.attendanceDate());
        attendance.setStatus(request.status());
        attendance = attendanceRepository.save(attendance);

        return toResponse(attendance);
    }

    @Transactional
    public List<AttendanceResponse> recordBulkAttendance(BulkAttendanceRequest request) {
        Course course = courseRepository.findByIdWithFaculty(request.courseId())
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.courseId()));
        enforceFacultyOwnership(course);

        List<Attendance> toSave = new ArrayList<>();
        for (BulkAttendanceRequest.Entry entry : request.entries()) {
            Student student = studentRepository.findById(entry.studentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + entry.studentId()));

            if (!enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
                throw new BadRequestException("Student " + student.getStudentNumber() + " is not enrolled in course " + course.getCourseCode());
            }

            Attendance attendance = attendanceRepository
                .findByStudentIdAndCourseIdAndAttendanceDate(student.getId(), course.getId(), request.attendanceDate())
                .orElseGet(() -> {
                    Attendance a = new Attendance();
                    a.setStudent(student);
                    a.setCourse(course);
                    a.setAttendanceDate(request.attendanceDate());
                    return a;
                });
            attendance.setStatus(entry.status());
            toSave.add(attendance);
        }

        return attendanceRepository.saveAll(toSave).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional
    public AttendanceResponse updateAttendance(Long id, AttendanceStatus status) {
        Attendance attendance = attendanceRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Attendance record not found with id: " + id));
        Course course = courseRepository.findByIdWithFaculty(attendance.getCourse().getId())
            .orElseThrow(() -> new ResourceNotFoundException("Course not found"));
        enforceFacultyOwnership(course);

        attendance.setStatus(status);
        attendance = attendanceRepository.save(attendance);
        return toResponse(attendance);
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> getAttendance(Long courseId, Long studentId, LocalDate date) {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        List<Attendance> list = attendanceRepository.findFiltered(courseId, studentId, date);

        if (current.getRole().isTeacher()) {
            Faculty faculty = facultyRepository.findByUserId(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
            list = list.stream()
                .filter(a -> a.getCourse().getFaculty() != null && a.getCourse().getFaculty().getId().equals(faculty.getId()))
                .toList();
        }

        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public StudentAttendanceSummaryResponse getAttendanceByStudent(Long studentId) {
        Student student = studentRepository.findById(studentId)
            .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        CustomUserDetails current = SecurityUtils.getCurrentUser();
        if (current.getRole() == Role.STUDENT) {
            if (student.getUser() == null || !student.getUser().getId().equals(current.getId())) {
                throw new AccessDeniedException("Students can only view their own attendance records.");
            }
        }

        List<Attendance> records = attendanceRepository.findByStudentIdWithDetails(studentId);
        long present = records.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        long late = records.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
        long absent = records.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
        double percentage = StudentService.calculateAttendancePercentage(records);

        Map<Long, List<Attendance>> byCourse = new LinkedHashMap<>();
        for (Attendance a : records) {
            byCourse.computeIfAbsent(a.getCourse().getId(), k -> new ArrayList<>()).add(a);
        }

        List<StudentAttendanceSummaryResponse.CourseAttendanceBreakdown> breakdown = byCourse.values().stream()
            .map(list -> {
                Course c = list.get(0).getCourse();
                long cPresent = list.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
                long cLate = list.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
                long cAbsent = list.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
                double cPct = StudentService.calculateAttendancePercentage(list);
                return new StudentAttendanceSummaryResponse.CourseAttendanceBreakdown(
                    c.getId(), c.getCourseCode(), c.getCourseName(), list.size(), cPresent, cLate, cAbsent, cPct
                );
            })
            .toList();

        return new StudentAttendanceSummaryResponse(
            student.getId(),
            student.getStudentNumber(),
            student.getFullName(),
            records.size(),
            present,
            late,
            absent,
            percentage,
            breakdown,
            records.stream().map(this::toResponse).toList()
        );
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> getAttendanceByCourse(Long courseId, LocalDate date) {
        Course course = courseRepository.findByIdWithFaculty(courseId)
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));
        enforceFacultyOwnership(course);

        return attendanceRepository.findByCourseIdWithDetails(courseId, date).stream()
            .map(this::toResponse)
            .toList();
    }

    private void enforceFacultyOwnership(Course course) {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        if (current.getRole().isTeacher()) {
            Faculty faculty = facultyRepository.findByUserId(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
            if (course.getFaculty() == null || !course.getFaculty().getId().equals(faculty.getId())) {
                throw new AccessDeniedException("Teachers can only access attendance for their assigned courses.");
            }
        }
    }

    private AttendanceResponse toResponse(Attendance a) {
        return new AttendanceResponse(
            a.getId(),
            a.getStudent().getId(),
            a.getStudent().getStudentNumber(),
            a.getStudent().getFullName(),
            a.getCourse().getId(),
            a.getCourse().getCourseCode(),
            a.getCourse().getCourseName(),
            a.getAttendanceDate(),
            a.getStatus()
        );
    }
}
