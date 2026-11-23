-- Migration: 007_medical_operations.sql
-- Module: Medical Officer Operations, Clinical Records, Assessments, Appointments, Medications, Treatments, Emergencies & Referrals
-- Database: jaildatabase

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Safely enhance existing medicalrecord table
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'medicalrecord' AND COLUMN_NAME = 'prison_id');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE medicalrecord ADD COLUMN prison_id INT NOT NULL DEFAULT 1 AFTER inmate_id, ADD CONSTRAINT fk_medrec_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'medicalrecord' AND COLUMN_NAME = 'assigned_medical_officer_id');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE medicalrecord ADD COLUMN assigned_medical_officer_id INT NULL AFTER prison_id, ADD CONSTRAINT fk_medrec_officer FOREIGN KEY (assigned_medical_officer_id) REFERENCES staff(staff_id) ON DELETE SET NULL ON UPDATE CASCADE;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'medicalrecord' AND COLUMN_NAME = 'record_reference');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE medicalrecord ADD COLUMN record_reference VARCHAR(60) NULL AFTER medical_record_id, ADD UNIQUE INDEX uq_medrec_ref (record_reference);', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'medicalrecord' AND COLUMN_NAME = 'status');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE medicalrecord ADD COLUMN status VARCHAR(30) NOT NULL DEFAULT "ACTIVE" AFTER medical_notes;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'medicalrecord' AND COLUMN_NAME = 'created_at');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE medicalrecord ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER record_date;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

-- 2. Health Assessments table
CREATE TABLE IF NOT EXISTS medical_assessment (
  assessment_id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_reference VARCHAR(60) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  assessed_by INT NOT NULL,
  assessment_date DATE NOT NULL,
  general_observations TEXT NULL,
  clinical_history TEXT NULL,
  examination_findings TEXT NULL,
  assessment_summary TEXT NOT NULL,
  recommended_followup TEXT NULL,
  next_review_date DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_medassess_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medassess_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medassess_staff FOREIGN KEY (assessed_by) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_assess_inmate (inmate_id),
  INDEX idx_assess_date (assessment_date),
  INDEX idx_assess_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Medical Appointments table
CREATE TABLE IF NOT EXISTS medical_appointment (
  appointment_id INT AUTO_INCREMENT PRIMARY KEY,
  appointment_reference VARCHAR(60) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  medical_officer_id INT NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  appointment_type VARCHAR(60) NOT NULL DEFAULT 'ROUTINE_CHECKUP',
  status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED',
  cancellation_reason VARCHAR(255) NULL,
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_medapp_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medapp_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medapp_officer FOREIGN KEY (medical_officer_id) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_app_inmate (inmate_id),
  INDEX idx_app_date (appointment_date),
  INDEX idx_app_status (status),
  INDEX idx_app_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Medication Management table
CREATE TABLE IF NOT EXISTS medical_medication (
  medication_id INT AUTO_INCREMENT PRIMARY KEY,
  medication_reference VARCHAR(60) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  prescribed_by INT NOT NULL,
  medication_name VARCHAR(150) NOT NULL,
  dosage VARCHAR(100) NOT NULL,
  frequency VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  review_date DATE NULL,
  remarks TEXT NULL,
  administration_log TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_medmed_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medmed_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medmed_staff FOREIGN KEY (prescribed_by) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_med_inmate (inmate_id),
  INDEX idx_med_status (status),
  INDEX idx_med_review (review_date),
  INDEX idx_med_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Treatment Records table
CREATE TABLE IF NOT EXISTS medical_treatment (
  treatment_id INT AUTO_INCREMENT PRIMARY KEY,
  treatment_reference VARCHAR(60) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  medical_officer_id INT NOT NULL,
  treatment_category VARCHAR(100) NOT NULL,
  diagnosis TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'IN_PROGRESS',
  follow_up_date DATE NULL,
  treatment_notes TEXT NULL,
  progress_updates TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_medtreat_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medtreat_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medtreat_officer FOREIGN KEY (medical_officer_id) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_treat_inmate (inmate_id),
  INDEX idx_treat_status (status),
  INDEX idx_treat_followup (follow_up_date),
  INDEX idx_treat_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Emergency Medical Cases table
CREATE TABLE IF NOT EXISTS medical_emergency (
  emergency_id INT AUTO_INCREMENT PRIMARY KEY,
  emergency_reference VARCHAR(60) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  reported_by INT NOT NULL,
  assigned_officer_id INT NULL,
  location VARCHAR(100) NOT NULL,
  reported_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  emergency_category VARCHAR(100) NOT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'HIGH',
  status VARCHAR(30) NOT NULL DEFAULT 'REPORTED',
  initial_assessment TEXT NULL,
  treatment_provided TEXT NULL,
  resolution_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_medemerg_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medemerg_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medemerg_repstaff FOREIGN KEY (reported_by) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_medemerg_asgstaff FOREIGN KEY (assigned_officer_id) REFERENCES staff(staff_id) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_emerg_inmate (inmate_id),
  INDEX idx_emerg_status (status),
  INDEX idx_emerg_priority (priority),
  INDEX idx_emerg_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Hospital Referrals table
CREATE TABLE IF NOT EXISTS medical_referral (
  referral_id INT AUTO_INCREMENT PRIMARY KEY,
  referral_reference VARCHAR(60) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  referred_by INT NOT NULL,
  hospital_name VARCHAR(150) NOT NULL,
  referral_date DATE NOT NULL,
  appointment_date DATE NULL,
  reason_for_referral TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  follow_up_requirements TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_medref_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medref_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_medref_staff FOREIGN KEY (referred_by) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_ref_inmate (inmate_id),
  INDEX idx_ref_status (status),
  INDEX idx_ref_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Medical Notifications table
CREATE TABLE IF NOT EXISTS medical_notifications (
  notification_id INT AUTO_INCREMENT PRIMARY KEY,
  prison_id INT NOT NULL DEFAULT 1,
  staff_id INT NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'GENERAL',
  priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_mednotif_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_mednotif_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_notif_staff (staff_id),
  INDEX idx_notif_read (is_read),
  INDEX idx_notif_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
