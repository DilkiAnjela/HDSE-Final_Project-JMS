-- Migration: 005_legal_case_management.sql
-- Module: Legal Case Management, Court Hearings, Legal Documents, Representation & Institutional Scopes
-- Database: jaildatabase

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Safely enhance courtcase table
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courtcase' AND COLUMN_NAME = 'prison_id');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courtcase ADD COLUMN prison_id INT NULL AFTER inmate_id, ADD CONSTRAINT fk_courtcase_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE SET NULL ON UPDATE CASCADE;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courtcase' AND COLUMN_NAME = 'assigned_legal_officer_id');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courtcase ADD COLUMN assigned_legal_officer_id INT NULL AFTER prison_id, ADD CONSTRAINT fk_courtcase_officer FOREIGN KEY (assigned_legal_officer_id) REFERENCES staff(staff_id) ON DELETE SET NULL ON UPDATE CASCADE;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courtcase' AND COLUMN_NAME = 'priority');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courtcase ADD COLUMN priority VARCHAR(20) NOT NULL DEFAULT "MEDIUM" AFTER case_status;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courtcase' AND COLUMN_NAME = 'case_category');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courtcase ADD COLUMN case_category VARCHAR(50) NOT NULL DEFAULT "CRIMINAL" AFTER case_type;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courtcase' AND COLUMN_NAME = 'prosecuting_agency');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courtcase ADD COLUMN prosecuting_agency VARCHAR(150) NULL AFTER court_location;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courtcase' AND COLUMN_NAME = 'bail_status');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courtcase ADD COLUMN bail_status VARCHAR(50) NOT NULL DEFAULT "NOT_APPLICABLE" AFTER legal_status;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courtcase' AND COLUMN_NAME = 'bail_amount');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courtcase ADD COLUMN bail_amount DECIMAL(12,2) NULL AFTER bail_status;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courtcase' AND COLUMN_NAME = 'next_hearing_date');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courtcase ADD COLUMN next_hearing_date DATE NULL AFTER filing_date;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courtcase' AND COLUMN_NAME = 'created_at');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courtcase ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

-- 2. Safely enhance courthearing table
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courthearing' AND COLUMN_NAME = 'assigned_legal_officer_id');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courthearing ADD COLUMN assigned_legal_officer_id INT NULL AFTER judge_name, ADD CONSTRAINT fk_hearing_officer FOREIGN KEY (assigned_legal_officer_id) REFERENCES staff(staff_id) ON DELETE SET NULL ON UPDATE CASCADE;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courthearing' AND COLUMN_NAME = 'court_room');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courthearing ADD COLUMN court_room VARCHAR(50) NULL AFTER court_name;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courthearing' AND COLUMN_NAME = 'escort_required');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courthearing ADD COLUMN escort_required TINYINT(1) NOT NULL DEFAULT 1 AFTER hearing_status;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courthearing' AND COLUMN_NAME = 'attendance_required');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courthearing ADD COLUMN attendance_required VARCHAR(50) NOT NULL DEFAULT "PHYSICAL" AFTER escort_required;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'courthearing' AND COLUMN_NAME = 'created_at');
SET @stmt = IF(@col_exists = 0, 'ALTER TABLE courthearing ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;', 'SELECT 1;');
PREPARE s FROM @stmt; EXECUTE s; DEALLOCATE PREPARE s;

-- 3. Create legal_document table
CREATE TABLE IF NOT EXISTS legal_document (
  document_id INT AUTO_INCREMENT PRIMARY KEY,
  document_reference VARCHAR(60) NOT NULL UNIQUE,
  case_id INT NULL,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL,
  document_type VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_size INT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'VERIFIED',
  verified_by INT NULL,
  uploaded_by INT NOT NULL,
  remarks TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ldoc_case FOREIGN KEY (case_id) REFERENCES courtcase(case_id) ON DELETE SET NULL,
  CONSTRAINT fk_ldoc_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE,
  CONSTRAINT fk_ldoc_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE RESTRICT,
  CONSTRAINT fk_ldoc_verified FOREIGN KEY (verified_by) REFERENCES staff(staff_id) ON DELETE SET NULL,
  CONSTRAINT fk_ldoc_uploaded FOREIGN KEY (uploaded_by) REFERENCES staff(staff_id) ON DELETE RESTRICT,
  INDEX idx_ldoc_inmate (inmate_id),
  INDEX idx_ldoc_case (case_id),
  INDEX idx_ldoc_prison (prison_id),
  INDEX idx_ldoc_type (document_type),
  INDEX idx_ldoc_status (verification_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Create legal_representation table
CREATE TABLE IF NOT EXISTS legal_representation (
  representation_id INT AUTO_INCREMENT PRIMARY KEY,
  inmate_id INT NOT NULL,
  case_id INT NULL,
  prison_id INT NOT NULL,
  representative_name VARCHAR(150) NOT NULL,
  representation_type VARCHAR(50) NOT NULL DEFAULT 'PRIVATE_COUNSEL',
  firm_organization VARCHAR(200) NULL,
  bar_registration_number VARCHAR(50) NULL,
  contact_phone VARCHAR(30) NULL,
  contact_email VARCHAR(150) NULL,
  appointment_date DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  consultation_notes TEXT NULL,
  recorded_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_lrep_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE,
  CONSTRAINT fk_lrep_case FOREIGN KEY (case_id) REFERENCES courtcase(case_id) ON DELETE SET NULL,
  CONSTRAINT fk_lrep_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE RESTRICT,
  CONSTRAINT fk_lrep_staff FOREIGN KEY (recorded_by) REFERENCES staff(staff_id) ON DELETE RESTRICT,
  INDEX idx_lrep_inmate (inmate_id),
  INDEX idx_lrep_case (case_id),
  INDEX idx_lrep_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Seed initial realistic legal data for testing and operations
INSERT IGNORE INTO courtcase (case_id, inmate_id, prison_id, case_number, court_name, court_location, case_type, case_category, offence, case_description, filing_date, next_hearing_date, legal_status, bail_status, bail_amount, case_status, priority, sentence_details, sentence_start_date, sentence_end_date, remarks)
VALUES
(1, 1, 1, 'HC-COL-2024-891', 'High Court of Colombo', 'Hulftsdorp, Colombo 12', 'HIGH_COURT', 'CRIMINAL', 'Aggravated Robbery & Weapon Possession', 'Indictment under Penal Code Sec 380', '2024-03-15', CURDATE(), 'TRIAL_IN_PROGRESS', 'DENIED', 0.00, 'OPEN', 'HIGH', 'Sentenced to 5 years rigorous imprisonment', '2024-06-01', '2029-05-31', 'Next hearing for defense submissions today'),
(2, 2, 1, 'MC-ML-2025-412', 'Magistrate Court Mt. Lavinia', 'Mount Lavinia', 'MAGISTRATE_COURT', 'CRIMINAL', 'Financial Fraud & Counterfeiting', 'Charges under Penal Code Sec 403', '2025-01-10', DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'REMAND_EXTENSION', 'PENDING', 250000.00, 'PENDING_HEARING', 'MEDIUM', NULL, NULL, NULL, 'Bail surety verification scheduled'),
(3, 3, 1, 'CA-APP-2023-104', 'Court of Appeal', 'Colombo 12', 'COURT_OF_APPEAL', 'CRIMINAL_APPEAL', 'Appeal Against Severity of Sentence', 'Petition filed challenging 7-year term', '2023-11-20', DATE_ADD(CURDATE(), INTERVAL 5 DAY), 'APPEAL_PENDING', 'NOT_APPLICABLE', 0.00, 'UNDER_REVIEW', 'HIGH', 'Original sentence 7 years RI', '2023-01-15', '2030-01-14', 'Notice served on Attorney General'),
(4, 4, 1, 'HC-NEG-2024-551', 'High Court of Negombo', 'Negombo', 'HIGH_COURT', 'NARCOTICS', 'Possession & Trafficking of Prohibited Substances', 'Indictment under Poisons, Opium & Dangerous Drugs Act', '2024-08-04', DATE_ADD(CURDATE(), INTERVAL 8 DAY), 'TRIAL_IN_PROGRESS', 'DENIED', 0.00, 'OPEN', 'URGENT', NULL, NULL, NULL, 'Government Analyst report pending'),
(5, 5, 1, 'MC-COL-2026-092', 'Chief Magistrate Court Colombo', 'Hulftsdorp', 'MAGISTRATE_COURT', 'CRIMINAL', 'Unlawful Assembly & Public Property Damage', 'Police production warrant issued', '2026-02-01', DATE_ADD(CURDATE(), INTERVAL 1 DAY), 'INITIAL_PRODUCTION', 'PENDING', 100000.00, 'PENDING_HEARING', 'MEDIUM', NULL, NULL, NULL, 'Production order issued to prison superintendent'),
(6, 6, 1, 'HC-COL-2022-311', 'High Court of Colombo', 'Hulftsdorp, Colombo 12', 'HIGH_COURT', 'CRIMINAL', 'Culpable Homicide Not Amounting to Murder', 'Convicted under Penal Code Sec 297', '2022-05-18', NULL, 'CONVICTED_SENTENCED', 'NOT_APPLICABLE', 0.00, 'CLOSED', 'LOW', 'Rigorous imprisonment for 8 years', '2022-10-10', '2030-10-09', 'Serving final sentence term. Conduct satisfactory.'),
(7, 10, 1, 'MC-KAD-2026-118', 'Magistrate Court Kaduwela', 'Kaduwela', 'MAGISTRATE_COURT', 'CRIMINAL', 'Breach of Peace & Resistance to Arrest', 'Remand order issued by magistrate', '2026-02-14', DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'REMAND_CUSTODY', 'PENDING', 50000.00, 'UNDER_REVIEW', 'MEDIUM', NULL, NULL, NULL, 'Legal aid representation assigned');

-- 6. Seed initial realistic court hearings
INSERT IGNORE INTO courthearing (hearing_id, case_id, hearing_date, hearing_time, court_name, court_room, judge_name, hearing_type, hearing_status, escort_required, attendance_required, outcome, next_hearing_date, remarks)
VALUES
(1, 1, CURDATE(), '09:30:00', 'High Court of Colombo', 'Court Room 03', 'Hon. Justice K. M. Senanayake', 'TRIAL', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Defense witness examination scheduled today'),
(2, 5, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '10:00:00', 'Chief Magistrate Court Colombo', 'Court Room 01', 'Chief Magistrate R. Pathirana', 'BAIL_APPLICATION', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Surety documents to be tendered'),
(3, 2, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '11:15:00', 'Magistrate Court Mt. Lavinia', 'Court Room 02', 'Magistrate S. Jayawardena', 'REMAND_EXTENSION', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Investigating Officer report call'),
(4, 7, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '09:45:00', 'Magistrate Court Kaduwela', 'Court Room 01', 'Magistrate N. Wickramasinghe', 'BAIL_APPLICATION', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Legal aid counsel appearing on behalf of inmate'),
(5, 3, DATE_ADD(CURDATE(), INTERVAL 5 DAY), '10:30:00', 'Court of Appeal', 'Court 201', 'Hon. Bench of Appeal', 'APPEAL', 'SCHEDULED', 0, 'COUNSEL_ONLY', NULL, NULL, 'Written submissions exchange date'),
(6, 4, DATE_ADD(CURDATE(), INTERVAL 8 DAY), '09:30:00', 'High Court of Negombo', 'Court Room 01', 'Hon. Judge P. Alwis', 'TRIAL', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Production of exhibits and expert witness testimony'),
(7, 1, DATE_SUB(CURDATE(), INTERVAL 14 DAY), '09:30:00', 'High Court of Colombo', 'Court Room 03', 'Hon. Justice K. M. Senanayake', 'TRIAL', 'COMPLETED', 1, 'PHYSICAL', 'Prosecution evidence concluded. Adjourned for defense.', CURDATE(), 'Court order issued for production on trial continuation date');

-- 7. Seed initial legal documents
INSERT IGNORE INTO legal_document (document_id, document_reference, case_id, inmate_id, prison_id, document_type, title, file_name, original_name, file_path, file_size, mime_type, verification_status, uploaded_by, remarks)
VALUES
(1, 'DOC-2026-001', 1, 1, 1, 'COURT_ORDER', 'Trial Production Warrant - HC/COL/891', 'warrant_hc_col_891.pdf', 'Warrant_Production_891.pdf', 'uploads/legal_documents/sample_warrant.pdf', 245760, 'application/pdf', 'VERIFIED', 1, 'Formal production directive for trial proceedings'),
(2, 'DOC-2026-002', 2, 2, 1, 'BAIL_ORDER', 'Conditional Bail Notice - MC/ML/412', 'bail_notice_412.pdf', 'Bail_Directive_Notice.pdf', 'uploads/legal_documents/sample_bail.pdf', 184320, 'application/pdf', 'PENDING_REVIEW', 1, 'Surety background verification in progress'),
(3, 'DOC-2026-003', 3, 3, 1, 'APPEAL', 'Petition of Appeal - CA/104/2023', 'petition_ca_104.pdf', 'Petition_Appeal_104.pdf', 'uploads/legal_documents/sample_appeal.pdf', 312450, 'application/pdf', 'VERIFIED', 1, 'Certified copy received from Appellate Court Registry'),
(4, 'DOC-2026-004', 5, 5, 1, 'WARRANT', 'Fiscal Committal Warrant - MC/COL/092', 'fiscal_warrant_092.pdf', 'Fiscal_Committal_092.pdf', 'uploads/legal_documents/sample_committal.pdf', 198400, 'application/pdf', 'VERIFIED', 1, 'Signed by Magistrate on initial committal');

-- 8. Seed initial legal representations
INSERT IGNORE INTO legal_representation (representation_id, inmate_id, case_id, prison_id, representative_name, representation_type, firm_organization, bar_registration_number, contact_phone, contact_email, appointment_date, status, consultation_notes, recorded_by)
VALUES
(1, 1, 1, 1, 'K. W. Wickremasinghe, PC', 'PRIVATE_COUNSEL', 'Wickremasinghe & Associates Legal Chambers', 'SC/BAR/1892', '0772345678', 'counsel.wickrem@lawyers.lk', '2024-03-20', 'ACTIVE', 'Privileged: Met inmate on 2026-02-10 regarding trial cross-examination strategy.', 1),
(2, 7, 7, 1, 'Kumari Ratnayake, AAL', 'STATE_LEGAL_AID', 'Legal Aid Commission of Sri Lanka', 'SC/BAR/3421', '0714567890', 'ratnayake.legal@legalaid.gov.lk', '2026-02-15', 'ACTIVE', 'Legal aid application approved under Legal Aid Act No 27. Submitting bail application on next hearing.', 1),
(3, 2, 2, 1, 'Asoka Jayasundara, AAL', 'PRIVATE_COUNSEL', 'Jayasundara Law Chambers', 'SC/BAR/2290', '0779988776', 'jayasundara@lawfirm.lk', '2025-01-15', 'ACTIVE', 'Drafting affidavit for surety verification.', 1);

-- 9. Seed Legal Officer tasks and notifications
INSERT IGNORE INTO officer_tasks (task_id, staff_id, prison_id, title, description, priority, status, due_date)
VALUES
(101, 1, 1, 'Review Trial Defense Submissions for Case HC-COL-891', 'Examine witness statement affidavits before court production today', 'HIGH', 'IN_PROGRESS', CURDATE()),
(102, 1, 1, 'Verify Bail Bond Documentation for Inmate Nuwan Indika', 'Review national identity and property deed sureties for MC-KAD-118', 'MEDIUM', 'PENDING', DATE_ADD(CURDATE(), INTERVAL 2 DAY)),
(103, 1, 1, 'Certify Court of Appeal Brief Submissions', 'Prepare institutional custody conduct certificate for Case CA-104', 'HIGH', 'PENDING', DATE_ADD(CURDATE(), INTERVAL 4 DAY)),
(104, 1, 1, 'Audit Pending Court Orders Verification Status', 'Review newly received warrants from Hulftsdorp Magistrate Registry', 'LOW', 'COMPLETED', DATE_SUB(CURDATE(), INTERVAL 1 DAY));

INSERT IGNORE INTO officer_notifications (notification_id, recipient_staff_id, prison_id, title, message, type, is_read, link)
VALUES
(101, 1, 1, 'Hearing Scheduled Today: HC-COL-2024-891', 'Inmate Kasun Sanjeewa Perera is scheduled before High Court 03 at 09:30 AM.', 'COURT_HEARING', 0, '/legal/dashboard?tab=hearings'),
(102, 1, 1, 'New Court Order Received', 'Production warrant issued for Inmate Dinesh Samantha Kumara (Case HC-NEG-551).', 'COURT_ORDER', 0, '/legal/dashboard?tab=documents'),
(103, 1, 1, 'Legal Aid Counsel Assigned', 'Counsel Kumari Ratnayake assigned to Inmate Nuwan Indika for Bail hearing.', 'LEGAL_AID', 0, '/legal/dashboard?tab=legalaid'),
(104, 1, 1, 'Appellate Notice Served', 'Court of Appeal has scheduled written arguments for Case CA-APP-2023-104.', 'CASE_UPDATE', 1, '/legal/dashboard?tab=cases');

SET FOREIGN_KEY_CHECKS = 1;
