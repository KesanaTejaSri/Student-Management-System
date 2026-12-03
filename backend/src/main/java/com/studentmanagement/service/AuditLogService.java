package com.studentmanagement.service;

import com.studentmanagement.entity.AuditLog;
import com.studentmanagement.repository.AuditLogRepository;
import com.studentmanagement.security.CustomUserDetails;
import com.studentmanagement.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void log(String action, String targetType, String targetId, String details) {
        CustomUserDetails actor = SecurityUtils.getCurrentUserOrNull();
        logWithActor(
            actor != null ? actor.getId() : null,
            actor != null ? actor.getEmail() : "system",
            actor != null ? actor.getRole().name() : "PUBLIC",
            action,
            targetType,
            targetId,
            details
        );
    }

    @Transactional
    public void logWithActor(
        Long actorUserId,
        String actorEmail,
        String actorRole,
        String action,
        String targetType,
        String targetId,
        String details
    ) {
        auditLogRepository.save(new AuditLog(actorUserId, actorEmail, actorRole, action, targetType, targetId, details));
    }

    @Transactional(readOnly = true)
    public List<AuditLog> getRecentLogs() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDescIdDesc();
    }
}
