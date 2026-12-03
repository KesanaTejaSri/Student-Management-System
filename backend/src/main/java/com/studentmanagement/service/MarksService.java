package com.studentmanagement.service;

import com.studentmanagement.dto.MarksRequest;
import com.studentmanagement.dto.MarksResponse;
import com.studentmanagement.dto.StudentMarksSummaryResponse;
import com.studentmanagement.entity.Course;
import com.studentmanagement.entity.Faculty;
import com.studentmanagement.entity.Marks;
import com.studentmanagement.entity.Role;
import com.studentmanagement.entity.Student;
import com.studentmanagement.exception.BadRequestException;
import com.studentmanagement.exception.DuplicateResourceException;
import com.studentmanagement.exception.ResourceNotFoundException;
import com.studentmanagement.repository.CourseRepository;
import com.studentmanagement.repository.EnrollmentRepository;
import com.studentmanagement.repository.FacultyRepository;
import com.studentmanagement.repository.MarksRepository;
import com.studentmanagement.repository.StudentRepository;
import com.studentmanagement.security.CustomUserDetails;
import com.studentmanagement.security.SecurityUtils;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class MarksService {

    private final MarksRepository marksRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final FacultyRepository facultyRepository;

    public MarksService(
        MarksRepository marksRepository,
        StudentRepository studentRepository,
        CourseRepository courseRepository,
        EnrollmentRepository enrollmentRepository,
        FacultyRepository facultyRepository
    ) {
        this.marksRepository = marksRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.facultyRepository = facultyRepository;
    }

    @Transactional
    public MarksResponse createMarks(MarksRequest request) {
        validateMarksRange(request.marksObtained(), request.maximumMarks());

        Student student = studentRepository.findById(request.studentId())
            .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + request.studentId()));
        Course course = courseRepository.findByIdWithFaculty(request.courseId())
            .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.courseId()));

        enforceFacultyOwnership(course);

        if (!enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
            throw new BadRequestException("Student " + student.getStudentNumber() + " is not enrolled in course " + course.getCourseCode());
        }

        String examType = request.examType().trim().toUpperCase();
        if (marksRepository.existsByStudentIdAndCourseIdAndExamTypeIgnoreCase(student.getId(), course.getId(), examType)) {
            throw new DuplicateResourceException(
                "Marks already exist for " + student.getStudentNumber() + " in " + course.getCourseCode()
                    + " (" + examType + "). Use update instead."
            );
        }

        Marks marks = new Marks();
        marks.setStudent(student);
        marks.setCourse(course);
        marks.setExamType(examType);
        marks.setMarksObtained(request.marksObtained());
        marks.setMaximumMarks(request.maximumMarks());
        marks.setExamDate(request.examDate());
        marks = marksRepository.save(marks);

        return toResponse(marks);
    }

    @Transactional(readOnly = true)
    public List<MarksResponse> getMarks(Long courseId, Long studentId, String examType) {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        List<Marks> list = marksRepository.findFiltered(courseId, studentId, examType);

        if (current.getRole().isTeacher()) {
            Faculty faculty = facultyRepository.findByUserId(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
            list = list.stream()
                .filter(m -> m.getCourse().getFaculty() != null && m.getCourse().getFaculty().getId().equals(faculty.getId()))
                .toList();
        }

        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public StudentMarksSummaryResponse getMarksByStudent(Long studentId) {
        Student student = studentRepository.findById(studentId)
            .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        CustomUserDetails current = SecurityUtils.getCurrentUser();
        if (current.getRole() == Role.STUDENT) {
            if (student.getUser() == null || !student.getUser().getId().equals(current.getId())) {
                throw new AccessDeniedException("Students can only view their own examination marks.");
            }
        }

        List<Marks> list = marksRepository.findByStudentIdWithDetails(studentId);
        BigDecimal totalObtained = list.stream()
            .map(Marks::getMarksObtained)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalMax = list.stream()
            .map(Marks::getMaximumMarks)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        double overallPct = calculatePercentage(totalObtained, totalMax);
        String overallGrade = list.isEmpty() ? "N/A" : calculateGrade(overallPct);

        return new StudentMarksSummaryResponse(
            student.getId(),
            student.getStudentNumber(),
            student.getFullName(),
            totalObtained,
            totalMax,
            overallPct,
            overallGrade,
            list.stream().map(this::toResponse).toList()
        );
    }

    @Transactional
    public MarksResponse updateMarks(Long id, MarksRequest request) {
        validateMarksRange(request.marksObtained(), request.maximumMarks());

        Marks marks = marksRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Marks record not found with id: " + id));
        Course course = courseRepository.findByIdWithFaculty(marks.getCourse().getId())
            .orElseThrow(() -> new ResourceNotFoundException("Course not found"));

        enforceFacultyOwnership(course);

        String examType = request.examType().trim().toUpperCase();
        if (marksRepository.existsByStudentIdAndCourseIdAndExamTypeIgnoreCaseAndIdNot(
            marks.getStudent().getId(), marks.getCourse().getId(), examType, id
        )) {
            throw new DuplicateResourceException(
                "Marks already exist for this student and course under exam type " + examType
            );
        }

        marks.setExamType(examType);
        marks.setMarksObtained(request.marksObtained());
        marks.setMaximumMarks(request.maximumMarks());
        marks.setExamDate(request.examDate());
        marks = marksRepository.save(marks);

        return toResponse(marks);
    }

    @Transactional
    public void deleteMarks(Long id) {
        Marks marks = marksRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Marks record not found with id: " + id));
        Course course = courseRepository.findByIdWithFaculty(marks.getCourse().getId())
            .orElseThrow(() -> new ResourceNotFoundException("Course not found"));
        enforceFacultyOwnership(course);
        marksRepository.delete(marks);
    }

    private void validateMarksRange(BigDecimal obtained, BigDecimal maximum) {
        if (maximum == null || maximum.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Maximum marks must be greater than zero.");
        }
        if (obtained == null || obtained.compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("Marks obtained cannot be negative.");
        }
        if (obtained.compareTo(maximum) > 0) {
            throw new BadRequestException("Marks obtained (" + obtained + ") cannot exceed maximum marks (" + maximum + ").");
        }
    }

    private void enforceFacultyOwnership(Course course) {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        if (current.getRole().isTeacher()) {
            Faculty faculty = facultyRepository.findByUserId(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
            if (course.getFaculty() == null || !course.getFaculty().getId().equals(faculty.getId())) {
                throw new AccessDeniedException("Teachers can only manage marks for their assigned courses.");
            }
        }
    }

    private MarksResponse toResponse(Marks m) {
        double pct = calculatePercentage(m.getMarksObtained(), m.getMaximumMarks());
        return new MarksResponse(
            m.getId(),
            m.getStudent().getId(),
            m.getStudent().getStudentNumber(),
            m.getStudent().getFullName(),
            m.getCourse().getId(),
            m.getCourse().getCourseCode(),
            m.getCourse().getCourseName(),
            m.getExamType(),
            m.getMarksObtained(),
            m.getMaximumMarks(),
            pct,
            calculateGrade(pct),
            m.getExamDate()
        );
    }

    public static double calculatePercentage(BigDecimal obtained, BigDecimal maximum) {
        if (maximum == null || maximum.compareTo(BigDecimal.ZERO) <= 0) {
            return 0.0;
        }
        return obtained.multiply(BigDecimal.valueOf(100))
            .divide(maximum, 2, RoundingMode.HALF_UP)
            .doubleValue();
    }

    public static String calculateGrade(double pct) {
        if (pct >= 90.0) return "A+";
        if (pct >= 80.0) return "A";
        if (pct >= 70.0) return "B+";
        if (pct >= 60.0) return "B";
        if (pct >= 50.0) return "C";
        if (pct >= 40.0) return "D";
        return "F";
    }
}
