package com.studentmanagement.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "notifications",
    indexes = {
        @Index(name = "idx_notifications_user", columnList = "target_user_id"),
        @Index(name = "idx_notifications_role", columnList = "target_role")
    }
)
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "target_role", length = 30)
    private String targetRole;

    @Column(name = "target_user_id")
    private Long targetUserId;

    @Column(nullable = false, length = 20)
    private String severity = "info";

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, length = 500)
    private String message;

    @Column(name = "is_read", nullable = false)
    private boolean read = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
    }

    public Notification() {}

    public Notification(String targetRole, Long targetUserId, String severity, String title, String message) {
        this.targetRole = targetRole;
        this.targetUserId = targetUserId;
        this.severity = severity;
        this.title = title;
        this.message = message;
        this.read = false;
    }

    public Long getId() { return id; }
    public String getTargetRole() { return targetRole; }
    public Long getTargetUserId() { return targetUserId; }
    public String getSeverity() { return severity; }
    public String getTitle() { return title; }
    public String getMessage() { return message; }
    public boolean isRead() { return read; }
    public void setRead(boolean read) { this.read = read; }
    public Instant getCreatedAt() { return createdAt; }
}
