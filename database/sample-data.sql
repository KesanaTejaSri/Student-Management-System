-- ============================================================================
-- Student Management System - Sample Seed Data
-- Database: student_management_db
-- All demo user accounts use password: Password@123
-- Verified BCrypt hash ($2a$10$): $2a$10$aAA.RUVAL.tFFIz31x0qU.wrCOQd71g7HP/S3UTlBtZbi.zbZIfOi
-- ============================================================================

USE student_management_db;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE marks;
TRUNCATE TABLE attendance;
TRUNCATE TABLE enrollments;
TRUNCATE TABLE courses;
TRUNCATE TABLE faculty;
TRUNCATE TABLE students;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Users (1 Admin, 3 Faculty, 5 Students)
INSERT INTO users (id, username, email, password, role, enabled) VALUES
(1, 'admin', 'admin@college.edu', '$2a$10$aAA.RUVAL.tFFIz31x0qU.wrCOQd71g7HP/S3UTlBtZbi.zbZIfOi', 'ADMIN', TRUE),
(2, 'dr.ananya', 'ananya.sharma@college.edu', '$2a$10$aAA.RUVAL.tFFIz31x0qU.wrCOQd71g7HP/S3UTlBtZbi.zbZIfOi', 'TEACHER', TRUE),
(3, 'prof.rajesh', 'rajesh.kumar@college.edu', '$2a$10$aAA.RUVAL.tFFIz31x0qU.wrCOQd71g7HP/S3UTlBtZbi.zbZIfOi', 'TEACHER', TRUE),
(4, 'dr.meera', 'meera.nair@college.edu', '$2a$10$aAA.RUVAL.tFFIz31x0qU.wrCOQd71g7HP/S3UTlBtZbi.zbZIfOi', 'TEACHER', TRUE),
(5, 'aarav.patel', 'aarav.patel@student.college.edu', '$2a$10$aAA.RUVAL.tFFIz31x0qU.wrCOQd71g7HP/S3UTlBtZbi.zbZIfOi', 'STUDENT', TRUE),
(6, 'priya.verma', 'priya.verma@student.college.edu', '$2a$10$aAA.RUVAL.tFFIz31x0qU.wrCOQd71g7HP/S3UTlBtZbi.zbZIfOi', 'STUDENT', TRUE),
(7, 'rohan.menon', 'rohan.menon@student.college.edu', '$2a$10$aAA.RUVAL.tFFIz31x0qU.wrCOQd71g7HP/S3UTlBtZbi.zbZIfOi', 'STUDENT', TRUE),
(8, 'sneha.iyer', 'sneha.iyer@student.college.edu', '$2a$10$aAA.RUVAL.tFFIz31x0qU.wrCOQd71g7HP/S3UTlBtZbi.zbZIfOi', 'STUDENT', TRUE),
(9, 'vikram.singh', 'vikram.singh@student.college.edu', '$2a$10$aAA.RUVAL.tFFIz31x0qU.wrCOQd71g7HP/S3UTlBtZbi.zbZIfOi', 'STUDENT', TRUE);

-- 2. Faculty
INSERT INTO faculty (id, user_id, faculty_number, full_name, email, department) VALUES
(1, 2, 'FAC-101', 'Dr. Ananya Sharma', 'ananya.sharma@college.edu', 'Computer Science'),
(2, 3, 'FAC-102', 'Prof. Rajesh Kumar', 'rajesh.kumar@college.edu', 'Information Technology'),
(3, 4, 'FAC-103', 'Dr. Meera Nair', 'meera.nair@college.edu', 'Data Science');

-- 3. Students
INSERT INTO students (id, user_id, student_number, full_name, email, phone, department, academic_year, date_of_birth, address, admission_date) VALUES
(1, 5, 'STU-2026-001', 'Aarav Patel', 'aarav.patel@student.college.edu', '+91-9876543210', 'Computer Science', '3rd Year', '2005-04-14', '14 MG Road, Bengaluru', DATE_SUB(CURDATE(), INTERVAL 180 DAY)),
(2, 6, 'STU-2026-002', 'Priya Verma', 'priya.verma@student.college.edu', '+91-9876543211', 'Computer Science', '3rd Year', '2005-08-22', '22 Park Street, Pune', DATE_SUB(CURDATE(), INTERVAL 120 DAY)),
(3, 7, 'STU-2026-003', 'Rohan Menon', 'rohan.menon@student.college.edu', '+91-9876543212', 'Information Technology', '2nd Year', '2006-01-09', '8 Marine Drive, Kochi', DATE_SUB(CURDATE(), INTERVAL 60 DAY)),
(4, 8, 'STU-2026-004', 'Sneha Iyer', 'sneha.iyer@student.college.edu', '+91-9876543213', 'Data Science', '2nd Year', '2006-06-30', '45 Anna Nagar, Chennai', DATE_SUB(CURDATE(), INTERVAL 20 DAY)),
(5, 9, 'STU-2026-005', 'Vikram Singh', 'vikram.singh@student.college.edu', '+91-9876543214', 'Computer Science', '1st Year', '2007-11-05', '9 Civil Lines, Jaipur', DATE_SUB(CURDATE(), INTERVAL 3 DAY));

-- 4. Courses
INSERT INTO courses (id, course_code, course_name, credits, department, faculty_id) VALUES
(1, 'CS301', 'Data Structures & Algorithms', 4, 'Computer Science', 1),
(2, 'CS302', 'Database Management Systems', 4, 'Computer Science', 1),
(3, 'IT305', 'Full-Stack Web Engineering', 4, 'Information Technology', 2),
(4, 'DS201', 'Probability & Applied Statistics', 3, 'Data Science', 3);

-- 5. Enrollments
INSERT INTO enrollments (student_id, course_id, enrollment_date) VALUES
(1, 1, DATE_SUB(CURDATE(), INTERVAL 45 DAY)),
(1, 2, DATE_SUB(CURDATE(), INTERVAL 45 DAY)),
(1, 3, DATE_SUB(CURDATE(), INTERVAL 45 DAY)),
(2, 1, DATE_SUB(CURDATE(), INTERVAL 45 DAY)),
(2, 2, DATE_SUB(CURDATE(), INTERVAL 45 DAY)),
(3, 2, DATE_SUB(CURDATE(), INTERVAL 45 DAY)),
(3, 3, DATE_SUB(CURDATE(), INTERVAL 45 DAY)),
(4, 3, DATE_SUB(CURDATE(), INTERVAL 45 DAY)),
(4, 4, DATE_SUB(CURDATE(), INTERVAL 45 DAY)),
(5, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY));

-- 6. Attendance
INSERT INTO attendance (student_id, course_id, attendance_date, status) VALUES
(1, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'PRESENT'),
(2, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'PRESENT'),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'PRESENT'),
(2, 1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'LATE'),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'ABSENT'),
(2, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'PRESENT'),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'PRESENT'),
(2, 1, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'PRESENT'),
(5, 1, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'PRESENT'),
(1, 1, CURDATE(), 'PRESENT'),
(2, 1, CURDATE(), 'PRESENT'),
(5, 1, CURDATE(), 'LATE'),
(1, 2, CURDATE(), 'PRESENT'),
(2, 2, CURDATE(), 'ABSENT'),
(3, 2, CURDATE(), 'PRESENT'),
(3, 3, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'PRESENT'),
(4, 3, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'PRESENT'),
(4, 4, CURDATE(), 'PRESENT');

-- 7. Marks
INSERT INTO marks (student_id, course_id, exam_type, marks_obtained, maximum_marks, exam_date) VALUES
(1, 1, 'MIDTERM', 88.00, 100.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(1, 2, 'MIDTERM', 92.50, 100.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(1, 3, 'ASSIGNMENT', 46.00, 50.00, DATE_SUB(CURDATE(), INTERVAL 7 DAY)),
(2, 1, 'MIDTERM', 79.00, 100.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(2, 2, 'MIDTERM', 84.00, 100.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(3, 2, 'MIDTERM', 74.00, 100.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(3, 3, 'MIDTERM', 89.00, 100.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(4, 3, 'MIDTERM', 91.00, 100.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(4, 4, 'MIDTERM', 86.50, 100.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY));
