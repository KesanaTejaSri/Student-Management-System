package com.studentmanagement.controller;

import com.studentmanagement.dto.AttendanceTrendPoint;
import com.studentmanagement.dto.DashboardStatsResponse;
import com.studentmanagement.dto.NotificationItem;
import com.studentmanagement.dto.StudentResponse;
import com.studentmanagement.service.DashboardService;
import com.studentmanagement.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;
    private final NotificationService notificationService;

    public DashboardController(DashboardService dashboardService, NotificationService notificationService) {
        this.dashboardService = dashboardService;
        this.notificationService = notificationService;
    }

    @GetMapping("/statistics")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<DashboardStatsResponse> getStatistics() {
        return ResponseEntity.ok(dashboardService.getStatistics());
    }

    @GetMapping("/attendance")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<List<AttendanceTrendPoint>> getAttendanceTrend(@RequestParam(defaultValue = "14") int days) {
        return ResponseEntity.ok(dashboardService.getAttendanceTrend(days));
    }

    @GetMapping("/recent-students")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<List<StudentResponse>> getRecentStudents() {
        return ResponseEntity.ok(dashboardService.getRecentStudents());
    }

    @GetMapping("/notifications")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY', 'STUDENT')")
    public ResponseEntity<List<NotificationItem>> getNotifications() {
        return ResponseEntity.ok(dashboardService.getNotifications());
    }

    @PatchMapping("/notifications/{id}/read")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY', 'STUDENT')")
    public ResponseEntity<Map<String, String>> markNotificationRead(@PathVariable Long id) {
        notificationService.markAsRead(id);
        return ResponseEntity.ok(Map.of("message", "Notification marked as read"));
    }
}
