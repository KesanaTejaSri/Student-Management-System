package com.studentmanagement.controller;

import com.studentmanagement.dto.MarksRequest;
import com.studentmanagement.dto.MarksResponse;
import com.studentmanagement.dto.StudentMarksSummaryResponse;
import com.studentmanagement.service.MarksService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/marks")
public class MarksController {

    private final MarksService marksService;

    public MarksController(MarksService marksService) {
        this.marksService = marksService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<MarksResponse> createMarks(@Valid @RequestBody MarksRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(marksService.createMarks(request));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<List<MarksResponse>> getMarks(
        @RequestParam(required = false) Long courseId,
        @RequestParam(required = false) Long studentId,
        @RequestParam(required = false) String examType
    ) {
        return ResponseEntity.ok(marksService.getMarks(courseId, studentId, examType));
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY', 'STUDENT')")
    public ResponseEntity<StudentMarksSummaryResponse> getMarksByStudent(@PathVariable Long studentId) {
        return ResponseEntity.ok(marksService.getMarksByStudent(studentId));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<MarksResponse> updateMarks(@PathVariable Long id, @Valid @RequestBody MarksRequest request) {
        return ResponseEntity.ok(marksService.updateMarks(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER', 'FACULTY')")
    public ResponseEntity<Map<String, String>> deleteMarks(@PathVariable Long id) {
        marksService.deleteMarks(id);
        return ResponseEntity.ok(Map.of("message", "Marks record deleted successfully"));
    }
}
