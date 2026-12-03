-- ============================================================================
-- Non-Destructive Role & Feature Upgrade Migration (MySQL 8.x Compatible)
-- Preserves all existing users, students, faculty, courses, attendance & marks
-- ============================================================================

USE student_management_db;

-- 1. Drop old role constraint first, migrate FACULTY -> TEACHER, then add updated constraint
SET @chk_exists = (
    SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = 'student_management_db'
      AND TABLE_NAME = 'users'
      AND CONSTRAINT_NAME = 'chk_users_role'
);
SET @sql_drop_chk = IF(@chk_exists > 0, 'ALTER TABLE users DROP CHECK chk_users_role', 'SELECT 1');
PREPARE stmt FROM @sql_drop_chk;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE users SET role = 'TEACHER' WHERE role = 'FACULTY';

ALTER TABLE users
    ADD CONSTRAINT chk_users_role CHECK (role IN ('ADMIN', 'TEACHER', 'FACULTY', 'STUDENT'));

-- 2. Departments table
CREATE TABLE IF NOT EXISTS departments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    head_of_department VARCHAR(150) NULL,
    description VARCHAR(500) NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_departments_code UNIQUE (code),
    CONSTRAINT uk_departments_name UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO departments (code, name, head_of_department, description, active) VALUES
('CSE', 'Computer Science', 'Dr. Ananya Sharma', 'Core computing, algorithms, software engineering, and systems.', TRUE),
('IT', 'Information Technology', 'Prof. Rajesh Kumar', 'Web engineering, enterprise networks, and cloud platforms.', TRUE),
('DS', 'Data Science', 'Dr. Meera Nair', 'Statistics, machine learning, and big data analytics.', TRUE),
('ECE', 'Electronics', NULL, 'Digital systems, embedded computing, and communication.', TRUE),
('MATH', 'Mathematics', NULL, 'Discrete mathematics, linear algebra, and applied analysis.', TRUE);

-- 3. Helper procedure for idempotent column additions in MySQL 8.0
DROP PROCEDURE IF EXISTS add_col_if_missing;
DELIMITER $$
CREATE PROCEDURE add_col_if_missing(IN tbl VARCHAR(64), IN col VARCHAR(64), IN def VARCHAR(255))
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = 'student_management_db' AND TABLE_NAME = tbl AND COLUMN_NAME = col
    ) THEN
        SET @q = CONCAT('ALTER TABLE `', tbl, '` ADD COLUMN `', col, '` ', def);
        PREPARE s FROM @q;
        EXECUTE s;
        DEALLOCATE PREPARE s;
    END IF;
END$$
DELIMITER ;

CALL add_col_if_missing('students', 'gender', 'VARCHAR(20) NULL');
CALL add_col_if_missing('students', 'semester', 'VARCHAR(30) NULL');
CALL add_col_if_missing('students', 'guardian_name', 'VARCHAR(150) NULL');
CALL add_col_if_missing('students', 'guardian_phone', 'VARCHAR(30) NULL');
CALL add_col_if_missing('students', 'photo_url', 'MEDIUMTEXT NULL');
CALL add_col_if_missing('students', 'registered_by_user_id', 'BIGINT NULL');

CALL add_col_if_missing('faculty', 'phone', 'VARCHAR(30) NULL');
CALL add_col_if_missing('faculty', 'designation', 'VARCHAR(100) NULL');

CALL add_col_if_missing('courses', 'description', 'VARCHAR(500) NULL');

DROP PROCEDURE IF EXISTS add_col_if_missing;

-- 4. Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    actor_user_id BIGINT NULL,
    actor_email VARCHAR(150) NULL,
    actor_role VARCHAR(30) NULL,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50) NULL,
    target_id VARCHAR(50) NULL,
    details VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_audit_created_at (created_at),
    INDEX idx_audit_action (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Persistent Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    target_role VARCHAR(30) NULL,
    target_user_id BIGINT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'info',
    title VARCHAR(150) NOT NULL,
    message VARCHAR(500) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_notifications_user (target_user_id),
    INDEX idx_notifications_role (target_role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
