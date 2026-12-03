package com.studentmanagement.service;

import com.studentmanagement.dto.EnrollmentRequest;
import com.studentmanagement.dto.EnrollmentResponse;
import com.studentmanagement.entity.Course;
import com.studentmanagement.entity.Enrollment;
import com.studentmanagement.entity.Faculty;
import com.studentmanagement.entity.Role;
import com.studentmanagement.entity.Student;
import com.studentmanagement.exception.DuplicateResourceException;
import com.studentmanagement.exception.ResourceNotFoundException;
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
import java.util.List;

@Service
public class EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final FacultyRepository facultyRepository;

    public EnrollmentService(
        EnrollmentRepository enrollmentRepository,
        StudentRepository studentRepository,
        CourseRepository courseRepository,
        FacultyRepository facultyRepository
    ) {
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.facultyRepository = facultyRepository;
    }

    @Transactional
    public EnrollmentResponse enrollStudent(EnrollmentRequest request) {
        Student student = studentRepository.findById(request.studentId())
            .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + request.studentId()));
        Course course = courseRepository.findByIdWithFaculty(request.courseId())
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.courseId()));

        enforceFacultyCourseOwnershipIfFaculty(course);

        if (enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
            throw new DuplicateResourceException("Student is already enrolled in " + course.getCourseCode());
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        enrollment.setEnrollmentDate(request.enrollmentDate() != null ? request.enrollmentDate() : LocalDate.now());
        enrollment = enrollmentRepository.save(enrollment);

        return toResponse(enrollment);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getAllEnrollments() {
        return enrollmentRepository.findAllWithDetails().stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getEnrollmentsByCourse(Long courseId) {
        Course course = courseRepository.findByIdWithFaculty(courseId)
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));
        enforceFacultyCourseOwnershipIfFaculty(course);
        return enrollmentRepository.findByCourseIdWithDetails(courseId).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getEnrollmentsByStudent(Long studentId) {
        Student student = studentRepository.findById(studentId)
            .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        if (current.getRole() == Role.STUDENT) {
            if (student.getUser() == null || !student.getUser().getId().equals(current.getId())) {
                throw new AccessDeniedException("Students can only view their own enrollments.");
            }
        }
        return enrollmentRepository.findByStudentIdWithDetails(studentId).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional
    public void removeEnrollment(Long id) {
        Enrollment enrollment = enrollmentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found with id: " + id));
        enrollmentRepository.delete(enrollment);
    }

    private void enforceFacultyCourseOwnershipIfFaculty(Course course) {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        if (current.getRole().isTeacher()) {
            Faculty faculty = facultyRepository.findByUserId(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
            if (course.getFaculty() == null || !course.getFaculty().getId().equals(faculty.getId())) {
                throw new AccessDeniedException("Teachers can only manage enrollments for their assigned courses.");
            }
        }
    }

    private EnrollmentResponse toResponse(Enrollment e) {
        Student s = e.getStudent();
        Course c = e.getCourse();
        return new EnrollmentResponse(
            e.getId(),
            s.getId(),
            s.getStudentNumber(),
            s.getFullName(),
            s.getEmail(),
            s.getDepartment(),
            c.getId(),
            c.getCourseCode(),
            c.getCourseName(),
            c.getCredits(),
            c.getFaculty() != null ? c.getFaculty().getFullName() : null,
            e.getEnrollmentDate()
        );
    }
}
