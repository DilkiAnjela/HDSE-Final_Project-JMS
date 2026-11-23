-- Migration: 003_password_reset_enhancement.sql
-- Module: Password Reset Security & Auditing
-- Database: jaildatabase

-- 1. Ensure password_reset_tokens table exists with complete schema
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  reset_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  is_used TINYINT(1) DEFAULT 0,
  used_at DATETIME NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES useraccount(user_id) ON DELETE CASCADE,
  INDEX idx_reset_token (token_hash),
  INDEX idx_reset_expires (expires_at),
  INDEX idx_reset_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Safely add used_at column if the table already existed without it
SET @col_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'password_reset_tokens'
      AND COLUMN_NAME = 'used_at'
);

SET @sql_col = IF(@col_exists = 0,
    'ALTER TABLE password_reset_tokens ADD COLUMN used_at DATETIME NULL DEFAULT NULL AFTER is_used;',
    'SELECT "Column used_at already exists" AS message;'
);

PREPARE stmt_col FROM @sql_col;
EXECUTE stmt_col;
DEALLOCATE PREPARE stmt_col;
