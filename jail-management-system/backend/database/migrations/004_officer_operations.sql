-- Migration: 004_officer_operations.sql
-- Module: Prison Officer Operations, Inmates, Cells, Roll Call, Visits, Incidents & Transfers
-- Database: jaildatabase

-- 1. Prison Institutions table
CREATE TABLE IF NOT EXISTS prison (
  prison_id INT AUTO_INCREMENT PRIMARY KEY,
  prison_code VARCHAR(30) NOT NULL UNIQUE,
  prison_name VARCHAR(150) NOT NULL,
  location VARCHAR(150) NOT NULL,
  security_level VARCHAR(50) NOT NULL DEFAULT 'MAXIMUM',
  capacity INT NOT NULL DEFAULT 500,
  contact_number VARCHAR(20) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_prison_code (prison_code),
  INDEX idx_prison_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Safely add prison_id column to staff if not already present
SET @prison_col_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'staff' 
      AND COLUMN_NAME = 'prison_id'
);
SET @sql_prison_col = IF(@prison_col_exists = 0,
    'ALTER TABLE staff ADD COLUMN prison_id INT NULL AFTER department, ADD CONSTRAINT fk_staff_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE SET NULL ON UPDATE CASCADE;',
    'SELECT "Column prison_id already exists" AS message;'
);
PREPARE stmt_pcol FROM @sql_prison_col;
EXECUTE stmt_pcol;
DEALLOCATE PREPARE stmt_pcol;

-- 3. Cell Accommodation Units table
CREATE TABLE IF NOT EXISTS cell (
  cell_id INT AUTO_INCREMENT PRIMARY KEY,
  prison_id INT NOT NULL,
  block_name VARCHAR(50) NOT NULL,
  cell_number VARCHAR(20) NOT NULL,
  cell_type VARCHAR(50) NOT NULL DEFAULT 'STANDARD',
  capacity INT NOT NULL DEFAULT 4,
  current_occupancy INT NOT NULL DEFAULT 0,
  security_level VARCHAR(50) NOT NULL DEFAULT 'MEDIUM',
  status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
  remarks VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cell_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE,
  UNIQUE KEY uk_prison_cell (prison_id, block_name, cell_number),
  INDEX idx_cell_prison (prison_id),
  INDEX idx_cell_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Inmates / Prisoners Master table
CREATE TABLE IF NOT EXISTS inmate (
  inmate_id INT AUTO_INCREMENT PRIMARY KEY,
  inmate_number VARCHAR(30) NOT NULL UNIQUE,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  national_id VARCHAR(20) NULL,
  date_of_birth DATE NOT NULL,
  gender VARCHAR(20) NOT NULL,
  admission_date DATE NOT NULL,
  prison_id INT NOT NULL,
  cell_id INT NULL,
  security_classification VARCHAR(50) NOT NULL DEFAULT 'MEDIUM',
  category VARCHAR(50) NOT NULL DEFAULT 'CONVICTED',
  legal_status VARCHAR(50) NOT NULL DEFAULT 'SENTENCED',
  offense VARCHAR(255) NULL,
  sentence_duration VARCHAR(100) NULL,
  inmate_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  emergency_contact_name VARCHAR(100) NULL,
  emergency_contact_phone VARCHAR(20) NULL,
  remarks TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_inmate_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE RESTRICT,
  CONSTRAINT fk_inmate_cell FOREIGN KEY (cell_id) REFERENCES cell(cell_id) ON DELETE SET NULL,
  INDEX idx_inmate_number (inmate_number),
  INDEX idx_inmate_prison (prison_id),
  INDEX idx_inmate_status (inmate_status),
  INDEX idx_inmate_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Cell Assignment records
CREATE TABLE IF NOT EXISTS cell_assignment (
  assignment_id INT AUTO_INCREMENT PRIMARY KEY,
  inmate_id INT NOT NULL,
  cell_id INT NOT NULL,
  assigned_date DATE NOT NULL,
  assigned_by INT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  remarks VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_assign_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE,
  CONSTRAINT fk_assign_cell FOREIGN KEY (cell_id) REFERENCES cell(cell_id) ON DELETE CASCADE,
  CONSTRAINT fk_assign_staff FOREIGN KEY (assigned_by) REFERENCES staff(staff_id) ON DELETE SET NULL,
  INDEX idx_assign_inmate (inmate_id),
  INDEX idx_assign_cell (cell_id),
  INDEX idx_assign_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Admission Records table
CREATE TABLE IF NOT EXISTS admission (
  admission_id INT AUTO_INCREMENT PRIMARY KEY,
  admission_number VARCHAR(30) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL,
  admission_date DATE NOT NULL,
  admission_time TIME NOT NULL,
  admission_type VARCHAR(50) NOT NULL DEFAULT 'NEW_COURT_COMMITTAL',
  cell_id INT NULL,
  recorded_by INT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
  court_reference VARCHAR(100) NULL,
  remarks TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_adm_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE,
  CONSTRAINT fk_adm_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE RESTRICT,
  CONSTRAINT fk_adm_cell FOREIGN KEY (cell_id) REFERENCES cell(cell_id) ON DELETE SET NULL,
  CONSTRAINT fk_adm_staff FOREIGN KEY (recorded_by) REFERENCES staff(staff_id) ON DELETE SET NULL,
  INDEX idx_adm_date (admission_date),
  INDEX idx_adm_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Prisoner Release Records table
CREATE TABLE IF NOT EXISTS releases (
  release_id INT AUTO_INCREMENT PRIMARY KEY,
  release_number VARCHAR(30) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL,
  release_date DATE NOT NULL,
  release_time TIME NULL,
  release_type VARCHAR(50) NOT NULL DEFAULT 'DISCHARGE',
  authorized_by VARCHAR(100) NOT NULL,
  recorded_by INT NULL,
  destination VARCHAR(150) NULL,
  remarks TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rel_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE,
  CONSTRAINT fk_rel_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE RESTRICT,
  CONSTRAINT fk_rel_staff FOREIGN KEY (recorded_by) REFERENCES staff(staff_id) ON DELETE SET NULL,
  INDEX idx_rel_date (release_date),
  INDEX idx_rel_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Inter-Prison Transfers table
CREATE TABLE IF NOT EXISTS prison_transfer (
  transfer_id INT AUTO_INCREMENT PRIMARY KEY,
  transfer_reference VARCHAR(50) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  from_prison_id INT NOT NULL,
  to_prison_id INT NOT NULL,
  request_date DATE NOT NULL,
  scheduled_date DATE NULL,
  transfer_reason VARCHAR(255) NOT NULL,
  requested_by INT NULL,
  transfer_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
  remarks TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_trf_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE,
  CONSTRAINT fk_trf_from FOREIGN KEY (from_prison_id) REFERENCES prison(prison_id) ON DELETE RESTRICT,
  CONSTRAINT fk_trf_to FOREIGN KEY (to_prison_id) REFERENCES prison(prison_id) ON DELETE RESTRICT,
  CONSTRAINT fk_trf_staff FOREIGN KEY (requested_by) REFERENCES staff(staff_id) ON DELETE SET NULL,
  INDEX idx_trf_status (transfer_status),
  INDEX idx_trf_date (request_date),
  INDEX idx_trf_from (from_prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Daily Roll Call / Headcount Records table
CREATE TABLE IF NOT EXISTS daily_roll_call (
  roll_call_id INT AUTO_INCREMENT PRIMARY KEY,
  roll_call_date DATE NOT NULL,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL,
  cell_id INT NULL,
  shift VARCHAR(20) NOT NULL DEFAULT 'MORNING',
  attendance_status VARCHAR(30) NOT NULL DEFAULT 'PRESENT',
  remarks VARCHAR(255) NULL,
  recorded_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_rc_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE,
  CONSTRAINT fk_rc_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE,
  CONSTRAINT fk_rc_cell FOREIGN KEY (cell_id) REFERENCES cell(cell_id) ON DELETE SET NULL,
  CONSTRAINT fk_rc_staff FOREIGN KEY (recorded_by) REFERENCES staff(staff_id) ON DELETE RESTRICT,
  UNIQUE KEY uk_rollcall_entry (roll_call_date, inmate_id, shift),
  INDEX idx_rc_date_prison (roll_call_date, prison_id),
  INDEX idx_rc_status (attendance_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Visitors Master table
CREATE TABLE IF NOT EXISTS visitor (
  visitor_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  id_type VARCHAR(30) NOT NULL DEFAULT 'NIC',
  id_number VARCHAR(50) NOT NULL UNIQUE,
  phone VARCHAR(20) NULL,
  address TEXT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_visitor_id_num (id_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Visitor Log records
CREATE TABLE IF NOT EXISTS visit_log (
  visit_id INT AUTO_INCREMENT PRIMARY KEY,
  visit_reference VARCHAR(50) NOT NULL UNIQUE,
  visitor_id INT NOT NULL,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL,
  relationship VARCHAR(50) NOT NULL,
  visit_date DATE NOT NULL,
  visit_time TIME NULL,
  check_in_time TIME NULL,
  check_out_time TIME NULL,
  visitor_pass_number VARCHAR(50) NULL,
  visit_status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
  recorded_by INT NOT NULL,
  remarks VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_vlog_visitor FOREIGN KEY (visitor_id) REFERENCES visitor(visitor_id) ON DELETE CASCADE,
  CONSTRAINT fk_vlog_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE,
  CONSTRAINT fk_vlog_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE RESTRICT,
  CONSTRAINT fk_vlog_staff FOREIGN KEY (recorded_by) REFERENCES staff(staff_id) ON DELETE RESTRICT,
  INDEX idx_vlog_date (visit_date),
  INDEX idx_vlog_prison (prison_id),
  INDEX idx_vlog_status (visit_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Security & Disciplinary Incident Reports table
CREATE TABLE IF NOT EXISTS incident_report (
  incident_id INT AUTO_INCREMENT PRIMARY KEY,
  incident_reference VARCHAR(50) NOT NULL UNIQUE,
  incident_date DATE NOT NULL,
  incident_time TIME NOT NULL,
  prison_id INT NOT NULL,
  location VARCHAR(150) NOT NULL,
  incident_category VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
  description TEXT NOT NULL,
  inmate_id INT NULL,
  involved_staff VARCHAR(255) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'REPORTED',
  reported_by INT NOT NULL,
  action_taken TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_inc_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE RESTRICT,
  CONSTRAINT fk_inc_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE SET NULL,
  CONSTRAINT fk_inc_staff FOREIGN KEY (reported_by) REFERENCES staff(staff_id) ON DELETE RESTRICT,
  INDEX idx_inc_date (incident_date),
  INDEX idx_inc_status (status),
  INDEX idx_inc_severity (severity),
  INDEX idx_inc_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Officer Assigned Duty Tasks table
CREATE TABLE IF NOT EXISTS officer_tasks (
  task_id INT AUTO_INCREMENT PRIMARY KEY,
  staff_id INT NOT NULL,
  prison_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  due_date DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_task_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE CASCADE,
  CONSTRAINT fk_task_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE,
  INDEX idx_task_staff (staff_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Officer Notifications table
CREATE TABLE IF NOT EXISTS officer_notifications (
  notification_id INT AUTO_INCREMENT PRIMARY KEY,
  recipient_staff_id INT NULL,
  prison_id INT NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) NOT NULL DEFAULT 'INFO',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  link VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_staff FOREIGN KEY (recipient_staff_id) REFERENCES staff(staff_id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE,
  INDEX idx_notif_recipient (recipient_staff_id, is_read),
  INDEX idx_notif_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
