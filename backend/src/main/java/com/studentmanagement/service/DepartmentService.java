package com.studentmanagement.service;

import com.studentmanagement.dto.DepartmentRequest;
import com.studentmanagement.dto.DepartmentResponse;
import com.studentmanagement.entity.Department;
import com.studentmanagement.exception.DuplicateResourceException;
import com.studentmanagement.exception.ResourceNotFoundException;
import com.studentmanagement.repository.DepartmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final AuditLogService auditLogService;

    public DepartmentService(DepartmentRepository departmentRepository, AuditLogService auditLogService) {
        this.departmentRepository = departmentRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAllDepartments(boolean activeOnly) {
        List<Department> list = activeOnly
            ? departmentRepository.findByActiveTrueOrderByNameAsc()
            : departmentRepository.findAllByOrderByNameAsc();
        return list.stream().map(this::toResponse).toList();
    }

    @Transactional
    public DepartmentResponse createDepartment(DepartmentRequest request) {
        String code = request.code().trim().toUpperCase();
        String name = request.name().trim();

        if (departmentRepository.existsByCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Department code already exists: " + code);
        }
        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Department name already exists: " + name);
        }

        Department dept = new Department(
            code,
            name,
            request.headOfDepartment() != null ? request.headOfDepartment().trim() : null,
            request.description() != null ? request.description().trim() : null,
            request.active() == null || request.active()
        );
        dept = departmentRepository.save(dept);
        auditLogService.log("DEPARTMENT_CREATED", "DEPARTMENT", String.valueOf(dept.getId()), "Created department " + code + " - " + name);
        return toResponse(dept);
    }

    @Transactional
    public DepartmentResponse updateDepartment(Long id, DepartmentRequest request) {
        Department dept = departmentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));
        String code = request.code().trim().toUpperCase();
        String name = request.name().trim();

        if (departmentRepository.existsByCodeIgnoreCaseAndIdNot(code, id)) {
            throw new DuplicateResourceException("Department code already exists: " + code);
        }
        if (departmentRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("Department name already exists: " + name);
        }

        dept.setCode(code);
        dept.setName(name);
        dept.setHeadOfDepartment(request.headOfDepartment() != null ? request.headOfDepartment().trim() : null);
        dept.setDescription(request.description() != null ? request.description().trim() : null);
        if (request.active() != null) {
            dept.setActive(request.active());
        }
        dept = departmentRepository.save(dept);
        auditLogService.log("DEPARTMENT_UPDATED", "DEPARTMENT", String.valueOf(id), "Updated department " + code);
        return toResponse(dept);
    }

    @Transactional
    public void deleteDepartment(Long id) {
        Department dept = departmentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));
        departmentRepository.delete(dept);
        auditLogService.log("DEPARTMENT_DELETED", "DEPARTMENT", String.valueOf(id), "Deleted department " + dept.getCode());
    }

    private DepartmentResponse toResponse(Department d) {
        return new DepartmentResponse(d.getId(), d.getCode(), d.getName(), d.getHeadOfDepartment(), d.getDescription(), d.isActive(), d.getCreatedAt());
    }
}
