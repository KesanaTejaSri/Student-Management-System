package com.studentmanagement.service;

import com.studentmanagement.dto.CourseRequest;
import com.studentmanagement.dto.CourseResponse;
import com.studentmanagement.entity.Course;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final FacultyRepository facultyRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;

    public CourseService(
        CourseRepository courseRepository,
        FacultyRepository facultyRepository,
        EnrollmentRepository enrollmentRepository,
        StudentRepository studentRepository
    ) {
        this.courseRepository = courseRepository;
        this.facultyRepository = facultyRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
    }

    @Transactional
    public CourseResponse createCourse(CourseRequest request) {
        String code = request.courseCode().trim().toUpperCase();
        if (courseRepository.existsByCourseCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Course code already exists: " + code);
        }

        Course course = new Course();
        applyRequest(course, request, code);
        course = courseRepository.save(course);
        return toResponse(course);
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> getCourses(String search, String department, Long facultyId) {
        CustomUserDetails current = SecurityUtils.getCurrentUser();

        if (current.getRole().isTeacher()) {
            Faculty faculty = facultyRepository.findByUserId(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
            return courseRepository.searchCourses(search, department, faculty.getId()).stream()
                .map(this::toResponse)
                .toList();
        }

        if (current.getRole() == Role.STUDENT) {
            Student student = studentRepository.findByUserId(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
            return enrollmentRepository.findByStudentIdWithDetails(student.getId()).stream()
                .map(e -> toResponse(e.getCourse()))
                .toList();
        }

        return courseRepository.searchCourses(search, department, facultyId).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public CourseResponse getCourseById(Long id) {
        Course course = courseRepository.findByIdWithFaculty(id)
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
        return toResponse(course);
    }

    @Transactional
    public CourseResponse updateCourse(Long id, CourseRequest request) {
        Course course = courseRepository.findByIdWithFaculty(id)
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
        String code = request.courseCode().trim().toUpperCase();
        if (courseRepository.existsByCourseCodeIgnoreCaseAndIdNot(code, id)) {
            throw new DuplicateResourceException("Course code already exists: " + code);
        }

        applyRequest(course, request, code);
        course = courseRepository.save(course);
        return toResponse(course);
    }

    @Transactional
    public CourseResponse assignFaculty(Long courseId, Long facultyId) {
        Course course = courseRepository.findByIdWithFaculty(courseId)
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));
        if (facultyId == null) {
            course.setFaculty(null);
        } else {
            Faculty faculty = facultyRepository.findById(facultyId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found with id: " + facultyId));
            course.setFaculty(faculty);
        }
        course = courseRepository.save(course);
        return toResponse(course);
    }

    @Transactional
    public void deleteCourse(Long id) {
        Course course = courseRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
        courseRepository.delete(course);
    }

    private void applyRequest(Course course, CourseRequest request, String code) {
        course.setCourseCode(code);
        course.setCourseName(request.courseName().trim());
        course.setCredits(request.credits());
        course.setDepartment(request.department().trim());
        course.setDescription(request.description() != null && !request.description().isBlank() ? request.description().trim() : null);
        if (request.facultyId() != null) {
            Faculty faculty = facultyRepository.findById(request.facultyId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + request.facultyId()));
            course.setFaculty(faculty);
        } else {
            course.setFaculty(null);
        }
    }

    public CourseResponse toResponse(Course c) {
        Faculty f = c.getFaculty();
        long enrolledCount = enrollmentRepository.countByCourseId(c.getId());
        return new CourseResponse(
            c.getId(),
            c.getCourseCode(),
            c.getCourseName(),
            c.getCredits(),
            c.getDepartment(),
            c.getDescription(),
            f != null ? f.getId() : null,
            f != null ? f.getFullName() : null,
            f != null ? f.getFacultyNumber() : null,
            enrolledCount
        );
    }
}
