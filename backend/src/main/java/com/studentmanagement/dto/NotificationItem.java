package com.studentmanagement.dto;

import java.time.LocalDate;

public record NotificationItem(
    String id,
    Long persistentId,
    String severity,
    String title,
    String message,
    LocalDate date,
    boolean read
) {}
