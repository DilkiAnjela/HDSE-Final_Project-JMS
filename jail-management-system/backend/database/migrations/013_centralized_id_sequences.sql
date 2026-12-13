-- ============================================================================
-- Migration 013: Centralized Atomic Primary Key Sequence Table
-- Date: 2026-12-13
-- Description:
--   1. Creates ONE centralized `id_sequences` table managing independent
--      sequential primary key counters per entity.
--   2. Seeds each entity row strictly from the current live MAX numeric suffix
--      in its table so existing primary keys and foreign keys remain untouched
--      and new records increment sequentially without race conditions.
-- ============================================================================

CREATE TABLE IF NOT EXISTS id_sequences (
    entity_name VARCHAR(64) NOT NULL PRIMARY KEY,
    table_name VARCHAR(64) NOT NULL,
    pk_column VARCHAR(64) NOT NULL,
    prefix VARCHAR(20) NOT NULL,
    next_number BIGINT UNSIGNED NOT NULL DEFAULT 1,
    padding INT NOT NULL DEFAULT 3,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_id_sequences_table (table_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'INMATE', 'inmate', 'inmate_id', 'INM',
       COALESCE(MAX(CAST(SUBSTRING(inmate_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM inmate WHERE inmate_id LIKE 'INM%' AND SUBSTRING(inmate_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'STAFF', 'staff', 'staff_id', 'STF',
       COALESCE(MAX(CAST(SUBSTRING(staff_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM staff WHERE staff_id LIKE 'STF%' AND SUBSTRING(staff_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'USER_ACCOUNT', 'useraccount', 'user_id', 'USR',
       COALESCE(MAX(CAST(SUBSTRING(user_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM useraccount WHERE user_id LIKE 'USR%' AND SUBSTRING(user_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'PRISON', 'prison', 'prison_id', 'PRN',
       COALESCE(MAX(CAST(SUBSTRING(prison_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM prison WHERE prison_id LIKE 'PRN%' AND SUBSTRING(prison_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'CELL', 'cell', 'cell_id', 'CEL',
       COALESCE(MAX(CAST(SUBSTRING(cell_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM cell WHERE cell_id LIKE 'CEL%' AND SUBSTRING(cell_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'CELL_ASSIGNMENT', 'cell_assignment', 'assignment_id', 'CAS',
       COALESCE(MAX(CAST(SUBSTRING(assignment_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM cell_assignment WHERE assignment_id LIKE 'CAS%' AND SUBSTRING(assignment_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'ADMISSION', 'admission', 'admission_id', 'ADM',
       COALESCE(MAX(CAST(SUBSTRING(admission_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM admission WHERE admission_id LIKE 'ADM%' AND SUBSTRING(admission_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'RELEASE', 'releases', 'release_id', 'REL',
       COALESCE(MAX(CAST(SUBSTRING(release_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM releases WHERE release_id LIKE 'REL%' AND SUBSTRING(release_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'VISITOR', 'visitor', 'visitor_id', 'VIS',
       COALESCE(MAX(CAST(SUBSTRING(visitor_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM visitor WHERE visitor_id LIKE 'VIS%' AND SUBSTRING(visitor_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'VISIT', 'visit', 'visit_id', 'VST',
       COALESCE(MAX(CAST(SUBSTRING(visit_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM visit WHERE visit_id LIKE 'VST%' AND SUBSTRING(visit_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'INCIDENT', 'incident', 'incident_id', 'INC',
       COALESCE(MAX(CAST(SUBSTRING(incident_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM incident WHERE incident_id LIKE 'INC%' AND SUBSTRING(incident_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'TRANSFER', 'prison_transfer', 'transfer_id', 'TRF',
       COALESCE(MAX(CAST(SUBSTRING(transfer_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM prison_transfer WHERE transfer_id LIKE 'TRF%' AND SUBSTRING(transfer_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'COURT_CASE', 'courtcase', 'case_id', 'LGC',
       COALESCE(MAX(CAST(SUBSTRING(case_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM courtcase WHERE case_id LIKE 'LGC%' AND SUBSTRING(case_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'COURT_HEARING', 'courthearing', 'hearing_id', 'HGR',
       COALESCE(MAX(CAST(SUBSTRING(hearing_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM courthearing WHERE hearing_id LIKE 'HGR%' AND SUBSTRING(hearing_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'LEGAL_DOCUMENT', 'legal_document', 'document_id', 'LDO',
       COALESCE(MAX(CAST(SUBSTRING(document_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM legal_document WHERE document_id LIKE 'LDO%' AND SUBSTRING(document_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'MEDICAL_RECORD', 'medicalrecord', 'medical_record_id', 'MED',
       COALESCE(MAX(CAST(SUBSTRING(medical_record_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM medicalrecord WHERE medical_record_id LIKE 'MED%' AND SUBSTRING(medical_record_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'REHAB_PROGRAMME', 'rehabilitationprogram', 'program_id', 'RBG',
       COALESCE(MAX(CAST(SUBSTRING(program_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM rehabilitationprogram WHERE program_id LIKE 'RBG%' AND SUBSTRING(program_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'PROGRAMME_ENROLLMENT', 'programenrollment', 'enrollment_id', 'REN',
       COALESCE(MAX(CAST(SUBSTRING(enrollment_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM programenrollment WHERE enrollment_id LIKE 'REN%' AND SUBSTRING(enrollment_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'REPORT', 'reports', 'report_id', 'RPT',
       COALESCE(MAX(CAST(SUBSTRING(report_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM reports WHERE report_id LIKE 'RPT%' AND SUBSTRING(report_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'AUDIT_LOG', 'audit_logs', 'log_id', 'AUD',
       COALESCE(MAX(CAST(SUBSTRING(log_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM audit_logs WHERE log_id LIKE 'AUD%' AND SUBSTRING(log_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'ACTIVATION_TOKEN', 'account_activation_tokens', 'token_id', 'ACT',
       COALESCE(MAX(CAST(SUBSTRING(token_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM account_activation_tokens WHERE token_id LIKE 'ACT%' AND SUBSTRING(token_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'PASSWORD_RESET', 'password_reset_tokens', 'reset_id', 'PWR',
       COALESCE(MAX(CAST(SUBSTRING(reset_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM password_reset_tokens WHERE reset_id LIKE 'PWR%' AND SUBSTRING(reset_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'MFA_RECOVERY', 'mfa_recovery_codes', 'code_id', 'MRC',
       COALESCE(MAX(CAST(SUBSTRING(code_id, 4) AS UNSIGNED)), 0) + 1, 3
FROM mfa_recovery_codes WHERE code_id LIKE 'MRC%' AND SUBSTRING(code_id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));

INSERT INTO id_sequences (entity_name, table_name, pk_column, prefix, next_number, padding)
SELECT 'EMAIL_OUTBOX', 'email_outbox', 'id', 'EML',
       COALESCE(MAX(CAST(SUBSTRING(id, 4) AS UNSIGNED)), 0) + 1, 3
FROM email_outbox WHERE id LIKE 'EML%' AND SUBSTRING(id, 4) REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE next_number = GREATEST(next_number, VALUES(next_number));
