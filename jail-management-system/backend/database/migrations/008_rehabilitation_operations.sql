-- Migration: 008_rehabilitation_operations.sql
-- Module: Rehabilitation Officer Operations, Prisoner Development Profiles, Programmes, Counselling, Assessments, Attendance & Reintegration Planning
-- Database: jaildatabase

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Safely enhance existing rehabilitationprogram table
ALTER TABLE rehabilitationprogram MODIFY COLUMN enrollment_id INT NULL DEFAULT NULL;
CREATE TABLE IF NOT EXISTS rehabilitationprogram (
  program_id INT AUTO_INCREMENT PRIMARY KEY,
  enrollment_id INT NULL,
  program_name VARCHAR(150) NOT NULL,
  program_type VARCHAR(50) NOT NULL,
  description TEXT NULL,
  objectives TEXT NULL,
  start_date DATE NOT NULL,
  end_date DATE NULL,
  duration VARCHAR(50) NULL,
  location VARCHAR(150) NULL,
  capacity INT NOT NULL DEFAULT 20,
  status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Safely enhance existing programenrollment table
CREATE TABLE IF NOT EXISTS programenrollment (
  enrollment_id INT AUTO_INCREMENT PRIMARY KEY,
  inmate_id INT NOT NULL,
  enrollment_date DATE NOT NULL,
  attendance VARCHAR(50) NULL,
  completion_date DATE NULL,
  completion_status VARCHAR(30) NOT NULL DEFAULT 'IN_PROGRESS',
  overall_progress VARCHAR(50) NULL,
  performance VARCHAR(50) NULL,
  skills_acquired TEXT NULL,
  rehabilitation_progress TEXT NULL,
  officer_remarks TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Prisoner Rehabilitation Profiles Table
CREATE TABLE IF NOT EXISTS rehab_profile (
  profile_id INT AUTO_INCREMENT PRIMARY KEY,
  profile_reference VARCHAR(60) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  assigned_officer_id INT NULL,
  risk_level VARCHAR(30) NOT NULL DEFAULT 'LOW', -- LOW, MEDIUM, HIGH
  assessment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, COMPLETED, IN_PROGRESS
  progress_status VARCHAR(30) NOT NULL DEFAULT 'SATISFACTORY', -- EXCELLENT, SATISFACTORY, NEEDS_ATTENTION, CRITICAL
  personal_development_goals TEXT NULL,
  education_interests VARCHAR(255) NULL,
  vocational_interests VARCHAR(255) NULL,
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_rehabprof_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rehabprof_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rehabprof_officer FOREIGN KEY (assigned_officer_id) REFERENCES staff(staff_id) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_prof_inmate (inmate_id),
  INDEX idx_prof_status (progress_status),
  INDEX idx_prof_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Counselling Management Table (Confidential clinical/counselling notes)
CREATE TABLE IF NOT EXISTS rehab_counselling_session (
  session_id INT AUTO_INCREMENT PRIMARY KEY,
  session_reference VARCHAR(60) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  officer_id INT NOT NULL,
  session_type VARCHAR(60) NOT NULL DEFAULT 'INDIVIDUAL', -- INDIVIDUAL, GROUP, FAMILY_RECONNECTION, CRISIS_INTERVENTION
  session_date DATE NOT NULL,
  session_time TIME NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED', -- SCHEDULED, COMPLETED, CANCELLED, RESCHEDULED
  cancellation_reason VARCHAR(255) NULL,
  session_summary TEXT NOT NULL,
  confidential_notes TEXT NULL,
  follow_up_date DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_counsel_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_counsel_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_counsel_officer FOREIGN KEY (officer_id) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_counsel_inmate (inmate_id),
  INDEX idx_counsel_date (session_date),
  INDEX idx_counsel_status (status),
  INDEX idx_counsel_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Behavioural Assessments Table
CREATE TABLE IF NOT EXISTS rehab_behavioural_assessment (
  assessment_id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_reference VARCHAR(60) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  assessed_by INT NOT NULL,
  assessment_date DATE NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'GENERAL_CONDUCT', -- ANGER_MANAGEMENT, SOCIAL_INTERACTION, CONFLICT_RESOLUTION, SUBSTANCE_RECOVERY, GENERAL_CONDUCT
  behavioural_observations TEXT NOT NULL,
  assessment_summary TEXT NOT NULL,
  development_needs TEXT NULL,
  recommended_programmes TEXT NULL,
  follow_up_date DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED', -- COMPLETED, PENDING_REVIEW
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_behav_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_behav_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_behav_officer FOREIGN KEY (assessed_by) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_behav_inmate (inmate_id),
  INDEX idx_behav_date (assessment_date),
  INDEX idx_behav_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Programme Attendance Table
CREATE TABLE IF NOT EXISTS rehab_programme_attendance (
  attendance_id INT AUTO_INCREMENT PRIMARY KEY,
  program_id INT NOT NULL,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  recorded_by INT NOT NULL,
  session_date DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PRESENT', -- PRESENT, ABSENT, EXCUSED, COMPLETED, NOT_APPLICABLE
  remarks VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_att_prog FOREIGN KEY (program_id) REFERENCES rehabilitationprogram(program_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_att_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_att_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_att_staff FOREIGN KEY (recorded_by) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE INDEX uq_att_prog_inm_date (program_id, inmate_id, session_date),
  INDEX idx_att_date (session_date),
  INDEX idx_att_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Reintegration Planning Table
CREATE TABLE IF NOT EXISTS rehab_reintegration_plan (
  plan_id INT AUTO_INCREMENT PRIMARY KEY,
  plan_reference VARCHAR(60) NOT NULL UNIQUE,
  inmate_id INT NOT NULL,
  prison_id INT NOT NULL DEFAULT 1,
  assigned_officer_id INT NOT NULL,
  plan_date DATE NOT NULL,
  education_goals TEXT NULL,
  vocational_goals TEXT NULL,
  life_skills_goals TEXT NULL,
  family_community_support TEXT NULL,
  employment_preparation TEXT NULL,
  post_release_accommodation TEXT NULL,
  follow_up_requirements TEXT NULL,
  review_date DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- DRAFT, ACTIVE, UNDER_REVIEW, COMPLETED, ON_HOLD
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reint_inmate FOREIGN KEY (inmate_id) REFERENCES inmate(inmate_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_reint_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_reint_officer FOREIGN KEY (assigned_officer_id) REFERENCES staff(staff_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_reint_inmate (inmate_id),
  INDEX idx_reint_status (status),
  INDEX idx_reint_review (review_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Rehabilitation Notifications Table
CREATE TABLE IF NOT EXISTS rehab_notifications (
  notification_id INT AUTO_INCREMENT PRIMARY KEY,
  prison_id INT NOT NULL DEFAULT 1,
  staff_id INT NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'GENERAL', -- COUNSELLING, ASSESSMENT, ATTENDANCE, PROGRAMME, REINTEGRATION, GENERAL
  priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL', -- NORMAL, HIGH, URGENT
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rehabnotif_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rehabnotif_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_rnotif_staff (staff_id),
  INDEX idx_rnotif_read (is_read),
  INDEX idx_rnotif_prison (prison_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
