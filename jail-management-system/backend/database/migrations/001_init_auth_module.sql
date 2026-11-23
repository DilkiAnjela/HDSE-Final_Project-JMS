-- Migration: 001_init_auth_module.sql
-- Module: Authentication & Staff Accounts
-- Database: jaildatabase

-- 1. Ensure foreign key constraint between useraccount and staff
-- Check and safely add foreign key if not already present
SET @fk_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
    WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'useraccount'
      AND CONSTRAINT_NAME = 'fk_useraccount_staff'
);

SET @sql_fk = IF(@fk_exists = 0,
    'ALTER TABLE useraccount ADD CONSTRAINT fk_useraccount_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE;',
    'SELECT "Foreign key fk_useraccount_staff already exists" AS message;'
);

PREPARE stmt_fk FROM @sql_fk;
EXECUTE stmt_fk;
DEALLOCATE PREPARE stmt_fk;

-- 2. Create email_outbox table for resilient asynchronous/reliable email delivery
CREATE TABLE IF NOT EXISTS email_outbox (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    recipient VARCHAR(150) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body_html TEXT NOT NULL,
    body_text TEXT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    attempts INT NOT NULL DEFAULT 0,
    error_message TEXT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    sent_at DATETIME NULL,
    INDEX idx_email_status (status),
    INDEX idx_email_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
