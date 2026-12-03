# EduCore — Student Management System

A full-stack, role-based **Student Management System** built for colleges and educational institutions using **React (Vite)**, **Spring Boot 3 (Java 21)**, **Spring Security + JWT**, **Spring Data JPA / Hibernate**, and **MySQL 8.x**.

---

## Table of Contents
1. [Architecture & Tech Stack](#architecture--tech-stack)
2. [Project Structure](#project-structure)
3. [User Roles & Permissions](#user-roles--permissions)
4. [MySQL Database Setup](#mysql-database-setup)
5. [Backend Setup & Execution (Windows)](#backend-setup--execution-windows)
6. [Frontend Setup & Execution (Windows)](#frontend-setup--execution-windows)
7. [Demo Accounts](#demo-accounts)
8. [REST API Documentation](#rest-api-documentation)
9. [Postman Testing Guide](#postman-testing-guide)
10. [Deployment Guide](#deployment-guide)

---

## Architecture & Tech Stack

```
React (Vite) + Axios + Recharts ──▶ Spring Boot REST APIs (JWT + RBAC) ──▶ Spring Data JPA / Hibernate ──▶ MySQL 8.x
```

- **Frontend:** React 18, Vite 5, React Router DOM, Axios, Lucide React, Recharts, jsPDF + jspdf-autotable, SheetJS (`xlsx`), CSS3
- **Backend:** Java 21, Spring Boot 3.3.5, Spring Web, Spring Data JPA, Hibernate, Spring Security, JJWT 0.12.6, Bean Validation, BCrypt
- **Database:** MySQL 8.x (`student_management_db`)

---

## Project Structure

```
Student Management System/
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/studentmanagement/
│       │   ├── config/          # SecurityConfig, DataInitializer
│       │   ├── controller/      # Auth, Student, Faculty, Course, Enrollment, Attendance, Marks, Dashboard
│       │   ├── dto/             # Validated Request & Response records
│       │   ├── entity/          # JPA entities mapped to MySQL tables
│       │   ├── exception/       # GlobalExceptionHandler & custom exceptions
│       │   ├── repository/      # Spring Data JPA repositories
│       │   ├── security/        # JwtService, JwtAuthenticationFilter, CustomUserDetailsService
│       │   ├── service/         # Transactional business logic & ownership checks
│       │   └── StudentManagementApplication.java
│       ├── main/resources/
│       │   └── application.properties
│       └── test/
│           ├── java/com/studentmanagement/StudentManagementIntegrationTest.java
│           └── resources/application-test.properties
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── components/          # Modal, ConfirmDialog, StatCard, ProtectedRoute, ToastContainer, etc.
│       ├── context/             # AuthContext, ToastContext
│       ├── hooks/               # useAuth, useToast
│       ├── layouts/             # DashboardLayout, Sidebar, Topbar
│       ├── pages/               # Login, Dashboard, Students, Faculty, Courses, Attendance, Marks, Profile, Reports, Users
│       ├── services/            # Central Axios client + API modules
│       ├── styles/              # global.css
│       ├── App.jsx
│       └── main.jsx
├── database/
│   ├── schema.sql               # MySQL 8.x DDL with constraints & indexes
│   └── sample-data.sql          # Seed records for users, students, faculty, courses, attendance, marks
├── postman/
│   └── Student_Management_System.postman_collection.json
└── README.md
```

---

## User Roles & Permissions

| Role | Capabilities |
| :--- | :--- |
| **ADMIN** | Full system access: Dashboard analytics, Student CRUD, Faculty CRUD, Course CRUD, Faculty-Course assignment, Enrollments, Attendance viewing/marking, Marks viewing/entry, Reports export (PDF/Excel), User account management. |
| **FACULTY** | View dashboard stats, view students, view assigned courses & enrolled rosters, mark & update daily attendance for assigned courses, enter & update exam marks (`<= maximumMarks`), view student academic performance, export reports. |
| **STUDENT** | View personal academic profile, view enrolled courses, view personal attendance percentage & course breakdown, view personal examination marks & grades, export own reports. Blocked (`403 Forbidden`) from viewing other students' records or modifying data. |

---

## MySQL Database Setup

1. Start **MySQL 8.x Server** (via Windows Services `MySQL80` or MySQL Workbench).
2. Open MySQL Workbench or MySQL CLI and execute the schema and seed scripts:

```sql
SOURCE C:/Users/sabar/Desktop/Student Management System/database/schema.sql;
SOURCE C:/Users/sabar/Desktop/Student Management System/database/sample-data.sql;
```

> **Note:** Spring Boot is also configured with `spring.jpa.hibernate.ddl-auto=update` and `DataInitializer` (`app.seed.enabled=true`). If you create an empty `student_management_db` database and start the backend, it automatically creates any missing tables and seeds initial demo records when the `users` table is empty.

---

## Backend Setup & Execution (Windows)

### Environment Variables
Configure via environment variables or edit `backend/src/main/resources/application.properties`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `SERVER_PORT` | `8085` | Backend HTTP port (override if needed) |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `student_management_db` | MySQL database name |
| `DB_USER` | `root` | MySQL username |
| `DB_PASSWORD` | `root` | MySQL password |
| `JWT_SECRET` | *(Base64 256-bit default)* | Secret key for signing HS256 JWT tokens |
| `JWT_EXPIRATION_MS` | `86400000` | JWT expiration in ms (24 hours) |
| `APP_COOKIE_SECURE` | `false` | Set `true` behind HTTPS in production for `HttpOnly` auth cookies |
| `APP_FRONTEND_URL` | `http://localhost:5174` | Frontend URL used in password reset email links |
| `MAIL_HOST` | *(empty)* | SMTP host (e.g., `smtp.gmail.com`) required for `/api/auth/forgot-password` |
| `MAIL_PORT` | `587` | SMTP server port |
| `MAIL_USERNAME` | *(empty)* | SMTP username |
| `MAIL_PASSWORD` | *(empty)* | SMTP password or app-specific password |
| `MAIL_FROM` | `no-reply@educore.edu` | Sender email address for password reset emails |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:5174,...` | Allowed frontend origins |

### Run Backend (PowerShell / CMD)

```powershell
cd "c:\Users\sabar\Desktop\Student Management System\backend"
$env:DB_USER="root"
$env:DB_PASSWORD="your_mysql_password"
mvn spring-boot:run
```

Run automated integration tests:
```powershell
mvn test
```

---

## Frontend Setup & Execution (Windows)

```powershell
cd "c:\Users\sabar\Desktop\Student Management System\frontend"
copy .env.example .env
npm install
npm run dev
```

Open **http://localhost:5174** in your browser.

For a production build:
```powershell
npm run build
```

---

## Demo Accounts

All seeded demo accounts use the password **`Password@123`** (BCrypt-hashed):

| Role | Email | Notes |
| :--- | :--- | :--- |
| **ADMIN** | `admin@college.edu` | Full administrative access |
| **FACULTY** | `ananya.sharma@college.edu` | Assigned `CS301` & `CS302` |
| **FACULTY** | `rajesh.kumar@college.edu` | Assigned `IT305` |
| **STUDENT** | `aarav.patel@student.college.edu` | Student `STU-2026-001` |
| **STUDENT** | `priya.verma@student.college.edu` | Student `STU-2026-002` |

---

## REST API Documentation

All endpoints except `POST /api/auth/login` and `POST /api/auth/register` require `Authorization: Bearer <JWT>`.

### Authentication & Users
- `POST /api/auth/login` — Authenticate with email & password (`rememberMe`), sets `HttpOnly` `SMS_AUTH_TOKEN` cookie & returns profile
- `POST /api/auth/register` — Public student registration (`fullName`, `studentNumber`, `email`, `phone`, `department`, `academicYear`, `password`, `confirmPassword`)
- `POST /api/auth/logout` — Clears `HttpOnly` auth cookie and security context
- `POST /api/auth/forgot-password` — Generates time-limited SHA-256 hashed reset token & emails reset link via configured SMTP server
- `POST /api/auth/reset-password` — Validates reset token, updates BCrypt password hash, and invalidates token
- `GET /api/auth/me` — Get current authenticated user info
- `GET /api/users` *(ADMIN)* — List all user accounts
- `POST /api/users` *(ADMIN)* — Create ADMIN, FACULTY, or STUDENT accounts
- `PATCH /api/users/{id}/status` *(ADMIN)* — Enable or disable a user account

### Students
- `POST /api/students` *(ADMIN)* — Register a new student (creates linked `STUDENT` user account)
- `GET /api/students?search=&department=&academicYear=&page=0&size=10` *(ADMIN, FACULTY)* — Search, filter, paginate
- `GET /api/students/me` *(STUDENT)* — Logged-in student's profile
- `GET /api/students/{id}` *(ADMIN, FACULTY, or STUDENT for own ID)* — Student details + attendance %
- `PUT /api/students/{id}` *(ADMIN)* — Update student details
- `DELETE /api/students/{id}` *(ADMIN)* — Delete student & linked user

### Faculty
- `POST /api/faculty` *(ADMIN)* — Add faculty member
- `GET /api/faculty?search=&department=` *(ADMIN, FACULTY)* — List/filter faculty
- `GET /api/faculty/{id}` *(ADMIN, FACULTY)* — Get faculty details
- `PUT /api/faculty/{id}` *(ADMIN)* — Update faculty details
- `DELETE /api/faculty/{id}` *(ADMIN)* — Delete faculty (unassigns courses)

### Courses & Enrollments
- `POST /api/courses` *(ADMIN)* — Create course
- `GET /api/courses` *(ADMIN: all, FACULTY: assigned, STUDENT: enrolled)* — List courses
- `PUT /api/courses/{id}` *(ADMIN)* — Update course & assigned faculty
- `PUT /api/courses/{id}/assign-faculty` *(ADMIN)* — Assign/unassign faculty
- `DELETE /api/courses/{id}` *(ADMIN)* — Delete course
- `POST /api/enrollments` *(ADMIN, FACULTY)* — Enroll student in course
- `GET /api/enrollments/course/{courseId}` *(ADMIN, FACULTY)* — Enrolled students for course
- `GET /api/enrollments/student/{studentId}` *(ADMIN, FACULTY, STUDENT own)* — Student's enrollments
- `DELETE /api/enrollments/{id}` *(ADMIN)* — Remove enrollment

### Attendance
- `POST /api/attendance` *(ADMIN, FACULTY)* — Record single attendance (rejects duplicates with `409 Conflict`)
- `POST /api/attendance/bulk` *(ADMIN, FACULTY)* — Save/update daily attendance for a course roster
- `PUT /api/attendance/{id}` *(ADMIN, FACULTY)* — Update attendance status
- `GET /api/attendance?courseId=&studentId=&date=` *(ADMIN, FACULTY)* — Filtered attendance records
- `GET /api/attendance/student/{studentId}` *(ADMIN, FACULTY, STUDENT own)* — History & percentage summary
- `GET /api/attendance/course/{courseId}?date=` *(ADMIN, FACULTY)* — Course attendance records

### Marks
- `POST /api/marks` *(ADMIN, FACULTY)* — Enter exam marks (validates `0 <= marksObtained <= maximumMarks`)
- `GET /api/marks?courseId=&studentId=&examType=` *(ADMIN, FACULTY)* — Filtered marks
- `GET /api/marks/student/{studentId}` *(ADMIN, FACULTY, STUDENT own)* — Student marks, total, percentage & grade
- `PUT /api/marks/{id}` *(ADMIN, FACULTY)* — Update marks
- `DELETE /api/marks/{id}` *(ADMIN, FACULTY)* — Delete marks record

### Dashboard
- `GET /api/dashboard/statistics` *(ADMIN, FACULTY)* — Counts, today's attendance, department stats
- `GET /api/dashboard/attendance?days=14` *(ADMIN, FACULTY)* — Daily attendance trend series
- `GET /api/dashboard/recent-students` *(ADMIN, FACULTY)* — Latest 5 registered students

---

## Postman Testing Guide

1. Open **Postman** and click **Import** → select `postman/Student_Management_System.postman_collection.json`.
2. Ensure the Spring Boot backend is running on `http://localhost:8080`.
3. Run **1. Authentication → Login (Admin)** first. The collection test script automatically saves the returned JWT into the `{{token}}` collection variable.
4. Execute endpoints across Students, Faculty, Courses, Attendance, Marks, and Dashboard.
5. Verify negative cases:
   - Calling protected endpoints without `Authorization` header returns `401 Unauthorized`.
   - Duplicate student number or duplicate attendance `(studentId, courseId, date)` returns `409 Conflict`.
   - Entering `marksObtained > maximumMarks` returns `400 Bad Request`.
   - Logging in as a Student and requesting another student's `/api/students/{otherId}` returns `403 Forbidden`.

---

## Deployment Guide

1. **Database:** Provision a managed MySQL 8 instance (AWS RDS, Azure Database for MySQL, or Railway), run `database/schema.sql`, and create a dedicated non-root DB user.
2. **Backend:** Build a fat JAR with `mvn clean package -DskipTests`. Run with production environment variables (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, a strong 256-bit `JWT_SECRET`, `CORS_ALLOWED_ORIGINS=https://your-frontend-domain.com`, `APP_SEED_ENABLED=false`).
3. **Frontend:** Set `VITE_API_BASE_URL=https://your-api-domain.com/api` and run `npm run build`. Serve the `dist/` directory via Nginx, Vercel, Netlify, or Spring Boot static hosting.
