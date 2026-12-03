package com.studentmanagement.service;

import com.studentmanagement.dto.FacultyRequest;
import com.studentmanagement.dto.FacultyResponse;
import com.studentmanagement.entity.Course;
import com.studentmanagement.entity.Faculty;
import com.studentmanagement.entity.Role;
import com.studentmanagement.entity.User;
import com.studentmanagement.exception.BadRequestException;
import com.studentmanagement.exception.DuplicateResourceException;
import com.studentmanagement.exception.ResourceNotFoundException;
import com.studentmanagement.repository.CourseRepository;
import com.studentmanagement.repository.FacultyRepository;
import com.studentmanagement.repository.UserRepository;
import com.studentmanagement.security.CustomUserDetails;
import com.studentmanagement.security.SecurityUtils;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FacultyService {

    private final FacultyRepository facultyRepository;
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public FacultyService(
        FacultyRepository facultyRepository,
        UserRepository userRepository,
        CourseRepository courseRepository,
        PasswordEncoder passwordEncoder,
        AuditLogService auditLogService
    ) {
        this.facultyRepository = facultyRepository;
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public FacultyResponse createFaculty(FacultyRequest request) {
        String facultyNumber = request.facultyNumber().trim().toUpperCase();
        String email = request.email().trim().toLowerCase();

        if (facultyRepository.existsByFacultyNumberIgnoreCase(facultyNumber)) {
            throw new DuplicateResourceException("Teacher ID already exists: " + facultyNumber);
        }
        if (facultyRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("A teacher with this email already exists: " + email);
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("A user account with this email already exists: " + email);
        }

        String rawPassword = (request.password() != null && !request.password().isBlank())
            ? request.password()
            : "Teacher@123";

        String username = buildUniqueUsername(facultyNumber.toLowerCase());
        User user = new User(username, email, passwordEncoder.encode(rawPassword), Role.TEACHER, true);
        user = userRepository.save(user);

        Faculty faculty = new Faculty();
        faculty.setUser(user);
        faculty.setFacultyNumber(facultyNumber);
        faculty.setFullName(request.fullName().trim());
        faculty.setEmail(email);
        faculty.setDepartment(request.department().trim());
        faculty.setPhone(request.phone() != null ? request.phone().trim() : null);
        faculty.setDesignation(request.designation() != null && !request.designation().isBlank() ? request.designation().trim() : "Assistant Professor");
        faculty = facultyRepository.save(faculty);

        auditLogService.log("TEACHER_CREATED", "TEACHER", String.valueOf(faculty.getId()), "Created teacher " + faculty.getFullName() + " (" + facultyNumber + ")");
        return toResponse(faculty);
    }

    @Transactional(readOnly = true)
    public List<FacultyResponse> getAllFaculty(String search, String department) {
        return facultyRepository.searchFaculty(search, department).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public FacultyResponse getFacultyById(Long id) {
        return toResponse(findFacultyOrThrow(id));
    }

    @Transactional(readOnly = true)
    public FacultyResponse getCurrentFacultyProfile() {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        Faculty faculty = facultyRepository.findByUserId(current.getId())
            .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found for current user"));
        return toResponse(faculty);
    }

    @Transactional
    public FacultyResponse updateFaculty(Long id, FacultyRequest request) {
        Faculty faculty = findFacultyOrThrow(id);
        String facultyNumber = request.facultyNumber().trim().toUpperCase();
        String email = request.email().trim().toLowerCase();

        if (facultyRepository.existsByFacultyNumberIgnoreCaseAndIdNot(facultyNumber, id)) {
            throw new DuplicateResourceException("Teacher ID already exists: " + facultyNumber);
        }
        if (facultyRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new DuplicateResourceException("Another teacher already uses email: " + email);
        }

        if (faculty.getUser() != null && !faculty.getEmail().equalsIgnoreCase(email)) {
            if (userRepository.existsByEmailIgnoreCase(email)) {
                throw new DuplicateResourceException("A user account already uses email: " + email);
            }
            faculty.getUser().setEmail(email);
            userRepository.save(faculty.getUser());
        }

        faculty.setFacultyNumber(facultyNumber);
        faculty.setFullName(request.fullName().trim());
        faculty.setEmail(email);
        faculty.setDepartment(request.department().trim());
        faculty.setPhone(request.phone() != null ? request.phone().trim() : null);
        faculty.setDesignation(request.designation() != null && !request.designation().isBlank() ? request.designation().trim() : faculty.getDesignation());
        faculty = facultyRepository.save(faculty);

        auditLogService.log("TEACHER_UPDATED", "TEACHER", String.valueOf(id), "Updated teacher " + faculty.getFullName());
        return toResponse(faculty);
    }

    @Transactional
    public FacultyResponse updateFacultyStatus(Long id, boolean enabled) {
        Faculty faculty = findFacultyOrThrow(id);
        User user = faculty.getUser();
        if (user == null) {
            throw new BadRequestException("Teacher does not have a linked login account.");
        }
        user.setEnabled(enabled);
        userRepository.save(user);
        auditLogService.log("TEACHER_STATUS_CHANGED", "TEACHER", String.valueOf(id), (enabled ? "Activated" : "Deactivated") + " teacher " + faculty.getFacultyNumber());
        return toResponse(faculty);
    }

    @Transactional
    public void deleteFaculty(Long id) {
        Faculty faculty = findFacultyOrThrow(id);
        List<Course> assignedCourses = courseRepository.findByFacultyId(id);
        for (Course course : assignedCourses) {
            course.setFaculty(null);
        }
        courseRepository.saveAll(assignedCourses);

        User linkedUser = faculty.getUser();
        String label = faculty.getFullName() + " (" + faculty.getFacultyNumber() + ")";
        facultyRepository.delete(faculty);
        if (linkedUser != null) {
            userRepository.delete(linkedUser);
        }
        auditLogService.log("TEACHER_DELETED", "TEACHER", String.valueOf(id), "Deleted teacher " + label);
    }

    public Faculty findFacultyOrThrow(Long id) {
        return facultyRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + id));
    }

    private String buildUniqueUsername(String base) {
        String candidate = base.replaceAll("[^a-z0-9._-]", "");
        if (candidate.length() < 3) {
            candidate = "teacher_" + candidate;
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

    private FacultyResponse toResponse(Faculty f) {
        long courseCount = courseRepository.findByFacultyId(f.getId()).size();
        boolean enabled = f.getUser() == null || f.getUser().isEnabled();
        return new FacultyResponse(
            f.getId(),
            f.getUser() != null ? f.getUser().getId() : null,
            f.getFacultyNumber(),
            f.getFullName(),
            f.getEmail(),
            f.getDepartment(),
            f.getPhone(),
            f.getDesignation(),
            enabled,
            courseCount
        );
    }
}
