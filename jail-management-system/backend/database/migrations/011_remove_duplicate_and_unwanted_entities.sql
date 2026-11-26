-- ============================================================================
-- Migration 011: Safely Remove Duplicate and Unwanted Entities
-- Date: 2026-11-26
-- ============================================================================

-- Step 1: Migrate data from cellassignment to cell_assignment using valid staff_id (5)
INSERT IGNORE INTO cell_assignment (
    assignment_id, inmate_id, cell_id, assigned_date, assigned_by, status, remarks, created_at
)
SELECT 
    ca.assignment_id, ca.inmate_id, ca.cell_id, ca.assignment_date, 5, ca.status, 
    COALESCE(ca.assignment_reason, ca.remarks, 'Allocated'), NOW()
FROM cellassignment ca;

-- Step 2: Migrate data from prisontransfer to prison_transfer using valid staff_id (5)
INSERT IGNORE INTO prison_transfer (
    transfer_id, transfer_reference, inmate_id, from_prison_id, to_prison_id,
    request_date, scheduled_date, transfer_reason, requested_by, transfer_status,
    priority, remarks, created_at, updated_at
)
SELECT 
    pt.transfer_id, 
    COALESCE(pt.transfer_reference, CONCAT('TRF-', pt.transfer_id)),
    pt.inmate_id, 
    pt.prison_id, 
    COALESCE(pt.to_prison_id, 2),
    pt.transfer_date,
    pt.transfer_date,
    COALESCE(pt.transfer_reason, 'Transfer requested'),
    5,
    COALESCE(pt.transfer_status, 'PENDING'),
    COALESCE(pt.priority, 'MEDIUM'),
    pt.remarks,
    COALESCE(pt.created_at, NOW()),
    NOW()
FROM prisontransfer pt;

-- Step 3: Remove redundant enrollment_id column from rehabilitationprogram
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'rehabilitationprogram' AND COLUMN_NAME = 'enrollment_id');
SET @sql = IF(@col_exists > 0, 'ALTER TABLE rehabilitationprogram DROP COLUMN enrollment_id', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Step 4: Drop duplicate tables
DROP TABLE IF EXISTS cellassignment;
DROP TABLE IF EXISTS prisontransfer;
DROP TABLE IF EXISTS incident_report;
DROP TABLE IF EXISTS visit_log;

-- Step 5: Drop unwanted module tables
-- Legal module
DROP TABLE IF EXISTS legal_representation;

-- Prison officer module
DROP TABLE IF EXISTS daily_roll_call;
DROP TABLE IF EXISTS officer_tasks;
DROP TABLE IF EXISTS officer_notifications;

-- Medical module (Retained: medicalrecord, medical_treatment)
DROP TABLE IF EXISTS medical_appointment;
DROP TABLE IF EXISTS medical_assessment;
DROP TABLE IF EXISTS medical_emergency;
DROP TABLE IF EXISTS medical_medication;
DROP TABLE IF EXISTS medical_referral;
DROP TABLE IF EXISTS medical_notifications;

-- Rehabilitation module (Retained: rehabilitationprogram, programenrollment)
DROP TABLE IF EXISTS rehab_profile;
DROP TABLE IF EXISTS rehab_programme_attendance;
DROP TABLE IF EXISTS rehab_behavioural_assessment;
DROP TABLE IF EXISTS rehab_counselling_session;
DROP TABLE IF EXISTS rehab_reintegration_plan;
DROP TABLE IF EXISTS rehab_notifications;

-- Step 6: Clean up sequence tracking for removed entities
DELETE FROM id_sequences WHERE entity_name IN (
    'ROLL_CALL',
    'LEGAL_REPRESENTATION',
    'MEDICAL_APPOINTMENT',
    'MEDICAL_ASSESSMENT',
    'MEDICATION',
    'MEDICAL_EMERGENCY',
    'MEDICAL_REFERRAL',
    'REHAB_PROFILE',
    'REHAB_ATTENDANCE',
    'BEHAVIOURAL_ASSESSMENT',
    'COUNSELLING_SESSION',
    'REINTEGRATION_PLAN'
);
