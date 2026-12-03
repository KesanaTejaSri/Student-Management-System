package com.studentmanagement.controller;

import com.studentmanagement.dto.AttendanceRequest;
import com.studentmanagement.dto.AttendanceResponse;
import com.studentmanagement.dto.BulkAttendanceRequest;
import com.studentmanagement.dto.StudentAttendanceSummaryResponse;
import com.studentmanagement.entity.AttendanceStatus;
import com.studentmanagement.service.AttendanceService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<AttendanceResponse> recordAttendance(@Valid @RequestBody AttendanceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(attendanceService.recordAttendance(request));
    }

    @PostMapping("/bulk")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<List<AttendanceResponse>> recordBulkAttendance(@Valid @RequestBody BulkAttendanceRequest request) {
        return ResponseEntity.ok(attendanceService.recordBulkAttendance(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<AttendanceResponse> updateAttendance(@PathVariable Long id, @RequestBody Map<String, AttendanceStatus> body) {
        return ResponseEntity.ok(attendanceService.updateAttendance(id, body.get("status")));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<List<AttendanceResponse>> getAttendance(
        @RequestParam(required = false) Long courseId,
        @RequestParam(required = false) Long studentId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(attendanceService.getAttendance(courseId, studentId, date));
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY', 'STUDENT')")
    public ResponseEntity<StudentAttendanceSummaryResponse> getAttendanceByStudent(@PathVariable Long studentId) {
        return ResponseEntity.ok(attendanceService.getAttendanceByStudent(studentId));
    }

    @GetMapping("/course/{courseId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<List<AttendanceResponse>> getAttendanceByCourse(
        @PathVariable Long courseId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(attendanceService.getAttendanceByCourse(courseId, date));
    }
}
