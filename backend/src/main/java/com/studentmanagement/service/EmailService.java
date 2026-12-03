package com.studentmanagement.service;

import com.studentmanagement.exception.BadRequestException;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String mailFrom;

    public EmailService(
        ObjectProvider<JavaMailSender> mailSenderProvider,
        @Value("${spring.mail.host:}") String mailHost,
        @Value("${app.mail.from:no-reply@educore.edu}") String mailFrom
    ) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.mailHost = mailHost;
        this.mailFrom = mailFrom;
    }

    public boolean isSmtpConfigured() {
        return mailSender != null && mailHost != null && !mailHost.isBlank();
    }

    public void sendPasswordResetEmail(String toEmail, String fullName, String resetLink) {
        if (!isSmtpConfigured()) {
            throw new BadRequestException(
                "SMTP email service is not configured. Please set MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, and MAIL_FROM environment variables on the backend server to enable password reset email delivery."
            );
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(mailFrom);
            helper.setTo(toEmail);
            helper.setSubject("EduCore SMS — Password Reset Request");
            helper.setText(buildEmailHtml(fullName, resetLink), true);
            mailSender.send(message);
        } catch (MessagingException | MailException ex) {
            throw new BadRequestException("Failed to send password reset email: " + ex.getMessage());
        }
    }

    private String buildEmailHtml(String fullName, String resetLink) {
        return """
            <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
              <h2 style="color: #1e40af; margin-top: 0;">Reset Your EduCore Password</h2>
              <p>Hello %s,</p>
              <p>We received a request to reset the password for your Student Management System account. Click the button below to choose a new password (this link expires in 30 minutes):</p>
              <p style="margin: 24px 0;">
                <a href="%s" style="background: #2563eb; color: #ffffff; padding: 12px 22px; border-radius: 8px; text-decoration: none; font-weight: bold;">Reset Password</a>
              </p>
              <p style="color: #64748b; font-size: 13px;">If you did not request a password reset, you can safely ignore this email.</p>
            </div>
            """.formatted(fullName, resetLink);
    }
}
