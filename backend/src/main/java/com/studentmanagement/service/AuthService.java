package com.studentmanagement.service;

import com.studentmanagement.dto.*;
import com.studentmanagement.entity.*;
import com.studentmanagement.exception.BadRequestException;
import com.studentmanagement.exception.DuplicateResourceException;
import com.studentmanagement.exception.ResourceNotFoundException;
import com.studentmanagement.repository.FacultyRepository;
import com.studentmanagement.repository.PasswordResetTokenRepository;
import com.studentmanagement.repository.StudentRepository;
import com.studentmanagement.repository.UserRepository;
import com.studentmanagement.security.CustomUserDetails;
import com.studentmanagement.security.JwtService;
import com.studentmanagement.security.SecurityUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final EmailService emailService;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;
    private final String frontendUrl;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
        UserRepository userRepository,
        StudentRepository studentRepository,
        FacultyRepository facultyRepository,
        PasswordResetTokenRepository resetTokenRepository,
        PasswordEncoder passwordEncoder,
        AuthenticationManager authenticationManager,
        JwtService jwtService,
        EmailService emailService,
        AuditLogService auditLogService,
        NotificationService notificationService,
        @Value("${app.frontend-url:http://localhost:5174}") String frontendUrl
    ) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.emailService = emailService;
        this.auditLogService = auditLogService;
        this.notificationService = notificationService;
        this.frontendUrl = frontendUrl;
    }

    @Transactional
    public LoginResult login(LoginRequest request) {
        boolean rememberMe = Boolean.TRUE.equals(request.rememberMe());
        Authentication authentication = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(request.email().trim(), request.password())
        );
        CustomUserDetails principal = (CustomUserDetails) authentication.getPrincipal();
        Role normalizedRole = normalizeRole(principal.getRole());

        if (request.expectedRole() != null) {
            Role expected = normalizeRole(request.expectedRole());
            if (normalizedRole != expected) {
                auditLogService.logWithActor(
                    principal.getId(),
                    principal.getEmail(),
                    normalizedRole.name(),
                    "LOGIN_ROLE_MISMATCH",
                    "USER",
                    String.valueOf(principal.getId()),
                    "Attempted login under " + expected + " portal with actual role " + normalizedRole
                );
                throw new AccessDeniedException(
                    "Access denied: This account is registered as " + normalizedRole.name()
                        + " and cannot sign in via the " + expected.name() + " portal."
                );
            }
        }

        String token = jwtService.generateToken(principal, rememberMe);
        long maxAgeSeconds = jwtService.getExpirationSeconds(rememberMe);
        ProfileInfo profile = resolveProfileInfo(principal);

        auditLogService.logWithActor(
            principal.getId(),
            principal.getEmail(),
            normalizedRole.name(),
            "USER_LOGIN",
            "USER",
            String.valueOf(principal.getId()),
            "Successful sign-in via " + normalizedRole.name() + " portal"
        );

        AuthResponse response = new AuthResponse(
            token,
            "Bearer",
            principal.getId(),
            principal.getDisplayUsername(),
            principal.getEmail(),
            normalizedRole,
            profile.profileId(),
            profile.fullName()
        );
        return new LoginResult(response, token, maxAgeSeconds);
    }

    @Transactional
    public AuthResponse registerStudent(RegisterRequest request) {
        if (request.role() != null && request.role() != Role.STUDENT) {
            throw new AccessDeniedException("Public registration is restricted to STUDENT accounts only.");
        }
        if (!request.password().equals(request.confirmPassword())) {
            throw new BadRequestException("Password and confirmation password do not match.");
        }

        String email = request.email().trim().toLowerCase();
        String studentNumber = request.studentNumber().trim().toUpperCase();

        if (userRepository.existsByEmailIgnoreCase(email) || studentRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An account with this email already exists: " + email);
        }
        if (studentRepository.existsByStudentNumberIgnoreCase(studentNumber)) {
            throw new DuplicateResourceException("This Student ID is already registered: " + studentNumber);
        }

        String username = buildUniqueUsername(studentNumber.toLowerCase(), "student_");
        User user = userRepository.save(new User(
            username,
            email,
            passwordEncoder.encode(request.password()),
            Role.STUDENT,
            true
        ));

        Student student = new Student();
        student.setUser(user);
        student.setStudentNumber(studentNumber);
        student.setFullName(request.fullName().trim());
        student.setEmail(email);
        student.setPhone(request.phone().trim());
        student.setDepartment(request.department().trim());
        student.setAcademicYear(request.academicYear().trim());
        student.setAdmissionDate(LocalDate.now());
        student = studentRepository.save(student);

        auditLogService.logWithActor(
            user.getId(), email, "STUDENT", "STUDENT_SELF_REGISTERED", "STUDENT",
            String.valueOf(student.getId()), "Self-registered student " + studentNumber
        );
        notificationService.notifyRole(
            "ADMIN", "info", "New Student Registration",
            student.getFullName() + " (" + studentNumber + ") registered in " + student.getDepartment()
        );

        return new AuthResponse(
            null, "Bearer", user.getId(), user.getUsername(), user.getEmail(),
            Role.STUDENT, student.getId(), student.getFullName()
        );
    }

    @Transactional
    public AuthResponse registerTeacherPendingApproval(TeacherRegisterRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new BadRequestException("Password and confirmation password do not match.");
        }

        String email = request.email().trim().toLowerCase();
        String facultyNumber = request.facultyNumber().trim().toUpperCase();

        if (userRepository.existsByEmailIgnoreCase(email) || facultyRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An account with this email already exists: " + email);
        }
        if (facultyRepository.existsByFacultyNumberIgnoreCase(facultyNumber)) {
            throw new DuplicateResourceException("This Teacher / Faculty ID is already registered: " + facultyNumber);
        }

        String username = buildUniqueUsername(facultyNumber.toLowerCase(), "teacher_");
        // Controlled teacher registration: disabled until Admin approves
        User user = userRepository.save(new User(
            username,
            email,
            passwordEncoder.encode(request.password()),
            Role.TEACHER,
            false
        ));

        Faculty teacher = new Faculty();
        teacher.setUser(user);
        teacher.setFacultyNumber(facultyNumber);
        teacher.setFullName(request.fullName().trim());
        teacher.setEmail(email);
        teacher.setPhone(request.phone().trim());
        teacher.setDepartment(request.department().trim());
        teacher.setDesignation(request.designation() != null && !request.designation().isBlank() ? request.designation().trim() : "Lecturer");
        teacher = facultyRepository.save(teacher);

        auditLogService.logWithActor(
            user.getId(), email, "TEACHER", "TEACHER_APPROVAL_REQUESTED", "TEACHER",
            String.valueOf(teacher.getId()), "Pending approval for teacher " + facultyNumber
        );
        notificationService.notifyRole(
            "ADMIN", "warning", "Teacher Approval Required",
            teacher.getFullName() + " (" + facultyNumber + ") requested a Teacher account. Approve in Teachers or Settings."
        );

        return new AuthResponse(
            null, "Bearer", user.getId(), user.getUsername(), user.getEmail(),
            Role.TEACHER, teacher.getId(), teacher.getFullName()
        );
    }

    @Transactional
    public UserResponse createUserByAdmin(AdminCreateUserRequest request) {
        String email = request.email().trim().toLowerCase();
        String username = request.username().trim();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An account with this email already exists: " + email);
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new DuplicateResourceException("Username is already taken: " + username);
        }

        Role targetRole = normalizeRole(request.role());
        User user = userRepository.save(new User(
            username,
            email,
            passwordEncoder.encode(request.password()),
            targetRole,
            true
        ));

        String displayName = (request.fullName() != null && !request.fullName().isBlank())
            ? request.fullName().trim()
            : username;
        String dept = (request.department() != null && !request.department().isBlank())
            ? request.department().trim()
            : "Computer Science";

        if (targetRole == Role.STUDENT) {
            Student student = new Student();
            student.setUser(user);
            student.setStudentNumber("STU-" + (1000 + user.getId()));
            student.setFullName(displayName);
            student.setEmail(email);
            student.setDepartment(dept);
            student.setAcademicYear("1st Year");
            student.setAdmissionDate(LocalDate.now());
            studentRepository.save(student);
        } else if (targetRole.isTeacher()) {
            Faculty faculty = new Faculty();
            faculty.setUser(user);
            faculty.setFacultyNumber("FAC-" + (100 + user.getId()));
            faculty.setFullName(displayName);
            faculty.setEmail(email);
            faculty.setDepartment(dept);
            facultyRepository.save(faculty);
        }

        auditLogService.log("USER_CREATED_BY_ADMIN", "USER", String.valueOf(user.getId()), "Created " + targetRole + " account for " + email);
        return new UserResponse(user.getId(), user.getUsername(), user.getEmail(), normalizeRole(user.getRole()), user.isEnabled(), user.getCreatedAt());
    }

    @Transactional
    public void requestPasswordReset(ForgotPasswordRequest request) {
        if (!emailService.isSmtpConfigured()) {
            throw new BadRequestException(
                "SMTP email service is not configured. Set MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, and MAIL_FROM on the backend server to deliver real password reset emails."
            );
        }

        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResourceNotFoundException("No account found with email: " + email));

        if (!user.isEnabled()) {
            throw new BadRequestException("This account is disabled. Contact an administrator.");
        }

        resetTokenRepository.invalidateActiveTokensForUser(user.getId());

        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
        String tokenHash = sha256Hex(rawToken);

        resetTokenRepository.save(new PasswordResetToken(user, tokenHash, Instant.now().plus(30, ChronoUnit.MINUTES)));

        String resetLink = frontendUrl.replaceAll("/+$", "") + "/reset-password?token=" + rawToken;
        emailService.sendPasswordResetEmail(user.getEmail(), user.getUsername(), resetLink);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new BadRequestException("New password and confirmation password do not match.");
        }

        String tokenHash = sha256Hex(request.token().trim());
        PasswordResetToken resetToken = resetTokenRepository.findByTokenHashWithUser(tokenHash)
            .orElseThrow(() -> new BadRequestException("Invalid or expired password reset link."));

        if (resetToken.isUsed() || resetToken.getExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("This password reset link has expired or has already been used.");
        }

        User user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        resetToken.setUsed(true);
        resetTokenRepository.save(resetToken);
        auditLogService.logWithActor(user.getId(), user.getEmail(), normalizeRole(user.getRole()).name(), "PASSWORD_RESET", "USER", String.valueOf(user.getId()), "Password updated via reset token");
    }

    @Transactional(readOnly = true)
    public AuthResponse getCurrentUserProfile() {
        CustomUserDetails principal = SecurityUtils.getCurrentUser();
        ProfileInfo profile = resolveProfileInfo(principal);
        return new AuthResponse(
            null,
            "Bearer",
            principal.getId(),
            principal.getDisplayUsername(),
            principal.getEmail(),
            normalizeRole(principal.getRole()),
            profile.profileId(),
            profile.fullName()
        );
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
            .map(u -> new UserResponse(u.getId(), u.getUsername(), u.getEmail(), normalizeRole(u.getRole()), u.isEnabled(), u.getCreatedAt()))
            .toList();
    }

    @Transactional
    public UserResponse updateUserStatus(Long userId, boolean enabled) {
        CustomUserDetails current = SecurityUtils.getCurrentUser();
        if (current.getId().equals(userId) && !enabled) {
            throw new BadRequestException("You cannot disable your own active administrator account.");
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        user.setEnabled(enabled);
        user = userRepository.save(user);
        auditLogService.log("ACCOUNT_STATUS_CHANGED", "USER", String.valueOf(userId), (enabled ? "Activated" : "Deactivated") + " account " + user.getEmail());
        return new UserResponse(user.getId(), user.getUsername(), user.getEmail(), normalizeRole(user.getRole()), user.isEnabled(), user.getCreatedAt());
    }

    public static Role normalizeRole(Role role) {
        if (role == Role.FACULTY) return Role.TEACHER;
        return role;
    }

    private String buildUniqueUsername(String base, String prefix) {
        String candidate = base.replaceAll("[^a-z0-9._-]", "");
        if (candidate.length() < 3) {
            candidate = prefix + candidate;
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

    private String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }

    private ProfileInfo resolveProfileInfo(CustomUserDetails principal) {
        if (principal.getRole() == Role.STUDENT) {
            return studentRepository.findByUserId(principal.getId())
                .map(s -> new ProfileInfo(s.getId(), s.getFullName()))
                .orElse(new ProfileInfo(null, principal.getDisplayUsername()));
        }
        if (principal.getRole().isTeacher()) {
            return facultyRepository.findByUserId(principal.getId())
                .map(f -> new ProfileInfo(f.getId(), f.getFullName()))
                .orElse(new ProfileInfo(null, principal.getDisplayUsername()));
        }
        return new ProfileInfo(null, principal.getDisplayUsername());
    }

    public record LoginResult(AuthResponse response, String token, long maxAgeSeconds) {}
    private record ProfileInfo(Long profileId, String fullName) {}
}
