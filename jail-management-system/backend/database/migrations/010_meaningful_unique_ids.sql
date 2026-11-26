-- ============================================================================
-- Migration 010: Standardized Meaningful, Unique, Auto-Incrementing IDs
-- Date: 2026-11-26
-- Description: 
--   1. Creates centralized `id_sequences` table for transactional atomic code generation.
--   2. Adds unique human-readable code columns where missing:
--        - useraccount.user_code (UA001)
--        - courthearing.hearing_code (CH001)
--        - daily_roll_call.roll_call_code (RC001)
--        - incident.incident_code (IC001)
--        - programenrollment.enrollment_code (RE001)
--        - rehab_programme_attendance.attendance_code (RA001)
--        - reports.report_code (REP001)
--        - audit_logs.log_code (AL001)
--   3. Initializes sequence counters safely based on current max primary keys.
--   4. Populates all existing records with formatted IDs.
--   5. Preserves all existing numeric primary keys and foreign keys intact.
-- ============================================================================

-- Step 1: Create Centralized ID Sequences Table
CREATE TABLE IF NOT EXISTS id_sequences (
    sequence_id INT AUTO_INCREMENT PRIMARY KEY,
    entity_name VARCHAR(100) NOT NULL UNIQUE,
    prefix VARCHAR(20) NOT NULL,
    next_number BIGINT NOT NULL,
    padding INT NOT NULL DEFAULT 3,
    description VARCHAR(255) NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_entity_name (entity_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Step 2: Add formatted code columns where currently missing

-- useraccount: user_code
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'useraccount' AND COLUMN_NAME = 'user_code');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE useraccount ADD COLUMN user_code VARCHAR(50) NULL AFTER user_id', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- courthearing: hearing_code
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courthearing' AND COLUMN_NAME = 'hearing_code');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE courthearing ADD COLUMN hearing_code VARCHAR(50) NULL AFTER hearing_id', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- daily_roll_call: roll_call_code
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'daily_roll_call' AND COLUMN_NAME = 'roll_call_code');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE daily_roll_call ADD COLUMN roll_call_code VARCHAR(50) NULL AFTER roll_call_id', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- incident: incident_code
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'incident' AND COLUMN_NAME = 'incident_code');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE incident ADD COLUMN incident_code VARCHAR(50) NULL AFTER incident_id', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- programenrollment: enrollment_code
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'programenrollment' AND COLUMN_NAME = 'enrollment_code');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE programenrollment ADD COLUMN enrollment_code VARCHAR(50) NULL AFTER enrollment_id', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- rehab_programme_attendance: attendance_code
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'rehab_programme_attendance' AND COLUMN_NAME = 'attendance_code');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE rehab_programme_attendance ADD COLUMN attendance_code VARCHAR(50) NULL AFTER attendance_id', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- reports: report_code
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reports' AND COLUMN_NAME = 'report_code');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE reports ADD COLUMN report_code VARCHAR(50) NULL AFTER report_id', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- audit_logs: log_code
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'audit_logs' AND COLUMN_NAME = 'log_code');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE audit_logs ADD COLUMN log_code VARCHAR(50) NULL AFTER log_id', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Step 3: Populate existing records with formatted IDs
UPDATE useraccount SET user_code = CONCAT('UA', LPAD(user_id, 3, '0')) WHERE user_code IS NULL;
UPDATE courthearing SET hearing_code = CONCAT('CH', LPAD(hearing_id, 3, '0')) WHERE hearing_code IS NULL;
UPDATE daily_roll_call SET roll_call_code = CONCAT('RC', LPAD(roll_call_id, 3, '0')) WHERE roll_call_code IS NULL;
UPDATE incident SET incident_code = CONCAT('IC', LPAD(incident_id, 3, '0')) WHERE incident_code IS NULL;
UPDATE programenrollment SET enrollment_code = CONCAT('RE', LPAD(enrollment_id, 3, '0')) WHERE enrollment_code IS NULL;
UPDATE rehab_programme_attendance SET attendance_code = CONCAT('RA', LPAD(attendance_id, 3, '0')) WHERE attendance_code IS NULL;
UPDATE reports SET report_code = CONCAT('REP', LPAD(report_id, 3, '0')) WHERE report_code IS NULL;
UPDATE audit_logs SET log_code = CONCAT('AL', LPAD(log_id, 3, '0')) WHERE log_code IS NULL;

-- Step 4: Add UNIQUE constraints where applicable (ignore duplicates safely with conditional index)
SET @idx_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'useraccount' AND INDEX_NAME = 'idx_user_code_uniq');
SET @sql = IF(@idx_exists = 0, 'ALTER TABLE useraccount ADD UNIQUE INDEX idx_user_code_uniq (user_code)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @idx_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courthearing' AND INDEX_NAME = 'idx_hearing_code_uniq');
SET @sql = IF(@idx_exists = 0, 'ALTER TABLE courthearing ADD UNIQUE INDEX idx_hearing_code_uniq (hearing_code)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @idx_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'incident' AND INDEX_NAME = 'idx_incident_code_uniq');
SET @sql = IF(@idx_exists = 0, 'ALTER TABLE incident ADD UNIQUE INDEX idx_incident_code_uniq (incident_code)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @idx_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'programenrollment' AND INDEX_NAME = 'idx_enrollment_code_uniq');
SET @sql = IF(@idx_exists = 0, 'ALTER TABLE programenrollment ADD UNIQUE INDEX idx_enrollment_code_uniq (enrollment_code)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @idx_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reports' AND INDEX_NAME = 'idx_report_code_uniq');
SET @sql = IF(@idx_exists = 0, 'ALTER TABLE reports ADD UNIQUE INDEX idx_report_code_uniq (report_code)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Step 5: Initialize id_sequences with next available sequence numbers
INSERT INTO id_sequences (entity_name, prefix, next_number, padding, description)
VALUES 
    ('INMATE', 'IN', (SELECT COALESCE(MAX(inmate_id), 0) + 1 FROM inmate), 3, 'Prisoner / Inmate'),
    ('STAFF', 'ST', (SELECT COALESCE(MAX(staff_id), 0) + 1 FROM staff), 3, 'Staff Member'),
    ('USER_ACCOUNT', 'UA', (SELECT COALESCE(MAX(user_id), 0) + 1 FROM useraccount), 3, 'User Account'),
    ('PRISON', 'PR', (SELECT COALESCE(MAX(prison_id), 0) + 1 FROM prison), 3, 'Prison Facility'),
    ('CELL', 'CL', (SELECT COALESCE(MAX(cell_id), 0) + 1 FROM cell), 3, 'Cell / Accommodation Unit'),
    ('VISITOR', 'VI', (SELECT COALESCE(MAX(visitor_id), 0) + 1 FROM visitor), 3, 'Registered Visitor'),
    ('VISIT', 'VR', (SELECT COALESCE(MAX(visit_id), 0) + 1 FROM visit), 3, 'Visit Booking / Record'),
    ('INCIDENT', 'IC', (SELECT COALESCE(MAX(incident_id), 0) + 1 FROM incident), 3, 'Security Incident'),
    ('TRANSFER', 'TR', (SELECT COALESCE(MAX(transfer_id), 0) + 1 FROM prisontransfer), 3, 'Prisoner Transfer'),
    ('ROLL_CALL', 'RC', (SELECT COALESCE(MAX(roll_call_id), 0) + 1 FROM daily_roll_call), 3, 'Daily Roll Call Muster'),
    ('COURT_CASE', 'CC', (SELECT COALESCE(MAX(case_id), 0) + 1 FROM courtcase), 3, 'Court Case'),
    ('COURT_HEARING', 'CH', (SELECT COALESCE(MAX(hearing_id), 0) + 1 FROM courthearing), 3, 'Court Hearing'),
    ('LEGAL_DOCUMENT', 'LD', (SELECT COALESCE(MAX(document_id), 0) + 1 FROM legal_document), 3, 'Legal Document / Order'),
    ('LEGAL_REPRESENTATION', 'LR', (SELECT COALESCE(MAX(representation_id), 0) + 1 FROM legal_representation), 3, 'Legal Representation'),
    ('MEDICAL_RECORD', 'MR', (SELECT COALESCE(MAX(medical_record_id), 0) + 1 FROM medicalrecord), 3, 'Inmate Medical Record Dossier'),
    ('MEDICAL_APPOINTMENT', 'MA', (SELECT COALESCE(MAX(appointment_id), 0) + 1 FROM medical_appointment), 3, 'Clinical Appointment'),
    ('MEDICAL_ASSESSMENT', 'MEA', (SELECT COALESCE(MAX(assessment_id), 0) + 1 FROM medical_assessment), 3, 'Health Assessment'),
    ('MEDICAL_TREATMENT', 'MT', (SELECT COALESCE(MAX(treatment_id), 0) + 1 FROM medical_treatment), 3, 'Treatment Record'),
    ('MEDICATION', 'MED', (SELECT COALESCE(MAX(medication_id), 0) + 1 FROM medical_medication), 3, 'Medication Prescription'),
    ('MEDICAL_EMERGENCY', 'EM', (SELECT COALESCE(MAX(emergency_id), 0) + 1 FROM medical_emergency), 3, 'Emergency Medical Case'),
    ('MEDICAL_REFERRAL', 'REF', (SELECT COALESCE(MAX(referral_id), 0) + 1 FROM medical_referral), 3, 'Hospital Referral'),
    ('REHAB_PROFILE', 'RP', (SELECT COALESCE(MAX(profile_id), 0) + 1 FROM rehab_profile), 3, 'Rehabilitation Dossier Profile'),
    ('REHAB_PROGRAMME', 'RBP', (SELECT COALESCE(MAX(program_id), 0) + 1 FROM rehabilitationprogram), 3, 'Rehabilitation Programme'),
    ('PROGRAMME_ENROLLMENT', 'RE', (SELECT COALESCE(MAX(enrollment_id), 0) + 1 FROM programenrollment), 3, 'Programme Enrollment'),
    ('REHAB_ATTENDANCE', 'RA', (SELECT COALESCE(MAX(attendance_id), 0) + 1 FROM rehab_programme_attendance), 3, 'Programme Attendance Entry'),
    ('BEHAVIOURAL_ASSESSMENT', 'BA', (SELECT COALESCE(MAX(assessment_id), 0) + 1 FROM rehab_behavioural_assessment), 3, 'Behavioural Assessment'),
    ('COUNSELLING_SESSION', 'CS', (SELECT COALESCE(MAX(session_id), 0) + 1 FROM rehab_counselling_session), 3, 'Counselling Session'),
    ('REINTEGRATION_PLAN', 'RIP', (SELECT COALESCE(MAX(plan_id), 0) + 1 FROM rehab_reintegration_plan), 3, 'Reintegration Plan'),
    ('REPORT', 'REP', (SELECT COALESCE(MAX(report_id), 0) + 1 FROM reports), 3, 'Official Generated Report'),
    ('AUDIT_LOG', 'AL', (SELECT COALESCE(MAX(log_id), 0) + 1 FROM audit_logs), 3, 'Security Audit Log Entry')
ON DUPLICATE KEY UPDATE 
    prefix = VALUES(prefix),
    padding = VALUES(padding),
    description = VALUES(description);
