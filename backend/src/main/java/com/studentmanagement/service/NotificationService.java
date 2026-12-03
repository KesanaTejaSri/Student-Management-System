package com.studentmanagement.service;

import com.studentmanagement.entity.Notification;
import com.studentmanagement.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void notifyRole(String targetRole, String severity, String title, String message) {
        notificationRepository.save(new Notification(targetRole, null, severity, title, message));
    }

    @Transactional
    public void notifyUser(Long targetUserId, String severity, String title, String message) {
        notificationRepository.save(new Notification(null, targetUserId, severity, title, message));
    }

    @Transactional
    public void markAsRead(Long id) {
        notificationRepository.findById(id).ifPresent(n -> {
            n.setRead(true);
            notificationRepository.save(n);
        });
    }
}
