package com.studentmanagement.config;

import com.studentmanagement.entity.*;
import com.studentmanagement.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AttendanceRepository attendanceRepository;
    private final MarksRepository marksRepository;
    private final DepartmentRepository departmentRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
        UserRepository userRepository,
        StudentRepository studentRepository,
        FacultyRepository facultyRepository,
        CourseRepository courseRepository,
        EnrollmentRepository enrollmentRepository,
        AttendanceRepository attendanceRepository,
        MarksRepository marksRepository,
        DepartmentRepository departmentRepository,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attendanceRepository = attendanceRepository;
        this.marksRepository = marksRepository;
        this.departmentRepository = departmentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (departmentRepository.count() == 0) {
            departmentRepository.saveAll(List.of(
                new Department("CSE", "Computer Science", "Dr. Ananya Sharma", "Core computing, algorithms, and software engineering.", true),
                new Department("IT", "Information Technology", "Prof. Rajesh Kumar", "Web engineering, cloud platforms, and networks.", true),
                new Department("DS", "Data Science", "Dr. Meera Nair", "Applied statistics, ML, and data engineering.", true),
                new Department("ECE", "Electronics", null, "Digital systems and embedded computing.", true),
                new Department("MATH", "Mathematics", null, "Discrete math, linear algebra, and numerical computing.", true)
            ));
        }
        if (userRepository.count() > 0) {
            return;
        }

        String defaultHash = passwordEncoder.encode("Password@123");

        // 1. Admin User
        userRepository.save(new User("admin", "admin@college.edu", defaultHash, Role.ADMIN, true));

        // 2. Teacher Users & Profiles
        User fUser1 = userRepository.save(new User("dr.ananya", "ananya.sharma@college.edu", defaultHash, Role.TEACHER, true));
        User fUser2 = userRepository.save(new User("prof.rajesh", "rajesh.kumar@college.edu", defaultHash, Role.TEACHER, true));
        User fUser3 = userRepository.save(new User("dr.meera", "meera.nair@college.edu", defaultHash, Role.TEACHER, true));

        Faculty fac1 = createFaculty(fUser1, "FAC-101", "Dr. Ananya Sharma", "ananya.sharma@college.edu", "Computer Science");
        Faculty fac2 = createFaculty(fUser2, "FAC-102", "Prof. Rajesh Kumar", "rajesh.kumar@college.edu", "Information Technology");
        Faculty fac3 = createFaculty(fUser3, "FAC-103", "Dr. Meera Nair", "meera.nair@college.edu", "Data Science");
        facultyRepository.saveAll(List.of(fac1, fac2, fac3));

        // 3. Courses
        Course c1 = createCourse("CS301", "Data Structures & Algorithms", 4, "Computer Science", fac1);
        Course c2 = createCourse("CS302", "Database Management Systems", 4, "Computer Science", fac1);
        Course c3 = createCourse("IT305", "Full-Stack Web Engineering", 4, "Information Technology", fac2);
        Course c4 = createCourse("DS201", "Probability & Applied Statistics", 3, "Data Science", fac3);
        courseRepository.saveAll(List.of(c1, c2, c3, c4));

        // 4. Student Users & Profiles
        Student s1 = createStudentWithUser("aarav.patel", "aarav.patel@student.college.edu", defaultHash,
            "STU-2026-001", "Aarav Patel", "+91-9876543210", "Computer Science", "3rd Year",
            LocalDate.of(2005, 4, 14), "14 MG Road, Bengaluru", LocalDate.now().minusDays(180));
        Student s2 = createStudentWithUser("priya.verma", "priya.verma@student.college.edu", defaultHash,
            "STU-2026-002", "Priya Verma", "+91-9876543211", "Computer Science", "3rd Year",
            LocalDate.of(2005, 8, 22), "22 Park Street, Pune", LocalDate.now().minusDays(120));
        Student s3 = createStudentWithUser("rohan.menon", "rohan.menon@student.college.edu", defaultHash,
            "STU-2026-003", "Rohan Menon", "+91-9876543212", "Information Technology", "2nd Year",
            LocalDate.of(2006, 1, 9), "8 Marine Drive, Kochi", LocalDate.now().minusDays(60));
        Student s4 = createStudentWithUser("sneha.iyer", "sneha.iyer@student.college.edu", defaultHash,
            "STU-2026-004", "Sneha Iyer", "+91-9876543213", "Data Science", "2nd Year",
            LocalDate.of(2006, 6, 30), "45 Anna Nagar, Chennai", LocalDate.now().minusDays(20));
        Student s5 = createStudentWithUser("vikram.singh", "vikram.singh@student.college.edu", defaultHash,
            "STU-2026-005", "Vikram Singh", "+91-9876543214", "Computer Science", "1st Year",
            LocalDate.of(2007, 11, 5), "9 Civil Lines, Jaipur", LocalDate.now().minusDays(3));

        // 5. Enrollments
        LocalDate enrollDate = LocalDate.now().minusDays(45);
        List<Enrollment> enrollments = List.of(
            createEnrollment(s1, c1, enrollDate),
            createEnrollment(s1, c2, enrollDate),
            createEnrollment(s1, c3, enrollDate),
            createEnrollment(s2, c1, enrollDate),
            createEnrollment(s2, c2, enrollDate),
            createEnrollment(s3, c2, enrollDate),
            createEnrollment(s3, c3, enrollDate),
            createEnrollment(s4, c3, enrollDate),
            createEnrollment(s4, c4, enrollDate),
            createEnrollment(s5, c1, LocalDate.now().minusDays(2))
        );
        enrollmentRepository.saveAll(enrollments);

        // 6. Attendance (last 5 days + today)
        LocalDate today = LocalDate.now();
        List<Attendance> attendanceRecords = List.of(
            createAttendance(s1, c1, today.minusDays(4), AttendanceStatus.PRESENT),
            createAttendance(s2, c1, today.minusDays(4), AttendanceStatus.PRESENT),
            createAttendance(s1, c1, today.minusDays(3), AttendanceStatus.PRESENT),
            createAttendance(s2, c1, today.minusDays(3), AttendanceStatus.LATE),
            createAttendance(s1, c1, today.minusDays(2), AttendanceStatus.ABSENT),
            createAttendance(s2, c1, today.minusDays(2), AttendanceStatus.PRESENT),
            createAttendance(s1, c1, today.minusDays(1), AttendanceStatus.PRESENT),
            createAttendance(s2, c1, today.minusDays(1), AttendanceStatus.PRESENT),
            createAttendance(s5, c1, today.minusDays(1), AttendanceStatus.PRESENT),
            createAttendance(s1, c1, today, AttendanceStatus.PRESENT),
            createAttendance(s2, c1, today, AttendanceStatus.PRESENT),
            createAttendance(s5, c1, today, AttendanceStatus.LATE),
            createAttendance(s1, c2, today, AttendanceStatus.PRESENT),
            createAttendance(s2, c2, today, AttendanceStatus.ABSENT),
            createAttendance(s3, c2, today, AttendanceStatus.PRESENT),
            createAttendance(s3, c3, today.minusDays(1), AttendanceStatus.PRESENT),
            createAttendance(s4, c3, today.minusDays(1), AttendanceStatus.PRESENT),
            createAttendance(s4, c4, today, AttendanceStatus.PRESENT)
        );
        attendanceRepository.saveAll(attendanceRecords);

        // 7. Marks
        LocalDate examDate = LocalDate.now().minusDays(10);
        List<Marks> marksRecords = List.of(
            createMarks(s1, c1, "MIDTERM", "88.00", "100.00", examDate),
            createMarks(s1, c2, "MIDTERM", "92.50", "100.00", examDate),
            createMarks(s1, c3, "ASSIGNMENT", "46.00", "50.00", examDate.plusDays(3)),
            createMarks(s2, c1, "MIDTERM", "79.00", "100.00", examDate),
            createMarks(s2, c2, "MIDTERM", "84.00", "100.00", examDate),
            createMarks(s3, c2, "MIDTERM", "74.00", "100.00", examDate),
            createMarks(s3, c3, "MIDTERM", "89.00", "100.00", examDate),
            createMarks(s4, c3, "MIDTERM", "91.00", "100.00", examDate),
            createMarks(s4, c4, "MIDTERM", "86.50", "100.00", examDate)
        );
        marksRepository.saveAll(marksRecords);
    }

    private Faculty createFaculty(User user, String num, String name, String email, String dept) {
        Faculty f = new Faculty();
        f.setUser(user);
        f.setFacultyNumber(num);
        f.setFullName(name);
        f.setEmail(email);
        f.setDepartment(dept);
        return f;
    }

    private Course createCourse(String code, String name, int credits, String dept, Faculty faculty) {
        Course c = new Course();
        c.setCourseCode(code);
        c.setCourseName(name);
        c.setCredits(credits);
        c.setDepartment(dept);
        c.setFaculty(faculty);
        return c;
    }

    private Student createStudentWithUser(
        String username, String email, String passwordHash,
        String studentNum, String fullName, String phone, String dept,
        String year, LocalDate dob, String address, LocalDate admissionDate
    ) {
        User u = userRepository.save(new User(username, email, passwordHash, Role.STUDENT, true));
        Student s = new Student();
        s.setUser(u);
        s.setStudentNumber(studentNum);
        s.setFullName(fullName);
        s.setEmail(email);
        s.setPhone(phone);
        s.setDepartment(dept);
        s.setAcademicYear(year);
        s.setDateOfBirth(dob);
        s.setAddress(address);
        s.setAdmissionDate(admissionDate);
        return studentRepository.save(s);
    }

    private Enrollment createEnrollment(Student s, Course c, LocalDate date) {
        Enrollment e = new Enrollment();
        e.setStudent(s);
        e.setCourse(c);
        e.setEnrollmentDate(date);
        return e;
    }

    private Attendance createAttendance(Student s, Course c, LocalDate date, AttendanceStatus status) {
        Attendance a = new Attendance();
        a.setStudent(s);
        a.setCourse(c);
        a.setAttendanceDate(date);
        a.setStatus(status);
        return a;
    }

    private Marks createMarks(Student s, Course c, String examType, String obtained, String max, LocalDate date) {
        Marks m = new Marks();
        m.setStudent(s);
        m.setCourse(c);
        m.setExamType(examType);
        m.setMarksObtained(new BigDecimal(obtained));
        m.setMaximumMarks(new BigDecimal(max));
        m.setExamDate(date);
        return m;
    }
}
