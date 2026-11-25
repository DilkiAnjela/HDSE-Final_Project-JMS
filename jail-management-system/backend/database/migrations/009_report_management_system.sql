-- ============================================================================
-- Migration 009: Centralized Role-Based Report Management System
-- Database: jaildatabase
-- Date: 2026-11-25
-- Description: Creates the central `reports` table for metadata, generation
--              tracking, and secure storage references across all 5 JMS roles.
-- ============================================================================

USE jaildatabase;

CREATE TABLE IF NOT EXISTS reports (
    report_id INT AUTO_INCREMENT PRIMARY KEY,
    report_type VARCHAR(100) NOT NULL,
    report_title VARCHAR(200) NOT NULL,
    generated_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_from DATE NULL,
    date_to DATE NULL,
    file_name VARCHAR(255) NULL,
    file_url VARCHAR(500) NULL,
    file_type ENUM('PDF', 'XLSX', 'CSV') NULL,
    status ENUM(
        'GENERATING',
        'COMPLETED',
        'FAILED',
        'EXPIRED'
    ) NOT NULL DEFAULT 'GENERATING',
    description TEXT NULL,
    staff_id INT NULL,
    prison_id INT NULL,
    user_account_id INT NOT NULL,
    generated_by_role VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_reports_type (report_type),
    INDEX idx_reports_generated_date (generated_date),
    INDEX idx_reports_staff (staff_id),
    INDEX idx_reports_prison (prison_id),
    INDEX idx_reports_account (user_account_id),
    INDEX idx_reports_status (status),

    CONSTRAINT fk_reports_staff FOREIGN KEY (staff_id) 
        REFERENCES staff(staff_id) 
        ON DELETE SET NULL 
        ON UPDATE CASCADE,

    CONSTRAINT fk_reports_prison FOREIGN KEY (prison_id) 
        REFERENCES prison(prison_id) 
        ON DELETE SET NULL 
        ON UPDATE CASCADE,

    CONSTRAINT fk_reports_user_account FOREIGN KEY (user_account_id) 
        REFERENCES useraccount(user_id) 
        ON DELETE RESTRICT 
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
