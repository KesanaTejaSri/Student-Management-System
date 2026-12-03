package com.studentmanagement.repository;

import com.studentmanagement.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("""
        SELECT n FROM Notification n
        WHERE (n.targetUserId = :userId)
           OR (n.targetUserId IS NULL AND (n.targetRole IS NULL OR UPPER(n.targetRole) = UPPER(:role)))
        ORDER BY n.createdAt DESC, n.id DESC
    """)
    List<Notification> findForUser(@Param("userId") Long userId, @Param("role") String role);
}
