-- Migration: 002_add_totp_replay_protection.sql
-- Module: Two-Factor Authentication Replay Protection (RFC 6238)
-- Database: jaildatabase

USE jaildatabase;

-- Add last_totp_timestep to useraccount if not present
SET @col_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'useraccount' 
      AND COLUMN_NAME = 'last_totp_timestep'
);

SET @sql_add_col = IF(@col_exists = 0,
    'ALTER TABLE useraccount ADD COLUMN last_totp_timestep INT NULL DEFAULT NULL AFTER two_factor_secret_encrypted;',
    'SELECT "Column last_totp_timestep already exists" AS message;'
);

PREPARE stmt_add_col FROM @sql_add_col;
EXECUTE stmt_add_col;
DEALLOCATE PREPARE stmt_add_col;
