package com.studentmanagement;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studentmanagement.entity.Role;
import com.studentmanagement.entity.User;
import com.studentmanagement.repository.*;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StudentManagementIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private FacultyRepository facultyRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;
    @Autowired private AttendanceRepository attendanceRepository;
    @Autowired private MarksRepository marksRepository;
    @Autowired private PasswordResetTokenRepository resetTokenRepository;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private String adminToken;

    @BeforeEach
    void setup() throws Exception {
        notificationRepository.deleteAll();
        auditLogRepository.deleteAll();
        resetTokenRepository.deleteAll();
        marksRepository.deleteAll();
        attendanceRepository.deleteAll();
        enrollmentRepository.deleteAll();
        courseRepository.deleteAll();
        studentRepository.deleteAll();
        facultyRepository.deleteAll();
        departmentRepository.deleteAll();
        userRepository.deleteAll();

        userRepository.save(new User("admin", "admin@college.edu", passwordEncoder.encode("Password@123"), Role.ADMIN, true));
        adminToken = loginAndGetToken("admin@college.edu", "Password@123", "ADMIN");
    }

    @Test
    void fullThreeRoleWorkflowAndSecurityValidation() throws Exception {
        // 1. Unauthenticated access rejected with 401
        mockMvc.perform(get("/api/students"))
            .andExpect(status().isUnauthorized());

        // 2. Public registration blocks ADMIN/TEACHER role escalation
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "fullName":"Privilege Escalation",
                      "studentNumber":"STU-998",
                      "email":"hacker@college.edu",
                      "phone":"9876543210",
                      "department":"Computer Science",
                      "academicYear":"1st Year",
                      "password":"Password@123",
                      "confirmPassword":"Password@123",
                      "role":"ADMIN"
                    }
                    """))
            .andExpect(status().isForbidden());

        // 3. Controlled teacher registration creates disabled account pending Admin approval
        MvcResult pendingTeacherRes = mockMvc.perform(post("/api/auth/register-teacher")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "fullName":"Pending Teacher",
                      "facultyNumber":"FAC-801",
                      "email":"pending.teacher@college.edu",
                      "phone":"+91-9876543801",
                      "department":"Computer Science",
                      "designation":"Lecturer",
                      "password":"Password@123",
                      "confirmPassword":"Password@123"
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.role").value("TEACHER"))
            .andReturn();
        long pendingTeacherId = objectMapper.readTree(pendingTeacherRes.getResponse().getContentAsString()).get("profileId").asLong();

        // Pending teacher cannot log in before admin approval (403 Disabled)
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"pending.teacher@college.edu","password":"Password@123","expectedRole":"TEACHER"}
                    """))
            .andExpect(status().isForbidden());

        // Admin approves pending teacher
        mockMvc.perform(patch("/api/teachers/" + pendingTeacherId + "/status")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"enabled\":true}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.enabled").value(true));

        // 4. Admin creates Teacher & Course
        MvcResult facRes = mockMvc.perform(post("/api/teachers")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"facultyNumber":"FAC-901","fullName":"Dr. Test Teacher","email":"teacher@college.edu","department":"Computer Science","phone":"+91-9988776655","designation":"Associate Professor","password":"Password@123"}
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.facultyNumber").value("FAC-901"))
            .andReturn();
        long teacherId = objectMapper.readTree(facRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult courseRes = mockMvc.perform(post("/api/courses")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(String.format("""
                    {"courseCode":"CS901","courseName":"Algorithms","credits":4,"department":"Computer Science","description":"Design and analysis of algorithms","facultyId":%d}
                    """, teacherId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.facultyId").value(teacherId))
            .andReturn();
        long courseId = objectMapper.readTree(courseRes.getResponse().getContentAsString()).get("id").asLong();

        // 5. Role mismatch on login is rejected with 403
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"teacher@college.edu","password":"Password@123","expectedRole":"ADMIN"}
                    """))
            .andExpect(status().isForbidden());

        // 6. Teacher logs in and registers a new Student with full fields & course enrollment
        String teacherToken = loginAndGetToken("teacher@college.edu", "Password@123", "TEACHER");
        String today = LocalDate.now().toString();

        MvcResult s1Res = mockMvc.perform(post("/api/students")
                .header("Authorization", "Bearer " + teacherToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(String.format("""
                    {
                      "studentNumber":"STU-901",
                      "fullName":"Teacher Registered Student",
                      "email":"s1@college.edu",
                      "phone":"+91-9999999991",
                      "gender":"Female",
                      "department":"Computer Science",
                      "academicYear":"2nd Year",
                      "semester":"Semester 4",
                      "guardianName":"Parent One",
                      "guardianPhone":"+91-9999999990",
                      "address":"10 Campus Road",
                      "admissionDate":"%s",
                      "courseId":%d,
                      "password":"Password@123"
                    }
                    """, today, courseId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.semester").value("Semester 4"))
            .andExpect(jsonPath("$.guardianName").value("Parent One"))
            .andReturn();
        long s1Id = objectMapper.readTree(s1Res.getResponse().getContentAsString()).get("id").asLong();

        // Verify student password is BCrypt-hashed in DB
        User s1User = userRepository.findByEmailIgnoreCase("s1@college.edu").orElseThrow();
        assertTrue(passwordEncoder.matches("Password@123", s1User.getPassword()));

        // Teacher edits student information and sees updated data immediately
        mockMvc.perform(put("/api/students/" + s1Id)
                .header("Authorization", "Bearer " + teacherToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(String.format("""
                    {
                      "studentNumber":"STU-901",
                      "fullName":"Teacher Edited Student",
                      "email":"s1@college.edu",
                      "phone":"+91-9999999992",
                      "gender":"Female",
                      "department":"Computer Science",
                      "academicYear":"3rd Year",
                      "semester":"Semester 5",
                      "guardianName":"Parent Updated",
                      "guardianPhone":"+91-9999999990",
                      "address":"20 Updated Avenue",
                      "admissionDate":"%s"
                    }
                    """, today)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.fullName").value("Teacher Edited Student"))
            .andExpect(jsonPath("$.semester").value("Semester 5"));

        // Duplicate student number rejected (409)
        mockMvc.perform(post("/api/students")
                .header("Authorization", "Bearer " + teacherToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(String.format("""
                    {"studentNumber":"STU-901","fullName":"Dup","email":"dup@college.edu","department":"Computer Science","academicYear":"1st Year","admissionDate":"%s"}
                    """, today)))
            .andExpect(status().isConflict());

        // 7. Teacher CANNOT access Admin-only APIs (delete student, create teacher, audit logs, users)
        mockMvc.perform(delete("/api/students/" + s1Id)
                .header("Authorization", "Bearer " + teacherToken))
            .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/audit-logs")
                .header("Authorization", "Bearer " + teacherToken))
            .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/teachers")
                .header("Authorization", "Bearer " + teacherToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"facultyNumber":"FAC-999","fullName":"No","email":"no@college.edu","department":"CS"}
                    """))
            .andExpect(status().isForbidden());

        // 8. Teacher records Attendance & Marks
        mockMvc.perform(post("/api/attendance")
                .header("Authorization", "Bearer " + teacherToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(String.format("""
                    {"studentId":%d,"courseId":%d,"attendanceDate":"%s","status":"PRESENT"}
                    """, s1Id, courseId, today)))
            .andExpect(status().isCreated());

        mockMvc.perform(post("/api/marks")
                .header("Authorization", "Bearer " + teacherToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(String.format("""
                    {"studentId":%d,"courseId":%d,"examType":"MIDTERM","marksObtained":88,"maximumMarks":100,"examDate":"%s"}
                    """, s1Id, courseId, today)))
            .andExpect(status().isCreated());

        // 9. Student logs in via Student Portal cookie, views own profile, blocked from Teacher/Admin APIs
        MvcResult stuLogin = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"s1@college.edu","password":"Password@123","expectedRole":"STUDENT"}
                    """))
            .andExpect(status().isOk())
            .andExpect(cookie().exists("SMS_AUTH_TOKEN"))
            .andReturn();
        Cookie stuCookie = stuLogin.getResponse().getCookie("SMS_AUTH_TOKEN");

        mockMvc.perform(get("/api/students/me").cookie(stuCookie))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.fullName").value("Teacher Edited Student"))
            .andExpect(jsonPath("$.attendancePercentage").value(100.0));

        mockMvc.perform(get("/api/students").cookie(stuCookie))
            .andExpect(status().isForbidden());

        // Logout invalidates cookie
        mockMvc.perform(post("/api/auth/logout").cookie(stuCookie))
            .andExpect(status().isOk())
            .andExpect(cookie().maxAge("SMS_AUTH_TOKEN", 0));

        // 10. Admin manages departments, audit logs, student status & password reset
        mockMvc.perform(post("/api/departments")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"code":"AI","name":"Artificial Intelligence","headOfDepartment":"Dr. AI","description":"AI & Robotics","active":true}
                    """))
            .andExpect(status().isCreated());

        mockMvc.perform(patch("/api/students/" + s1Id + "/status")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"enabled\":false}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accountEnabled").value(false));

        mockMvc.perform(post("/api/students/" + s1Id + "/reset-password")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"newPassword\":\"ResetPass@123\"}"))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/audit-logs")
                .header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(5))));
    }

    private String loginAndGetToken(String email, String password, String expectedRole) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(String.format("""
                    {"email":"%s","password":"%s","expectedRole":"%s"}
                    """, email, password, expectedRole)))
            .andExpect(status().isOk())
            .andReturn();
        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        return node.get("token").asText();
    }
}
