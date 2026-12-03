package com.studentmanagement.controller;

import com.studentmanagement.entity.AuditLog;
import com.studentmanagement.service.AuditLogService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AuditLogService auditLogService;

    public AdminController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<List<AuditLog>> getAuditLogs() {
        return ResponseEntity.ok(auditLogService.getRecentLogs());
    }

    @GetMapping("/roles")
    public ResponseEntity<List<Map<String, Object>>> getRolesMatrix() {
        return ResponseEntity.ok(List.of(
            Map.of(
                "role", "ADMIN",
                "title", "System Administrator",
                "permissions", List.of(
                    "Full Student CRUD, Activation & Password Reset",
                    "Full Teacher Management & Course Assignment",
                    "Course & Department Management",
                    "Attendance & Examination Marks Oversight",
                    "All Institutional PDF/Excel Reports",
                    "User Account Management & Audit Logs"
                )
            ),
            Map.of(
                "role", "TEACHER",
                "title", "Faculty / Teacher",
                "permissions", List.of(
                    "Register New Students & Edit Student Details",
                    "Search & Filter Student Profiles",
                    "View Assigned Courses & Enrolled Rosters",
                    "Mark & Update Course Attendance",
                    "Enter & Update Student Examination Marks",
                    "View Student & Course Reports"
                )
            ),
            Map.of(
                "role", "STUDENT",
                "title", "Student",
                "permissions", List.of(
                    "View Own Personal Profile",
                    "View Enrolled Courses",
                    "View Own Attendance History & Percentage",
                    "View Own Examination Marks & Grades",
                    "Export Own Academic Reports & Notifications"
                )
            )
        ));
    }
}
