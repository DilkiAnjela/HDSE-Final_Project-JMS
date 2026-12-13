-- Full Database Backup of jaildatabase
-- Created: 2026-12-13T04:36:54.523Z
-- Server: MySQL / MariaDB via mysql2

SET FOREIGN_KEY_CHECKS=0;
SET SQL_MODE="NO_AUTO_VALUE_ON_ZERO";

-- --------------------------------------------------------
-- Table structure for table `account_activation_tokens`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `account_activation_tokens`;
CREATE TABLE `account_activation_tokens` (
  `user_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `token_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `is_used` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `token_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`token_id`),
  KEY `user_id` (`user_id`),
  KEY `idx_token_hash` (`token_hash`),
  CONSTRAINT `fk_activation_user` FOREIGN KEY (`user_id`) REFERENCES `useraccount` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `account_activation_tokens`
LOCK TABLES `account_activation_tokens` WRITE;
INSERT INTO `account_activation_tokens` (`user_id`, `token_hash`, `expires_at`, `is_used`, `created_at`, `token_id`) VALUES
('USR002', '058ee324ff9eb4960aacbd1d6657bbff1cae298adcb24a7db647a8e7d9d9bcf2', '2026-11-21 14:38:07', 1, '2026-11-20 14:38:07', 'ACT001'),
('USR002', '8db6831df12703b08c882f5acf1f3e1324bc579ed8d77b5bc47ec82ee4fd8db4', '2026-11-20 16:56:46', 1, '2026-11-20 16:41:46', 'ACT002'),
('USR002', '561c6c00f7bacd752d8d5785b11ba5bab612977561beb77b983d5d480444ff74', '2026-11-21 18:49:18', 1, '2026-11-20 18:49:18', 'ACT003'),
('USR003', '458b611716e5c36074ed4e8b6a41bd634a7b9b49628366ca4301768648a0254b', '2026-11-21 19:29:17', 1, '2026-11-20 19:29:17', 'ACT004'),
('USR002', '86aa424ee1aa4f5eea5e7fc13dd81cc4203c9dd7355e0db27518210cc519e346', '2026-11-23 14:01:01', 1, '2026-11-22 14:01:01', 'ACT005'),
('USR003', '937c5e734f6ad5a1200826739e3a8d1869c4c49e3984a34a5974fb6019ebd8ec', '2026-11-23 14:01:01', 1, '2026-11-22 14:01:01', 'ACT006'),
('USR004', 'ad7c1201eefd46034a0e68b20a27b1068074fa035250bc3a1dbe0886fd0e575d', '2026-12-03 10:47:15', 1, '2026-12-02 10:47:15', 'ACT007'),
('USR004', '4c9a0c93a2ccf1e84a2fc279ef7da2590e94c78864430bc25f75b69cd503d51f', '2026-12-03 20:01:33', 1, '2026-12-02 20:01:33', 'ACT008'),
('USR004', '863e6afb7fbe4f60ef8e9f57088bbaeaf64695c86b7c2c321e9e83dfb52a1225', '2026-12-03 20:02:48', 1, '2026-12-02 20:02:48', 'ACT009'),
('USR005', '3c3ecd7410c5e8e01c1c0e805cdf64145a2ec440a3c9295bb7275f43a339779c', '2026-12-03 20:08:55', 1, '2026-12-02 20:08:55', 'ACT010'),
('USR005', 'f52634ea60e0a19b686010394ef7a339337efddf654108b74f015da8f4adfc76', '2026-12-03 20:09:44', 1, '2026-12-02 20:09:44', 'ACT011'),
('USR005', '3fa1aff385c7ea85a17c81f48caa0a9e7223a42e80c45ecb0e5f71d96cecc531', '2026-12-03 20:10:15', 1, '2026-12-02 20:10:15', 'ACT012'),
('USR003', 'f98736bbf83fe8ce2d69eed3451cb972876db70544dd849546961de977344311', '2026-12-09 18:17:54', 1, '2026-12-08 18:17:54', 'ACT013'),
('USR006', '61cbe68e147faea9c6308fdab349b468d9982fddaf64a570fcc0b888982eb267', '2026-12-10 17:50:03', 1, '2026-12-09 17:50:03', 'ACT014');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `admission`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `admission`;
CREATE TABLE `admission` (
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `admission_number` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `admission_date` date NOT NULL,
  `admission_time` time NOT NULL,
  `admission_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `legal_status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `committing_authority` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `court_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `case_number` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `court_order_reference` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `court_order_date` date DEFAULT NULL,
  `sentence_details` text COLLATE utf8mb4_unicode_ci,
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `admission_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`admission_id`),
  UNIQUE KEY `admission_number` (`admission_number`),
  KEY `fk_admission_inmate` (`inmate_id`),
  KEY `fk_admission_prison` (`prison_id`),
  CONSTRAINT `fk_admission_inmate` FOREIGN KEY (`inmate_id`) REFERENCES `inmate` (`inmate_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `admission`
LOCK TABLES `admission` WRITE;
INSERT INTO `admission` (`inmate_id`, `prison_id`, `admission_number`, `admission_date`, `admission_time`, `admission_type`, `legal_status`, `committing_authority`, `court_name`, `case_number`, `court_order_reference`, `court_order_date`, `sentence_details`, `remarks`, `admission_id`) VALUES
('INM015', 'PRN001', 'ADM-2026-0089', '2026-11-19 18:30:00', '09:30:00', 'Court Committal', 'REMAND', 'Fort Magistrate Court', 'Colombo Fort Magistrate', '2026/FC/88', 'WARRANT-FC-88-2026', NULL, 'Remanded until upcoming trial session', 'Initial medical clearance conducted upon admission', 'ADM001'),
('INM014', 'PRN001', 'ADM-2026-0088', '2026-03-24 18:30:00', '14:15:00', 'Transfer-In', 'CONVICTED', 'Mahara Central Prison', 'Gampaha High Court', '2025/HC/410', 'TRF-ORD-MHR-402', NULL, '1 Year Disciplinary Isolation sentence', 'High security surveillance required', 'ADM002'),
('INM013', 'PRN001', 'ADM-2026-0087', '2026-03-19 18:30:00', '11:00:00', 'Court Committal', 'REMAND', 'Colombo Chief Magistrate', 'Chief Magistrate Court 01', '2026/MC/99', 'WARRANT-MC-99-2026', NULL, 'Remanded for cyber fraud inquiry', 'Standard holding unit intake', 'ADM003'),
('INM016', 'PRN001', 'ADM-2026-1435', '2026-11-30 18:30:00', '13:59:13', 'NEW_COURT_COMMITTAL', 'REMAND', 'Magistrate Court', 'Chief Magistrate Court Colombo', 'MC-COL-2026-900', NULL, NULL, NULL, 'Admitted under judicial remand committal warrant', 'ADM004'),
('INM017', 'PRN001', 'ADM-2026-0005', '2026-12-01 18:30:00', '10:48:44', 'Readmission', 'REMAND', 'Colombo Chief Magistrate', 'Galle Court', 'GC-APP-2026-105', 'WARRANT-GC-2026-105', NULL, NULL, NULL, 'ADM005'),
('INM018', 'PRN001', 'ADM-2026-0006', '2026-12-09 18:30:00', '21:23:55', 'Remand Prisoner', 'NOT_PREVIOUSLY_CONVICTED', 'Other Competent Court / Judicial Authority', 'High Court', 'MC-COL_-009-001', 'WARRANT-009-001', '2026-07-07 18:30:00', 'Remanded', 'Remanded pending trial', 'ADM006');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `audit_logs`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
  `log_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `action_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text COLLATE utf8mb4_unicode_ci,
  `details` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `log_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`log_id`),
  KEY `idx_action` (`action_type`),
  KEY `idx_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `audit_logs`
LOCK TABLES `audit_logs` WRITE;
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
('AL003', 'USR001', 'LOGIN_SUCCESS', '::1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-11-18 08:25:13', 'AUD001'),
('AL004', '5', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-18 08:27:46', 'AUD002'),
('AL005', '5', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-18 08:27:46', 'AUD003'),
('AL006', '5', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-18 08:27:46', 'AUD004'),
('AL007', '5', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-18 08:27:46', 'AUD005'),
('AL008', '5', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-18 08:27:46', 'AUD006'),
('AL009', '5', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-18 08:27:46', 'AUD007'),
('AL010', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-18 08:27:46', 'AUD008'),
('AL011', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-18 08:27:46', 'AUD009'),
('AL012', '6', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-18 08:28:57', 'AUD010'),
('AL013', '6', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-18 08:28:57', 'AUD011'),
('AL014', '6', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-18 08:28:57', 'AUD012'),
('AL015', '6', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-18 08:28:57', 'AUD013'),
('AL016', '6', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-18 08:28:57', 'AUD014'),
('AL017', '6', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-18 08:28:57', 'AUD015'),
('AL018', '6', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":7,"staffId":9,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-18 08:28:57', 'AUD016'),
('AL019', '7', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-18 08:28:57', 'AUD017'),
('AL020', '7', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-18 08:28:58', 'AUD018'),
('AL021', '7', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-18 08:28:58', 'AUD019'),
('AL022', '7', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-18 08:28:58', 'AUD020'),
('AL023', '7', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-18 08:28:58', 'AUD021'),
('AL024', 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-11-18 08:36:02', 'AUD022'),
('AL025', 'USR001', 'LOGIN_SUCCESS', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-11-18 08:40:32', 'AUD023'),
('AL026', 'USR001', 'LOGOUT', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-11-18 08:47:01', 'AUD024'),
('AL027', 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-11-19 10:49:39', 'AUD025'),
('AL028', 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":2,"locked":false}', '2026-11-19 10:50:09', 'AUD026'),
('AL029', 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":3,"locked":false}', '2026-11-19 10:56:27', 'AUD027'),
('AL030', 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":4,"locked":false}', '2026-11-19 10:56:38', 'AUD028'),
('AL031', 'USR001', 'LOGIN_SUCCESS', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-11-19 10:57:38', 'AUD029'),
('AL032', 'USR001', 'LOGOUT', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-11-19 17:28:46', 'AUD030'),
('AL033', 'USR001', 'PASSWORD_RESET_COMPLETED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"dilki"}', '2026-11-20 08:28:27', 'AUD031'),
('AL034', 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-11-20 08:28:52', 'AUD032'),
('AL035', '8', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-20 10:58:34', 'AUD033'),
('AL036', '8', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-20 10:58:34', 'AUD034'),
('AL037', '8', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 10:58:34', 'AUD035'),
('AL038', '8', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-20 10:58:34', 'AUD036'),
('AL039', '8', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 10:58:34', 'AUD037'),
('AL040', '8', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-20 10:58:34', 'AUD038'),
('AL041', '8', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":9,"staffId":11,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-20 10:58:39', 'AUD039'),
('AL042', '9', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-20 10:58:39', 'AUD040'),
('AL043', '9', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-20 10:58:39', 'AUD041'),
('AL044', '9', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 10:58:39', 'AUD042'),
('AL045', '9', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-20 10:58:39', 'AUD043'),
('AL046', '9', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-20 10:58:39', 'AUD044'),
('AL047', 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-11-20 11:28:43', 'AUD045'),
('AL048', 'USR002', 'PASSWORD_RESET_COMPLETED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"officer_kasun"}', '2026-11-20 16:28:00', 'AUD046'),
('AL049', 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-11-20 16:31:40', 'AUD047'),
('AL050', '11', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-20 17:00:51', 'AUD048'),
('AL051', '11', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-20 17:00:51', 'AUD049'),
('AL052', '11', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 17:00:52', 'AUD050'),
('AL053', '11', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-20 17:00:52', 'AUD051'),
('AL054', '11', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 17:00:52', 'AUD052'),
('AL055', '11', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-20 17:00:52', 'AUD053'),
('AL056', '11', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":12,"staffId":14,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-20 17:01:25', 'AUD054'),
('AL057', '12', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-20 17:01:26', 'AUD055'),
('AL058', '12', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-20 17:01:26', 'AUD056'),
('AL059', '12', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 17:01:26', 'AUD057'),
('AL060', '12', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-20 17:01:26', 'AUD058'),
('AL061', '12', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-20 17:01:26', 'AUD059'),
('AL062', 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-11-20 17:22:59', 'AUD060'),
('AL063', 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-11-20 17:37:51', 'AUD061'),
('AL064', 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":2,"locked":false}', '2026-11-20 17:37:59', 'AUD062'),
('AL065', 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-11-20 17:38:04', 'AUD063'),
('AL066', '13', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-20 18:33:29', 'AUD064'),
('AL067', '13', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-20 18:33:29', 'AUD065'),
('AL068', '13', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 18:33:29', 'AUD066'),
('AL069', '13', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-20 18:33:29', 'AUD067'),
('AL070', '13', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 18:33:29', 'AUD068'),
('AL071', '13', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-20 18:33:29', 'AUD069'),
('AL072', '13', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":14,"staffId":16,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-20 18:33:57', 'AUD070'),
('AL073', '14', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-20 18:33:57', 'AUD071'),
('AL074', '14', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-20 18:33:57', 'AUD072'),
('AL075', '14', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 18:33:57', 'AUD073'),
('AL076', '14', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-20 18:33:57', 'AUD074'),
('AL077', '14', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-20 18:33:57', 'AUD075'),
('AL078', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-20 19:10:33', 'AUD076'),
('AL079', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-20 19:10:33', 'AUD077'),
('AL080', '19', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-20 19:13:32', 'AUD078'),
('AL081', '19', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-20 19:13:32', 'AUD079'),
('AL082', '19', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 19:13:32', 'AUD080'),
('AL083', '19', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-20 19:13:32', 'AUD081'),
('AL084', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-20 19:29:53', 'AUD082'),
('AL085', '23', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-20 19:30:49', 'AUD083'),
('AL086', '23', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-20 19:30:49', 'AUD084'),
('AL087', '23', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 19:30:49', 'AUD085'),
('AL088', '23', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-20 19:30:49', 'AUD086'),
('AL089', '23', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":8,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-20 19:30:49', 'AUD087'),
('AL090', '23', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"8","updatedFields":["case_status","remarks"]}', '2026-11-20 19:30:49', 'AUD088'),
('AL091', '23', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":8,"caseId":8,"date":"2026-11-20"}', '2026-11-20 19:30:49', 'AUD089'),
('AL092', '23', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"8","caseId":8,"status":"COMPLETED"}', '2026-11-20 19:30:49', 'AUD090'),
('AL093', '25', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-20 19:31:24', 'AUD091'),
('AL094', '25', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-20 19:31:24', 'AUD092'),
('AL095', '25', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-20 19:31:24', 'AUD093'),
('AL096', '25', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-20 19:31:24', 'AUD094'),
('AL097', '25', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":9,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-20 19:31:24', 'AUD095'),
('AL098', '25', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"9","updatedFields":["case_status","remarks"]}', '2026-11-20 19:31:25', 'AUD096'),
('AL099', '25', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":9,"caseId":9,"date":"2026-11-20"}', '2026-11-20 19:31:25', 'AUD097'),
('AL100', '25', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"9","caseId":9,"status":"COMPLETED"}', '2026-11-20 19:31:25', 'AUD098'),
('AL101', '27', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-21 14:21:07', 'AUD099'),
('AL102', '27', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-21 14:21:07', 'AUD100');
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-02 05:17:20', 'AUD1000'),
(NULL, 'USR001', 'ADMIN_IN_STAFF_PORTAL_ATTEMPT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attemptedRole":"SYSTEM_ADMIN","portalType":"STAFF"}', '2026-12-02 05:17:29', 'AUD1001'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-02 05:17:53', 'AUD1002'),
(NULL, 'USR002', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-02 05:18:13', 'AUD1003'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-02 05:18:18', 'AUD1004'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-02 05:18:44', 'AUD1005'),
(NULL, 'USR002', 'PRISONER_ADMITTED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"inmateId":"INM017","inmateNumber":"INM017","admissionId":"ADM005","admissionNumber":"ADM-2026-0005","assignmentId":"CAS016","fullName":"Anura Silva","prisonId":"PRN001","cellId":"CEL007","assignedBy":"STF002","legalStatus":"REMAND","isReadmission":false,"photo":"/uploads/inmates/inmate_1796189352300_7e21b461fae36e15.png"}', '2026-12-02 05:29:12', 'AUD1006'),
(NULL, 'USR002', 'CELL_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"cellId":"CEL001","prisonId":"PRN001","block":"Block A","floor":1,"cellNumber":"A-101","cellType":"Maximum Security","capacity":5,"securityLevel":"MAXIMUM","status":"FULL"}', '2026-12-02 05:30:47', 'AUD1007'),
(NULL, 'USR002', 'CELL_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"cellId":"CEL013","prisonId":"PRN001","block":"Block B","floor":2,"cellNumber":"B-105","cellType":"Remand Custody","capacity":10,"securityLevel":"LOW","status":"AVAILABLE"}', '2026-12-02 05:31:59', 'AUD1008'),
(NULL, 'USR002', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-02 06:55:19', 'AUD1009'),
('AL103', '27', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-21 14:21:08', 'AUD101'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-02 06:55:51', 'AUD1010'),
(NULL, 'USR004', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-12-02 10:40:30', 'AUD1011'),
(NULL, 'USR004', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-12-02 10:40:30', 'AUD1012'),
(NULL, 'USR004', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-12-02 10:40:31', 'AUD1013'),
(NULL, 'USR004', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-12-02 10:40:31', 'AUD1014'),
(NULL, 'USR004', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":"INM018","inmateNumber":"INM-TEST-31207","admissionId":"ADM006","admissionNumber":"ADM-2026-0006","assignmentId":"CAS017","fullName":"Test Prisoner","prisonId":"PRN001","cellId":"CEL013","assignedBy":"STF006","legalStatus":"REMAND","isReadmission":false,"photo":null}', '2026-12-02 10:40:31', 'AUD1015'),
(NULL, 'USR004', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":"INC006","incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-12-02 10:40:31', 'AUD1016'),
(NULL, 'USR004', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":"VIS006","inmateId":"INM018","passNumber":"PASS-WEL-573","prisonId":"PRN001"}', '2026-12-02 10:40:31', 'AUD1017'),
(NULL, 'USR004', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":"TRF004","reference":"TRF-2026-9400","inmateId":"INM018","fromPrison":"PRN001","toPrison":"PRN002"}', '2026-12-02 10:40:31', 'AUD1018'),
('AL104', '27', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-21 14:21:08', 'AUD102'),
(NULL, 'USR001', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"userId":"USR004","staffId":"STF004","prisonId":"PRN001","username":"doctor_ruwan","role":"MEDICAL_OFFICER"}', '2026-12-02 10:47:46', 'AUD1021'),
(NULL, 'USR001', 'STAFF_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF004","updatedFields":["full_name","NIC","date_of_birth","gender","designation","department","prison_id","phone","email","status"]}', '2026-12-02 10:48:06', 'AUD1022'),
(NULL, 'USR005', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-12-02 11:19:06', 'AUD1023'),
(NULL, 'USR005', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-12-02 11:19:06', 'AUD1024'),
(NULL, 'USR005', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-12-02 11:19:07', 'AUD1025'),
(NULL, 'USR005', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-12-02 11:19:07', 'AUD1026'),
(NULL, 'USR005', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":"INM018","inmateNumber":"INM-TEST-47363","admissionId":"ADM006","admissionNumber":"ADM-2026-0006","assignmentId":"CAS017","fullName":"Test Prisoner","prisonId":"PRN001","cellId":"CEL013","assignedBy":"STF006","legalStatus":"REMAND","isReadmission":false,"photo":null}', '2026-12-02 11:19:07', 'AUD1027'),
(NULL, 'USR005', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":"INC006","incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-12-02 11:19:07', 'AUD1028'),
(NULL, 'USR005', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":"VIS006","inmateId":"INM018","passNumber":"PASS-WEL-410","prisonId":"PRN001"}', '2026-12-02 11:19:07', 'AUD1029'),
('AL105', '27', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":10,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-21 14:21:08', 'AUD103'),
(NULL, 'USR005', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":"TRF004","reference":"TRF-2026-9234","inmateId":"INM018","fromPrison":"PRN001","toPrison":"PRN002"}', '2026-12-02 11:19:07', 'AUD1030'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-02 19:58:11', 'AUD1033'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-02 19:59:58', 'AUD1034'),
(NULL, 'USR001', 'STAFF_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF005","updatedFields":["full_name","NIC","date_of_birth","gender","designation","department","prison_id","phone","email","status"]}', '2026-12-02 20:01:03', 'AUD1035'),
(NULL, 'USR001', 'ACTIVATION_INVITATION_RESENT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"targetUserId":"USR004","recipient":"dilkidesilva211@gmail.com"}', '2026-12-02 20:03:19', 'AUD1036'),
(NULL, 'USR004', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"doctor_ruwan"}', '2026-12-02 20:04:59', 'AUD1037'),
(NULL, 'USR004', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"doctor_ruwan"}', '2026-12-02 20:05:42', 'AUD1038'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-02 20:05:57', 'AUD1039'),
('AL106', '27', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"10","updatedFields":["case_status","remarks"]}', '2026-11-21 14:21:08', 'AUD104'),
(NULL, 'USR004', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-02 20:06:33', 'AUD1040'),
(NULL, 'USR004', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doctor_ruwan"}', '2026-12-02 20:06:44', 'AUD1041'),
(NULL, 'USR004', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-02 20:07:17', 'AUD1042'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-02 20:07:50', 'AUD1043'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-02 20:07:57', 'AUD1044'),
(NULL, 'USR001', 'ACTIVATION_INVITATION_RESENT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"targetUserId":"USR005","recipient":"dilkidesilva211@gmail.com"}', '2026-12-02 20:10:14', 'AUD1045'),
(NULL, 'USR001', 'ACTIVATION_INVITATION_RESENT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"targetUserId":"USR005","recipient":"dilkidesilva211@gmail.com"}', '2026-12-02 20:10:39', 'AUD1046'),
(NULL, 'USR005', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"rehabilitation_officer"}', '2026-12-02 20:12:03', 'AUD1047'),
(NULL, 'USR005', 'MFA_SETUP_CODE_VERIFICATION_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"rehabilitation_officer"}', '2026-12-02 20:12:37', 'AUD1048'),
(NULL, 'USR005', 'MFA_SETUP_CODE_VERIFICATION_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"rehabilitation_officer"}', '2026-12-02 20:13:07', 'AUD1049'),
('AL107', '27', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":10,"caseId":10,"date":"2026-11-21"}', '2026-11-21 14:21:08', 'AUD105'),
(NULL, 'USR005', 'MFA_SETUP_CODE_VERIFICATION_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"rehabilitation_officer"}', '2026-12-02 20:13:25', 'AUD1050'),
(NULL, 'USR005', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"rehabilitation_officer"}', '2026-12-02 20:13:49', 'AUD1051'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-02 20:14:09', 'AUD1052'),
(NULL, 'USR005', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-02 20:14:54', 'AUD1053'),
(NULL, 'USR005', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"REHABILITATION_OFFICER","username":"rehabilitation_officer"}', '2026-12-02 20:15:09', 'AUD1054'),
(NULL, 'USR005', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 02:19:04', 'AUD1055'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-03 02:19:21', 'AUD1056'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 02:20:00', 'AUD1057'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 02:20:32', 'AUD1058'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-03 02:20:48', 'AUD1059'),
('AL108', '27', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"10","caseId":10,"status":"COMPLETED"}', '2026-11-21 14:21:08', 'AUD106'),
(NULL, 'USR002', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 02:20:59', 'AUD1060'),
(NULL, 'USR004', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 02:21:27', 'AUD1061'),
(NULL, 'USR004', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doctor_ruwan"}', '2026-12-03 02:21:40', 'AUD1062'),
(NULL, 'USR004', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 02:22:20', 'AUD1063'),
(NULL, 'USR005', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 02:22:52', 'AUD1064'),
(NULL, 'USR005', 'MFA_TOTP_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"rehabilitation_officer","attempts":1}', '2026-12-03 02:23:02', 'AUD1065'),
(NULL, 'USR005', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 02:23:23', 'AUD1066'),
(NULL, 'USR005', 'MFA_TOTP_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"rehabilitation_officer","attempts":1}', '2026-12-03 02:23:38', 'AUD1067'),
(NULL, 'USR005', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 02:24:17', 'AUD1068'),
(NULL, 'USR005', 'MFA_TOTP_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"rehabilitation_officer","attempts":1}', '2026-12-03 02:24:37', 'AUD1069'),
('AL109', '29', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-21 14:32:56', 'AUD107'),
(NULL, 'USR005', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 02:24:55', 'AUD1070'),
(NULL, 'USR005', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"REHABILITATION_OFFICER","username":"rehabilitation_officer"}', '2026-12-03 02:25:09', 'AUD1071'),
(NULL, 'USR005', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 02:25:31', 'AUD1072'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-03 04:25:12', 'AUD1073'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-03 04:25:18', 'AUD1074'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 04:25:41', 'AUD1075'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-03 04:26:10', 'AUD1076'),
(NULL, 'USR004', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 04:27:09', 'AUD1077'),
(NULL, 'USR004', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doctor_ruwan"}', '2026-12-03 04:27:22', 'AUD1078'),
(NULL, 'USR005', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-03 04:28:10', 'AUD1079'),
('AL110', '29', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-21 14:32:56', 'AUD108'),
(NULL, 'USR005', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 04:28:44', 'AUD1080'),
(NULL, 'USR005', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"REHABILITATION_OFFICER","username":"rehabilitation_officer"}', '2026-12-03 04:29:13', 'AUD1081'),
(NULL, 'USR005', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 04:30:55', 'AUD1082'),
(NULL, 'USR004', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 04:35:09', 'AUD1083'),
(NULL, 'USR004', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doctor_ruwan"}', '2026-12-03 04:35:28', 'AUD1084'),
(NULL, 'USR004', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 04:46:42', 'AUD1085'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-03 04:46:57', 'AUD1086'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 04:47:02', 'AUD1087'),
(NULL, 'USR002', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-03 04:47:21', 'AUD1088'),
(NULL, 'USR002', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":2,"locked":false}', '2026-12-03 04:47:31', 'AUD1089'),
('AL111', '29', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-21 14:32:56', 'AUD109'),
(NULL, 'USR002', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":3,"locked":false}', '2026-12-03 04:47:48', 'AUD1090'),
(NULL, 'USR002', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":4,"locked":false}', '2026-12-03 04:47:52', 'AUD1091'),
(NULL, 'USR002', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":5,"locked":true}', '2026-12-03 04:47:59', 'AUD1092'),
(NULL, 'USR005', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 04:48:40', 'AUD1093'),
(NULL, 'USR005', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"REHABILITATION_OFFICER","username":"rehabilitation_officer"}', '2026-12-03 04:48:50', 'AUD1094');
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
(NULL, 'USR005', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 04:49:32', 'AUD1095'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-03 04:52:56', 'AUD1096'),
(NULL, 'USR001', 'PASSWORD_RESET_COMPLETED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"dilki"}', '2026-12-03 04:54:32', 'AUD1097'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 04:55:20', 'AUD1098'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-03 04:56:22', 'AUD1099'),
('AL112', '29', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-21 14:32:57', 'AUD110'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":2,"locked":false}', '2026-12-03 04:56:30', 'AUD1100'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":3,"locked":false}', '2026-12-03 04:56:37', 'AUD1101'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":4,"locked":false}', '2026-12-03 04:57:14', 'AUD1102'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":5,"locked":true}', '2026-12-03 04:57:31', 'AUD1103'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":6,"locked":true}', '2026-12-03 05:12:32', 'AUD1104'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 05:12:51', 'AUD1105'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-03 05:13:11', 'AUD1106'),
(NULL, 'USR002', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 05:13:37', 'AUD1107'),
(NULL, 'USR004', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-03 05:15:11', 'AUD1108'),
(NULL, 'USR004', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-03 05:15:21', 'AUD1109'),
('AL113', '29', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":11,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-21 14:32:57', 'AUD111'),
(NULL, 'USR004', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doctor_ruwan"}', '2026-12-03 05:15:38', 'AUD1110'),
(NULL, 'USR004', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-03 05:15:54', 'AUD1111'),
(NULL, 'USR001', 'ACCOUNT_UNLOCKED', '127.0.0.1', 'Recovery-Script', '{"targetUserId":"USR001","username":"dilki","previousFailedAttempts":6,"previousLockedUntil":"2026-12-03T05:27:33.000Z","preservedAccountStatus":"ACTIVE","reason":"Immediate administrative recovery for accounts locked by failed login attempts"}', '2026-12-03 05:19:40', 'AUD1112'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-03 17:29:35', 'AUD1113'),
(NULL, 'USR001', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":2,"locked":false}', '2026-12-03 17:29:43', 'AUD1114'),
(NULL, 'USR001', 'PASSWORD_RESET_COMPLETED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"dilki"}', '2026-12-03 17:35:49', 'AUD1115'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-03 17:36:21', 'AUD1116'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-06 14:13:28', 'AUD1117'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-06 14:13:34', 'AUD1118'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-06 14:13:57', 'AUD1119'),
('AL114', '29', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"11","updatedFields":["case_status","remarks"]}', '2026-11-21 14:32:57', 'AUD112'),
(NULL, NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-12-08 18:01:24', 'AUD1120'),
(NULL, 'USR014', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-12-08 18:01:25', 'AUD1129'),
('AL115', '29', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":11,"caseId":11,"date":"2026-11-21"}', '2026-11-21 14:32:57', 'AUD113'),
(NULL, 'USR014', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-12-08 18:01:25', 'AUD1132'),
('AL116', '29', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"11","caseId":11,"status":"COMPLETED"}', '2026-11-21 14:32:57', 'AUD114'),
(NULL, NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-4769","inmateId":"INM001"}', '2026-12-08 18:01:25', 'AUD1148'),
(NULL, NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"MED005","updatedFields":["allergies","medical_notes"]}', '2026-12-08 18:01:25', 'AUD1149'),
('AL117', '31', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 13:55:40', 'AUD115'),
(NULL, NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"non_existent_officer_user"}', '2026-12-08 18:01:26', 'AUD1156'),
(NULL, 'USR014', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-12-08 18:01:53', 'AUD1158'),
(NULL, 'USR014', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-12-08 18:01:53', 'AUD1159'),
('AL118', '31', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 13:55:40', 'AUD116'),
(NULL, 'USR014', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-12-08 18:01:53', 'AUD1160'),
(NULL, 'USR014', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-12-08 18:01:53', 'AUD1161'),
(NULL, 'USR014', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-12-08 18:01:53', 'AUD1162'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-08 18:16:29', 'AUD1163'),
(NULL, 'USR001', 'STAFF_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF003","updatedFields":["full_name","NIC","date_of_birth","gender","designation","department","prison_id","phone","email","status"]}', '2026-12-08 18:17:30', 'AUD1164'),
(NULL, 'USR001', 'ACTIVATION_INVITATION_RESENT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"targetUserId":"USR003","recipient":"dilkidesilva211@gmail.com"}', '2026-12-08 18:18:24', 'AUD1165'),
(NULL, 'USR003', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"advocate_nimali"}', '2026-12-08 18:19:28', 'AUD1166'),
(NULL, 'USR003', 'MFA_SETUP_CODE_VERIFICATION_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"advocate_nimali"}', '2026-12-08 18:19:45', 'AUD1167'),
(NULL, 'USR003', 'MFA_SETUP_CODE_VERIFICATION_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"advocate_nimali"}', '2026-12-08 18:19:48', 'AUD1168'),
(NULL, 'USR003', 'MFA_SETUP_CODE_VERIFICATION_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"advocate_nimali"}', '2026-12-08 18:20:16', 'AUD1169'),
('AL119', '31', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 13:55:40', 'AUD117'),
(NULL, 'USR003', 'MFA_SETUP_CODE_VERIFICATION_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"advocate_nimali"}', '2026-12-08 18:20:41', 'AUD1170'),
(NULL, 'USR003', 'MFA_SETUP_CODE_VERIFICATION_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"advocate_nimali"}', '2026-12-08 18:20:44', 'AUD1171'),
(NULL, 'USR003', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"advocate_nimali"}', '2026-12-08 18:20:53', 'AUD1172'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-08 18:22:40', 'AUD1173'),
(NULL, 'USR003', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-08 18:23:00', 'AUD1174'),
(NULL, 'USR003', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"advocate_nimali"}', '2026-12-08 18:23:15', 'AUD1175'),
(NULL, 'USR006', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-12-08 18:56:00', 'AUD1176'),
(NULL, 'USR006', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-12-08 18:56:01', 'AUD1178'),
('AL120', '31', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-22 13:55:40', 'AUD118'),
(NULL, 'USR006', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-12-08 18:56:01', 'AUD1180'),
(NULL, 'USR006', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-12-08 18:56:01', 'AUD1181'),
(NULL, 'USR006', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":"INM018","inmateNumber":"INM-TEST-61585","admissionId":"ADM006","admissionNumber":"ADM-2026-0006","assignmentId":"CAS017","fullName":"Test Prisoner","prisonId":"PRN001","cellId":"CEL013","assignedBy":"STF006","legalStatus":"REMAND","isReadmission":false,"photo":null}', '2026-12-08 18:56:01', 'AUD1186'),
(NULL, 'USR006', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":"INC006","incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-12-08 18:56:01', 'AUD1189'),
('AL121', '31', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":12,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-22 13:55:40', 'AUD119'),
(NULL, 'USR006', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":"VIS006","inmateId":"INM018","passNumber":"PASS-WEL-213","prisonId":"PRN001"}', '2026-12-08 18:56:01', 'AUD1191'),
(NULL, 'USR006', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":"TRF004","reference":"TRF-2026-6575","inmateId":"INM018","fromPrison":"PRN001","toPrison":"PRN002"}', '2026-12-08 18:56:01', 'AUD1192'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-09 17:24:12', 'AUD1195'),
(NULL, 'USR001', 'STAFF_PROFILE_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF001","fields":{"phone":"0771824628","email":"dilkidesilva211@gmail.com"}}', '2026-12-09 17:28:56', 'AUD1196'),
(NULL, 'USR001', 'PASSWORD_CHANGED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-09 17:31:25', 'AUD1197'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-09 17:31:41', 'AUD1198'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-09 17:31:56', 'AUD1199'),
('AL122', '31', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"12","updatedFields":["case_status","remarks"]}', '2026-11-22 13:55:40', 'AUD120'),
(NULL, 'USR001', 'STAFF_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF006","staffNumber":"STF-7223","fullName":"Swetha Bandara","prisonId":"PRN001","accountCreated":false,"username":null}', '2026-12-09 17:38:26', 'AUD1200'),
(NULL, 'USR001', 'STAFF_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF007","staffNumber":"PO-8002","fullName":"Yohan Siriwardena","prisonId":"PRN001","accountCreated":false,"username":null}', '2026-12-09 17:49:21', 'AUD1201'),
(NULL, 'USR001', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"userId":"USR006","staffId":"STF007","prisonId":"PRN001","username":"yohan","role":"PRISON_OFFICER"}', '2026-12-09 17:50:35', 'AUD1202'),
(NULL, 'USR006', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"yohan"}', '2026-12-09 17:59:05', 'AUD1203'),
(NULL, 'USR006', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"yohan"}', '2026-12-09 18:02:14', 'AUD1204'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-09 18:02:24', 'AUD1205'),
(NULL, 'USR006', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-09 18:03:05', 'AUD1206'),
(NULL, 'USR006', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"yohan"}', '2026-12-09 18:03:16', 'AUD1207'),
(NULL, 'USR006', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-09 18:04:15', 'AUD1208'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-09 18:04:47', 'AUD1209'),
('AL123', '31', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":12,"caseId":12,"date":"2026-11-22"}', '2026-11-22 13:55:40', 'AUD121'),
(NULL, 'USR001', 'REPORT_GENERATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"reportId":"RPT003","reportType":"USER_ACCOUNTS","fileType":"PDF","recordCount":0}', '2026-12-09 18:08:49', 'AUD1210'),
('AL124', '31', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"12","caseId":12,"status":"COMPLETED"}', '2026-11-22 13:55:40', 'AUD122'),
('AL125', '31', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":11,"documentRef":"DOC-2026-4541","docType":"COURT_ORDER"}', '2026-11-22 13:55:40', 'AUD123'),
(NULL, 'USR001', 'REPORT_DOWNLOAD_XLSX', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"reportId":"RPT002","reportType":"PRISON_OVERVIEW","fileName":"PRISON_OVERVIEW_2026-11-25_REP003.xlsx"}', '2026-12-09 18:30:27', 'AUD1230'),
(NULL, 'USR001', 'REPORT_DOWNLOAD_PDF', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"reportId":"RPT002","reportType":"PRISON_OVERVIEW","fileName":"PRISON_OVERVIEW_2026-11-25_REP003.pdf"}', '2026-12-09 18:30:30', 'AUD1231'),
(NULL, 'USR001', 'REPORT_DOWNLOAD_XLSX', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"reportId":"RPT002","reportType":"PRISON_OVERVIEW","fileName":"PRISON_OVERVIEW_2026-11-25_REP003.xlsx"}', '2026-12-09 18:30:39', 'AUD1232'),
(NULL, 'USR001', 'REPORT_GENERATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"reportId":"RPT004","reportType":"USER_ACCOUNTS","fileType":"PDF","prisonId":"PRN001","recordCount":6}', '2026-12-09 18:32:44', 'AUD1233'),
(NULL, 'USR001', 'REPORT_DOWNLOAD_PDF', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"reportId":"RPT004","reportType":"USER_ACCOUNTS","fileName":"USER_ACCOUNTS_2026-12-09_RPT004.pdf"}', '2026-12-09 18:32:53', 'AUD1234'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-09 18:56:04', 'AUD1235'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-10 09:46:01', 'AUD1236'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-10 09:46:53', 'AUD1237'),
(NULL, 'USR002', 'PASSWORD_CHANGED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-10 10:01:47', 'AUD1238'),
(NULL, 'USR002', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-10 10:01:57', 'AUD1239'),
('AL126', '31', 'LEGAL_REPRESENTATION_ASSIGNED', '127.0.0.1', 'node', '{"representationId":8,"inmateId":1,"type":"STATE_LEGAL_AID"}', '2026-11-22 13:55:40', 'AUD124'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-10 10:02:20', 'AUD1240'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-10 10:02:36', 'AUD1241');
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
(NULL, 'USR002', 'STAFF_PROFILE_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF002","fields":{"phone":"+94 77 912 3457","email":"dilkidesilva211@gmail.com"}}', '2026-12-10 10:03:18', 'AUD1242'),
('AL127', '32', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-22 13:59:20', 'AUD125'),
('AL128', '34', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 13:59:20', 'AUD126'),
(NULL, 'USR014', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-12-10 10:52:11', 'AUD1267'),
(NULL, 'USR014', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-12-10 10:52:11', 'AUD1268'),
('AL129', '32', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-22 13:59:20', 'AUD127'),
('AL130', '34', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 13:59:20', 'AUD128'),
('AL131', '32', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 13:59:20', 'AUD129'),
(NULL, 'USR014', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-12-10 10:54:15', 'AUD1294'),
(NULL, 'USR014', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-12-10 10:54:15', 'AUD1295'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-10 10:57:02', 'AUD1296'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-10 10:57:26', 'AUD1297'),
('AL132', '32', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-22 13:59:20', 'AUD130'),
('AL133', '34', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 13:59:20', 'AUD131'),
('AL134', '34', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-22 13:59:20', 'AUD132'),
('AL135', '32', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 13:59:20', 'AUD133'),
('AL136', '32', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-22 13:59:20', 'AUD134'),
(NULL, 'USR002', 'PRISONER_ADMITTED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"inmateId":"INM018","inmateNumber":"INM018","admissionId":"ADM006","admissionNumber":"ADM-2026-0006","assignmentId":"CAS017","fullName":"Vishwa Kodikara","prisonId":"PRN001","cellId":"CEL006","assignedBy":"STF002","legalStatus":"NOT_PREVIOUSLY_CONVICTED","isReadmission":false,"photo":"/uploads/inmates/inmate_1796918632014_1323787c4481944c.png"}', '2026-12-10 16:03:52', 'AUD1346'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-10 17:29:28', 'AUD1347'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-10 17:29:47', 'AUD1348'),
(NULL, 'USR002', 'VISITOR_REGISTERED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"visitorId":"VIS007","visitorNumber":"VIS-007","fullName":"Deshani Kodikara","identificationType":"NIC","verificationStatus":"PENDING"}', '2026-12-10 17:56:02', 'AUD1349'),
('AL137', '34', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":13,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-22 13:59:20', 'AUD135'),
(NULL, 'USR002', 'VISIT_BOOKED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"visitId":"VST005","visitorId":"VIS007","visitorNumber":"VIS-007","visitorReused":false,"inmateId":"INM018","prisonId":"PRN001","visitType":"Family Visit","visitDate":"2026-12-10","visitTime":"10:00:00","passNumber":"PASS-WEL-805","visitStatus":"APPROVED"}', '2026-12-10 17:56:02', 'AUD1350'),
(NULL, 'USR002', 'VISIT_CHECKED_IN', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"visitId":"VST005","visitorId":"VIS007","passNumber":"PASS-WEL-805"}', '2026-12-10 17:56:20', 'AUD1351'),
(NULL, 'USR002', 'VISIT_CHECKED_OUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"visitId":"VST005","visitorId":"VIS007","passNumber":"PASS-WEL-805"}', '2026-12-10 17:56:25', 'AUD1352'),
(NULL, 'USR002', 'VISITOR_VERIFICATION_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"visitorId":"VIS007","visitorNumber":"VIS-007","identificationType":"NIC","previousVerificationStatus":"PENDING","newVerificationStatus":"VERIFIED","documentInspected":true,"detailsMatched":true,"documentExpiryDate":null,"remarks":null}', '2026-12-10 18:50:49', 'AUD1353'),
(NULL, 'USR002', 'CELL_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"cellId":"CEL001","prisonId":"PRN001","block":"Block A","floor":1,"cellNumber":"A-101","cellType":"Maximum Security","capacity":5,"securityLevel":"LOW","status":"FULL"}', '2026-12-10 19:11:12', 'AUD1354'),
(NULL, 'USR002', 'CELL_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"cellId":"CEL014","prisonId":"PRN001","block":"Block B","floor":2,"cellNumber":"B-109","cellType":"Maximum Security","capacity":50,"securityLevel":"MEDIUM","status":"AVAILABLE"}', '2026-12-10 19:12:16', 'AUD1355'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-11 06:33:22', 'AUD1356'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-11 06:33:44', 'AUD1357'),
(NULL, 'USR002', 'TRANSFER_SCHEDULED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"transferId":"TRF002","transferReference":"TRF-2026-0042","scheduledDate":"2026-12-11","previousStatus":"APPROVED","newStatus":"SCHEDULED","staffId":"STF002"}', '2026-12-11 09:41:32', 'AUD1358'),
(NULL, 'USR002', 'TRANSFER_DISPATCHED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"transferId":"TRF002","transferReference":"TRF-2026-0042","inmateId":"INM007","fromPrisonId":"PRN001","toPrisonId":"PRN002","previousStatus":"SCHEDULED","newStatus":"IN_TRANSIT","staffId":"STF002"}', '2026-12-11 09:41:49', 'AUD1359'),
('AL138', '34', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"13","updatedFields":["case_status","remarks"]}', '2026-11-22 13:59:20', 'AUD136'),
(NULL, 'USR002', 'TRANSFER_REQUESTED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"transferId":"TRF004","transferReference":"TRF-2026-0004","inmateId":"INM015","fromPrisonId":"PRN001","toPrisonId":"PRN002","priority":"MEDIUM","scheduledDate":"2026-12-20","requestedBy":"STF002"}', '2026-12-11 09:42:37', 'AUD1360'),
(NULL, 'USR002', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-11 18:32:31', 'AUD1361'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-11 18:32:47', 'AUD1362'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-11 18:34:00', 'AUD1363'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-11 18:34:18', 'AUD1364'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-11 18:34:42', 'AUD1365'),
(NULL, 'USR002', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-11 19:01:43', 'AUD1366'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-12 13:38:51', 'AUD1367'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-12 13:41:57', 'AUD1368'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-12 13:46:27', 'AUD1369'),
('AL139', '34', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":13,"caseId":13,"date":"2026-11-22"}', '2026-11-22 13:59:20', 'AUD137'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-12 13:46:50', 'AUD1370'),
(NULL, 'USR002', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-12 13:53:09', 'AUD1371'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-12 13:54:05', 'AUD1372'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-12 14:00:08', 'AUD1373'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-12 17:50:51', 'AUD1374'),
(NULL, 'USR003', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-12 17:54:16', 'AUD1375'),
(NULL, 'USR003', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"advocate_nimali"}', '2026-12-12 17:54:38', 'AUD1376'),
(NULL, 'USR003', 'STAFF_PROFILE_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF003","fields":{"phone":"0778899002","email":"dilkidesilva211@gmail.com"}}', '2026-12-12 17:55:12', 'AUD1377'),
(NULL, 'USR003', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"caseId":"LGC008","caseNumber":"HC-906","inmateId":"INM017","prisonId":"PRN001"}', '2026-12-12 17:56:52', 'AUD1378'),
(NULL, 'USR003', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"hearingId":"HGR009","caseId":"LGC008","date":"2026-12-12","prisonId":"PRN001"}', '2026-12-12 17:58:26', 'AUD1379'),
('AL140', '34', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"13","caseId":13,"status":"COMPLETED"}', '2026-11-22 13:59:20', 'AUD138'),
(NULL, 'USR003', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"documentId":"LDO005","documentRef":"DOC-2026-2898","docType":"COURT_ORDER","prisonId":"PRN001"}', '2026-12-12 17:59:51', 'AUD1380'),
(NULL, 'USR003', 'LEGAL_DOCUMENT_STATUS_CHANGED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"documentId":"LDO005","newStatus":"REJECTED","prisonId":"PRN001"}', '2026-12-12 18:00:56', 'AUD1381'),
(NULL, 'USR003', 'LEGAL_DOCUMENT_STATUS_CHANGED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"documentId":"LDO002","newStatus":"VERIFIED","prisonId":"PRN001"}', '2026-12-12 18:01:10', 'AUD1382'),
(NULL, 'USR003', 'COURT_HEARING_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"hearingId":"HGR001","caseId":"LGC001","status":"SCHEDULED","prisonId":"PRN001"}', '2026-12-12 18:02:19', 'AUD1383'),
(NULL, 'USR003', 'LEGAL_DOCUMENT_STATUS_CHANGED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"documentId":"LDO001","newStatus":"REJECTED","prisonId":"PRN001"}', '2026-12-12 18:06:08', 'AUD1384'),
(NULL, 'USR003', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"caseId":"LGC001","prisonId":"PRN001","updatedFields":["court_name","court_location","case_type","case_category","prosecuting_agency","offence","case_description","filing_date","next_hearing_date","legal_status","bail_status","bail_amount","case_status","priority","sentence_details","remarks"]}', '2026-12-12 18:06:23', 'AUD1385'),
(NULL, 'USR003', 'COURT_HEARING_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"hearingId":"HGR006","caseId":"LGC004","status":"SCHEDULED","prisonId":"PRN001"}', '2026-12-12 18:06:54', 'AUD1386'),
(NULL, 'USR003', 'LEGAL_DOCUMENT_STATUS_CHANGED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"documentId":"LDO004","newStatus":"REJECTED","prisonId":"PRN001"}', '2026-12-12 18:08:04', 'AUD1387'),
(NULL, 'USR003', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-12 18:13:08', 'AUD1388'),
(NULL, 'USR004', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-12 18:31:55', 'AUD1389'),
('AL141', '34', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":12,"documentRef":"DOC-2026-8625","docType":"COURT_ORDER"}', '2026-11-22 13:59:20', 'AUD139'),
(NULL, 'USR004', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doctor_ruwan"}', '2026-12-12 18:32:09', 'AUD1390'),
(NULL, NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"MED001","updatedFields":["inmate_id","blood_group","allergies","medical_conditions","medical_history","current_medications","diagnosis","checkup_details","treatment_details","medical_notes","status","last_checkup_date","next_checkup_date"]}', '2026-12-12 18:36:53', 'AUD1391'),
(NULL, NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"MED001","updatedFields":["inmate_id","blood_group","allergies","medical_conditions","medical_history","current_medications","diagnosis","checkup_details","treatment_details","medical_notes","status","last_checkup_date","next_checkup_date"]}', '2026-12-12 18:37:05', 'AUD1392'),
(NULL, 'USR004', 'STAFF_PROFILE_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF004","fields":{"phone":"+94771234889","email":"dilkidesilva211@gmail.com"}}', '2026-12-12 18:39:06', 'AUD1393'),
(NULL, 'USR004', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-12 18:39:24', 'AUD1394'),
(NULL, 'USR005', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-12 18:43:55', 'AUD1395'),
(NULL, 'USR005', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"REHABILITATION_OFFICER","username":"rehabilitation_officer"}', '2026-12-12 18:44:07', 'AUD1396'),
(NULL, 'USR005', 'STAFF_PROFILE_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF005","fields":{"phone":"+94773344557","email":"dilkidesilva211@gmail.com"}}', '2026-12-12 18:44:51', 'AUD1397'),
('AL142', '34', 'LEGAL_REPRESENTATION_ASSIGNED', '127.0.0.1', 'node', '{"representationId":9,"inmateId":1,"type":"STATE_LEGAL_AID"}', '2026-11-22 13:59:20', 'AUD140'),
('AL143', '32', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":35,"staffId":39,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-22 13:59:51', 'AUD141'),
('AL144', '35', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-22 13:59:51', 'AUD142'),
('AL145', '35', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-22 13:59:51', 'AUD143'),
('AL146', '35', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 13:59:51', 'AUD144'),
('AL147', '35', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-22 13:59:51', 'AUD145'),
('AL148', '35', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-22 13:59:51', 'AUD146'),
('AL149', 'USR002', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"officer_kasun"}', '2026-11-22 14:13:34', 'AUD147'),
('AL150', 'USR002', 'MFA_SETUP_CODE_VERIFICATION_FAILED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"officer_kasun"}', '2026-11-22 14:14:10', 'AUD148'),
('AL151', 'USR002', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"officer_kasun"}', '2026-11-22 14:14:45', 'AUD149'),
('AL152', 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-11-22 14:15:04', 'AUD150'),
('AL153', 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-11-22 14:15:19', 'AUD151'),
('AL154', '36', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 16:51:56', 'AUD152'),
('AL155', '36', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 16:51:56', 'AUD153'),
('AL156', '36', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 16:51:56', 'AUD154'),
('AL157', '37', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-22 16:51:56', 'AUD155'),
('AL158', '38', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 16:54:22', 'AUD156'),
('AL159', '38', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 16:54:22', 'AUD157'),
('AL160', '38', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 16:54:22', 'AUD158'),
('AL161', '38', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-22 16:54:22', 'AUD159'),
('AL162', '38', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":16,"inmateNumber":"INM-TEST-62283","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-22 16:54:22', 'AUD160'),
('AL163', '38', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":5,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-22 16:54:22', 'AUD161'),
('AL164', '38', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":16,"passNumber":"PASS-WEL-249","prisonId":1}', '2026-11-22 16:54:22', 'AUD162'),
('AL165', '38', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":4,"reference":"TRF-2026-9389","inmateId":16,"fromPrison":1,"toPrison":2}', '2026-11-22 16:54:22', 'AUD163'),
('AL166', '39', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 16:55:04', 'AUD164'),
('AL167', '39', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 16:55:04', 'AUD165');
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
('AL168', '39', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 16:55:04', 'AUD166'),
('AL169', '39', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-22 16:55:04', 'AUD167'),
('AL170', '39', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":17,"inmateNumber":"INM-TEST-04396","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-22 16:55:04', 'AUD168'),
('AL171', '39', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":6,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-22 16:55:04', 'AUD169'),
('AL172', '39', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":17,"passNumber":"PASS-WEL-357","prisonId":1}', '2026-11-22 16:55:04', 'AUD170'),
('AL173', '39', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":5,"reference":"TRF-2026-1039","inmateId":17,"fromPrison":1,"toPrison":2}', '2026-11-22 16:55:04', 'AUD171'),
('AL174', '40', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:00:20', 'AUD172'),
('AL175', '40', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:00:20', 'AUD173'),
('AL176', '40', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:00:20', 'AUD174'),
('AL177', '40', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-22 17:00:20', 'AUD175'),
('AL178', '40', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":18,"inmateNumber":"INM-TEST-20794","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-22 17:00:20', 'AUD176'),
('AL179', '40', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-22","shift":"MORNING","recordCount":1,"staffId":46}', '2026-11-22 17:00:20', 'AUD177'),
('AL180', '40', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":7,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-22 17:00:20', 'AUD178'),
('AL181', '40', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":18,"passNumber":"PASS-WEL-431","prisonId":1}', '2026-11-22 17:00:20', 'AUD179'),
('AL182', '40', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":6,"reference":"TRF-2026-8491","inmateId":18,"fromPrison":1,"toPrison":2}', '2026-11-22 17:00:21', 'AUD180'),
('AL183', '41', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:04:07', 'AUD181'),
('AL184', '41', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:04:07', 'AUD182'),
('AL185', '41', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:04:07', 'AUD183'),
('AL186', '41', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-22 17:04:07', 'AUD184'),
('AL187', '41', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":19,"inmateNumber":"INM-TEST-48345","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-22 17:04:08', 'AUD185'),
('AL188', '41', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-22","shift":"MORNING","recordCount":1,"staffId":48}', '2026-11-22 17:04:08', 'AUD186'),
('AL189', '41', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":8,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-22 17:04:08', 'AUD187'),
('AL190', '41', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":19,"passNumber":"PASS-WEL-973","prisonId":1}', '2026-11-22 17:04:08', 'AUD188'),
('AL191', '41', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":7,"reference":"TRF-2026-5629","inmateId":19,"fromPrison":1,"toPrison":2}', '2026-11-22 17:04:08', 'AUD189'),
('AL192', '42', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:08:12', 'AUD190'),
('AL193', '42', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:08:12', 'AUD191'),
('AL194', '42', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:08:13', 'AUD192'),
('AL195', '42', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-22 17:08:13', 'AUD193'),
('AL196', '42', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":20,"inmateNumber":"INM-TEST-93097","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-22 17:08:13', 'AUD194'),
('AL197', '42', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-22","shift":"MORNING","recordCount":1,"staffId":50}', '2026-11-22 17:08:13', 'AUD195'),
('AL198', '42', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":9,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-22 17:08:13', 'AUD196'),
('AL199', '42', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":20,"passNumber":"PASS-WEL-388","prisonId":1}', '2026-11-22 17:08:13', 'AUD197'),
('AL200', '42', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":8,"reference":"TRF-2026-5516","inmateId":20,"fromPrison":1,"toPrison":2}', '2026-11-22 17:08:13', 'AUD198'),
('AL201', '43', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:09:13', 'AUD199'),
('AL202', '43', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:09:13', 'AUD200'),
('AL203', '43', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:09:13', 'AUD201'),
('AL204', '43', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-22 17:09:13', 'AUD202'),
('AL205', '43', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":21,"inmateNumber":"INM-TEST-53443","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-22 17:09:13', 'AUD203'),
('AL206', '43', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-22","shift":"MORNING","recordCount":1,"staffId":52}', '2026-11-22 17:09:13', 'AUD204'),
('AL207', '43', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":10,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-22 17:09:13', 'AUD205'),
('AL208', '43', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":21,"passNumber":"PASS-WEL-130","prisonId":1}', '2026-11-22 17:09:13', 'AUD206'),
('AL209', '43', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":9,"reference":"TRF-2026-5881","inmateId":21,"fromPrison":1,"toPrison":2}', '2026-11-22 17:09:13', 'AUD207'),
('AL210', '44', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:10:48', 'AUD208'),
('AL211', '44', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:10:48', 'AUD209'),
('AL212', '44', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:10:49', 'AUD210'),
('AL213', '44', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-22 17:10:49', 'AUD211'),
('AL214', '44', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":22,"inmateNumber":"INM-TEST-49120","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-22 17:10:49', 'AUD212'),
('AL215', '44', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-22","shift":"MORNING","recordCount":1,"staffId":54}', '2026-11-22 17:10:49', 'AUD213'),
('AL216', '44', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":11,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-22 17:10:49', 'AUD214'),
('AL217', '44', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":22,"passNumber":"PASS-WEL-789","prisonId":1}', '2026-11-22 17:10:49', 'AUD215'),
('AL218', '44', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":10,"reference":"TRF-2026-3845","inmateId":22,"fromPrison":1,"toPrison":2}', '2026-11-22 17:10:49', 'AUD216'),
('AL219', '45', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:10:49', 'AUD217'),
('AL220', '45', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-22 17:10:49', 'AUD218'),
('AL221', '46', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-22 17:11:27', 'AUD219'),
('AL222', '47', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:11:27', 'AUD220'),
('AL223', '49', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 17:11:27', 'AUD221'),
('AL224', '47', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 17:11:27', 'AUD222'),
('AL225', '46', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-22 17:11:27', 'AUD223'),
('AL226', '49', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 17:11:27', 'AUD224'),
('AL227', '46', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:11:27', 'AUD225'),
('AL228', '47', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:11:27', 'AUD226'),
('AL229', '49', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:11:27', 'AUD227'),
('AL230', '46', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-22 17:11:28', 'AUD228'),
('AL231', '47', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-22 17:11:28', 'AUD229'),
('AL232', '49', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-22 17:11:28', 'AUD230'),
('AL233', '49', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":14,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-22 17:11:28', 'AUD231'),
('AL234', '47', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":23,"inmateNumber":"INM-TEST-88107","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-22 17:11:28', 'AUD232'),
('AL235', '46', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:11:28', 'AUD233'),
('AL236', '49', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"14","updatedFields":["case_status","remarks"]}', '2026-11-22 17:11:28', 'AUD234'),
('AL237', '46', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-22 17:11:28', 'AUD235'),
('AL238', '47', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-22","shift":"MORNING","recordCount":1,"staffId":57}', '2026-11-22 17:11:28', 'AUD236'),
('AL239', '49', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":14,"caseId":14,"date":"2026-11-22"}', '2026-11-22 17:11:28', 'AUD237'),
('AL240', '49', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"14","caseId":14,"status":"COMPLETED"}', '2026-11-22 17:11:28', 'AUD238'),
('AL241', '47', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":12,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-22 17:11:28', 'AUD239'),
('AL242', '49', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":13,"documentRef":"DOC-2026-3261","docType":"COURT_ORDER"}', '2026-11-22 17:11:28', 'AUD240'),
('AL243', '47', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":23,"passNumber":"PASS-WEL-537","prisonId":1}', '2026-11-22 17:11:28', 'AUD241'),
('AL244', '47', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":11,"reference":"TRF-2026-5722","inmateId":23,"fromPrison":1,"toPrison":2}', '2026-11-22 17:11:28', 'AUD242'),
('AL245', '49', 'LEGAL_REPRESENTATION_ASSIGNED', '127.0.0.1', 'node', '{"representationId":10,"inmateId":1,"type":"STATE_LEGAL_AID"}', '2026-11-22 17:11:28', 'AUD243'),
('AL246', '51', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:11:28', 'AUD244'),
('AL247', '51', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-22 17:11:28', 'AUD245'),
('AL248', '46', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":50,"staffId":60,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-22 17:11:49', 'AUD246'),
('AL249', '50', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-22 17:11:49', 'AUD247'),
('AL250', '50', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-22 17:11:49', 'AUD248'),
('AL251', '50', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 17:11:49', 'AUD249'),
('AL252', '50', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-22 17:11:49', 'AUD250'),
('AL253', '50', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-22 17:11:49', 'AUD251'),
('AL254', 'USR002', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-11-22 17:36:32', 'AUD252'),
('AL255', 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-11-22 17:36:53', 'AUD253'),
('AL256', 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-11-22 17:37:38', 'AUD254'),
('AL257', '53', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 18:17:42', 'AUD255'),
('AL258', '53', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 18:17:42', 'AUD256'),
('AL259', '53', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 18:17:42', 'AUD257'),
('AL260', '53', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-22 18:17:42', 'AUD258'),
('AL261', '53', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":15,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-22 18:17:42', 'AUD259'),
('AL262', '53', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"15","updatedFields":["case_status","remarks"]}', '2026-11-22 18:17:42', 'AUD260'),
('AL263', '53', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":15,"caseId":15,"date":"2026-11-22"}', '2026-11-22 18:17:42', 'AUD261'),
('AL264', '53', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"15","caseId":15,"status":"COMPLETED"}', '2026-11-22 18:17:42', 'AUD262'),
('AL265', '53', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":14,"documentRef":"DOC-2026-9283","docType":"COURT_ORDER"}', '2026-11-22 18:17:42', 'AUD263'),
('AL266', '53', 'LEGAL_REPRESENTATION_ASSIGNED', '127.0.0.1', 'node', '{"representationId":11,"inmateId":1,"type":"STATE_LEGAL_AID"}', '2026-11-22 18:17:42', 'AUD264'),
('AL267', '55', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 18:18:51', 'AUD265');
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
('AL268', '55', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 18:18:51', 'AUD266'),
('AL269', '55', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 18:18:51', 'AUD267'),
('AL270', '55', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-22 18:18:51', 'AUD268'),
('AL271', '55', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":16,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-22 18:18:51', 'AUD269'),
('AL272', '55', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"16","updatedFields":["case_status","remarks"]}', '2026-11-22 18:18:51', 'AUD270'),
('AL273', '55', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":16,"caseId":16,"date":"2026-11-22"}', '2026-11-22 18:18:51', 'AUD271'),
('AL274', '55', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"16","caseId":16,"status":"COMPLETED"}', '2026-11-22 18:18:51', 'AUD272'),
('AL275', '55', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":15,"documentRef":"DOC-2026-6988","docType":"COURT_ORDER"}', '2026-11-22 18:18:51', 'AUD273'),
('AL276', '55', 'LEGAL_REPRESENTATION_ASSIGNED', '127.0.0.1', 'node', '{"representationId":12,"inmateId":1,"type":"STATE_LEGAL_AID"}', '2026-11-22 18:18:51', 'AUD274'),
('AL277', '57', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 18:20:13', 'AUD275'),
('AL278', '57', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 18:20:13', 'AUD276'),
('AL279', '57', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 18:20:13', 'AUD277'),
('AL280', '57', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-22 18:20:13', 'AUD278'),
('AL281', '57', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":17,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-22 18:20:13', 'AUD279'),
('AL282', '57', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"17","updatedFields":["case_status","remarks"]}', '2026-11-22 18:20:13', 'AUD280'),
('AL283', '57', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":17,"caseId":17,"date":"2026-11-22"}', '2026-11-22 18:20:13', 'AUD281'),
('AL284', '57', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"17","caseId":17,"status":"COMPLETED"}', '2026-11-22 18:20:13', 'AUD282'),
('AL285', '57', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":16,"documentRef":"DOC-2026-6327","docType":"COURT_ORDER"}', '2026-11-22 18:20:13', 'AUD283'),
('AL286', '57', 'LEGAL_REPRESENTATION_ASSIGNED', '127.0.0.1', 'node', '{"representationId":13,"inmateId":1,"type":"STATE_LEGAL_AID"}', '2026-11-22 18:20:13', 'AUD284'),
('AL287', '58', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-22 18:20:46', 'AUD285'),
('AL288', '59', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 18:20:46', 'AUD286'),
('AL289', '61', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 18:20:46', 'AUD287'),
('AL290', '59', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-22 18:20:46', 'AUD288'),
('AL291', '61', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-22 18:20:46', 'AUD289'),
('AL292', '58', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-22 18:20:46', 'AUD290'),
('AL293', '58', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 18:20:47', 'AUD291'),
('AL294', '61', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 18:20:47', 'AUD292'),
('AL295', '59', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 18:20:47', 'AUD293'),
('AL296', '58', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-22 18:20:47', 'AUD294'),
('AL297', '61', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-22 18:20:47', 'AUD295'),
('AL298', '59', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-22 18:20:47', 'AUD296'),
('AL299', '61', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":18,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-22 18:20:47', 'AUD297'),
('AL300', '61', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"18","updatedFields":["case_status","remarks"]}', '2026-11-22 18:20:47', 'AUD298'),
('AL301', '59', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":24,"inmateNumber":"INM-TEST-47249","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-22 18:20:47', 'AUD299'),
('AL302', '61', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":18,"caseId":18,"date":"2026-11-22"}', '2026-11-22 18:20:47', 'AUD300'),
('AL303', '61', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"18","caseId":18,"status":"COMPLETED"}', '2026-11-22 18:20:47', 'AUD301'),
('AL304', '59', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-22","shift":"MORNING","recordCount":1,"staffId":69}', '2026-11-22 18:20:47', 'AUD302'),
('AL305', '61', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":17,"documentRef":"DOC-2026-7282","docType":"COURT_ORDER"}', '2026-11-22 18:20:47', 'AUD303'),
('AL306', '59', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":13,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-22 18:20:47', 'AUD304'),
('AL307', '59', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":24,"passNumber":"PASS-WEL-113","prisonId":1}', '2026-11-22 18:20:47', 'AUD305'),
('AL308', '61', 'LEGAL_REPRESENTATION_ASSIGNED', '127.0.0.1', 'node', '{"representationId":14,"inmateId":1,"type":"STATE_LEGAL_AID"}', '2026-11-22 18:20:47', 'AUD306'),
('AL309', '59', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":12,"reference":"TRF-2026-2098","inmateId":24,"fromPrison":1,"toPrison":2}', '2026-11-22 18:20:47', 'AUD307'),
('AL310', '58', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 18:20:47', 'AUD308'),
('AL311', '58', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-22 18:20:47', 'AUD309'),
('AL312', '63', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 18:20:47', 'AUD310'),
('AL313', '63', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-22 18:20:47', 'AUD311'),
('AL314', '58', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":62,"staffId":72,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-22 18:21:08', 'AUD312'),
('AL315', '62', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-22 18:21:09', 'AUD313'),
('AL316', '62', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-22 18:21:09', 'AUD314'),
('AL317', '62', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 18:21:09', 'AUD315'),
('AL318', '62', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-22 18:21:09', 'AUD316'),
('AL319', '62', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-22 18:21:09', 'AUD317'),
('AL320', '64', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-22 18:49:23', 'AUD318'),
('AL321', '64', 'STAFF_CREATED', '127.0.0.1', 'node', '{"staffId":76,"staffNumber":"MED-TEST-001","fullName":"Dr. Ruwan Test Wickramasinghe","accountCreated":false,"username":null}', '2026-11-22 18:49:23', 'AUD319'),
('AL322', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 18:49:23', 'AUD320'),
('AL323', '65', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-22 18:51:06', 'AUD321'),
('AL324', '65', 'STAFF_CREATED', '127.0.0.1', 'node', '{"staffId":78,"staffNumber":"MED-TEST-001","fullName":"Dr. Ruwan Test Wickramasinghe","accountCreated":false,"username":null}', '2026-11-22 18:51:06', 'AUD322'),
('AL325', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 18:51:06', 'AUD323'),
('AL326', '66', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-22 18:59:10', 'AUD324'),
('AL327', '66', 'STAFF_CREATED', '127.0.0.1', 'node', '{"staffId":80,"staffNumber":"MED-TEST-001","fullName":"Dr. Ruwan Test Wickramasinghe","accountCreated":true,"username":"doc_ruwan_test"}', '2026-11-22 19:03:34', 'AUD325'),
('AL328', '67', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 19:03:38', 'AUD326'),
('AL329', '67', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 19:03:39', 'AUD327'),
('AL330', '67', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 19:03:39', 'AUD328'),
('AL331', '67', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-22 19:03:39', 'AUD329'),
('AL332', '68', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-22 19:05:45', 'AUD330'),
('AL333', '68', 'STAFF_CREATED', '127.0.0.1', 'node', '{"staffId":82,"staffNumber":"MED-TEST-001","fullName":"Dr. Ruwan Test Wickramasinghe","accountCreated":true,"username":"doc_ruwan_test"}', '2026-11-22 19:06:19', 'AUD331'),
('AL334', '69', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 19:06:19', 'AUD332'),
('AL335', '69', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 19:06:20', 'AUD333'),
('AL336', '69', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 19:06:20', 'AUD334'),
('AL337', '69', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-22 19:06:20', 'AUD335'),
('AL338', '70', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-22 19:11:19', 'AUD336'),
('AL339', '71', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 19:11:19', 'AUD337'),
('AL340', '71', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 19:11:19', 'AUD338'),
('AL341', '71', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 19:11:19', 'AUD339'),
('AL342', '71', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-22 19:11:19', 'AUD340'),
('AL343', NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-3341","inmateId":1}', '2026-11-22 19:11:19', 'AUD341'),
('AL344', NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"6","updatedFields":["allergies","medical_notes"]}', '2026-11-22 19:11:19', 'AUD342'),
('AL345', NULL, 'CREATE_HEALTH_ASSESSMENT', NULL, NULL, '{"assessmentReference":"ASSESS-2026-698","inmateId":1}', '2026-11-22 19:11:19', 'AUD343'),
('AL346', NULL, 'SCHEDULE_MEDICAL_APPOINTMENT', NULL, NULL, '{"appointmentReference":"APP-2026-921","inmateId":1,"date":"2026-11-25"}', '2026-11-22 19:11:19', 'AUD344'),
('AL347', NULL, 'UPDATE_APPOINTMENT_STATUS', NULL, NULL, '{"status":"COMPLETED"}', '2026-11-22 19:11:20', 'AUD345'),
('AL348', NULL, 'PRESCRIBE_MEDICATION', NULL, NULL, '{"medicationReference":"MED-RX-2026-223","inmateId":1,"medication":"Atorvastatin"}', '2026-11-22 19:11:20', 'AUD346'),
('AL349', NULL, 'UPDATE_MEDICATION', NULL, NULL, '{}', '2026-11-22 19:11:20', 'AUD347'),
('AL350', NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-282","inmateId":1}', '2026-11-22 19:11:20', 'AUD348'),
('AL351', NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-22 19:11:20', 'AUD349'),
('AL352', NULL, 'LOG_MEDICAL_EMERGENCY', NULL, NULL, '{"emergencyReference":"EMG-2026-258","location":"Block C Dining Hall","priority":"HIGH"}', '2026-11-22 19:11:20', 'AUD350'),
('AL353', NULL, 'UPDATE_MEDICAL_EMERGENCY', NULL, NULL, '{"status":"UNDER_TREATMENT","resolutionNotes":"Bronchospasm relieved. Continuous observation in infirmary."}', '2026-11-22 19:11:20', 'AUD351'),
('AL354', NULL, 'CREATE_HOSPITAL_REFERRAL', NULL, NULL, '{"referralReference":"REF-2026-938","hospital":"National Hospital of Sri Lanka (NHSL)","inmateId":2}', '2026-11-22 19:11:20', 'AUD352'),
('AL355', NULL, 'UPDATE_HOSPITAL_REFERRAL', NULL, NULL, '{"status":"APPROVED"}', '2026-11-22 19:11:20', 'AUD353'),
('AL356', '72', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-22 19:21:59', 'AUD354'),
('AL357', '73', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 19:22:00', 'AUD355'),
('AL358', '73', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 19:22:00', 'AUD356'),
('AL359', '73', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 19:22:00', 'AUD357'),
('AL360', '73', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-22 19:22:00', 'AUD358'),
('AL361', NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-8584","inmateId":1}', '2026-11-22 19:22:00', 'AUD359'),
('AL362', NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"7","updatedFields":["allergies","medical_notes"]}', '2026-11-22 19:22:00', 'AUD360'),
('AL363', NULL, 'CREATE_HEALTH_ASSESSMENT', NULL, NULL, '{"assessmentReference":"ASSESS-2026-288","inmateId":1}', '2026-11-22 19:22:00', 'AUD361'),
('AL364', NULL, 'SCHEDULE_MEDICAL_APPOINTMENT', NULL, NULL, '{"appointmentReference":"APP-2026-654","inmateId":1,"date":"2026-11-25"}', '2026-11-22 19:22:00', 'AUD362'),
('AL365', NULL, 'UPDATE_APPOINTMENT_STATUS', NULL, NULL, '{"status":"COMPLETED"}', '2026-11-22 19:22:00', 'AUD363'),
('AL366', NULL, 'PRESCRIBE_MEDICATION', NULL, NULL, '{"medicationReference":"MED-RX-2026-142","inmateId":1,"medication":"Atorvastatin"}', '2026-11-22 19:22:00', 'AUD364'),
('AL367', NULL, 'UPDATE_MEDICATION', NULL, NULL, '{}', '2026-11-22 19:22:00', 'AUD365');
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
('AL368', NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-532","inmateId":1}', '2026-11-22 19:22:00', 'AUD366'),
('AL369', NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-22 19:22:00', 'AUD367'),
('AL370', NULL, 'LOG_MEDICAL_EMERGENCY', NULL, NULL, '{"emergencyReference":"EMG-2026-810","location":"Block C Dining Hall","priority":"HIGH"}', '2026-11-22 19:22:00', 'AUD368'),
('AL371', NULL, 'UPDATE_MEDICAL_EMERGENCY', NULL, NULL, '{"status":"UNDER_TREATMENT","resolutionNotes":"Bronchospasm relieved. Continuous observation in infirmary."}', '2026-11-22 19:22:00', 'AUD369'),
('AL372', NULL, 'CREATE_HOSPITAL_REFERRAL', NULL, NULL, '{"referralReference":"REF-2026-233","hospital":"National Hospital of Sri Lanka (NHSL)","inmateId":2}', '2026-11-22 19:22:00', 'AUD370'),
('AL373', NULL, 'UPDATE_HOSPITAL_REFERRAL', NULL, NULL, '{"status":"APPROVED"}', '2026-11-22 19:22:00', 'AUD371'),
('AL382', NULL, 'CREATE_REHAB_PROFILE', NULL, NULL, '{"profileReference":"REH-PRF-2026-436","inmateId":1}', '2026-11-22 19:52:58', 'AUD372'),
('AL383', NULL, 'UPDATE_REHAB_PROFILE', NULL, NULL, '{"profileId":"5","updatedFields":["progress_status"]}', '2026-11-22 19:52:58', 'AUD373'),
('AL384', NULL, 'SCHEDULE_COUNSELLING_SESSION', NULL, NULL, '{"sessionReference":"CNS-2026-703","inmateId":1}', '2026-11-22 19:52:58', 'AUD374'),
('AL385', NULL, 'UPDATE_COUNSELLING_SESSION', NULL, NULL, '{"sessionId":"5","status":"COMPLETED"}', '2026-11-22 19:52:58', 'AUD375'),
('AL386', NULL, 'CREATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentReference":"BEH-2026-747","inmateId":1}', '2026-11-22 19:52:58', 'AUD376'),
('AL387', NULL, 'UPDATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentId":"4"}', '2026-11-22 19:52:58', 'AUD377'),
('AL388', NULL, 'CREATE_REINTEGRATION_PLAN', NULL, NULL, '{"planReference":"REINT-2026-320","inmateId":1}', '2026-11-22 19:52:58', 'AUD378'),
('AL389', NULL, 'UPDATE_REINTEGRATION_PLAN', NULL, NULL, '{"planId":"3","status":"ACTIVE"}', '2026-11-22 19:52:58', 'AUD379'),
('AL394', NULL, 'CREATE_REHAB_PROFILE', NULL, NULL, '{"profileReference":"REH-PRF-2026-102","inmateId":1}', '2026-11-22 19:54:06', 'AUD380'),
('AL395', NULL, 'UPDATE_REHAB_PROFILE', NULL, NULL, '{"profileId":"6","updatedFields":["progress_status"]}', '2026-11-22 19:54:06', 'AUD381'),
('AL396', NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programCode":"PRG-2026-396","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-22 19:54:06', 'AUD382'),
('AL397', NULL, 'UPDATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"5","updatedFields":["capacity"]}', '2026-11-22 19:54:06', 'AUD383'),
('AL398', NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":5,"programId":5,"inmateId":1}', '2026-11-22 19:54:06', 'AUD384'),
('AL399', NULL, 'UPDATE_ENROLLMENT', NULL, NULL, '{"enrollmentId":"5"}', '2026-11-22 19:54:06', 'AUD385'),
('AL400', NULL, 'SCHEDULE_COUNSELLING_SESSION', NULL, NULL, '{"sessionReference":"CNS-2026-734","inmateId":1}', '2026-11-22 19:54:06', 'AUD386'),
('AL401', NULL, 'UPDATE_COUNSELLING_SESSION', NULL, NULL, '{"sessionId":"6","status":"COMPLETED"}', '2026-11-22 19:54:06', 'AUD387'),
('AL402', NULL, 'CREATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentReference":"BEH-2026-619","inmateId":1}', '2026-11-22 19:54:06', 'AUD388'),
('AL403', NULL, 'UPDATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentId":"5"}', '2026-11-22 19:54:06', 'AUD389'),
('AL404', NULL, 'RECORD_PROGRAMME_ATTENDANCE', NULL, NULL, '{"programId":5,"inmateId":1,"status":"PRESENT"}', '2026-11-22 19:54:06', 'AUD390'),
('AL405', NULL, 'CREATE_REINTEGRATION_PLAN', NULL, NULL, '{"planReference":"REINT-2026-501","inmateId":1}', '2026-11-22 19:54:06', 'AUD391'),
('AL406', NULL, 'UPDATE_REINTEGRATION_PLAN', NULL, NULL, '{"planId":"4","status":"ACTIVE"}', '2026-11-22 19:54:07', 'AUD392'),
('AL407', '80', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-22 19:54:30', 'AUD393'),
('AL408', '81', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 19:54:30', 'AUD394'),
('AL409', '81', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-22 19:54:30', 'AUD395'),
('AL410', '81', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-22 19:54:31', 'AUD396'),
('AL411', '81', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-22 19:54:31', 'AUD397'),
('AL412', NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-4104","inmateId":1}', '2026-11-22 19:54:31', 'AUD398'),
('AL413', NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"8","updatedFields":["allergies","medical_notes"]}', '2026-11-22 19:54:31', 'AUD399'),
('AL414', NULL, 'CREATE_HEALTH_ASSESSMENT', NULL, NULL, '{"assessmentReference":"ASSESS-2026-383","inmateId":1}', '2026-11-22 19:54:31', 'AUD400'),
('AL415', NULL, 'SCHEDULE_MEDICAL_APPOINTMENT', NULL, NULL, '{"appointmentReference":"APP-2026-770","inmateId":1,"date":"2026-11-25"}', '2026-11-22 19:54:31', 'AUD401'),
('AL416', NULL, 'UPDATE_APPOINTMENT_STATUS', NULL, NULL, '{"status":"COMPLETED"}', '2026-11-22 19:54:31', 'AUD402'),
('AL417', NULL, 'PRESCRIBE_MEDICATION', NULL, NULL, '{"medicationReference":"MED-RX-2026-292","inmateId":1,"medication":"Atorvastatin"}', '2026-11-22 19:54:31', 'AUD403'),
('AL418', NULL, 'UPDATE_MEDICATION', NULL, NULL, '{}', '2026-11-22 19:54:31', 'AUD404'),
('AL419', NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-862","inmateId":1}', '2026-11-22 19:54:31', 'AUD405'),
('AL420', NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-22 19:54:31', 'AUD406'),
('AL421', NULL, 'LOG_MEDICAL_EMERGENCY', NULL, NULL, '{"emergencyReference":"EMG-2026-660","location":"Block C Dining Hall","priority":"HIGH"}', '2026-11-22 19:54:31', 'AUD407'),
('AL422', NULL, 'UPDATE_MEDICAL_EMERGENCY', NULL, NULL, '{"status":"UNDER_TREATMENT","resolutionNotes":"Bronchospasm relieved. Continuous observation in infirmary."}', '2026-11-22 19:54:31', 'AUD408'),
('AL423', NULL, 'CREATE_HOSPITAL_REFERRAL', NULL, NULL, '{"referralReference":"REF-2026-603","hospital":"National Hospital of Sri Lanka (NHSL)","inmateId":2}', '2026-11-22 19:54:31', 'AUD409'),
('AL424', NULL, 'UPDATE_HOSPITAL_REFERRAL', NULL, NULL, '{"status":"APPROVED"}', '2026-11-22 19:54:31', 'AUD410'),
('AL436', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"non_existent_officer_user"}', '2026-11-23 14:08:03', 'AUD411'),
('AL449', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"non_existent_officer_user"}', '2026-11-23 14:09:36', 'AUD412'),
('AL451', '88', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-23 14:10:37', 'AUD413'),
('AL452', '89', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-23 14:10:37', 'AUD414'),
('AL453', '91', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-23 14:10:37', 'AUD415'),
('AL454', '92', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-23 14:10:37', 'AUD416'),
('AL455', '88', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-23 14:10:37', 'AUD417'),
('AL456', '89', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-23 14:10:37', 'AUD418'),
('AL457', '91', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-23 14:10:37', 'AUD419'),
('AL458', '95', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-23 14:10:37', 'AUD420'),
('AL460', '88', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-23 14:10:37', 'AUD421'),
('AL461', '95', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-23 14:10:37', 'AUD422'),
('AL462', '89', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-23 14:10:37', 'AUD423'),
('AL463', '91', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-23 14:10:37', 'AUD424'),
('AL465', '88', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-23 14:10:37', 'AUD425'),
('AL466', '89', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-23 14:10:37', 'AUD426'),
('AL467', '91', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-23 14:10:37', 'AUD427'),
('AL468', '88', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-23 14:10:37', 'AUD428'),
('AL469', '88', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-23 14:10:37', 'AUD429'),
('AL470', '91', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":19,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-23 14:10:37', 'AUD430'),
('AL471', '95', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-23 14:10:37', 'AUD431'),
('AL472', '91', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"19","updatedFields":["case_status","remarks"]}', '2026-11-23 14:10:37', 'AUD432'),
('AL473', '95', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-23 14:10:37', 'AUD433'),
('AL475', '91', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":19,"caseId":19,"date":"2026-11-23"}', '2026-11-23 14:10:37', 'AUD434'),
('AL477', '91', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"19","caseId":19,"status":"COMPLETED"}', '2026-11-23 14:10:37', 'AUD435'),
('AL478', '89', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":25,"inmateNumber":"INM-TEST-37889","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-23 14:10:37', 'AUD436'),
('AL479', '91', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":18,"documentRef":"DOC-2026-2285","docType":"COURT_ORDER"}', '2026-11-23 14:10:37', 'AUD437'),
('AL480', '89', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-23","shift":"MORNING","recordCount":1,"staffId":106}', '2026-11-23 14:10:37', 'AUD438'),
('AL481', NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-3122","inmateId":1}', '2026-11-23 14:10:37', 'AUD439'),
('AL482', '91', 'LEGAL_REPRESENTATION_ASSIGNED', '127.0.0.1', 'node', '{"representationId":15,"inmateId":1,"type":"STATE_LEGAL_AID"}', '2026-11-23 14:10:37', 'AUD440'),
('AL483', NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"9","updatedFields":["allergies","medical_notes"]}', '2026-11-23 14:10:37', 'AUD441'),
('AL484', '89', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":14,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-23 14:10:37', 'AUD442'),
('AL485', NULL, 'CREATE_HEALTH_ASSESSMENT', NULL, NULL, '{"assessmentReference":"ASSESS-2026-653","inmateId":1}', '2026-11-23 14:10:38', 'AUD443'),
('AL486', '89', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":25,"passNumber":"PASS-WEL-150","prisonId":1}', '2026-11-23 14:10:38', 'AUD444'),
('AL487', NULL, 'CREATE_REHAB_PROFILE', NULL, NULL, '{"profileReference":"REH-PRF-2026-561","inmateId":1}', '2026-11-23 14:10:38', 'AUD445'),
('AL488', '89', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":13,"reference":"TRF-2026-8497","inmateId":25,"fromPrison":1,"toPrison":2}', '2026-11-23 14:10:38', 'AUD446'),
('AL489', NULL, 'SCHEDULE_MEDICAL_APPOINTMENT', NULL, NULL, '{"appointmentReference":"APP-2026-281","inmateId":1,"date":"2026-11-25"}', '2026-11-23 14:10:38', 'AUD447'),
('AL490', NULL, 'UPDATE_REHAB_PROFILE', NULL, NULL, '{"profileId":"7","updatedFields":["progress_status"]}', '2026-11-23 14:10:38', 'AUD448'),
('AL491', NULL, 'UPDATE_APPOINTMENT_STATUS', NULL, NULL, '{"status":"COMPLETED"}', '2026-11-23 14:10:38', 'AUD449'),
('AL492', NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programCode":"PRG-2026-888","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-23 14:10:38', 'AUD450'),
('AL493', NULL, 'PRESCRIBE_MEDICATION', NULL, NULL, '{"medicationReference":"MED-RX-2026-628","inmateId":1,"medication":"Atorvastatin"}', '2026-11-23 14:10:38', 'AUD451'),
('AL494', NULL, 'UPDATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"6","updatedFields":["capacity"]}', '2026-11-23 14:10:38', 'AUD452'),
('AL495', NULL, 'UPDATE_MEDICATION', NULL, NULL, '{}', '2026-11-23 14:10:38', 'AUD453'),
('AL496', NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":6,"programId":6,"inmateId":1}', '2026-11-23 14:10:38', 'AUD454'),
('AL497', NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-448","inmateId":1}', '2026-11-23 14:10:38', 'AUD455'),
('AL498', NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-23 14:10:38', 'AUD456'),
('AL499', NULL, 'UPDATE_ENROLLMENT', NULL, NULL, '{"enrollmentId":"6"}', '2026-11-23 14:10:38', 'AUD457'),
('AL500', NULL, 'LOG_MEDICAL_EMERGENCY', NULL, NULL, '{"emergencyReference":"EMG-2026-135","location":"Block C Dining Hall","priority":"HIGH"}', '2026-11-23 14:10:38', 'AUD458'),
('AL501', NULL, 'SCHEDULE_COUNSELLING_SESSION', NULL, NULL, '{"sessionReference":"CNS-2026-239","inmateId":1}', '2026-11-23 14:10:38', 'AUD459'),
('AL502', NULL, 'UPDATE_MEDICAL_EMERGENCY', NULL, NULL, '{"status":"UNDER_TREATMENT","resolutionNotes":"Bronchospasm relieved. Continuous observation in infirmary."}', '2026-11-23 14:10:38', 'AUD460'),
('AL503', NULL, 'UPDATE_COUNSELLING_SESSION', NULL, NULL, '{"sessionId":"7","status":"COMPLETED"}', '2026-11-23 14:10:38', 'AUD461'),
('AL504', NULL, 'CREATE_HOSPITAL_REFERRAL', NULL, NULL, '{"referralReference":"REF-2026-354","hospital":"National Hospital of Sri Lanka (NHSL)","inmateId":2}', '2026-11-23 14:10:38', 'AUD462'),
('AL505', NULL, 'CREATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentReference":"BEH-2026-578","inmateId":1}', '2026-11-23 14:10:38', 'AUD463'),
('AL506', NULL, 'UPDATE_HOSPITAL_REFERRAL', NULL, NULL, '{"status":"APPROVED"}', '2026-11-23 14:10:38', 'AUD464'),
('AL507', NULL, 'UPDATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentId":"6"}', '2026-11-23 14:10:38', 'AUD465');
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
('AL508', NULL, 'RECORD_PROGRAMME_ATTENDANCE', NULL, NULL, '{"programId":6,"inmateId":1,"status":"PRESENT"}', '2026-11-23 14:10:38', 'AUD466'),
('AL509', '97', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-23 14:10:38', 'AUD467'),
('AL510', NULL, 'CREATE_REINTEGRATION_PLAN', NULL, NULL, '{"planReference":"REINT-2026-926","inmateId":1}', '2026-11-23 14:10:38', 'AUD468'),
('AL511', '97', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-23 14:10:38', 'AUD469'),
('AL512', NULL, 'UPDATE_REINTEGRATION_PLAN', NULL, NULL, '{"planId":"5","status":"ACTIVE"}', '2026-11-23 14:10:38', 'AUD470'),
('AL513', '88', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":96,"staffId":113,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-23 14:11:05', 'AUD471'),
('AL514', '96', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-23 14:11:05', 'AUD472'),
('AL515', '96', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-23 14:11:05', 'AUD473'),
('AL516', '96', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-23 14:11:05', 'AUD474'),
('AL517', '96', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-23 14:11:05', 'AUD475'),
('AL518', '96', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-23 14:11:05', 'AUD476'),
('AL523', NULL, 'CREATE_REHAB_PROFILE', NULL, NULL, '{"profileReference":"REH-PRF-2026-363","inmateId":1}', '2026-11-23 14:12:24', 'AUD477'),
('AL524', NULL, 'UPDATE_REHAB_PROFILE', NULL, NULL, '{"profileId":"8","updatedFields":["progress_status"]}', '2026-11-23 14:12:24', 'AUD478'),
('AL525', NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programCode":"PRG-2026-311","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-23 14:12:24', 'AUD479'),
('AL526', NULL, 'UPDATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"7","updatedFields":["capacity"]}', '2026-11-23 14:12:24', 'AUD480'),
('AL527', NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":7,"programId":7,"inmateId":1}', '2026-11-23 14:12:25', 'AUD481'),
('AL528', NULL, 'UPDATE_ENROLLMENT', NULL, NULL, '{"enrollmentId":"7"}', '2026-11-23 14:12:25', 'AUD482'),
('AL529', NULL, 'SCHEDULE_COUNSELLING_SESSION', NULL, NULL, '{"sessionReference":"CNS-2026-732","inmateId":1}', '2026-11-23 14:12:25', 'AUD483'),
('AL530', NULL, 'UPDATE_COUNSELLING_SESSION', NULL, NULL, '{"sessionId":"8","status":"COMPLETED"}', '2026-11-23 14:12:25', 'AUD484'),
('AL531', NULL, 'CREATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentReference":"BEH-2026-959","inmateId":1}', '2026-11-23 14:12:25', 'AUD485'),
('AL532', NULL, 'UPDATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentId":"7"}', '2026-11-23 14:12:25', 'AUD486'),
('AL533', NULL, 'RECORD_PROGRAMME_ATTENDANCE', NULL, NULL, '{"programId":7,"inmateId":1,"status":"PRESENT"}', '2026-11-23 14:12:25', 'AUD487'),
('AL534', NULL, 'CREATE_REINTEGRATION_PLAN', NULL, NULL, '{"planReference":"REINT-2026-635","inmateId":1}', '2026-11-23 14:12:25', 'AUD488'),
('AL535', NULL, 'UPDATE_REINTEGRATION_PLAN', NULL, NULL, '{"planId":"6","status":"ACTIVE"}', '2026-11-23 14:12:25', 'AUD489'),
('AL547', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"non_existent_officer_user"}', '2026-11-23 14:12:47', 'AUD490'),
('AL549', 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-11-23 14:32:29', 'AUD491'),
('AL550', 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-11-23 14:32:46', 'AUD492'),
('AL551', '103', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:33:47', 'AUD493'),
('AL552', '104', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-24 15:33:47', 'AUD494'),
('AL553', '105', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-24 15:33:47', 'AUD495'),
('AL554', '103', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:33:47', 'AUD496'),
('AL555', '104', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-24 15:33:47', 'AUD497'),
('AL556', '107', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-24 15:33:47', 'AUD498'),
('AL558', '107', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-24 15:33:47', 'AUD499'),
('AL559', '112', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-24 15:33:47', 'AUD500'),
('AL561', '112', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-24 15:33:47', 'AUD501'),
('AL562', '103', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:33:47', 'AUD502'),
('AL563', '104', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:33:47', 'AUD503'),
('AL564', '103', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-24 15:33:47', 'AUD504'),
('AL565', '104', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-24 15:33:47', 'AUD505'),
('AL567', '107', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:33:47', 'AUD506'),
('AL569', '107', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-24 15:33:47', 'AUD507'),
('AL571', '107', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":20,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-24 15:33:48', 'AUD508'),
('AL573', '103', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":26,"inmateNumber":"INM-TEST-28043","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-24 15:33:48', 'AUD509'),
('AL574', '107', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"20","updatedFields":["case_status","remarks"]}', '2026-11-24 15:33:48', 'AUD510'),
('AL575', '112', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:33:48', 'AUD511'),
('AL576', '104', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:33:48', 'AUD512'),
('AL577', '104', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-24 15:33:48', 'AUD513'),
('AL578', '107', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":20,"caseId":20,"date":"2026-11-24"}', '2026-11-24 15:33:48', 'AUD514'),
('AL579', '103', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-24","shift":"MORNING","recordCount":1,"staffId":120}', '2026-11-24 15:33:48', 'AUD515'),
('AL580', '112', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-24 15:33:48', 'AUD516'),
('AL582', '107', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"20","caseId":20,"status":"COMPLETED"}', '2026-11-24 15:33:48', 'AUD517'),
('AL583', '103', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":15,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-24 15:33:48', 'AUD518'),
('AL584', '107', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":19,"documentRef":"DOC-2026-8286","docType":"COURT_ORDER"}', '2026-11-24 15:33:48', 'AUD519'),
('AL585', '103', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":26,"passNumber":"PASS-WEL-795","prisonId":1}', '2026-11-24 15:33:48', 'AUD520'),
('AL586', NULL, 'CREATE_REHAB_PROFILE', NULL, NULL, '{"profileReference":"REH-PRF-2026-447","inmateId":1}', '2026-11-24 15:33:48', 'AUD521'),
('AL587', '103', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":14,"reference":"TRF-2026-9064","inmateId":26,"fromPrison":1,"toPrison":2}', '2026-11-24 15:33:48', 'AUD522'),
('AL588', NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programCode":"PRG-2026-643","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-24 15:33:48', 'AUD523'),
('AL590', NULL, 'CREATE_HEALTH_ASSESSMENT', NULL, NULL, '{"assessmentReference":"ASSESS-2026-639","inmateId":1}', '2026-11-24 15:33:48', 'AUD524'),
('AL591', NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":8,"programId":8,"inmateId":1}', '2026-11-24 15:33:48', 'AUD525'),
('AL592', NULL, 'SCHEDULE_COUNSELLING_SESSION', NULL, NULL, '{"sessionReference":"CNS-2026-970","inmateId":1}', '2026-11-24 15:33:48', 'AUD526'),
('AL593', NULL, 'SCHEDULE_MEDICAL_APPOINTMENT', NULL, NULL, '{"appointmentReference":"APP-2026-958","inmateId":1,"date":"2026-11-25"}', '2026-11-24 15:33:48', 'AUD527'),
('AL594', NULL, 'CREATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentReference":"BEH-2026-648","inmateId":1}', '2026-11-24 15:33:48', 'AUD528'),
('AL595', NULL, 'UPDATE_APPOINTMENT_STATUS', NULL, NULL, '{"status":"COMPLETED"}', '2026-11-24 15:33:48', 'AUD529'),
('AL596', NULL, 'RECORD_PROGRAMME_ATTENDANCE', NULL, NULL, '{"programId":8,"inmateId":1,"status":"PRESENT"}', '2026-11-24 15:33:48', 'AUD530'),
('AL597', NULL, 'PRESCRIBE_MEDICATION', NULL, NULL, '{"medicationReference":"MED-RX-2026-978","inmateId":1,"medication":"Atorvastatin"}', '2026-11-24 15:33:48', 'AUD531'),
('AL598', NULL, 'UPDATE_MEDICATION', NULL, NULL, '{}', '2026-11-24 15:33:48', 'AUD532'),
('AL599', NULL, 'CREATE_REINTEGRATION_PLAN', NULL, NULL, '{"planReference":"REINT-2026-681","inmateId":1}', '2026-11-24 15:33:48', 'AUD533'),
('AL601', NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-420","inmateId":1}', '2026-11-24 15:33:48', 'AUD534'),
('AL602', NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-24 15:33:48', 'AUD535'),
('AL603', NULL, 'LOG_MEDICAL_EMERGENCY', NULL, NULL, '{"emergencyReference":"EMG-2026-401","location":"Block C Dining Hall","priority":"HIGH"}', '2026-11-24 15:33:48', 'AUD536'),
('AL604', NULL, 'UPDATE_MEDICAL_EMERGENCY', NULL, NULL, '{"status":"UNDER_TREATMENT","resolutionNotes":"Bronchospasm relieved. Continuous observation in infirmary."}', '2026-11-24 15:33:48', 'AUD537'),
('AL605', NULL, 'CREATE_HOSPITAL_REFERRAL', NULL, NULL, '{"referralReference":"REF-2026-187","hospital":"National Hospital of Sri Lanka (NHSL)","inmateId":2}', '2026-11-24 15:33:48', 'AUD538'),
('AL606', NULL, 'UPDATE_HOSPITAL_REFERRAL', NULL, NULL, '{"status":"APPROVED"}', '2026-11-24 15:33:48', 'AUD539'),
('AL607', '115', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:33:48', 'AUD540'),
('AL609', '115', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-24 15:33:48', 'AUD541'),
('AL615', NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"non_existent_officer_user"}', '2026-11-24 15:33:49', 'AUD542'),
('AL617', '104', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":114,"staffId":131,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-24 15:34:15', 'AUD543'),
('AL618', '114', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-24 15:34:15', 'AUD544'),
('AL619', '114', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-24 15:34:15', 'AUD545'),
('AL620', '114', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:34:15', 'AUD546'),
('AL621', '114', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-24 15:34:15', 'AUD547'),
('AL622', '114', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-24 15:34:15', 'AUD548'),
('AL623', '116', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-24 15:34:26', 'AUD549'),
('AL624', '116', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-24 15:34:26', 'AUD550'),
('AL625', '116', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:34:26', 'AUD551'),
('AL626', '116', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-24 15:34:26', 'AUD552'),
('AL627', '116', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:34:26', 'AUD553'),
('AL628', '116', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-24 15:34:26', 'AUD554'),
('AL629', '118', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:34:37', 'AUD555'),
('AL630', '118', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:34:37', 'AUD556'),
('AL631', '118', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:34:37', 'AUD557'),
('AL632', '118', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-24 15:34:37', 'AUD558'),
('AL633', '118', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":27,"inmateNumber":"INM-TEST-77985","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-24 15:34:37', 'AUD559'),
('AL634', '118', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-24","shift":"MORNING","recordCount":1,"staffId":135}', '2026-11-24 15:34:38', 'AUD560'),
('AL635', '118', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":16,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-24 15:34:38', 'AUD561'),
('AL636', '118', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":27,"passNumber":"PASS-WEL-221","prisonId":1}', '2026-11-24 15:34:38', 'AUD562'),
('AL637', '118', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":15,"reference":"TRF-2026-5563","inmateId":27,"fromPrison":1,"toPrison":2}', '2026-11-24 15:34:38', 'AUD563'),
('AL638', '119', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:34:38', 'AUD564'),
('AL639', '119', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-24 15:34:38', 'AUD565');
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
('AL640', '116', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":117,"staffId":134,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-24 15:34:48', 'AUD566'),
('AL641', '117', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-24 15:34:48', 'AUD567'),
('AL642', '117', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-24 15:34:48', 'AUD568'),
('AL643', '117', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:34:48', 'AUD569'),
('AL644', '117', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-24 15:34:48', 'AUD570'),
('AL645', '117', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-24 15:34:48', 'AUD571'),
('AL646', '120', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:37:48', 'AUD572'),
('AL647', '120', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:37:48', 'AUD573'),
('AL648', '120', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:37:48', 'AUD574'),
('AL649', '120', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-24 15:37:48', 'AUD575'),
('AL650', '120', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":28,"inmateNumber":"INM-TEST-68252","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-24 15:37:48', 'AUD576'),
('AL651', '120', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-24","shift":"MORNING","recordCount":1,"staffId":137}', '2026-11-24 15:37:48', 'AUD577'),
('AL652', '120', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":17,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-24 15:37:48', 'AUD578'),
('AL653', '120', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":28,"passNumber":"PASS-WEL-633","prisonId":1}', '2026-11-24 15:37:48', 'AUD579'),
('AL654', '120', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":16,"reference":"TRF-2026-3142","inmateId":28,"fromPrison":1,"toPrison":2}', '2026-11-24 15:37:48', 'AUD580'),
('AL655', '121', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:37:48', 'AUD581'),
('AL656', '121', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-24 15:37:48', 'AUD582'),
('AL657', '122', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:48:50', 'AUD583'),
('AL658', '122', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:48:50', 'AUD584'),
('AL659', '122', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:48:50', 'AUD585'),
('AL660', '122', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-24 15:48:50', 'AUD586'),
('AL661', '122', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":29,"inmateNumber":"INM-TEST-30378","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-24 15:48:50', 'AUD587'),
('AL662', '122', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-24","shift":"MORNING","recordCount":1,"staffId":139}', '2026-11-24 15:48:50', 'AUD588'),
('AL663', '122', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":18,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-24 15:48:50', 'AUD589'),
('AL664', '122', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":29,"passNumber":"PASS-WEL-451","prisonId":1}', '2026-11-24 15:48:50', 'AUD590'),
('AL665', '122', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":17,"reference":"TRF-2026-7627","inmateId":29,"fromPrison":1,"toPrison":2}', '2026-11-24 15:48:50', 'AUD591'),
('AL666', '123', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:48:50', 'AUD592'),
('AL667', '123', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-24 15:48:50', 'AUD593'),
('AL668', '124', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:51:20', 'AUD594'),
('AL669', '124', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:51:21', 'AUD595'),
('AL670', '124', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:51:21', 'AUD596'),
('AL671', '124', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-24 15:51:21', 'AUD597'),
('AL672', '124', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":30,"inmateNumber":"INM-TEST-81210","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-24 15:51:21', 'AUD598'),
('AL673', '124', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-24","shift":"MORNING","recordCount":1,"staffId":141}', '2026-11-24 15:51:21', 'AUD599'),
('AL674', '124', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":19,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-24 15:51:21', 'AUD600'),
('AL675', '124', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":30,"passNumber":"PASS-WEL-780","prisonId":1}', '2026-11-24 15:51:21', 'AUD601'),
('AL676', '124', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":18,"reference":"TRF-2026-4618","inmateId":30,"fromPrison":1,"toPrison":2}', '2026-11-24 15:51:21', 'AUD602'),
('AL677', '125', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:51:21', 'AUD603'),
('AL678', '125', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-24 15:51:21', 'AUD604'),
('AL679', '126', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:52:28', 'AUD605'),
('AL680', '126', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-24 15:52:28', 'AUD606'),
('AL681', '126', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:52:28', 'AUD607'),
('AL682', '126', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-24 15:52:28', 'AUD608'),
('AL683', '126', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":31,"inmateNumber":"INM-TEST-48457","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-24 15:52:28', 'AUD609'),
('AL684', '126', 'ROLL_CALL_SAVED', '127.0.0.1', 'node', '{"date":"2026-11-24","shift":"MORNING","recordCount":1,"staffId":143}', '2026-11-24 15:52:28', 'AUD610'),
('AL685', '126', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":20,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-24 15:52:28', 'AUD611'),
('AL686', '126', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":31,"passNumber":"PASS-WEL-247","prisonId":1}', '2026-11-24 15:52:28', 'AUD612'),
('AL687', '126', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":19,"reference":"TRF-2026-1706","inmateId":31,"fromPrison":1,"toPrison":2}', '2026-11-24 15:52:28', 'AUD613'),
('AL688', '127', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:52:28', 'AUD614'),
('AL689', '127', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-24 15:52:28', 'AUD615'),
('AL690', '129', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-24 15:53:23', 'AUD616'),
('AL691', '131', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-24 15:53:23', 'AUD617'),
('AL693', '129', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-24 15:53:23', 'AUD618'),
('AL695', '133', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-24 15:53:23', 'AUD619'),
('AL696', '133', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-24 15:53:24', 'AUD620'),
('AL697', '129', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:53:24', 'AUD621'),
('AL699', '129', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-24 15:53:24', 'AUD622'),
('AL701', '129', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":21,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-24 15:53:24', 'AUD623'),
('AL702', '129', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"21","updatedFields":["case_status","remarks"]}', '2026-11-24 15:53:24', 'AUD624'),
('AL703', '129', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":21,"caseId":21,"date":"2026-11-24"}', '2026-11-24 15:53:24', 'AUD625'),
('AL704', '133', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-24 15:53:24', 'AUD626'),
('AL705', '129', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"21","caseId":21,"status":"COMPLETED"}', '2026-11-24 15:53:24', 'AUD627'),
('AL706', NULL, 'CREATE_REHAB_PROFILE', NULL, NULL, '{"profileReference":"REH-PRF-2026-743","inmateId":1}', '2026-11-24 15:53:24', 'AUD628'),
('AL707', '133', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-24 15:53:24', 'AUD629'),
('AL708', '129', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":20,"documentRef":"DOC-2026-9027","docType":"COURT_ORDER"}', '2026-11-24 15:53:24', 'AUD630'),
('AL709', NULL, 'UPDATE_REHAB_PROFILE', NULL, NULL, '{"profileId":"10","updatedFields":["progress_status"]}', '2026-11-24 15:53:24', 'AUD631'),
('AL710', NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programCode":"PRG-2026-471","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-24 15:53:24', 'AUD632'),
('AL711', '129', 'LEGAL_REPRESENTATION_ASSIGNED', '127.0.0.1', 'node', '{"representationId":16,"inmateId":1,"type":"STATE_LEGAL_AID"}', '2026-11-24 15:53:24', 'AUD633'),
('AL712', NULL, 'UPDATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"9","updatedFields":["capacity"]}', '2026-11-24 15:53:24', 'AUD634'),
('AL713', NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":9,"programId":9,"inmateId":1}', '2026-11-24 15:53:24', 'AUD635'),
('AL714', NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-6379","inmateId":1}', '2026-11-24 15:53:24', 'AUD636'),
('AL715', NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"10","updatedFields":["allergies","medical_notes"]}', '2026-11-24 15:53:24', 'AUD637'),
('AL716', NULL, 'UPDATE_ENROLLMENT', NULL, NULL, '{"enrollmentId":"9"}', '2026-11-24 15:53:24', 'AUD638'),
('AL717', NULL, 'SCHEDULE_COUNSELLING_SESSION', NULL, NULL, '{"sessionReference":"CNS-2026-419","inmateId":1}', '2026-11-24 15:53:24', 'AUD639'),
('AL718', NULL, 'CREATE_HEALTH_ASSESSMENT', NULL, NULL, '{"assessmentReference":"ASSESS-2026-735","inmateId":1}', '2026-11-24 15:53:24', 'AUD640'),
('AL719', NULL, 'UPDATE_COUNSELLING_SESSION', NULL, NULL, '{"sessionId":"10","status":"COMPLETED"}', '2026-11-24 15:53:24', 'AUD641'),
('AL720', NULL, 'CREATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentReference":"BEH-2026-624","inmateId":1}', '2026-11-24 15:53:24', 'AUD642'),
('AL721', NULL, 'SCHEDULE_MEDICAL_APPOINTMENT', NULL, NULL, '{"appointmentReference":"APP-2026-570","inmateId":1,"date":"2026-11-25"}', '2026-11-24 15:53:24', 'AUD643'),
('AL722', NULL, 'UPDATE_APPOINTMENT_STATUS', NULL, NULL, '{"status":"COMPLETED"}', '2026-11-24 15:53:24', 'AUD644'),
('AL723', NULL, 'UPDATE_BEHAVIOURAL_ASSESSMENT', NULL, NULL, '{"assessmentId":"9"}', '2026-11-24 15:53:24', 'AUD645'),
('AL724', NULL, 'PRESCRIBE_MEDICATION', NULL, NULL, '{"medicationReference":"MED-RX-2026-840","inmateId":1,"medication":"Atorvastatin"}', '2026-11-24 15:53:24', 'AUD646'),
('AL725', NULL, 'RECORD_PROGRAMME_ATTENDANCE', NULL, NULL, '{"programId":9,"inmateId":1,"status":"PRESENT"}', '2026-11-24 15:53:24', 'AUD647'),
('AL726', NULL, 'UPDATE_MEDICATION', NULL, NULL, '{}', '2026-11-24 15:53:24', 'AUD648'),
('AL727', NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-646","inmateId":1}', '2026-11-24 15:53:24', 'AUD649'),
('AL728', NULL, 'CREATE_REINTEGRATION_PLAN', NULL, NULL, '{"planReference":"REINT-2026-493","inmateId":1}', '2026-11-24 15:53:24', 'AUD650'),
('AL729', NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-24 15:53:24', 'AUD651'),
('AL730', NULL, 'UPDATE_REINTEGRATION_PLAN', NULL, NULL, '{"planId":"8","status":"ACTIVE"}', '2026-11-24 15:53:24', 'AUD652'),
('AL731', NULL, 'LOG_MEDICAL_EMERGENCY', NULL, NULL, '{"emergencyReference":"EMG-2026-196","location":"Block C Dining Hall","priority":"HIGH"}', '2026-11-24 15:53:24', 'AUD653'),
('AL732', NULL, 'UPDATE_MEDICAL_EMERGENCY', NULL, NULL, '{"status":"UNDER_TREATMENT","resolutionNotes":"Bronchospasm relieved. Continuous observation in infirmary."}', '2026-11-24 15:53:24', 'AUD654'),
('AL733', NULL, 'CREATE_HOSPITAL_REFERRAL', NULL, NULL, '{"referralReference":"REF-2026-924","hospital":"National Hospital of Sri Lanka (NHSL)","inmateId":2}', '2026-11-24 15:53:24', 'AUD655'),
('AL734', NULL, 'UPDATE_HOSPITAL_REFERRAL', NULL, NULL, '{"status":"APPROVED"}', '2026-11-24 15:53:24', 'AUD656'),
('AL735', 'USR001', 'REPORT_GENERATED', '127.0.0.1', 'IntegrationTestRunner/1.0', '{"reportId":2,"reportType":"STAFF_ROSTER","fileType":"PDF","recordCount":5}', '2026-11-25 17:40:51', 'AUD657'),
('AL736', 'USR001', 'REPORT_GENERATED', '127.0.0.1', 'IntegrationTestRunner/1.0', '{"reportId":3,"reportType":"PRISON_OVERVIEW","fileType":"XLSX","recordCount":4}', '2026-11-25 17:40:51', 'AUD658'),
(NULL, '134', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-26 19:50:34', 'AUD659'),
(NULL, '134', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-26 19:50:34', 'AUD660'),
(NULL, '135', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-26 19:50:34', 'AUD661'),
(NULL, '139', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":true}', '2026-11-26 19:50:34', 'AUD662'),
(NULL, '141', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-26 19:50:34', 'AUD663'),
(NULL, '141', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-26 19:50:35', 'AUD664'),
(NULL, '139', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"test_admin_e2e"}', '2026-11-26 19:50:35', 'AUD665');
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
(NULL, '142', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-26 19:50:35', 'AUD666'),
(NULL, '134', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:50:35', 'AUD667'),
(NULL, '134', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-26 19:50:35', 'AUD668'),
(NULL, '142', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-26 19:50:35', 'AUD669'),
(NULL, '134', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":32,"inmateNumber":"INM-TEST-35935","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-26 19:50:35', 'AUD670'),
(NULL, '134', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":21,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-26 19:50:36', 'AUD671'),
(NULL, '139', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:50:36', 'AUD672'),
(NULL, '141', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:50:36', 'AUD673'),
(NULL, '134', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":32,"passNumber":"PASS-WEL-495","prisonId":1}', '2026-11-26 19:50:36', 'AUD674'),
(NULL, '139', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"SYSTEM_ADMIN","username":"test_admin_e2e"}', '2026-11-26 19:50:36', 'AUD675'),
(NULL, '141', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-26 19:50:36', 'AUD676'),
(NULL, '134', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":4,"reference":"TRF-2026-1202","inmateId":32,"fromPrison":1,"toPrison":2}', '2026-11-26 19:50:36', 'AUD677'),
(NULL, '141', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":22,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-26 19:50:36', 'AUD678'),
(NULL, NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programCode":"PRG-2026-210","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-26 19:50:36', 'AUD679'),
(NULL, '141', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"22","updatedFields":["case_status","remarks"]}', '2026-11-26 19:50:36', 'AUD680'),
(NULL, NULL, 'UPDATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"10","updatedFields":["capacity"]}', '2026-11-26 19:50:36', 'AUD681'),
(NULL, '141', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":22,"caseId":22,"date":"2026-11-26"}', '2026-11-26 19:50:36', 'AUD682'),
(NULL, NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":10,"programId":10,"inmateId":1}', '2026-11-26 19:50:36', 'AUD683'),
(NULL, '141', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"22","caseId":22,"status":"COMPLETED"}', '2026-11-26 19:50:36', 'AUD684'),
(NULL, '141', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":21,"documentRef":"DOC-2026-5413","docType":"COURT_ORDER"}', '2026-11-26 19:50:36', 'AUD685'),
(NULL, NULL, 'UPDATE_ENROLLMENT', NULL, NULL, '{"enrollmentId":"10"}', '2026-11-26 19:50:36', 'AUD686'),
(NULL, '142', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:50:36', 'AUD687'),
(NULL, '139', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:50:36', 'AUD688'),
(NULL, '142', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-26 19:50:36', 'AUD689'),
(NULL, '139', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"test_admin_e2e","attempts":1}', '2026-11-26 19:50:36', 'AUD690'),
(NULL, NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-1079","inmateId":1}', '2026-11-26 19:50:36', 'AUD691'),
(NULL, NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"11","updatedFields":["allergies","medical_notes"]}', '2026-11-26 19:50:36', 'AUD692'),
(NULL, '145', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:50:36', 'AUD693'),
(NULL, NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-774","inmateId":1}', '2026-11-26 19:50:36', 'AUD694'),
(NULL, '145', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-26 19:50:36', 'AUD695'),
(NULL, NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-26 19:50:36', 'AUD696'),
(NULL, NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"non_existent_officer_user"}', '2026-11-26 19:50:37', 'AUD697'),
(NULL, '139', 'USER_ACCOUNT_CREATED', '127.0.0.1', 'node', '{"userId":146,"staffId":163,"username":"officer_e2e_test","role":"PRISON_OFFICER"}', '2026-11-26 19:50:58', 'AUD698'),
(NULL, '146', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-26 19:50:58', 'AUD699'),
(NULL, '146', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-26 19:50:58', 'AUD700'),
(NULL, '146', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:50:58', 'AUD701'),
(NULL, '146', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-26 19:50:58', 'AUD702'),
(NULL, '146', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-26 19:50:58', 'AUD703'),
(NULL, '147', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-26 19:52:58', 'AUD704'),
(NULL, '147', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-26 19:52:58', 'AUD705'),
(NULL, '147', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:52:59', 'AUD706'),
(NULL, '147', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-26 19:52:59', 'AUD707'),
(NULL, '147', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":33,"inmateNumber":"INM-TEST-79199","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-26 19:52:59', 'AUD708'),
(NULL, '147', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":22,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-26 19:52:59', 'AUD709'),
(NULL, '147', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":33,"passNumber":"PASS-WEL-463","prisonId":1}', '2026-11-26 19:52:59', 'AUD710'),
(NULL, '147', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":5,"reference":"TRF-2026-2565","inmateId":33,"fromPrison":1,"toPrison":2}', '2026-11-26 19:52:59', 'AUD711'),
(NULL, '148', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:52:59', 'AUD712'),
(NULL, '148', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-26 19:52:59', 'AUD713'),
(NULL, '149', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-26 19:56:01', 'AUD714'),
(NULL, '149', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-26 19:56:01', 'AUD715'),
(NULL, '149', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:56:01', 'AUD716'),
(NULL, '149', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_test_po"}', '2026-11-26 19:56:02', 'AUD717'),
(NULL, '149', 'PRISONER_ADMITTED', '127.0.0.1', 'node', '{"inmateId":34,"inmateNumber":"INM-TEST-62092","fullName":"Test Prisoner","prisonId":1,"cellId":1}', '2026-11-26 19:56:02', 'AUD718'),
(NULL, '149', 'INCIDENT_FILED', '127.0.0.1', 'node', '{"incidentId":23,"incidentType":"CONTRABAND","location":"Block A, Cell A-101","severity":"MEDIUM"}', '2026-11-26 19:56:02', 'AUD719'),
(NULL, '149', 'VISITOR_REGISTERED', '127.0.0.1', 'node', '{"visitorId":6,"inmateId":34,"passNumber":"PASS-WEL-195","prisonId":1}', '2026-11-26 19:56:02', 'AUD720'),
(NULL, '149', 'TRANSFER_REQUESTED', '127.0.0.1', 'node', '{"transferId":6,"reference":"TRF-2026-2367","inmateId":34,"fromPrison":1,"toPrison":2}', '2026-11-26 19:56:02', 'AUD721'),
(NULL, '150', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:56:02', 'AUD722'),
(NULL, '150', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-26 19:56:02', 'AUD723'),
(NULL, '152', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-26 19:56:24', 'AUD724'),
(NULL, '152', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_legal_test"}', '2026-11-26 19:56:24', 'AUD725'),
(NULL, '152', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:56:24', 'AUD726'),
(NULL, '152', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"officer_legal_test"}', '2026-11-26 19:56:24', 'AUD727'),
(NULL, '152', 'LEGAL_CASE_REGISTERED', '127.0.0.1', 'node', '{"caseId":23,"caseNumber":"HC-TEST-2026-999","inmateId":1}', '2026-11-26 19:56:24', 'AUD728'),
(NULL, '152', 'LEGAL_CASE_UPDATED', '127.0.0.1', 'node', '{"caseId":"23","updatedFields":["case_status","remarks"]}', '2026-11-26 19:56:24', 'AUD729'),
(NULL, '152', 'COURT_HEARING_SCHEDULED', '127.0.0.1', 'node', '{"hearingId":23,"caseId":23,"date":"2026-11-26"}', '2026-11-26 19:56:24', 'AUD730'),
(NULL, '152', 'COURT_HEARING_UPDATED', '127.0.0.1', 'node', '{"hearingId":"23","caseId":23,"status":"COMPLETED"}', '2026-11-26 19:56:24', 'AUD731'),
(NULL, '152', 'LEGAL_DOCUMENT_UPLOADED', '127.0.0.1', 'node', '{"documentId":22,"documentRef":"DOC-2026-8364","docType":"COURT_ORDER"}', '2026-11-26 19:56:24', 'AUD732'),
(NULL, '153', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-26 19:56:42', 'AUD733'),
(NULL, '154', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-26 19:56:42', 'AUD734'),
(NULL, '154', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-26 19:56:42', 'AUD735'),
(NULL, '154', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:56:42', 'AUD736'),
(NULL, '154', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-26 19:56:42', 'AUD737'),
(NULL, NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-3599","inmateId":1}', '2026-11-26 19:56:42', 'AUD738'),
(NULL, NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"12","updatedFields":["allergies","medical_notes"]}', '2026-11-26 19:56:42', 'AUD739'),
(NULL, NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-807","inmateId":1}', '2026-11-26 19:56:42', 'AUD740'),
(NULL, NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-26 19:56:42', 'AUD741'),
(NULL, NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programCode":"PRG-2026-545","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-26 19:57:30', 'AUD742'),
(NULL, NULL, 'UPDATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"11","updatedFields":["capacity"]}', '2026-11-26 19:57:30', 'AUD743'),
(NULL, NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":11,"programId":11,"inmateId":1}', '2026-11-26 19:57:30', 'AUD744'),
(NULL, NULL, 'UPDATE_ENROLLMENT', NULL, NULL, '{"enrollmentId":"11"}', '2026-11-26 19:57:30', 'AUD745'),
(NULL, '157', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"adm_med_test_user"}', '2026-11-26 19:59:33', 'AUD746'),
(NULL, '158', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-26 19:59:33', 'AUD747'),
(NULL, '158', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-26 19:59:33', 'AUD748'),
(NULL, '158', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-26 19:59:33', 'AUD749'),
(NULL, '158', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-26 19:59:33', 'AUD750'),
(NULL, NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-8207","inmateId":1}', '2026-11-26 19:59:33', 'AUD751'),
(NULL, NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"13","updatedFields":["allergies","medical_notes"]}', '2026-11-26 19:59:33', 'AUD752'),
(NULL, NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-475","inmateId":1}', '2026-11-26 19:59:34', 'AUD753'),
(NULL, NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-26 19:59:34', 'AUD754'),
(NULL, NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programCode":"PRG-2026-901","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-26 20:00:59', 'AUD755'),
(NULL, NULL, 'UPDATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"12","updatedFields":["capacity"]}', '2026-11-26 20:01:00', 'AUD756'),
(NULL, NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":12,"programId":12,"inmateId":1}', '2026-11-26 20:01:00', 'AUD757'),
(NULL, NULL, 'UPDATE_ENROLLMENT', NULL, NULL, '{"enrollmentId":"12"}', '2026-11-26 20:01:00', 'AUD758'),
(NULL, NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-27 08:31:49', 'AUD759'),
(NULL, NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"officer_test_po"}', '2026-11-27 08:51:57', 'AUD760'),
(NULL, NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-9156","inmateId":"INM001"}', '2026-11-27 08:55:30', 'AUD785'),
(NULL, NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"MED005","updatedFields":["allergies","medical_notes"]}', '2026-11-27 08:55:30', 'AUD786'),
(NULL, NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-911","inmateId":"INM001"}', '2026-11-27 08:55:30', 'AUD787'),
(NULL, NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-27 08:55:30', 'AUD788'),
(NULL, NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"RBG005","programCode":"PRG-2026-970","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-27 08:58:08', 'AUD793');
INSERT INTO `audit_logs` (`log_code`, `user_id`, `action_type`, `ip_address`, `user_agent`, `details`, `created_at`, `log_id`) VALUES
(NULL, NULL, 'UPDATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"RBG005","updatedFields":["capacity"]}', '2026-11-27 08:58:08', 'AUD794'),
(NULL, NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":"REN005","programId":"RBG005","inmateId":"INM001"}', '2026-11-27 08:58:08', 'AUD795'),
(NULL, NULL, 'UPDATE_ENROLLMENT', NULL, NULL, '{"enrollmentId":"REN005"}', '2026-11-27 08:58:08', 'AUD796'),
(NULL, NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"non_existent_officer_user"}', '2026-11-27 09:00:59', 'AUD808'),
(NULL, NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-27 09:01:39', 'AUD815'),
(NULL, NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-27 09:01:39', 'AUD816'),
(NULL, NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-4348","inmateId":"INM001"}', '2026-11-27 09:55:13', 'AUD853'),
(NULL, NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"MED005","updatedFields":["allergies","medical_notes"]}', '2026-11-27 09:55:13', 'AUD854'),
(NULL, NULL, 'CREATE_TREATMENT_PLAN', NULL, NULL, '{"treatmentReference":"TRT-2026-449","inmateId":"INM001"}', '2026-11-27 09:55:13', 'AUD855'),
(NULL, NULL, 'UPDATE_TREATMENT', NULL, NULL, '{}', '2026-11-27 09:55:13', 'AUD856'),
(NULL, NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"RBG005","programCode":"PRG-2026-977","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-27 09:55:37', 'AUD861'),
(NULL, NULL, 'UPDATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"RBG005","updatedFields":["capacity"]}', '2026-11-27 09:55:37', 'AUD862'),
(NULL, NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":"REN005","programId":"RBG005","inmateId":"INM001"}', '2026-11-27 09:55:38', 'AUD863'),
(NULL, NULL, 'UPDATE_ENROLLMENT', NULL, NULL, '{"enrollmentId":"REN005"}', '2026-11-27 09:55:38', 'AUD864'),
(NULL, 'USR014', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-29 18:39:32', 'AUD875'),
(NULL, 'USR014', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"doc_ruwan_test"}', '2026-11-29 18:39:32', 'AUD880'),
(NULL, NULL, 'CREATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"RBG005","programCode":"PRG-2026-411","programName":"Advanced Carpentry Workshop 2026"}', '2026-11-29 18:39:32', 'AUD887'),
(NULL, 'USR014', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-29 18:39:32', 'AUD888'),
(NULL, NULL, 'UPDATE_REHAB_PROGRAMME', NULL, NULL, '{"programId":"RBG005","updatedFields":["capacity"]}', '2026-11-29 18:39:32', 'AUD889'),
(NULL, 'USR014', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"MEDICAL_OFFICER","username":"doc_ruwan_test"}', '2026-11-29 18:39:32', 'AUD890'),
(NULL, NULL, 'ENROLL_PRISONER_REHAB', NULL, NULL, '{"enrollmentId":"REN005","programId":"RBG005","inmateId":"INM001"}', '2026-11-29 18:39:32', 'AUD892'),
(NULL, NULL, 'UPDATE_ENROLLMENT', NULL, NULL, '{"enrollmentId":"REN005"}', '2026-11-29 18:39:32', 'AUD893'),
(NULL, NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-8350","inmateId":"INM001"}', '2026-11-29 18:39:32', 'AUD894'),
(NULL, NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"MED005","updatedFields":["allergies","medical_notes"]}', '2026-11-29 18:39:33', 'AUD895'),
(NULL, 'USR016', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-29 18:39:33', 'AUD896'),
(NULL, 'USR016', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"LEGAL_OFFICER","username":"legal_test_po"}', '2026-11-29 18:39:33', 'AUD898'),
(NULL, NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'node', '{"username":"non_existent_officer_user"}', '2026-11-29 18:39:33', 'AUD904'),
(NULL, 'USR015', 'ACCOUNT_ACTIVATED_PASSWORD_CREATED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-29 18:40:00', 'AUD906'),
(NULL, 'USR015', 'MFA_SETUP_COMPLETED', '127.0.0.1', 'node', '{"username":"officer_e2e_test"}', '2026-11-29 18:40:00', 'AUD907'),
(NULL, 'USR015', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'node', '{"pendingMfaSetup":false}', '2026-11-29 18:40:00', 'AUD908'),
(NULL, 'USR015', 'MFA_TOTP_FAILED', '127.0.0.1', 'node', '{"username":"officer_e2e_test","attempts":1}', '2026-11-29 18:40:00', 'AUD909'),
(NULL, 'USR015', 'LOGIN_SUCCESS', '127.0.0.1', 'node', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_e2e_test"}', '2026-11-29 18:40:00', 'AUD910'),
(NULL, NULL, 'CREATE_MEDICAL_RECORD', NULL, NULL, '{"recordReference":"MED-REC-2026-2406","inmateId":"INM001"}', '2026-11-29 18:42:22', 'AUD916'),
(NULL, NULL, 'UPDATE_MEDICAL_RECORD', NULL, NULL, '{"recordId":"MED005","updatedFields":["allergies","medical_notes"]}', '2026-11-29 18:42:22', 'AUD917'),
(NULL, 'USR001', 'PASSWORD_RESET_COMPLETED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"dilki"}', '2026-11-30 10:44:11', 'AUD918'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-11-30 10:49:39', 'AUD919'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-11-30 10:50:29', 'AUD920'),
(NULL, NULL, 'LOGIN_FAILED_UNKNOWN_USER', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"username":"gyhjk"}', '2026-11-30 13:26:18', 'AUD921'),
(NULL, 'USR002', 'UNAUTHORIZED_ADMIN_PORTAL_ATTEMPT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attemptedRole":"PRISON_OFFICER","portalType":"ADMIN"}', '2026-11-30 17:15:52', 'AUD922'),
(NULL, 'USR002', 'STAFF_DESIGNATION_MISMATCH', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"actualRole":"PRISON_OFFICER","selectedDesignation":"MEDICAL_OFFICER"}', '2026-11-30 17:16:13', 'AUD923'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-11-30 17:16:24', 'AUD924'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-11-30 17:16:39', 'AUD925'),
(NULL, 'USR002', 'STAFF_PROFILE_UPDATED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"staffId":"STF002","fields":{"phone":"+94 77 912 3457","email":"diluksharandimal815@gmail.com"}}', '2026-11-30 17:17:39', 'AUD926'),
(NULL, 'USR002', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-11-30 17:46:13', 'AUD927'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-11-30 17:48:48', 'AUD928'),
(NULL, 'USR002', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":1,"locked":false}', '2026-12-01 07:31:31', 'AUD929'),
(NULL, 'USR002', 'LOGIN_FAILED_BAD_PASSWORD', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"attempts":2,"locked":false}', '2026-12-01 07:31:52', 'AUD930'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-01 07:32:27', 'AUD931'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-01 07:32:39', 'AUD932'),
(NULL, 'USR002', 'PRISONER_ADMITTED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"inmateId":"INM016","inmateNumber":"INM016","fullName":"Yasiru Wewalwala","prisonId":"PRN001","cellId":null,"photo":"/uploads/inmates/inmate_1796113753261_0178b7623dbbc3b9.png"}', '2026-12-01 08:29:13', 'AUD933'),
(NULL, 'USR002', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-01 16:24:27', 'AUD968'),
(NULL, 'USR001', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"PASSWORD_ONLY","role":"SYSTEM_ADMIN","username":"dilki"}', '2026-12-01 16:51:41', 'AUD969'),
(NULL, 'USR001', 'LOGOUT', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', NULL, '2026-12-01 17:33:05', 'AUD997'),
(NULL, 'USR002', 'FIRST_FACTOR_PASSED', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"pendingMfaSetup":false}', '2026-12-01 17:34:33', 'AUD998'),
(NULL, 'USR002', 'LOGIN_SUCCESS', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '{"method":"TOTP","role":"PRISON_OFFICER","username":"officer_kasun"}', '2026-12-01 17:34:47', 'AUD999');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `cell`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `cell`;
CREATE TABLE `cell` (
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `block` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `floor` int NOT NULL,
  `cell_number` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `cell_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `capacity` int NOT NULL,
  `security_level` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `cell_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`cell_id`),
  KEY `fk_cell_prison` (`prison_id`),
  CONSTRAINT `fk_cell_prison` FOREIGN KEY (`prison_id`) REFERENCES `prison` (`prison_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `cell`
LOCK TABLES `cell` WRITE;
INSERT INTO `cell` (`prison_id`, `block`, `floor`, `cell_number`, `cell_type`, `capacity`, `security_level`, `status`, `remarks`, `cell_id`) VALUES
('PRN001', 'Block A', 1, 'A-101', 'Maximum Security', 5, 'LOW', 'FULL', 'High surveillance solitary unit', 'CEL001'),
('PRN001', 'Block A', 1, 'A-102', 'Maximum Security', 2, 'MAXIMUM', 'AVAILABLE', 'Normal observation', 'CEL002'),
('PRN001', 'Block A', 1, 'A-103', 'Maximum Security', 2, 'MAXIMUM', 'AVAILABLE', 'Cleaned and ready for intake', 'CEL003'),
('PRN001', 'Block B', 2, 'B-201', 'General Standard', 4, 'MEDIUM', 'FULL', 'General population', 'CEL004'),
('PRN001', 'Block B', 2, 'B-202', 'General Standard', 4, 'MEDIUM', 'AVAILABLE', 'General population', 'CEL005'),
('PRN001', 'Block B', 2, 'B-203', 'General Standard', 4, 'MEDIUM', 'AVAILABLE', 'General population', 'CEL006'),
('PRN001', 'Block B', 2, 'B-204', 'General Standard', 4, 'MEDIUM', 'AVAILABLE', 'Freshly sanitized', 'CEL007'),
('PRN001', 'Block C', 1, 'C-301', 'Remand Custody', 4, 'MEDIUM', 'AVAILABLE', 'Remand holding unit', 'CEL008'),
('PRN001', 'Block C', 1, 'C-302', 'Remand Custody', 4, 'MEDIUM', 'FULL', 'Awaiting trial hearings', 'CEL009'),
('PRN001', 'Block C', 1, 'C-303', 'Remand Custody', 4, 'MEDIUM', 'AVAILABLE', 'Under judicial review', 'CEL010'),
('PRN001', 'Block D', 1, 'D-401', 'Isolation Unit', 1, 'MAXIMUM', 'FULL', 'Disciplinary segregation unit', 'CEL011'),
('PRN001', 'Block D', 1, 'D-402', 'Infirmary Ward', 2, 'MEDIUM', 'AVAILABLE', 'Medical observation ward', 'CEL012'),
('PRN001', 'Block B', 2, 'B-105', 'Remand Custody', 10, 'LOW', 'AVAILABLE', NULL, 'CEL013'),
('PRN001', 'Block B', 2, 'B-109', 'Maximum Security', 50, 'MEDIUM', 'AVAILABLE', NULL, 'CEL014');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `cell_assignment`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `cell_assignment`;
CREATE TABLE `cell_assignment` (
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cell_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `assigned_date` date NOT NULL,
  `assigned_by` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `remarks` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `assignment_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`assignment_id`),
  KEY `fk_assign_staff` (`assigned_by`),
  KEY `idx_assign_inmate` (`inmate_id`),
  KEY `idx_assign_cell` (`cell_id`),
  KEY `idx_assign_status` (`status`),
  CONSTRAINT `fk_assign_cell` FOREIGN KEY (`cell_id`) REFERENCES `cell` (`cell_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_assign_inmate` FOREIGN KEY (`inmate_id`) REFERENCES `inmate` (`inmate_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_assign_staff` FOREIGN KEY (`assigned_by`) REFERENCES `staff` (`staff_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `cell_assignment`
LOCK TABLES `cell_assignment` WRITE;
INSERT INTO `cell_assignment` (`inmate_id`, `cell_id`, `assigned_date`, `assigned_by`, `status`, `remarks`, `created_at`, `assignment_id`) VALUES
('INM001', 'CEL001', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS001'),
('INM002', 'CEL002', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS002'),
('INM003', 'CEL003', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS003'),
('INM004', 'CEL004', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS004'),
('INM005', 'CEL005', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS005'),
('INM006', 'CEL006', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS006'),
('INM007', 'CEL007', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS007'),
('INM008', 'CEL008', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS008'),
('INM009', 'CEL009', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS009'),
('INM010', 'CEL010', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS010'),
('INM011', 'CEL011', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS011'),
('INM012', 'CEL012', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS012'),
('INM013', 'CEL001', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS013'),
('INM014', 'CEL002', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS014'),
('INM015', 'CEL003', '2026-11-19 18:30:00', 'STF001', 'ACTIVE', 'Standard accommodation allocation', '2026-11-26 18:27:02', 'CAS015'),
('INM017', 'CEL007', '2026-12-01 18:30:00', 'STF002', 'ACTIVE', 'Initial admission cell allocation', '2026-12-02 05:29:12', 'CAS016'),
('INM018', 'CEL006', '2026-12-09 18:30:00', 'STF002', 'ACTIVE', 'Remanded pending trial', '2026-12-10 16:03:52', 'CAS017');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `courtcase`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `courtcase`;
CREATE TABLE `courtcase` (
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `assigned_legal_officer_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `case_number` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `court_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `court_location` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prosecuting_agency` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `case_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `case_category` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CRIMINAL',
  `offence` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `case_description` text COLLATE utf8mb4_unicode_ci,
  `filing_date` date DEFAULT NULL,
  `next_hearing_date` date DEFAULT NULL,
  `legal_status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `bail_status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NOT_APPLICABLE',
  `bail_amount` decimal(12,2) DEFAULT NULL,
  `sentence_details` text COLLATE utf8mb4_unicode_ci,
  `sentence_start_date` date DEFAULT NULL,
  `sentence_end_date` date DEFAULT NULL,
  `case_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `priority` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MEDIUM',
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `case_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`case_id`),
  KEY `fk_courtcase_inmate` (`inmate_id`),
  KEY `fk_courtcase_prison` (`prison_id`),
  KEY `fk_courtcase_officer` (`assigned_legal_officer_id`),
  CONSTRAINT `fk_case_inmate` FOREIGN KEY (`inmate_id`) REFERENCES `inmate` (`inmate_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `courtcase`
LOCK TABLES `courtcase` WRITE;
INSERT INTO `courtcase` (`inmate_id`, `prison_id`, `assigned_legal_officer_id`, `case_number`, `court_name`, `court_location`, `prosecuting_agency`, `case_type`, `case_category`, `offence`, `case_description`, `filing_date`, `next_hearing_date`, `legal_status`, `bail_status`, `bail_amount`, `sentence_details`, `sentence_start_date`, `sentence_end_date`, `case_status`, `priority`, `remarks`, `created_at`, `updated_at`, `case_id`) VALUES
('INM001', 'PRN001', NULL, 'HC-COL-2024-891', 'High Court of Colombo', 'Hulftsdorp, Colombo 12', NULL, 'HIGH_COURT', 'CRIMINAL', 'Aggravated Robbery & Weapon Possession', 'Indictment under Penal Code Sec 380', '2024-03-13 18:30:00', '2026-11-19 18:30:00', 'PENDING_HEARING', 'DENIED', '0.00', 'Sentenced to 5 years rigorous imprisonment', '2024-05-31 18:30:00', '2029-05-30 18:30:00', 'OPEN', 'HIGH', 'Next hearing for defense submissions today', '2026-11-20 19:00:54', '2026-12-12 18:06:23', 'LGC001'),
('INM002', 'PRN001', NULL, 'MC-ML-2025-412', 'Magistrate Court Mt. Lavinia', 'Mount Lavinia', NULL, 'MAGISTRATE_COURT', 'CRIMINAL', 'Financial Fraud & Counterfeiting', 'Charges under Penal Code Sec 403', '2025-01-09 18:30:00', '2026-11-22 18:30:00', 'REMAND_EXTENSION', 'PENDING', '250000.00', NULL, NULL, NULL, 'PENDING_HEARING', 'MEDIUM', 'Bail surety verification scheduled', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'LGC002'),
('INM003', 'PRN001', NULL, 'CA-APP-2023-104', 'Court of Appeal', 'Colombo 12', NULL, 'COURT_OF_APPEAL', 'CRIMINAL_APPEAL', 'Appeal Against Severity of Sentence', 'Petition filed challenging 7-year term', '2023-11-19 18:30:00', '2026-11-25 18:30:00', 'APPEAL_PENDING', 'NOT_APPLICABLE', '0.00', 'Original sentence 7 years RI', '2023-01-14 18:30:00', '2030-01-13 18:30:00', 'UNDER_REVIEW', 'HIGH', 'Notice served on Attorney General', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'LGC003'),
('INM004', 'PRN001', NULL, 'HC-NEG-2024-551', 'High Court of Negombo', 'Negombo', NULL, 'HIGH_COURT', 'NARCOTICS', 'Possession & Trafficking of Prohibited Substances', 'Indictment under Poisons, Opium & Dangerous Drugs Act', '2024-08-03 18:30:00', '2026-11-28 18:30:00', 'TRIAL_IN_PROGRESS', 'DENIED', '0.00', NULL, NULL, NULL, 'OPEN', 'URGENT', 'Government Analyst report pending', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'LGC004'),
('INM005', 'PRN001', NULL, 'MC-COL-2026-092', 'Chief Magistrate Court Colombo', 'Hulftsdorp', NULL, 'MAGISTRATE_COURT', 'CRIMINAL', 'Unlawful Assembly & Public Property Damage', 'Police production warrant issued', '2026-01-31 18:30:00', '2026-11-21 18:30:00', 'INITIAL_PRODUCTION', 'PENDING', '100000.00', NULL, NULL, NULL, 'PENDING_HEARING', 'MEDIUM', 'Production order issued to prison superintendent', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'LGC005'),
('INM006', 'PRN001', NULL, 'HC-COL-2022-311', 'High Court of Colombo', 'Hulftsdorp, Colombo 12', NULL, 'HIGH_COURT', 'CRIMINAL', 'Culpable Homicide Not Amounting to Murder', 'Convicted under Penal Code Sec 297', '2022-05-17 18:30:00', NULL, 'CONVICTED_SENTENCED', 'NOT_APPLICABLE', '0.00', 'Rigorous imprisonment for 8 years', '2022-10-09 18:30:00', '2030-10-08 18:30:00', 'CLOSED', 'LOW', 'Serving final sentence term. Conduct satisfactory.', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'LGC006'),
('INM010', 'PRN001', NULL, 'MC-KAD-2026-118', 'Magistrate Court Kaduwela', 'Kaduwela', NULL, 'MAGISTRATE_COURT', 'CRIMINAL', 'Breach of Peace & Resistance to Arrest', 'Remand order issued by magistrate', '2026-02-13 18:30:00', '2026-11-23 18:30:00', 'REMAND_CUSTODY', 'PENDING', '50000.00', NULL, NULL, NULL, 'UNDER_REVIEW', 'MEDIUM', 'Legal aid representation assigned', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'LGC007'),
('INM017', 'PRN001', 'STF003', 'HC-906', 'High Court', 'Colombo 12', 'Sri Lanka Police Department', 'HIGH_COURT', 'BAIL', 'Penel code', 'summary', '2026-12-11 18:30:00', '2026-12-11 18:30:00', 'PENDING_HEARING', 'NOT_APPLICABLE', '0.00', NULL, NULL, NULL, 'OPEN', 'MEDIUM', NULL, '2026-12-12 17:56:52', '2026-12-12 17:58:26', 'LGC008');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `courthearing`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `courthearing`;
CREATE TABLE `courthearing` (
  `hearing_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `case_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `hearing_date` date NOT NULL,
  `hearing_time` time NOT NULL,
  `court_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `court_room` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `judge_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `assigned_legal_officer_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `hearing_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `hearing_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `escort_required` tinyint(1) NOT NULL DEFAULT '1',
  `attendance_required` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PHYSICAL',
  `outcome` text COLLATE utf8mb4_unicode_ci,
  `next_hearing_date` date DEFAULT NULL,
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `hearing_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`hearing_id`),
  UNIQUE KEY `idx_hearing_code_uniq` (`hearing_code`),
  KEY `fk_courthearing_case` (`case_id`),
  KEY `fk_hearing_officer` (`assigned_legal_officer_id`),
  CONSTRAINT `fk_hearing_case` FOREIGN KEY (`case_id`) REFERENCES `courtcase` (`case_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `courthearing`
LOCK TABLES `courthearing` WRITE;
INSERT INTO `courthearing` (`hearing_code`, `case_id`, `hearing_date`, `hearing_time`, `court_name`, `court_room`, `judge_name`, `assigned_legal_officer_id`, `hearing_type`, `hearing_status`, `escort_required`, `attendance_required`, `outcome`, `next_hearing_date`, `remarks`, `created_at`, `updated_at`, `hearing_id`) VALUES
('CH001', 'LGC001', '2026-11-19 18:30:00', '09:30:00', 'High Court of Colombo', 'Court Room 03', 'Hon. Justice K. M. M', NULL, 'TRIAL', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Defense witness examination scheduled today', '2026-11-20 19:00:54', '2026-12-12 18:02:19', 'HGR001'),
('CH002', 'LGC005', '2026-11-21 18:30:00', '10:00:00', 'Chief Magistrate Court Colombo', 'Court Room 01', 'Chief Magistrate R. Pathirana', NULL, 'BAIL_APPLICATION', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Surety documents to be tendered', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'HGR002'),
('CH003', 'LGC002', '2026-11-22 18:30:00', '11:15:00', 'Magistrate Court Mt. Lavinia', 'Court Room 02', 'Magistrate S. Jayawardena', NULL, 'REMAND_EXTENSION', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Investigating Officer report call', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'HGR003'),
('CH004', 'LGC007', '2026-11-23 18:30:00', '09:45:00', 'Magistrate Court Kaduwela', 'Court Room 01', 'Magistrate N. Wickramasinghe', NULL, 'BAIL_APPLICATION', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Legal aid counsel appearing on behalf of inmate', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'HGR004'),
('CH005', 'LGC003', '2026-11-25 18:30:00', '10:30:00', 'Court of Appeal', 'Court 201', 'Hon. Bench of Appeal', NULL, 'APPEAL', 'SCHEDULED', 0, 'COUNSEL_ONLY', NULL, NULL, 'Written submissions exchange date', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'HGR005'),
('CH006', 'LGC004', '2026-11-27 18:30:00', '09:30:00', 'High Court of Negombo', 'Court Room 01', 'Hon. Judge P. Alwis', NULL, 'TRIAL', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Production of exhibits and expert witness testimony', '2026-11-20 19:00:54', '2026-12-12 18:06:54', 'HGR006'),
('CH007', 'LGC001', '2026-11-06 18:30:00', '09:30:00', 'High Court of Colombo', 'Court Room 03', 'Hon. Justice K. M. Senanayake', NULL, 'TRIAL', 'COMPLETED', 1, 'PHYSICAL', 'Prosecution evidence concluded. Adjourned for defense.', '2026-11-20 18:30:00', 'Court order issued for production on trial continuation date', '2026-11-20 19:00:54', '2026-11-27 07:59:26', 'HGR007'),
('HGR008', 'LGC008', '2026-12-19 18:30:00', '09:30:00', 'High Court', 'Court Room 01', NULL, 'STF003', 'INITIAL_HEARING', 'SCHEDULED', 1, 'PHYSICAL', NULL, NULL, 'Automatically scheduled on case filing', '2026-12-12 17:56:52', '2026-12-12 17:56:52', 'HGR008'),
('HGR009', 'LGC008', '2026-12-11 18:30:00', '09:30:00', 'High Court', 'Court Room 01', 'Hon. Senaka', 'STF003', 'TRIAL', 'SCHEDULED', 1, 'PHYSICAL', 'qwefrg', '2026-12-24 18:30:00', NULL, '2026-12-12 17:58:26', '2026-12-12 17:58:26', 'HGR009');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `email_outbox`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `email_outbox`;
CREATE TABLE `email_outbox` (
  `recipient` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body_html` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `body_text` text COLLATE utf8mb4_unicode_ci,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `attempts` int NOT NULL DEFAULT '0',
  `error_message` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `sent_at` datetime DEFAULT NULL,
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_email_status` (`status`),
  KEY `idx_email_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `email_outbox`
LOCK TABLES `email_outbox` WRITE;
INSERT INTO `email_outbox` (`recipient`, `subject`, `body_html`, `body_text`, `status`, `attempts`, `error_message`, `created_at`, `sent_at`, `id`) VALUES
('officer.test@jail.gov.lk', 'Activate Your Smart Jail Management System Account', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .highlight { background-color: #F0F7F9; border-left: 4px solid #6FB8C8; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Account Activation Invitation</div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Your Smart Jail Management System account has been created.</p>
    
    <div class="highlight">
      <strong>Username:</strong> officer_e2e_test
    </div>

    <p>Please activate your account using the secure link below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=b9a8ef4948d405a262a73d5b81f8deb2c6ed6b02b818290e25067e45e912b1a9" class="btn" target="_blank">Activate Account</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 30 minutes.</em></p>
    <p>During activation you will create your own password and configure Google Authenticator.</p>
    <p>If you did not expect this email, contact your system administrator immediately.</p>
    
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account has been created.
Username: officer_e2e_test

Please activate your account using the secure link below:
http://localhost:5173/activate?token=b9a8ef4948d405a262a73d5b81f8deb2c6ed6b02b818290e25067e45e912b1a9

This link expires in 30 minutes.
During activation you will create your own password and configure Google Authenticator.

If you did not expect this email, contact your system administrator.

Regards,
Smart Jail Management System', 'FAILED', 6, 'Worker delivery failure', '2026-11-18 08:28:57', NULL, 'EML001'),
('dilkidesilva211@gmail.com', 'Password Reset Request - Smart Jail Management System', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .warning { background-color: #FEF3F2; border-left: 4px solid #C0392B; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; font-size: 13px; color: #991B1B; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Password Reset Request</div>
    <p>Dear <strong>Dilki De Silva</strong>,</p>
    <p>We received a request to reset the password for your account (<strong>dilki</strong>).</p>

    <div>
      <a href="http://localhost:5173/reset-password?token=d21928e6c3ce017bfcd910ddc63541607490713c7dcc6c6b1eed26e5a6feb13b" class="btn" target="_blank">Reset Password</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 15 minutes.</em></p>

    <div class="warning">
      If you did not request a password reset, please ignore this email or contact your system administrator immediately.
    </div>

    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset the password for your Smart Jail Management System account (dilki).

Please reset your password using the secure link below:
http://localhost:5173/reset-password?token=d21928e6c3ce017bfcd910ddc63541607490713c7dcc6c6b1eed26e5a6feb13b

This link expires in 15 minutes.

If you did not request a password reset, please ignore this email or notify your system administrator immediately.

Regards,
Smart Jail Management System', 'FAILED', 6, 'Worker delivery failure', '2026-11-18 08:54:43', NULL, 'EML002'),
('dilkidesilva211@gmail.com', 'Password Reset Request - Smart Jail Management System', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .warning { background-color: #FEF3F2; border-left: 4px solid #C0392B; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; font-size: 13px; color: #991B1B; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Password Reset Request</div>
    <p>Dear <strong>Dilki De Silva</strong>,</p>
    <p>We received a request to reset the password for your account (<strong>dilki</strong>).</p>

    <div>
      <a href="http://localhost:5173/reset-password?token=12d021842c150dfa18cba32dd50c87f1772c6d512b8417c3cae2a918ad687b50" class="btn" target="_blank">Reset Password</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 15 minutes.</em></p>

    <div class="warning">
      If you did not request a password reset, please ignore this email or contact your system administrator immediately.
    </div>

    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset the password for your Smart Jail Management System account (dilki).

Please reset your password using the secure link below:
http://localhost:5173/reset-password?token=12d021842c150dfa18cba32dd50c87f1772c6d512b8417c3cae2a918ad687b50

This link expires in 15 minutes.

If you did not request a password reset, please ignore this email or notify your system administrator immediately.

Regards,
Smart Jail Management System', 'FAILED', 6, 'Worker delivery failure', '2026-11-18 08:57:33', NULL, 'EML003'),
('dilkidesilva211@gmail.com', 'Password Reset Request - Smart Jail Management System', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .warning { background-color: #FEF3F2; border-left: 4px solid #C0392B; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; font-size: 13px; color: #991B1B; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Password Reset Request</div>
    <p>Dear <strong>Dilki De Silva</strong>,</p>
    <p>We received a request to reset the password for your account (<strong>dilki</strong>).</p>

    <div>
      <a href="http://localhost:5173/reset-password?token=bcc496b112f26b7ba05f01f3554cde691defe93b3d049ee81ffa366277feb534" class="btn" target="_blank">Reset Password</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 15 minutes.</em></p>

    <div class="warning">
      If you did not request a password reset, please ignore this email or contact your system administrator immediately.
    </div>

    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset the password for your Smart Jail Management System account (dilki).

Please reset your password using the secure link below:
http://localhost:5173/reset-password?token=bcc496b112f26b7ba05f01f3554cde691defe93b3d049ee81ffa366277feb534

This link expires in 15 minutes.

If you did not request a password reset, please ignore this email or notify your system administrator immediately.

Regards,
Smart Jail Management System', 'FAILED', 6, 'Worker delivery failure', '2026-11-18 09:01:51', NULL, 'EML004'),
('dilkidesilva211@gmail.com', 'Password Reset Request - Smart Jail Management System', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .warning { background-color: #FEF3F2; border-left: 4px solid #C0392B; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; font-size: 13px; color: #991B1B; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Password Reset Request</div>
    <p>Dear <strong>Dilki De Silva</strong>,</p>
    <p>We received a request to reset the password for your account (<strong>dilki</strong>).</p>

    <div>
      <a href="http://localhost:5173/reset-password?token=096d168d9dd967b6a7b86c1673041d39dbaf2bbe4ef72b6b591a7453f78e1aff" class="btn" target="_blank">Reset Password</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 15 minutes.</em></p>

    <div class="warning">
      If you did not request a password reset, please ignore this email or contact your system administrator immediately.
    </div>

    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset the password for your Smart Jail Management System account (dilki).

Please reset your password using the secure link below:
http://localhost:5173/reset-password?token=096d168d9dd967b6a7b86c1673041d39dbaf2bbe4ef72b6b591a7453f78e1aff

This link expires in 15 minutes.

If you did not request a password reset, please ignore this email or notify your system administrator immediately.

Regards,
Smart Jail Management System', 'FAILED', 5, 'Mail command failed: 530-5.7.0 Authentication Required. For more information, go to
530 5.7.0  https://support.google.com/accounts/troubleshooter/2402620. 5a478bee46e88-3843559c264sm6151638eec.22 - gsmtp', '2026-11-18 12:20:08', NULL, 'EML005'),
('dilkidesilva211@gmail.com', 'Password Reset Request - Smart Jail Management System', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .warning { background-color: #FEF3F2; border-left: 4px solid #C0392B; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; font-size: 13px; color: #991B1B; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Password Reset Request</div>
    <p>Dear <strong>Dilki De Silva</strong>,</p>
    <p>We received a request to reset the password for your account (<strong>dilki</strong>).</p>

    <div>
      <a href="http://localhost:5173/reset-password?token=21602032e690f017ea65ffc164bdf94cd98658e32784607f9be5983c6b76bdad" class="btn" target="_blank">Reset Password</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 15 minutes.</em></p>

    <div class="warning">
      If you did not request a password reset, please ignore this email or contact your system administrator immediately.
    </div>

    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset the password for your Smart Jail Management System account (dilki).

Please reset your password using the secure link below:
http://localhost:5173/reset-password?token=21602032e690f017ea65ffc164bdf94cd98658e32784607f9be5983c6b76bdad

This link expires in 15 minutes.

If you did not request a password reset, please ignore this email or notify your system administrator immediately.

Regards,
Smart Jail Management System', 'FAILED', 5, 'Worker delivery failure', '2026-11-19 17:29:11', NULL, 'EML006'),
('dilkidesilva211@gmail.com', 'Password Reset Request - Smart Jail Management System', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .warning { background-color: #FEF3F2; border-left: 4px solid #C0392B; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; font-size: 13px; color: #991B1B; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Password Reset Request</div>
    <p>Dear <strong>Dilki De Silva</strong>,</p>
    <p>We received a request to reset the password for your account (<strong>dilki</strong>).</p>

    <div>
      <a href="http://localhost:5173/reset-password?token=cf6ed2bd53318871a85af41edba7659fd7c011dfb5db2aa47cf66836aec7469e" class="btn" target="_blank">Reset Password</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 15 minutes.</em></p>

    <div class="warning">
      If you did not request a password reset, please ignore this email or contact your system administrator immediately.
    </div>

    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset the password for your Smart Jail Management System account (dilki).

Please reset your password using the secure link below:
http://localhost:5173/reset-password?token=cf6ed2bd53318871a85af41edba7659fd7c011dfb5db2aa47cf66836aec7469e

This link expires in 15 minutes.

If you did not request a password reset, please ignore this email or notify your system administrator immediately.

Regards,
Smart Jail Management System', 'FAILED', 5, 'Worker delivery failure', '2026-11-19 17:29:59', NULL, 'EML007'),
('dilkidesilva211@gmail.com', 'Password Reset Request - Smart Jail Management System', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .warning { background-color: #FEF3F2; border-left: 4px solid #C0392B; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; font-size: 13px; color: #991B1B; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Password Reset Request</div>
    <p>Dear <strong>Dilki De Silva</strong>,</p>
    <p>We received a request to reset the password for your account (<strong>dilki</strong>).</p>

    <div>
      <a href="http://localhost:5173/reset-password?token=563887211f39b883d2fd9664e45d7025fde78d3f6f3a7ff1b306cbdfe53dd184" class="btn" target="_blank">Reset Password</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 15 minutes.</em></p>

    <div class="warning">
      If you did not request a password reset, please ignore this email or contact your system administrator immediately.
    </div>

    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset the password for your Smart Jail Management System account (dilki).

Please reset your password using the secure link below:
http://localhost:5173/reset-password?token=563887211f39b883d2fd9664e45d7025fde78d3f6f3a7ff1b306cbdfe53dd184

This link expires in 15 minutes.

If you did not request a password reset, please ignore this email or notify your system administrator immediately.

Regards,
Smart Jail Management System', 'FAILED', 5, 'Mail command failed: 530-5.7.0 Authentication Required. For more information, go to
530 5.7.0  https://support.google.com/accounts/troubleshooter/2402620. 41be03b00d2f7-cde6d0332bfsm93636a12.22 - gsmtp', '2026-11-19 17:36:37', NULL, 'EML008'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=5efbf56a7cdbdde7ae88555735ca888acd6c1a4736b861ef82db75df0dbcf4e2" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=5efbf56a7cdbdde7ae88555735ca888acd6c1a4736b861ef82db75df0dbcf4e2

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'FAILED', 5, 'Mail command failed: 530-5.7.0 Authentication Required. For more information, go to
530 5.7.0  https://support.google.com/accounts/troubleshooter/2402620. 5a478bee46e88-385672c6f31sm608368eec.15 - gsmtp', '2026-11-19 18:42:36', NULL, 'EML009'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=570cac20c61a5d2e8a8ee9ea9220b42c04998cbea68d90355bf90abc2c7d116f" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=570cac20c61a5d2e8a8ee9ea9220b42c04998cbea68d90355bf90abc2c7d116f

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'FAILED', 5, 'Mail command failed: 530-5.7.0 Authentication Required. For more information, go to
530 5.7.0  https://support.google.com/accounts/troubleshooter/2402620. 5a478bee46e88-385677c000esm546105eec.20 - gsmtp', '2026-11-19 18:45:43', NULL, 'EML010'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=e8a30c181f82d68d919d4f5d85eddb482062eb3e165817baab35a39f03a9f712" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=e8a30c181f82d68d919d4f5d85eddb482062eb3e165817baab35a39f03a9f712

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'FAILED', 3, 'Worker delivery failure', '2026-11-19 19:05:09', '2026-11-19 19:05:39', 'EML011'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=b0a88e2d031bf8cd7e6eb846693c724448de560be30b19befe2f1e6148082ded" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=b0a88e2d031bf8cd7e6eb846693c724448de560be30b19befe2f1e6148082ded

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-11-19 19:07:22', '2026-11-19 19:07:53', 'EML012'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=7b41da30b5f0b572f409413d869dc024f6954dfa09a2dd328458bb170f74d16e" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=7b41da30b5f0b572f409413d869dc024f6954dfa09a2dd328458bb170f74d16e

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'FAILED', 1, 'self-signed certificate in certificate chain', '2026-11-19 19:10:04', NULL, 'EML013'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=f2ea359f09bbecf8b942c76334a522ba329576d496acdc1c21fa2c6f59e1c668" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=f2ea359f09bbecf8b942c76334a522ba329576d496acdc1c21fa2c6f59e1c668

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'FAILED', 1, 'self-signed certificate in certificate chain', '2026-11-19 19:11:18', NULL, 'EML014'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=13aeecd685b4d8826a4d0be1a7b6d377b03d9ad63a8b4af847fc6a7ae8b63584" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=13aeecd685b4d8826a4d0be1a7b6d377b03d9ad63a8b4af847fc6a7ae8b63584

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'FAILED', 1, 'self-signed certificate in certificate chain', '2026-11-19 19:22:47', NULL, 'EML015'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=4f4578cba30cc4d50a697dc661d39b64a8cbbb7f68ec56b571c2bf65049fb3fe" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=4f4578cba30cc4d50a697dc661d39b64a8cbbb7f68ec56b571c2bf65049fb3fe

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'FAILED', 1, 'self-signed certificate in certificate chain', '2026-11-20 04:32:05', NULL, 'EML016'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=1f97d626f632612aa6d5a8078c5bcb9bac699ee5b85e4a344d70b1bcf9540cf7" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=1f97d626f632612aa6d5a8078c5bcb9bac699ee5b85e4a344d70b1bcf9540cf7

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-11-20 05:12:49', '2026-11-20 05:12:54', 'EML017'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=8d6fd7c1c9691a7d4cd07b4cf07c9970dcc69df6e12f49d7dabdbce79dea5e7c" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=8d6fd7c1c9691a7d4cd07b4cf07c9970dcc69df6e12f49d7dabdbce79dea5e7c

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-11-20 08:24:37', '2026-11-20 08:24:42', 'EML018'),
('dilkidesilva211@gmail.com', 'Security Alert: Password Changed for Your Jail Management Account', '<p>Dear Dilki De Silva,</p><p>The password for your Smart Jail Management System account (<strong>dilki</strong>) was recently reset.</p><p>If you did not perform this action, please alert your system administrator immediately.</p>', 'Dear Dilki De Silva,

The password for your account (dilki) was recently reset. If you did not perform this action, alert your administrator immediately.', 'SENT', 1, NULL, '2026-11-20 08:28:27', '2026-11-20 08:28:31', 'EML019'),
('officer.test@jail.gov.lk', 'Activate Your Smart Jail Management System Account', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .highlight { background-color: #F0F7F9; border-left: 4px solid #6FB8C8; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Account Activation Invitation</div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Your Smart Jail Management System account has been created.</p>
    
    <div class="highlight">
      <strong>Username:</strong> officer_e2e_test
    </div>

    <p>Please activate your account using the secure link below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=7f912eca81646d9d7af2c7915d0c9efc830136ddef65a2ad7e33fae0723ad276" class="btn" target="_blank">Activate Account</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 30 minutes.</em></p>
    <p>During activation you will create your own password and configure Google Authenticator.</p>
    <p>If you did not expect this email, contact your system administrator immediately.</p>
    
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account has been created.
Username: officer_e2e_test

Please activate your account using the secure link below:
http://localhost:5173/activate?token=7f912eca81646d9d7af2c7915d0c9efc830136ddef65a2ad7e33fae0723ad276

This link expires in 30 minutes.
During activation you will create your own password and configure Google Authenticator.

If you did not expect this email, contact your system administrator.

Regards,
Smart Jail Management System', 'SENT', 1, NULL, '2026-11-20 10:58:34', '2026-11-20 10:58:39', 'EML020'),
('officer.kasun@jail.gov.lk', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Kasun Wickramasinghe,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=8d48bbabb770ece386a644956be06a63b39e3c14ff28aba3aa52ddb3ffda3b9d" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Kasun Wickramasinghe,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=8d48bbabb770ece386a644956be06a63b39e3c14ff28aba3aa52ddb3ffda3b9d

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-11-20 15:49:27', '2026-11-20 15:49:59', 'EML021'),
('diluksharandimal815@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Kasun Wickramasinghe,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=7b52e714d1f5b39d47d4e6e86ff77e91ae853858bf490b846cfdbcc8b357ef4f" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Kasun Wickramasinghe,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=7b52e714d1f5b39d47d4e6e86ff77e91ae853858bf490b846cfdbcc8b357ef4f

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-11-20 16:03:06', '2026-11-20 16:03:37', 'EML022'),
('diluksharandimal815@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Kasun Wickramasinghe,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=efb31516368583c0d5ed9bda6cb66bcc5e64d4c4310fef434d3728d89847e6ee" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Kasun Wickramasinghe,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=efb31516368583c0d5ed9bda6cb66bcc5e64d4c4310fef434d3728d89847e6ee

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-11-20 16:12:26', '2026-11-20 16:12:58', 'EML023'),
('diluksharandimal815@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Kasun Wickramasinghe,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=b8104b5a5bc591f01abf51c60e65845e3585b18b78b7a42d6aab4026475b2f76" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Kasun Wickramasinghe,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=b8104b5a5bc591f01abf51c60e65845e3585b18b78b7a42d6aab4026475b2f76

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-11-20 16:23:32', '2026-11-20 16:24:02', 'EML024'),
('diluksharandimal815@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Kasun Wickramasinghe,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=0fc2bc98660de2d047c48ec98260f07f6b243ac35aedac39dd3dea52204ee6e3" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Kasun Wickramasinghe,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=0fc2bc98660de2d047c48ec98260f07f6b243ac35aedac39dd3dea52204ee6e3

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-11-20 16:25:56', '2026-11-20 16:26:20', 'EML025'),
('diluksharandimal815@gmail.com', 'Security Alert: Password Changed for Your Jail Management Account', '<p>Dear Kasun Wickramasinghe,</p><p>The password for your Smart Jail Management System account (<strong>officer_kasun</strong>) was recently reset.</p><p>If you did not perform this action, please alert your system administrator immediately.</p>', 'Dear Kasun Wickramasinghe,

The password for your account (officer_kasun) was recently reset. If you did not perform this action, alert your administrator immediately.', 'SENT', 1, NULL, '2026-11-20 16:28:00', '2026-11-20 16:28:24', 'EML026'),
('diluksharandimal815@gmail.com', 'Activate Your Smart Jail Management System Account', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .highlight { background-color: #F0F7F9; border-left: 4px solid #6FB8C8; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Account Activation Invitation</div>
    <p>Dear <strong>Kasun Wickramasinghe</strong>,</p>
    <p>Your Smart Jail Management System account has been created.</p>
    
    <div class="highlight">
      <strong>Username:</strong> officer_kasun
    </div>

    <p>Please activate your account using the secure link below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=2cda11d68ce5d6c1fc22239d316feee1859e143dd42e8330eaf9dafd40ea2617" class="btn" target="_blank">Activate Account</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 30 minutes.</em></p>
    <p>During activation you will create your own password and configure Google Authenticator.</p>
    <p>If you did not expect this email, contact your system administrator immediately.</p>
    
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear Kasun Wickramasinghe,

Your Smart Jail Management System account has been created.
Username: officer_kasun

Please activate your account using the secure link below:
http://localhost:5173/activate?token=2cda11d68ce5d6c1fc22239d316feee1859e143dd42e8330eaf9dafd40ea2617

This link expires in 30 minutes.
During activation you will create your own password and configure Google Authenticator.

If you did not expect this email, contact your system administrator.

Regards,
Smart Jail Management System', 'SENT', 1, NULL, '2026-11-20 16:41:46', '2026-11-20 16:42:17', 'EML027'),
('officer.test@jail.gov.lk', 'Activate Your Smart Jail Management System Account', '
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .highlight { background-color: #F0F7F9; border-left: 4px solid #6FB8C8; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Account Activation Invitation</div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Your Smart Jail Management System account has been created.</p>
    
    <div class="highlight">
      <strong>Username:</strong> officer_e2e_test
    </div>

    <p>Please activate your account using the secure link below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=7337e15d1915c0bfae18d699b13283f7590ccd05b4d09f113b43fe3e7d12f00a" class="btn" target="_blank">Activate Account</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 30 minutes.</em></p>
    <p>During activation you will create your own password and configure Google Authenticator.</p>
    <p>If you did not expect this email, contact your system administrator immediately.</p>
    
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account has been created.
Username: officer_e2e_test

Please activate your account using the secure link below:
http://localhost:5173/activate?token=7337e15d1915c0bfae18d699b13283f7590ccd05b4d09f113b43fe3e7d12f00a

This link expires in 30 minutes.
During activation you will create your own password and configure Google Authenticator.

If you did not expect this email, contact your system administrator.

Regards,
Smart Jail Management System', 'SENT', 1, NULL, '2026-11-20 17:00:52', '2026-11-20 17:01:25', 'EML028'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-20 18:33:29', NULL, 'EML029'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Assigned Prison Facility</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=a800f0f29c733528f06e5c32c98ba089802aa25654fe07180573a71a4f67ae60" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Assigned Prison Facility
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=a800f0f29c733528f06e5c32c98ba089802aa25654fe07180573a71a4f67ae60

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-20 18:33:29', NULL, 'EML030'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-20 18:33:57', NULL, 'EML031'),
('diluksharandimal815@gmail.com', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>Kasun Wickramasinghe</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_kasun</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=b0b3a90dd20372fea7b5d892bfe290c28fdca3df133a4140a0f811fd4cbf6734" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear Kasun Wickramasinghe,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Welikada Maximum Security Prison
Username: officer_kasun

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=b0b3a90dd20372fea7b5d892bfe290c28fdca3df133a4140a0f811fd4cbf6734

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-11-20 18:49:18', '2026-11-20 18:49:49', 'EML032'),
('legal.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-20 19:13:32', NULL, 'EML033'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-20 19:30:49', NULL, 'EML034'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-20 19:31:24', NULL, 'EML035'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-21 14:21:07', NULL, 'EML036'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-21 14:32:56', NULL, 'EML037'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 13:55:40', NULL, 'EML038'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-22 13:59:20', NULL, 'EML039'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 13:59:20', NULL, 'EML040'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Assigned Prison Facility</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=40282e6389cc7af0c6012027e7e58a6412027400f8e508208629ad40f4bb46ed" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Assigned Prison Facility
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=40282e6389cc7af0c6012027e7e58a6412027400f8e508208629ad40f4bb46ed

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-11-22 13:59:20', '2026-11-22 13:59:51', 'EML041'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 13:59:51', NULL, 'EML042'),
('diluksharandimal815@gmail.com', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kasun Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_kasun</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kasun Wickramasinghe,

Your Smart Jail Management System account (officer_kasun) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-11-22 14:14:45', '2026-11-22 14:15:16', 'EML043'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 16:51:56', NULL, 'EML044'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 16:54:22', NULL, 'EML045'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 16:55:04', NULL, 'EML046'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 17:00:20', NULL, 'EML047'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 17:04:07', NULL, 'EML048'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 17:08:12', NULL, 'EML049'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 17:09:13', NULL, 'EML050'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 17:10:48', NULL, 'EML051'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 17:11:27', NULL, 'EML052'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 17:11:27', NULL, 'EML053'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 17:11:27', NULL, 'EML054'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Assigned Prison Facility</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=2025bb6ab791ca2043e6f88a39afd055c06a15b1ca6f1efaf568239e374c3af5" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Assigned Prison Facility
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=2025bb6ab791ca2043e6f88a39afd055c06a15b1ca6f1efaf568239e374c3af5

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-22 17:11:28', NULL, 'EML055'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 17:11:49', NULL, 'EML056'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 18:17:42', NULL, 'EML057'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 18:18:51', NULL, 'EML058'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 18:20:13', NULL, 'EML059'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-22 18:20:46', NULL, 'EML060'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 18:20:46', NULL, 'EML061'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 18:20:46', NULL, 'EML062'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Assigned Prison Facility</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=990a07ad2d8cfe6e0c7c472aaba11abc3050b307118740ec2bea823f51f21f35" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Assigned Prison Facility
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=990a07ad2d8cfe6e0c7c472aaba11abc3050b307118740ec2bea823f51f21f35

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-22 18:20:47', NULL, 'EML063'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 18:21:09', NULL, 'EML064'),
('doc.ruwan.test@prisons.gov.lk', 'Your Smart Jail Management System Medical Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #065F46; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Medical Officer Account Invitation</div>
    </div>
    <p>Dear Dr. <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>An official Medical Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Authorized Role:</strong> MEDICAL_OFFICER (Clinical & Inmate Healthcare Directorate)</p>
      <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=61dcca89cd0c91904ed9ee3d3c4e9745701cebd52662e76e36ca01a08de869d9" class="btn" target="_blank">Activate Medical Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Healthcare Data Confidentiality Notice:</strong><br>
      As a Medical Officer, you are bound by strict statutory and medical privacy standards governing patient-inmate clinical records, diagnosis, and treatment.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Health & Medical Services Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Medical Officer Dr. Ruwan Test Wickramasinghe,

You have been appointed as a Medical Officer in the Smart Jail Management System (JMS).

Assigned Healthcare Facility / Prison: Welikada Maximum Security Prison
Username: doc_ruwan_test

To activate your account and access your clinical healthcare management portal:
http://localhost:5173/activate?token=61dcca89cd0c91904ed9ee3d3c4e9745701cebd52662e76e36ca01a08de869d9

Institutional Healthcare Security & Privacy Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate medical records, clinical assessments, treatment histories, and medication orders are strictly confidential medical data.
- Access to clinical data is governed by institutional medical ethics and correctional health privacy policies.
- Never share your login credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Health & Medical Services Directorate', 'FAILED', 1, 'Connection timeout', '2026-11-22 18:59:10', NULL, 'EML065'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'read ECONNRESET', '2026-11-22 19:03:39', NULL, 'EML066'),
('doc.ruwan.test@prisons.gov.lk', 'Your Smart Jail Management System Medical Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #065F46; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Medical Officer Account Invitation</div>
    </div>
    <p>Dear Dr. <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>An official Medical Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Authorized Role:</strong> MEDICAL_OFFICER (Clinical & Inmate Healthcare Directorate)</p>
      <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=e743e58e97acec1844bb5e67a1be87fc1150ba3c06ad828f0403ece2b0cf8f52" class="btn" target="_blank">Activate Medical Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Healthcare Data Confidentiality Notice:</strong><br>
      As a Medical Officer, you are bound by strict statutory and medical privacy standards governing patient-inmate clinical records, diagnosis, and treatment.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Health & Medical Services Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Medical Officer Dr. Ruwan Test Wickramasinghe,

You have been appointed as a Medical Officer in the Smart Jail Management System (JMS).

Assigned Healthcare Facility / Prison: Welikada Maximum Security Prison
Username: doc_ruwan_test

To activate your account and access your clinical healthcare management portal:
http://localhost:5173/activate?token=e743e58e97acec1844bb5e67a1be87fc1150ba3c06ad828f0403ece2b0cf8f52

Institutional Healthcare Security & Privacy Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate medical records, clinical assessments, treatment histories, and medication orders are strictly confidential medical data.
- Access to clinical data is governed by institutional medical ethics and correctional health privacy policies.
- Never share your login credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Health & Medical Services Directorate', 'SENT', 1, NULL, '2026-11-22 19:05:45', '2026-11-22 19:06:19', 'EML067'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 19:06:20', NULL, 'EML068'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 19:11:19', NULL, 'EML069'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 19:22:00', NULL, 'EML070'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 19:50:13', NULL, 'EML071'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 19:52:57', NULL, 'EML072'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 19:54:06', NULL, 'EML073'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-22 19:54:30', NULL, 'EML074'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-23 14:10:37', NULL, 'EML075'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-23 14:10:37', NULL, 'EML076'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-23 14:10:37', NULL, 'EML077'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-23 14:10:37', NULL, 'EML078'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-23 14:10:37', NULL, 'EML079'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Assigned Prison Facility</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=50bf4afde07a1f7b2a0574c7ee9f4f11342daf19ef4615c2eb4cde2fa34b3e2d" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Assigned Prison Facility
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=50bf4afde07a1f7b2a0574c7ee9f4f11342daf19ef4615c2eb4cde2fa34b3e2d

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-23 14:10:37', NULL, 'EML080'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-23 14:11:05', NULL, 'EML081'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-23 14:12:24', NULL, 'EML082'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:33:47', NULL, 'EML083'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:33:47', NULL, 'EML084'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:33:47', NULL, 'EML085'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:33:47', NULL, 'EML086'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:33:47', NULL, 'EML087'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Assigned Prison Facility</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=661a338df1c7e9aab3c6cdfcdb6ca6b189b40cc137e7c3e4bdd4d172ec759497" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Assigned Prison Facility
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=661a338df1c7e9aab3c6cdfcdb6ca6b189b40cc137e7c3e4bdd4d172ec759497

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-24 15:33:48', NULL, 'EML088'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:34:15', NULL, 'EML089'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-24 15:34:26', NULL, 'EML090'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Assigned Prison Facility</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=ae8ee862166d6d56b1a98595c6718a9305bd68556278c658ed12dc22ff377df2" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Assigned Prison Facility
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=ae8ee862166d6d56b1a98595c6718a9305bd68556278c658ed12dc22ff377df2

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-24 15:34:26', NULL, 'EML091'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:34:37', NULL, 'EML092'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:34:48', NULL, 'EML093'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:37:48', NULL, 'EML094'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:48:50', NULL, 'EML095'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:51:21', NULL, 'EML096'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:52:28', NULL, 'EML097'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:53:23', NULL, 'EML098'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:53:23', NULL, 'EML099'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-24 15:53:24', NULL, 'EML100');
INSERT INTO `email_outbox` (`recipient`, `subject`, `body_html`, `body_text`, `status`, `attempts`, `error_message`, `created_at`, `sent_at`, `id`) VALUES
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:50:34', NULL, 'EML101'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:50:35', NULL, 'EML102'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:50:35', NULL, 'EML103'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-26 19:50:35', NULL, 'EML104'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:50:35', NULL, 'EML105'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Assigned Prison Facility</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=34d54acdf35435d007873c9c19acae0da70babdd03f49e2cc48b344fa873426a" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Assigned Prison Facility
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=34d54acdf35435d007873c9c19acae0da70babdd03f49e2cc48b344fa873426a

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-26 19:50:36', NULL, 'EML106'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:50:58', NULL, 'EML107'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:52:58', NULL, 'EML108'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:56:01', NULL, 'EML109'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:56:24', NULL, 'EML110'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:56:42', NULL, 'EML111'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:57:29', NULL, 'EML112'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 19:59:33', NULL, 'EML113'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-26 20:00:59', NULL, 'EML114'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-27 08:53:40', NULL, 'EML115'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-27 08:55:10', NULL, 'EML116'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-27 08:55:30', NULL, 'EML117'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-27 08:58:07', NULL, 'EML118'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-27 09:01:39', NULL, 'EML119'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-27 09:02:47', NULL, 'EML120'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=c967bd0fe157f892ecd2d8a097485485928d1dedaad168f890deda08e00cb3a5" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Welikada Maximum Security Prison
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=c967bd0fe157f892ecd2d8a097485485928d1dedaad168f890deda08e00cb3a5

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-11-27 09:02:47', '2026-11-27 09:03:17', 'EML121'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-27 09:03:17', NULL, 'EML122'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-27 09:54:23', NULL, 'EML123'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-27 09:54:43', NULL, 'EML124'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-27 09:55:13', NULL, 'EML125'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-27 09:55:37', NULL, 'EML126'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-29 18:39:31', NULL, 'EML127'),
('kamal.reh.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Kamal Perera</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>reh_kamal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Kamal Perera,

Your Smart Jail Management System account (reh_kamal_test) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-29 18:39:32', NULL, 'EML128'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-29 18:39:32', NULL, 'EML129'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=2d096ed7b2014a0b52c59f54d9cdfae8b5a52404c787e92abd4dda8985f90486" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Welikada Maximum Security Prison
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=2d096ed7b2014a0b52c59f54d9cdfae8b5a52404c787e92abd4dda8985f90486

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-11-29 18:39:32', NULL, 'EML130'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-29 18:40:00', NULL, 'EML131'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-11-29 18:42:22', NULL, 'EML132'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=f80072571ff5618730182fe77a5b4de07b65ad9eb9c64a4251ee50041a2098fc" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=f80072571ff5618730182fe77a5b4de07b65ad9eb9c64a4251ee50041a2098fc

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-11-30 10:41:35', '2026-11-30 10:42:06', 'EML133'),
('dilkidesilva211@gmail.com', 'Security Alert: Password Changed for Your Jail Management Account', '<p>Dear Dilki De Silva,</p><p>The password for your Smart Jail Management System account (<strong>dilki</strong>) was recently reset.</p><p>If you did not perform this action, please alert your system administrator immediately.</p>', 'Dear Dilki De Silva,

The password for your account (dilki) was recently reset. If you did not perform this action, alert your administrator immediately.', 'SENT', 1, NULL, '2026-11-30 10:44:11', '2026-11-30 10:44:35', 'EML134'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 07:44:05', NULL, 'EML135'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 10:54:22', NULL, 'EML136'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 10:55:31', NULL, 'EML137'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 12:59:25', NULL, 'EML138'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 13:19:57', NULL, 'EML139'),
('tmp_815020_system_admin@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test SYSTEM_ADMIN</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>tmp_815020_system_admin</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test SYSTEM_ADMIN,

Your Smart Jail Management System account (tmp_815020_system_admin) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 16:00:15', NULL, 'EML140'),
('tmp_815020_prison_officer@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test PRISON_OFFICER</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_815020_prison_officer</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test PRISON_OFFICER,

Your Smart Jail Management System account (tmp_815020_prison_officer) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 16:00:16', NULL, 'EML141'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 16:02:58', NULL, 'EML142'),
('tmp_97819_adm-prn001@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test SYSTEM_ADMIN PRN001</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>tmp_97819_adm-prn001</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test SYSTEM_ADMIN PRN001,

Your Smart Jail Management System account (tmp_97819_adm-prn001) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 17:28:18', NULL, 'EML143'),
('tmp_97819_off-prn001@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test PRISON_OFFICER PRN001</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_97819_off-prn001</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test PRISON_OFFICER PRN001,

Your Smart Jail Management System account (tmp_97819_off-prn001) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 17:28:18', NULL, 'EML144'),
('tmp_97819_off-prn002@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test PRISON_OFFICER PRN002</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_97819_off-prn002</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test PRISON_OFFICER PRN002,

Your Smart Jail Management System account (tmp_97819_off-prn002) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 17:28:19', NULL, 'EML145'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-01 17:28:55', NULL, 'EML146'),
('tmp_adm-75989@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test ADM-75989</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>tmp_adm-75989</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test ADM-75989,

Your Smart Jail Management System account (tmp_adm-75989) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-02 10:39:36', NULL, 'EML147'),
('tmp_off-75989@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test OFF-75989</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_off-75989</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test OFF-75989,

Your Smart Jail Management System account (tmp_off-75989) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-12-02 10:39:37', NULL, 'EML148'),
('tmp_s1_75989@jail.gov.lk', 'Your Smart Jail Management System Medical Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #065F46; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Medical Officer Account Invitation</div>
    </div>
    <p>Dear Dr. <strong>Kandy Staff 75989</strong>,</p>
    <p>An official Medical Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Mahara Central Prison</p>
      <p><strong>Authorized Role:</strong> MEDICAL_OFFICER (Clinical & Inmate Healthcare Directorate)</p>
      <p><strong>Username:</strong> <code>tmp_med_75989</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=33d7bed44710b30c0da489dad6ee745710b8d666ab31ed8b15840c640ad581e9" class="btn" target="_blank">Activate Medical Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Healthcare Data Confidentiality Notice:</strong><br>
      As a Medical Officer, you are bound by strict statutory and medical privacy standards governing patient-inmate clinical records, diagnosis, and treatment.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Health & Medical Services Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Medical Officer Kandy Staff 75989,

You have been appointed as a Medical Officer in the Smart Jail Management System (JMS).

Assigned Healthcare Facility / Prison: Mahara Central Prison
Username: tmp_med_75989

To activate your account and access your clinical healthcare management portal:
http://localhost:5173/activate?token=33d7bed44710b30c0da489dad6ee745710b8d666ab31ed8b15840c640ad581e9

Institutional Healthcare Security & Privacy Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate medical records, clinical assessments, treatment histories, and medication orders are strictly confidential medical data.
- Access to clinical data is governed by institutional medical ethics and correctional health privacy policies.
- Never share your login credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Health & Medical Services Directorate', 'FAILED', 1, 'SMTP delivery failure', '2026-12-02 10:39:37', NULL, 'EML149'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-02 10:40:30', NULL, 'EML150'),
('medical.officer@prisons.gov.lk', 'Your Smart Jail Management System Medical Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #065F46; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Medical Officer Account Invitation</div>
    </div>
    <p>Dear Dr. <strong>Dr. Ruwan Wickramasinghe</strong>,</p>
    <p>An official Medical Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Authorized Role:</strong> MEDICAL_OFFICER (Clinical & Inmate Healthcare Directorate)</p>
      <p><strong>Username:</strong> <code>doctor_ruwan</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=c2818b0f132cd10bcc49642ae2d8e4a3cb6972f7418930b0ac88c72a6ebafad1" class="btn" target="_blank">Activate Medical Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Healthcare Data Confidentiality Notice:</strong><br>
      As a Medical Officer, you are bound by strict statutory and medical privacy standards governing patient-inmate clinical records, diagnosis, and treatment.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Health & Medical Services Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Medical Officer Dr. Ruwan Wickramasinghe,

You have been appointed as a Medical Officer in the Smart Jail Management System (JMS).

Assigned Healthcare Facility / Prison: Welikada Maximum Security Prison
Username: doctor_ruwan

To activate your account and access your clinical healthcare management portal:
http://localhost:5173/activate?token=c2818b0f132cd10bcc49642ae2d8e4a3cb6972f7418930b0ac88c72a6ebafad1

Institutional Healthcare Security & Privacy Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate medical records, clinical assessments, treatment histories, and medication orders are strictly confidential medical data.
- Access to clinical data is governed by institutional medical ethics and correctional health privacy policies.
- Never share your login credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Health & Medical Services Directorate', 'SENT', 1, NULL, '2026-12-02 10:47:15', '2026-12-02 10:47:46', 'EML151'),
('tmp_adm-76735@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test ADM-76735</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>tmp_adm-76735</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test ADM-76735,

Your Smart Jail Management System account (tmp_adm-76735) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-02 11:12:57', NULL, 'EML152'),
('tmp_off-76735@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test OFF-76735</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_off-76735</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test OFF-76735,

Your Smart Jail Management System account (tmp_off-76735) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-02 11:12:57', NULL, 'EML153'),
('tmp_adm-44958@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test ADM-44958</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>tmp_adm-44958</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test ADM-44958,

Your Smart Jail Management System account (tmp_adm-44958) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-12-02 11:17:25', '2026-12-02 11:17:56', 'EML154'),
('tmp_off-44958@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test OFF-44958</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_off-44958</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test OFF-44958,

Your Smart Jail Management System account (tmp_off-44958) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-12-02 11:17:26', NULL, 'EML155'),
('tmp_e1_44958@jail.gov.lk', 'Your Smart Jail Management System Medical Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #065F46; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Medical Officer Account Invitation</div>
    </div>
    <p>Dear Dr. <strong>Registered Employee 44958</strong>,</p>
    <p>An official Medical Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Mahara Central Prison</p>
      <p><strong>Authorized Role:</strong> MEDICAL_OFFICER (Clinical & Inmate Healthcare Directorate)</p>
      <p><strong>Username:</strong> <code>tmp_med_44958</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=47fed62a8d656d97e4f92462beecb847f060b4182d59583589241211ee7daf74" class="btn" target="_blank">Activate Medical Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Healthcare Data Confidentiality Notice:</strong><br>
      As a Medical Officer, you are bound by strict statutory and medical privacy standards governing patient-inmate clinical records, diagnosis, and treatment.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Health & Medical Services Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Medical Officer Registered Employee 44958,

You have been appointed as a Medical Officer in the Smart Jail Management System (JMS).

Assigned Healthcare Facility / Prison: Mahara Central Prison
Username: tmp_med_44958

To activate your account and access your clinical healthcare management portal:
http://localhost:5173/activate?token=47fed62a8d656d97e4f92462beecb847f060b4182d59583589241211ee7daf74

Institutional Healthcare Security & Privacy Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate medical records, clinical assessments, treatment histories, and medication orders are strictly confidential medical data.
- Access to clinical data is governed by institutional medical ethics and correctional health privacy policies.
- Never share your login credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Health & Medical Services Directorate', 'FAILED', 1, 'SMTP delivery failure', '2026-12-02 11:17:26', NULL, 'EML156'),
('tmp_a2_44958@jail.gov.lk', 'Your JMS Administrator Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #7C2D12; color: #FED7AA; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">ELEVATED PRIVILEGES &mdash; SYSTEM ADMINISTRATION</div>
      <div class="title">System Administrator Account Invitation</div>
    </div>
    <p>Dear Administrator <strong>Second Admin 44958</strong>,</p>
    <p>You have been granted System Administrator access to the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Username:</strong> <code>tmp_adm2_44958</code></p>
      <p><strong>Role:</strong> SYSTEM_ADMIN</p>
    </div>

    <p>Please click the button below to initialize your credentials:</p>
    <div>
      <a href="http://localhost:5173/activate?token=61373e72c869ae8a2c1525e55b2241ef0eeff608a0169d02a5434e5d5d71ca31" class="btn" target="_blank">Activate Administrator Account</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">This link is valid for <strong>24 hours</strong>. Mandatory Google Authenticator 2FA setup must be completed.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Security Operations
    </div>
  </div>
</body>
</html>', 'Dear Second Admin 44958,

An administrative user account has been authorized for you on the Smart Jail Management System (JMS).

Username: tmp_adm2_44958
Role: SYSTEM_ADMIN

To activate your administrative credentials:
http://localhost:5173/activate?token=61373e72c869ae8a2c1525e55b2241ef0eeff608a0169d02a5434e5d5d71ca31

This link is valid for 24 hours. Mandatory Two-Factor Authentication (TOTP) is required.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-12-02 11:17:53', NULL, 'EML157'),
('tmp_off-44958@jail.gov.lk', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Test OFF-44958,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=41c9c4f80bc597944427889bf25b59d10bc300babe646611858b6977354a2c94" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Test OFF-44958,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=41c9c4f80bc597944427889bf25b59d10bc300babe646611858b6977354a2c94

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENDING', 0, NULL, '2026-12-02 11:18:15', NULL, 'EML158'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-02 11:19:06', NULL, 'EML159'),
('dilkidesilva211@gmail.com', 'Your Smart Jail Management System Medical Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #065F46; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Medical Officer Account Invitation</div>
    </div>
    <p>Dear Dr. <strong>Dr. Ruwan Wickramasinghe</strong>,</p>
    <p>An official Medical Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Authorized Role:</strong> MEDICAL_OFFICER (Clinical & Inmate Healthcare Directorate)</p>
      <p><strong>Username:</strong> <code>doctor_ruwan</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=d35bf055c91620bb6fad8631c966efc5aee6a621c720d117caca831cca272144" class="btn" target="_blank">Activate Medical Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Healthcare Data Confidentiality Notice:</strong><br>
      As a Medical Officer, you are bound by strict statutory and medical privacy standards governing patient-inmate clinical records, diagnosis, and treatment.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Health & Medical Services Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Medical Officer Dr. Ruwan Wickramasinghe,

You have been appointed as a Medical Officer in the Smart Jail Management System (JMS).

Assigned Healthcare Facility / Prison: Welikada Maximum Security Prison
Username: doctor_ruwan

To activate your account and access your clinical healthcare management portal:
http://localhost:5173/activate?token=d35bf055c91620bb6fad8631c966efc5aee6a621c720d117caca831cca272144

Institutional Healthcare Security & Privacy Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate medical records, clinical assessments, treatment histories, and medication orders are strictly confidential medical data.
- Access to clinical data is governed by institutional medical ethics and correctional health privacy policies.
- Never share your login credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Health & Medical Services Directorate', 'SENDING', 0, NULL, '2026-12-02 20:01:33', NULL, 'EML160'),
('dilkidesilva211@gmail.com', 'Your Smart Jail Management System Medical Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #065F46; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Medical Officer Account Invitation</div>
    </div>
    <p>Dear Dr. <strong>Dr. Ruwan Wickramasinghe</strong>,</p>
    <p>An official Medical Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Authorized Role:</strong> MEDICAL_OFFICER (Clinical & Inmate Healthcare Directorate)</p>
      <p><strong>Username:</strong> <code>doctor_ruwan</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=958bac7ce8b1cd11be5e27d8e0a7500678a2ef5b6bff79fbf7add9c7990c76fe" class="btn" target="_blank">Activate Medical Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Healthcare Data Confidentiality Notice:</strong><br>
      As a Medical Officer, you are bound by strict statutory and medical privacy standards governing patient-inmate clinical records, diagnosis, and treatment.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Health & Medical Services Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Medical Officer Dr. Ruwan Wickramasinghe,

You have been appointed as a Medical Officer in the Smart Jail Management System (JMS).

Assigned Healthcare Facility / Prison: Welikada Maximum Security Prison
Username: doctor_ruwan

To activate your account and access your clinical healthcare management portal:
http://localhost:5173/activate?token=958bac7ce8b1cd11be5e27d8e0a7500678a2ef5b6bff79fbf7add9c7990c76fe

Institutional Healthcare Security & Privacy Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate medical records, clinical assessments, treatment histories, and medication orders are strictly confidential medical data.
- Access to clinical data is governed by institutional medical ethics and correctional health privacy policies.
- Never share your login credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Health & Medical Services Directorate', 'SENT', 1, NULL, '2026-12-02 20:02:48', '2026-12-02 20:03:19', 'EML161'),
('dilkidesilva211@gmail.com', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doctor_ruwan</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Wickramasinghe,

Your Smart Jail Management System account (doctor_ruwan) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-02 20:05:42', NULL, 'EML162'),
('dilkidesilva211@gmail.com', 'Your Smart Jail Management System Rehabilitation Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #155E75; background: #ECFEFF; border: 1px solid #A5F3FC; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Rehabilitation Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>Ruwanthi Senanayake</strong>,</p>
    <p>An official Rehabilitation Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Authorized Role:</strong> REHABILITATION_OFFICER (Inmate Development & Reintegration)</p>
      <p><strong>Username:</strong> <code>rehabilitation_officer</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=1697988b77b42cf0dee3dc770c3f835cbcebd537f21c5ba2e5127029307c6ff4" class="btn" target="_blank">Activate Rehabilitation Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Rehabilitation & Counselling Confidentiality:</strong><br>
      As a Rehabilitation Officer, you are bound by statutory standards protecting counselling records, behavioural evaluations, and reintegration plans.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Rehabilitation & Inmate Welfare Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Rehabilitation Officer Ruwanthi Senanayake,

You have been appointed as a Rehabilitation Officer in the Smart Jail Management System (JMS).

Assigned Prison Facility / Division: Welikada Maximum Security Prison
Username: rehabilitation_officer

To activate your account and establish access to your prisoner rehabilitation & development portal:
http://localhost:5173/activate?token=1697988b77b42cf0dee3dc770c3f835cbcebd537f21c5ba2e5127029307c6ff4

Institutional Correctional Security Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate counselling notes, behavioural evaluations, and reintegration plans are strictly confidential.
- Access to clinical records is restricted to authorized rehabilitation mandates.
- Never share your credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Rehabilitation & Inmate Welfare Directorate', 'SENDING', 0, NULL, '2026-12-02 20:08:55', NULL, 'EML163'),
('dilkidesilva211@gmail.com', 'Your Smart Jail Management System Rehabilitation Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #155E75; background: #ECFEFF; border: 1px solid #A5F3FC; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Rehabilitation Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>Ruwanthi Senanayake</strong>,</p>
    <p>An official Rehabilitation Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Authorized Role:</strong> REHABILITATION_OFFICER (Inmate Development & Reintegration)</p>
      <p><strong>Username:</strong> <code>rehabilitation_officer</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=61bfdde9b657801d4ee063599f759968af3ac40e4d6b1fa560ae6253226d5283" class="btn" target="_blank">Activate Rehabilitation Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Rehabilitation & Counselling Confidentiality:</strong><br>
      As a Rehabilitation Officer, you are bound by statutory standards protecting counselling records, behavioural evaluations, and reintegration plans.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Rehabilitation & Inmate Welfare Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Rehabilitation Officer Ruwanthi Senanayake,

You have been appointed as a Rehabilitation Officer in the Smart Jail Management System (JMS).

Assigned Prison Facility / Division: Welikada Maximum Security Prison
Username: rehabilitation_officer

To activate your account and establish access to your prisoner rehabilitation & development portal:
http://localhost:5173/activate?token=61bfdde9b657801d4ee063599f759968af3ac40e4d6b1fa560ae6253226d5283

Institutional Correctional Security Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate counselling notes, behavioural evaluations, and reintegration plans are strictly confidential.
- Access to clinical records is restricted to authorized rehabilitation mandates.
- Never share your credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Rehabilitation & Inmate Welfare Directorate', 'SENT', 1, NULL, '2026-12-02 20:09:44', '2026-12-02 20:10:14', 'EML164'),
('dilkidesilva211@gmail.com', 'Your Smart Jail Management System Rehabilitation Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #155E75; background: #ECFEFF; border: 1px solid #A5F3FC; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Rehabilitation Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>Ruwanthi Senanayake</strong>,</p>
    <p>An official Rehabilitation Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Authorized Role:</strong> REHABILITATION_OFFICER (Inmate Development & Reintegration)</p>
      <p><strong>Username:</strong> <code>rehabilitation_officer</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=af0c6e27eaa6b24c558e749fba6e0dfd48352791b349d0eda155749e92768e95" class="btn" target="_blank">Activate Rehabilitation Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Rehabilitation & Counselling Confidentiality:</strong><br>
      As a Rehabilitation Officer, you are bound by statutory standards protecting counselling records, behavioural evaluations, and reintegration plans.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Rehabilitation & Inmate Welfare Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Rehabilitation Officer Ruwanthi Senanayake,

You have been appointed as a Rehabilitation Officer in the Smart Jail Management System (JMS).

Assigned Prison Facility / Division: Welikada Maximum Security Prison
Username: rehabilitation_officer

To activate your account and establish access to your prisoner rehabilitation & development portal:
http://localhost:5173/activate?token=af0c6e27eaa6b24c558e749fba6e0dfd48352791b349d0eda155749e92768e95

Institutional Correctional Security Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate counselling notes, behavioural evaluations, and reintegration plans are strictly confidential.
- Access to clinical records is restricted to authorized rehabilitation mandates.
- Never share your credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Rehabilitation & Inmate Welfare Directorate', 'SENT', 1, NULL, '2026-12-02 20:10:15', '2026-12-02 20:10:39', 'EML165'),
('dilkidesilva211@gmail.com', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Ruwanthi Senanayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: REHABILITATION_OFFICER
    </div>

    <p><strong>Username:</strong> <code>rehabilitation_officer</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Ruwanthi Senanayake,

Your Smart Jail Management System account (rehabilitation_officer) has been successfully activated.

Assigned Role: REHABILITATION_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-12-02 20:13:49', '2026-12-02 20:14:13', 'EML166'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=29cb663a00c3fb897acf56646b78d932fdba5b507c7e77b8bba06ad6c745e0a4" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=29cb663a00c3fb897acf56646b78d932fdba5b507c7e77b8bba06ad6c745e0a4

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-12-03 04:53:30', '2026-12-03 04:53:35', 'EML167'),
('dilkidesilva211@gmail.com', 'Security Alert: Password Changed for Your Jail Management Account', '<p>Dear Dilki De Silva,</p><p>The password for your Smart Jail Management System account (<strong>dilki</strong>) was recently reset.</p><p>If you did not perform this action, please alert your system administrator immediately.</p>', 'Dear Dilki De Silva,

The password for your account (dilki) was recently reset. If you did not perform this action, alert your administrator immediately.', 'SENT', 1, NULL, '2026-12-03 04:54:32', '2026-12-03 04:54:35', 'EML168'),
('tmp_lad-03243@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LAD-03243</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>tmp_lad-03243</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LAD-03243,

Your Smart Jail Management System account (tmp_lad-03243) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:25:03', NULL, 'EML169'),
('tmp_lof-03243@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LOF-03243</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_lof-03243</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LOF-03243,

Your Smart Jail Management System account (tmp_lof-03243) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:25:03', NULL, 'EML170'),
('tmp_lsu-03243@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LSU-03243</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_lsu-03243</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LSU-03243,

Your Smart Jail Management System account (tmp_lsu-03243) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:25:04', NULL, 'EML171'),
('tmp_ldi-03243@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LDI-03243</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_ldi-03243</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LDI-03243,

Your Smart Jail Management System account (tmp_ldi-03243) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:25:04', NULL, 'EML172'),
('tmp_lad-56834@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LAD-56834</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>tmp_lad-56834</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LAD-56834,

Your Smart Jail Management System account (tmp_lad-56834) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:25:57', NULL, 'EML173'),
('tmp_lof-56834@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LOF-56834</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_lof-56834</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LOF-56834,

Your Smart Jail Management System account (tmp_lof-56834) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:25:57', NULL, 'EML174'),
('tmp_lsu-56834@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LSU-56834</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_lsu-56834</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LSU-56834,

Your Smart Jail Management System account (tmp_lsu-56834) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:25:57', NULL, 'EML175'),
('tmp_ldi-56834@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LDI-56834</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_ldi-56834</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LDI-56834,

Your Smart Jail Management System account (tmp_ldi-56834) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:25:57', NULL, 'EML176'),
('tmp_lad-20728@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LAD-20728</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>tmp_lad-20728</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LAD-20728,

Your Smart Jail Management System account (tmp_lad-20728) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:27:00', NULL, 'EML177'),
('tmp_lof-20728@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LOF-20728</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_lof-20728</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LOF-20728,

Your Smart Jail Management System account (tmp_lof-20728) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:27:01', NULL, 'EML178'),
('tmp_lsu-20728@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LSU-20728</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_lsu-20728</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LSU-20728,

Your Smart Jail Management System account (tmp_lsu-20728) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:27:01', NULL, 'EML179'),
('tmp_ldi-20728@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test LDI-20728</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_ldi-20728</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test LDI-20728,

Your Smart Jail Management System account (tmp_ldi-20728) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:27:01', NULL, 'EML180'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-03 05:27:19', NULL, 'EML181'),
('tmp_adm-55372@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test ADM-55372</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>tmp_adm-55372</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test ADM-55372,

Your Smart Jail Management System account (tmp_adm-55372) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-12-03 05:27:35', '2026-12-03 05:27:38', 'EML182'),
('tmp_off-55372@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Test OFF-55372</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>tmp_off-55372</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Test OFF-55372,

Your Smart Jail Management System account (tmp_off-55372) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-12-03 05:27:35', '2026-12-03 05:27:38', 'EML183'),
('tmp_e1_55372@jail.gov.lk', 'Your Smart Jail Management System Medical Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #065F46; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Medical Officer Account Invitation</div>
    </div>
    <p>Dear Dr. <strong>Registered Employee 55372</strong>,</p>
    <p>An official Medical Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Mahara Central Prison</p>
      <p><strong>Authorized Role:</strong> MEDICAL_OFFICER (Clinical & Inmate Healthcare Directorate)</p>
      <p><strong>Username:</strong> <code>tmp_med_55372</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=7194caddf6cb7017458ba427316b5d348a638c3573288f19874caeef5c3f48fa" class="btn" target="_blank">Activate Medical Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Healthcare Data Confidentiality Notice:</strong><br>
      As a Medical Officer, you are bound by strict statutory and medical privacy standards governing patient-inmate clinical records, diagnosis, and treatment.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Health & Medical Services Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Medical Officer Registered Employee 55372,

You have been appointed as a Medical Officer in the Smart Jail Management System (JMS).

Assigned Healthcare Facility / Prison: Mahara Central Prison
Username: tmp_med_55372

To activate your account and access your clinical healthcare management portal:
http://localhost:5173/activate?token=7194caddf6cb7017458ba427316b5d348a638c3573288f19874caeef5c3f48fa

Institutional Healthcare Security & Privacy Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate medical records, clinical assessments, treatment histories, and medication orders are strictly confidential medical data.
- Access to clinical data is governed by institutional medical ethics and correctional health privacy policies.
- Never share your login credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Health & Medical Services Directorate', 'SENT', 1, NULL, '2026-12-03 05:27:36', '2026-12-03 05:27:39', 'EML184'),
('tmp_a2_55372@jail.gov.lk', 'Your JMS Administrator Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #7C2D12; color: #FED7AA; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">ELEVATED PRIVILEGES &mdash; SYSTEM ADMINISTRATION</div>
      <div class="title">System Administrator Account Invitation</div>
    </div>
    <p>Dear Administrator <strong>Second Admin 55372</strong>,</p>
    <p>You have been granted System Administrator access to the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Username:</strong> <code>tmp_adm2_55372</code></p>
      <p><strong>Role:</strong> SYSTEM_ADMIN</p>
    </div>

    <p>Please click the button below to initialize your credentials:</p>
    <div>
      <a href="http://localhost:5173/activate?token=1c68150ea5de616ca7353f86573f75ffaefdf4bc86df696326adb6de08d9e9fa" class="btn" target="_blank">Activate Administrator Account</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">This link is valid for <strong>24 hours</strong>. Mandatory Google Authenticator 2FA setup must be completed.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Security Operations
    </div>
  </div>
</body>
</html>', 'Dear Second Admin 55372,

An administrative user account has been authorized for you on the Smart Jail Management System (JMS).

Username: tmp_adm2_55372
Role: SYSTEM_ADMIN

To activate your administrative credentials:
http://localhost:5173/activate?token=1c68150ea5de616ca7353f86573f75ffaefdf4bc86df696326adb6de08d9e9fa

This link is valid for 24 hours. Mandatory Two-Factor Authentication (TOTP) is required.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-12-03 05:27:39', '2026-12-03 05:27:42', 'EML185'),
('tmp_off-55372@jail.gov.lk', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Test OFF-55372,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=f13b859540833276d326f4cabe7293b2e909f5923b713eaecf663b3b2c5b4154" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Test OFF-55372,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=f13b859540833276d326f4cabe7293b2e909f5923b713eaecf663b3b2c5b4154

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENDING', 0, NULL, '2026-12-03 05:27:42', NULL, 'EML186'),
('dilkidesilva211@gmail.com', 'Smart Jail Management System - Password Reset Request', '
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Jail Management System - Password Reset Request</title>
  <style>
    body { font-family: \'Segoe UI\', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear Dilki De Silva,</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="http://localhost:5173/reset-password?token=98d91670f525ec8df6bd6eb47987293052a9f6cbed045e912a05f97f36f70c41" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>', 'Dear Dilki De Silva,

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
http://localhost:5173/reset-password?token=98d91670f525ec8df6bd6eb47987293052a9f6cbed045e912a05f97f36f70c41

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration', 'SENT', 1, NULL, '2026-12-03 17:33:03', '2026-12-03 17:33:34', 'EML187'),
('dilkidesilva211@gmail.com', 'Security Alert: Password Changed for Your Jail Management Account', '<p>Dear Dilki De Silva,</p><p>The password for your Smart Jail Management System account (<strong>dilki</strong>) was recently reset.</p><p>If you did not perform this action, please alert your system administrator immediately.</p>', 'Dear Dilki De Silva,

The password for your account (dilki) was recently reset. If you did not perform this action, alert your administrator immediately.', 'SENT', 1, NULL, '2026-12-03 17:35:49', '2026-12-03 17:36:13', 'EML188'),
('e2e.admin@test.local', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Admin</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>test_admin_e2e</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Admin,

Your Smart Jail Management System account (test_admin_e2e) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-08 18:01:24', NULL, 'EML189'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-08 18:01:25', NULL, 'EML190'),
('doc.ruwan.test@prisons.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Dr. Ruwan Test Wickramasinghe</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: MEDICAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>doc_ruwan_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Dr. Ruwan Test Wickramasinghe,

Your Smart Jail Management System account (doc_ruwan_test) has been successfully activated.

Assigned Role: MEDICAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-08 18:01:25', NULL, 'EML191'),
('officer.test@jail.gov.lk', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>E2E Test Officer</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">officer_e2e_test</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=85b9fe9fe35921d329fbadf7e849cf57ef8fdb78819027b61eba40d495143a02" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Welikada Maximum Security Prison
Username: officer_e2e_test

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=85b9fe9fe35921d329fbadf7e849cf57ef8fdb78819027b61eba40d495143a02

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'FAILED', 1, 'SMTP delivery failure', '2026-12-08 18:01:25', NULL, 'EML192'),
('officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>E2E Test Officer</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_e2e_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear E2E Test Officer,

Your Smart Jail Management System account (officer_e2e_test) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-08 18:01:53', NULL, 'EML193'),
('dilkidesilva211@gmail.com', 'Your Smart Jail Management System Legal Officer Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .privilege { font-size: 12px; color: #1E3A8A; background: #EFF6FF; border: 1px solid #BFDBFE; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Legal Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>Advocate Nimali Jayawardena</strong>,</p>
    <p>An official Legal Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Jurisdiction:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Authorized Role:</strong> LEGAL_OFFICER (Legal Affairs & Court Case Operations)</p>
      <p><strong>Username:</strong> <code>advocate_nimali</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="http://localhost:5173/activate?token=269b3b774d9019bc74c31ea3e72040497d8fab99a87139e3c9da8c8a04ed5746" class="btn" target="_blank">Activate Legal Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="privilege">
      <strong>Privileged & Confidential Operations:</strong><br>
      As a Legal Officer, you are bound by statutory confidentiality provisions governing inmate records, court warrants, and legal representations.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Legal Affairs Division<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>', 'Dear Legal Officer Advocate Nimali Jayawardena,

You have been appointed as a Legal Officer in the Smart Jail Management System (JMS).

Assigned Jurisdiction / Facility: Welikada Maximum Security Prison
Username: advocate_nimali

To activate your account and establish access to your legal case management portal:
http://localhost:5173/activate?token=269b3b774d9019bc74c31ea3e72040497d8fab99a87139e3c9da8c8a04ed5746

Institutional Security Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate legal files, judicial warrants, court orders, and counsel communications are strictly privileged and confidential.
- Never share your credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Legal Affairs & Court Production Division', 'SENT', 1, NULL, '2026-12-08 18:17:54', '2026-12-08 18:18:24', 'EML194'),
('dilkidesilva211@gmail.com', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>advocate_nimali</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena,

Your Smart Jail Management System account (advocate_nimali) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-12-08 18:20:53', '2026-12-08 18:21:17', 'EML195'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-08 18:50:36', NULL, 'EML196'),
('iso_l1_10992@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Officer L1_10992</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>iso_l1_10992</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Officer L1_10992,

Your Smart Jail Management System account (iso_l1_10992) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-08 18:55:11', NULL, 'EML197'),
('iso_l2_10992@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Officer L2_10992</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>iso_l2_10992</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Officer L2_10992,

Your Smart Jail Management System account (iso_l2_10992) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-08 18:55:12', NULL, 'EML198'),
('iso_po1_10992@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Officer PO1_10992</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>iso_po1_10992</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Officer PO1_10992,

Your Smart Jail Management System account (iso_po1_10992) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-08 18:55:12', NULL, 'EML199'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-08 18:56:01', NULL, 'EML200');
INSERT INTO `email_outbox` (`recipient`, `subject`, `body_html`, `body_text`, `status`, `attempts`, `error_message`, `created_at`, `sent_at`, `id`) VALUES
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-08 18:56:01', NULL, 'EML201'),
('dilkidesilva211@gmail.com', 'Your Smart Jail Management System Account Invitation', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>Yohan Siriwardena</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> Welikada Maximum Security Prison</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">yohan</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="http://localhost:5173/activate?token=8d1c5ee129be9ad1d20294d4b3827d179931263b059c7aaac80f569c2ed866c4" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>', 'Dear Yohan Siriwardena,

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: Welikada Maximum Security Prison
Username: yohan

To activate your account and establish access to your custodial duties:
http://localhost:5173/activate?token=8d1c5ee129be9ad1d20294d4b3827d179931263b059c7aaac80f569c2ed866c4

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-12-09 17:50:03', '2026-12-09 17:50:35', 'EML202'),
('dilkidesilva211@gmail.com', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Yohan Siriwardena</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>yohan</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Yohan Siriwardena,

Your Smart Jail Management System account (yohan) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENT', 1, NULL, '2026-12-09 18:02:14', '2026-12-09 18:02:43', 'EML203'),
('rpt_adm_68908@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>ReportTester ADM_68908</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: SYSTEM_ADMIN
    </div>

    <p><strong>Username:</strong> <code>rpt_adm_68908</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear ReportTester ADM_68908,

Your Smart Jail Management System account (rpt_adm_68908) has been successfully activated.

Assigned Role: SYSTEM_ADMIN
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-09 18:26:09', NULL, 'EML204'),
('rpt_off_68908@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>ReportTester OFF_68908</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>rpt_off_68908</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear ReportTester OFF_68908,

Your Smart Jail Management System account (rpt_off_68908) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-09 18:26:09', NULL, 'EML205'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-09 18:26:50', NULL, 'EML206'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-09 18:26:50', NULL, 'EML207'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 10:52:10', NULL, 'EML208'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 10:52:10', NULL, 'EML209'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 10:54:14', NULL, 'EML210'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 10:54:14', NULL, 'EML211'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 11:10:46', NULL, 'EML212'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 11:11:37', NULL, 'EML213'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 11:12:10', NULL, 'EML214'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 11:24:42', NULL, 'EML215'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 11:25:13', NULL, 'EML216'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 16:17:55', NULL, 'EML217'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 16:18:26', NULL, 'EML218'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 17:27:07', NULL, 'EML219'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 17:27:39', NULL, 'EML220'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 17:30:00', NULL, 'EML221'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 17:30:32', NULL, 'EML222'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 17:44:05', NULL, 'EML223'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 17:44:36', NULL, 'EML224'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 18:42:38', NULL, 'EML225'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 18:43:09', NULL, 'EML226'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 18:44:00', NULL, 'EML227'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-10 18:44:32', NULL, 'EML228'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-11 08:25:41', NULL, 'EML229'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-11 08:26:16', NULL, 'EML230'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-11 18:44:40', NULL, 'EML231'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-11 18:45:12', NULL, 'EML232'),
('legal.officer.e2etest@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Advocate Nimali Jayawardena E2E</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: LEGAL_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_legal_test</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Advocate Nimali Jayawardena E2E,

Your Smart Jail Management System account (officer_legal_test) has been successfully activated.

Assigned Role: LEGAL_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-13 04:22:27', NULL, 'EML233'),
('prison.officer.test@jail.gov.lk', 'Your JMS Account Is Now Active', '<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: \'Segoe UI\', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>Sergeant Sunil Rathnayake</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: PRISON_OFFICER
    </div>

    <p><strong>Username:</strong> <code>officer_test_po</code></p>
    
    <div>
      <a href="http://localhost:5173/login" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>', 'Dear Sergeant Sunil Rathnayake,

Your Smart Jail Management System account (officer_test_po) has been successfully activated.

Assigned Role: PRISON_OFFICER
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
http://localhost:5173/login

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka', 'SENDING', 0, NULL, '2026-12-13 04:23:00', NULL, 'EML234');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `incident`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `incident`;
CREATE TABLE `incident` (
  `incident_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `incident_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `incident_date` date NOT NULL,
  `incident_time` time NOT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `severity` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `action_taken` text COLLATE utf8mb4_unicode_ci,
  `investigation_details` text COLLATE utf8mb4_unicode_ci,
  `incident_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reported_by` int DEFAULT NULL,
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `incident_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`incident_id`),
  UNIQUE KEY `idx_incident_code_uniq` (`incident_code`),
  KEY `fk_incident_inmate` (`inmate_id`),
  CONSTRAINT `fk_incident_inmate` FOREIGN KEY (`inmate_id`) REFERENCES `inmate` (`inmate_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `incident`
LOCK TABLES `incident` WRITE;
INSERT INTO `incident` (`incident_code`, `inmate_id`, `incident_type`, `incident_date`, `incident_time`, `prison_id`, `location`, `description`, `severity`, `action_taken`, `investigation_details`, `incident_status`, `reported_by`, `remarks`, `created_at`, `incident_id`) VALUES
('IC001', 'INM014', 'Unauthorized Movement', '2026-11-19 18:30:00', '07:15:00', 'PRN001', 'Block D Corridor', 'Inmate attempted unpermitted movement outside recreational boundary during yard transit', 'MEDIUM', 'Inmate returned to cell; CCTV footage secured for review', NULL, 'INVESTIGATING', NULL, 'High priority security investigation', '2026-11-20 11:14:03', 'INC001'),
('IC002', 'INM004', 'Altercation', '2026-11-18 18:30:00', '18:45:00', 'PRN001', 'Block B Dining Hall', 'Verbal dispute escalated to physical push during evening dinner distribution', 'HIGH', 'Separated immediately; dining hall cleared; formal warning issued', NULL, 'UNDER_REVIEW', NULL, 'Disciplinary review pending', '2026-11-20 11:14:03', 'INC002'),
('IC003', '0', 'Security Breach', '2026-11-16 18:30:00', '14:00:00', 'PRN001', 'South Perimeter Wall - Gate 3', 'Unauthorized drone observed hovering 50m above southern perimeter boundary for 3 minutes', 'CRITICAL', 'Anti-drone protocol activated; police intelligence notified', NULL, 'REPORTED', NULL, 'Log entry submitted to Ministry of Defense', '2026-11-20 11:14:03', 'INC003'),
('IC004', 'INM002', 'Rule Violation', '2026-11-14 18:30:00', '21:30:00', 'PRN001', 'Cell B-202', 'Unpermitted wire filament discovered during routine random contraband inspection', 'LOW', 'Contraband logged in armory custody; 7 days privileges suspended', NULL, 'RESOLVED', NULL, 'Search protocol followed', '2026-11-20 11:14:03', 'INC004'),
('INC005', NULL, 'CONTRABAND', '2026-11-30 18:30:00', '16:24:22', 'PRN001', 'Block A, Cell A-101', 'Unauthorized mobile phone device detected during evening perimeter sweep.', 'MEDIUM', 'Item confiscated into secure evidence locker. Solitary confinement pending disciplinary hearing.', NULL, 'REPORTED', NULL, 'Reported by Officer Sergeant Sunil Rathnayake', '2026-12-01 10:54:22', 'INC005');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `inmate`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `inmate`;
CREATE TABLE `inmate` (
  `inmate_number` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `first_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `NIC` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `date_of_birth` date NOT NULL,
  `gender` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nationality` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `photo` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `admission_date` date NOT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cell_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `legal_status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `inmate_status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `next_of_kin_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `next_of_kin_relationship` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `next_of_kin_NIC` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `next_of_kin_address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `next_of_kin_phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `next_of_kin_status` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`inmate_id`),
  UNIQUE KEY `inmate_number` (`inmate_number`),
  UNIQUE KEY `NIC` (`NIC`),
  KEY `fk_inmate_prison` (`prison_id`),
  KEY `fk_inmate_cell` (`cell_id`),
  CONSTRAINT `fk_inmate_cell` FOREIGN KEY (`cell_id`) REFERENCES `cell` (`cell_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_inmate_prison` FOREIGN KEY (`prison_id`) REFERENCES `prison` (`prison_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `inmate`
LOCK TABLES `inmate` WRITE;
INSERT INTO `inmate` (`inmate_number`, `first_name`, `last_name`, `full_name`, `NIC`, `date_of_birth`, `gender`, `nationality`, `address`, `photo`, `admission_date`, `prison_id`, `cell_id`, `legal_status`, `inmate_status`, `next_of_kin_name`, `next_of_kin_relationship`, `next_of_kin_NIC`, `next_of_kin_address`, `next_of_kin_phone`, `next_of_kin_status`, `created_at`, `updated_at`, `inmate_id`) VALUES
('INM-2026-0101', 'Kasun', 'Perera', 'Kasun Sanjeewa Perera', '198823401923', '1988-05-13 18:30:00', 'MALE', 'Sri Lankan', 'Colombo 05', NULL, '2024-03-14 18:30:00', 'PRN001', 'CEL001', 'CONVICTED', 'ACTIVE', 'Sunil Perera', 'Father', '196023401923', 'Moratuwa', '+94 77 123 4567', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM001'),
('INM-2026-0102', 'Chamara', 'Silva', 'Chamara Dilantha Silva', '199214502834', '1992-08-21 18:30:00', 'MALE', 'Sri Lankan', 'Colombo 10', NULL, '2024-06-09 18:30:00', 'PRN001', 'CEL002', 'CONVICTED', 'ACTIVE', 'Nimali Silva', 'Wife', '199452301823', 'Colombo 10', '+94 71 234 5678', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM002'),
('INM-2026-0103', 'Rohan', 'Fernando', 'Rohan Ananda Fernando', '198534901234', '1985-11-29 18:30:00', 'MALE', 'Sri Lankan', 'Negombo', NULL, '2025-01-11 18:30:00', 'PRN001', 'CEL003', 'CONVICTED', 'ACTIVE', 'Pushpa Fernando', 'Mother', '196582304912', 'Ragama', '+94 72 345 6789', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM003'),
('INM-2026-0104', 'Dinesh', 'Kumara', 'Dinesh Samantha Kumara', '199518204921', '1995-02-17 18:30:00', 'MALE', 'Sri Lankan', 'Kaduwela', NULL, '2025-04-04 18:30:00', 'PRN001', 'CEL004', 'CONVICTED', 'ACTIVE', 'Kamala Kumara', 'Mother', '197018204921', 'Kaduwela', '+94 77 456 7890', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM004'),
('INM-2026-0105', 'Niroshan', 'Bandara', 'Niroshan Priyashantha Bandara', '199029103822', '1990-09-03 18:30:00', 'MALE', 'Sri Lankan', 'Gampaha', NULL, '2025-07-19 18:30:00', 'PRN001', 'CEL005', 'CONVICTED', 'ACTIVE', 'Geetha Bandara', 'Sister', '199229103822', 'Gampaha', '+94 76 567 8901', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM005'),
('INM-2026-0106', 'Ruwan', 'Jayasinghe', 'Ruwan Prabath Jayasinghe', '199320104812', '1993-12-13 18:30:00', 'MALE', 'Sri Lankan', 'Kelaniya', NULL, '2025-09-17 18:30:00', 'PRN001', 'CEL006', 'CONVICTED', 'ACTIVE', 'Sarath Jayasinghe', 'Brother', '199020104812', 'Kelaniya', '+94 78 678 9012', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM006'),
('INM-2026-0107', 'Sampath', 'Gunawardena', 'Sampath Kelum Gunawardena', '198719203845', '1987-04-24 18:30:00', 'MALE', 'Sri Lankan', 'Wattala', NULL, '2025-10-01 18:30:00', 'PRN001', 'CEL007', 'CONVICTED', 'ACTIVE', 'Malini Gunawardena', 'Wife', '198960203845', 'Wattala', '+94 70 789 0123', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM007'),
('INM-2026-0108', 'Tharindu', 'Senanayake', 'Tharindu Lahiru Senanayake', '199728401923', '1997-06-10 18:30:00', 'MALE', 'Sri Lankan', 'Dehiwala', NULL, '2026-01-14 18:30:00', 'PRN001', 'CEL008', 'CONVICTED', 'ACTIVE', 'Gamini Senanayake', 'Father', '196828401923', 'Dehiwala', '+94 77 890 1234', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM008'),
('INM-2026-0109', 'Mahesh', 'Wickramasinghe', 'Mahesh Buddhika Wickramasinghe', '199410203912', '1994-10-07 18:30:00', 'MALE', 'Sri Lankan', 'Homagama', NULL, '2026-01-31 18:30:00', 'PRN001', 'CEL009', 'CONVICTED', 'ACTIVE', 'Anoma Wickramasinghe', 'Mother', '197210203912', 'Homagama', '+94 71 901 2345', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM009'),
('INM-2026-0110', 'Nuwan', 'Karunaratne', 'Nuwan Indika Karunaratne', '199128304912', '1991-07-18 18:30:00', 'MALE', 'Sri Lankan', 'Battaramulla', NULL, '2026-02-27 18:30:00', 'PRN001', 'CEL010', 'REMAND', 'ACTIVE', 'Kanthi Karunaratne', 'Sister', '199328304912', 'Battaramulla', '+94 75 012 3456', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM010'),
('INM-2026-0111', 'Malith', 'Cooray', 'Malith Shanaka Cooray', '199620401928', '1996-03-29 18:30:00', 'MALE', 'Sri Lankan', 'Panadura', NULL, '2026-03-09 18:30:00', 'PRN001', 'CEL011', 'REMAND', 'ACTIVE', 'Lalith Cooray', 'Uncle', '196820401928', 'Panadura', '+94 72 123 7890', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM011'),
('INM-2026-0112', 'Roshan', 'Mendis', 'Roshan Chaminda Mendis', '198920103945', '1989-01-13 18:30:00', 'MALE', 'Sri Lankan', 'Ratmalana', NULL, '2026-03-14 18:30:00', 'PRN001', 'CEL012', 'REMAND', 'ACTIVE', 'Preethi Mendis', 'Wife', '199120103945', 'Ratmalana', '+94 77 234 8901', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM012'),
('INM-2026-0113', 'Suresh', 'Rajapaksha', 'Suresh Daminda Rajapaksha', '199318204918', '1993-05-08 18:30:00', 'MALE', 'Sri Lankan', 'Nugegoda', NULL, '2026-03-19 18:30:00', 'PRN001', 'CEL001', 'REMAND', 'ACTIVE', 'Ananda Rajapaksha', 'Father', '196518204918', 'Nugegoda', '+94 71 345 9012', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM013'),
('INM-2026-0114', 'Janaka', 'Pushpakumara', 'Janaka Prasad Pushpakumara', '198619203841', '1986-11-16 18:30:00', 'MALE', 'Sri Lankan', 'Maharagama', NULL, '2026-03-24 18:30:00', 'PRN001', 'CEL002', 'CONVICTED', 'ACTIVE', 'Siriyawathi Pushpakumara', 'Mother', '196219203841', 'Maharagama', '+94 76 456 0123', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM014'),
('INM-2026-0115', 'Asanka', 'De Silva', 'Asanka Pradeep De Silva', '199020304912', '1990-12-04 18:30:00', 'MALE', 'Sri Lankan', 'Mount Lavinia', NULL, '2026-11-19 18:30:00', 'PRN001', 'CEL003', 'REMAND', 'ACTIVE', 'Chandani De Silva', 'Wife', '199220304912', 'Mount Lavinia', '+94 78 567 1234', 'ACTIVE', '2026-11-20 11:14:03', '2026-11-27 07:59:24', 'INM015'),
('INM016', 'Yasiru', 'Wewalwala', 'Yasiru Wewalwala', '876430987289', '1997-05-31 18:30:00', 'MALE', 'Sri Lankan', NULL, '/uploads/inmates/inmate_1796113753261_0178b7623dbbc3b9.png', '2026-11-30 18:30:00', 'PRN001', NULL, 'REMAND', 'ACTIVE', 'Yasiru', NULL, NULL, NULL, '0762983765', 'ACTIVE', '2026-12-01 08:29:13', '2026-12-01 08:29:13', 'INM016'),
('INM017', 'Anura', 'Silva', 'Anura Silva', '777698452789', '1995-12-01 18:30:00', 'MALE', 'Sri Lankan', 'Ginthota', '/uploads/inmates/inmate_1796189352300_7e21b461fae36e15.png', '2026-12-01 18:30:00', 'PRN001', 'CEL007', 'REMAND', 'ACTIVE', 'Sumana Perera', 'Mother', '887398759829', 'Ginthota', '+94778977658', 'ACTIVE', '2026-12-02 05:29:12', '2026-12-02 05:29:12', 'INM017'),
('INM018', 'Vishwa', 'Kodikara', 'Vishwa Kodikara', '987898748987', '2000-09-01 18:30:00', 'MALE', 'Sri Lankan', 'No.22, Galle', '/uploads/inmates/inmate_1796918632014_1323787c4481944c.png', '2026-12-09 18:30:00', 'PRN001', 'CEL006', 'NOT_PREVIOUSLY_CONVICTED', 'ACTIVE', 'Deshani Kodikara', 'Sister', '873567265345', 'No.22, Galle', '+94712896456', 'ACTIVE', '2026-12-10 16:03:52', '2026-12-10 16:03:52', 'INM018');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `legal_document`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `legal_document`;
CREATE TABLE `legal_document` (
  `document_reference` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `case_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `document_type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `original_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_size` int NOT NULL,
  `mime_type` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `verification_status` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'VERIFIED',
  `verified_by` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `uploaded_by` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remarks` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `document_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`document_id`),
  UNIQUE KEY `document_reference` (`document_reference`),
  KEY `fk_ldoc_verified` (`verified_by`),
  KEY `fk_ldoc_uploaded` (`uploaded_by`),
  KEY `idx_ldoc_inmate` (`inmate_id`),
  KEY `idx_ldoc_case` (`case_id`),
  KEY `idx_ldoc_prison` (`prison_id`),
  KEY `idx_ldoc_type` (`document_type`),
  KEY `idx_ldoc_status` (`verification_status`),
  CONSTRAINT `fk_ldoc_case` FOREIGN KEY (`case_id`) REFERENCES `courtcase` (`case_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ldoc_inmate` FOREIGN KEY (`inmate_id`) REFERENCES `inmate` (`inmate_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ldoc_prison` FOREIGN KEY (`prison_id`) REFERENCES `prison` (`prison_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_ldoc_uploaded` FOREIGN KEY (`uploaded_by`) REFERENCES `staff` (`staff_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ldoc_verified` FOREIGN KEY (`verified_by`) REFERENCES `staff` (`staff_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `legal_document`
LOCK TABLES `legal_document` WRITE;
INSERT INTO `legal_document` (`document_reference`, `case_id`, `inmate_id`, `prison_id`, `document_type`, `title`, `file_name`, `original_name`, `file_path`, `file_size`, `mime_type`, `verification_status`, `verified_by`, `uploaded_by`, `remarks`, `created_at`, `updated_at`, `document_id`) VALUES
('DOC-2026-001', 'LGC001', 'INM001', 'PRN001', 'COURT_ORDER', 'Trial Production Warrant - HC/COL/891', 'warrant_hc_col_891.pdf', 'Warrant_Production_891.pdf', 'uploads/legal_documents/sample_warrant.pdf', 245760, 'application/pdf', 'REJECTED', 'STF003', '1', 'Formal production directive for trial proceedings', '2026-11-20 19:00:54', '2026-12-12 18:06:08', 'LDO001'),
('DOC-2026-002', 'LGC002', 'INM002', 'PRN001', 'BAIL_ORDER', 'Conditional Bail Notice - MC/ML/412', 'bail_notice_412.pdf', 'Bail_Directive_Notice.pdf', 'uploads/legal_documents/sample_bail.pdf', 184320, 'application/pdf', 'VERIFIED', 'STF003', '1', 'Surety background verification in progress', '2026-11-20 19:00:54', '2026-12-12 18:01:10', 'LDO002'),
('DOC-2026-003', 'LGC003', 'INM003', 'PRN001', 'APPEAL', 'Petition of Appeal - CA/104/2023', 'petition_ca_104.pdf', 'Petition_Appeal_104.pdf', 'uploads/legal_documents/sample_appeal.pdf', 312450, 'application/pdf', 'VERIFIED', NULL, '1', 'Certified copy received from Appellate Court Registry', '2026-11-20 19:00:54', '2026-11-27 07:59:27', 'LDO003'),
('DOC-2026-004', 'LGC005', 'INM005', 'PRN001', 'WARRANT', 'Fiscal Committal Warrant - MC/COL/092', 'fiscal_warrant_092.pdf', 'Fiscal_Committal_092.pdf', 'uploads/legal_documents/sample_committal.pdf', 198400, 'application/pdf', 'REJECTED', 'STF003', '1', 'Signed by Magistrate on initial committal', '2026-11-20 19:00:54', '2026-12-12 18:08:04', 'LDO004'),
('DOC-2026-2898', 'LGC008', 'INM017', 'PRN001', 'COURT_ORDER', 'rtgh', 'TC_1797098391028_159415125.pdf', 'TC.pdf', 'uploads/legal_documents/TC_1797098391028_159415125.pdf', 69182, 'application/pdf', 'REJECTED', 'STF003', 'STF003', NULL, '2026-12-12 17:59:51', '2026-12-12 18:00:56', 'LDO005');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `medicalrecord`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `medicalrecord`;
CREATE TABLE `medicalrecord` (
  `record_reference` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `assigned_medical_officer_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `blood_group` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `allergies` text COLLATE utf8mb4_unicode_ci,
  `medical_conditions` text COLLATE utf8mb4_unicode_ci,
  `medical_history` text COLLATE utf8mb4_unicode_ci,
  `current_medications` text COLLATE utf8mb4_unicode_ci,
  `diagnosis` text COLLATE utf8mb4_unicode_ci,
  `checkup_details` text COLLATE utf8mb4_unicode_ci,
  `treatment_details` text COLLATE utf8mb4_unicode_ci,
  `medical_notes` text COLLATE utf8mb4_unicode_ci,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `last_checkup_date` date DEFAULT NULL,
  `next_checkup_date` date DEFAULT NULL,
  `record_date` date NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `medical_record_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`medical_record_id`),
  UNIQUE KEY `uq_medrec_ref` (`record_reference`),
  KEY `fk_medicalrecord_inmate` (`inmate_id`),
  CONSTRAINT `fk_medrec_inmate` FOREIGN KEY (`inmate_id`) REFERENCES `inmate` (`inmate_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `medicalrecord`
LOCK TABLES `medicalrecord` WRITE;
INSERT INTO `medicalrecord` (`record_reference`, `inmate_id`, `prison_id`, `assigned_medical_officer_id`, `blood_group`, `allergies`, `medical_conditions`, `medical_history`, `current_medications`, `diagnosis`, `checkup_details`, `treatment_details`, `medical_notes`, `status`, `last_checkup_date`, `next_checkup_date`, `record_date`, `created_at`, `updated_at`, `medical_record_id`) VALUES
('MED-REC-2026-0001', 'INM001', 'PRN001', 'STF004', 'O+', 'Penicillin', 'Type II Diabetes, Hypertension', 'Diagnosed with hypertension in 2021. Managed with oral anti-hypertensives.', 'Metformin 500mg BD, Amlodipine 5mg OD', 'Stable hypertension, well-controlled glycemic profile', 'Bi-monthly routine blood pressure and glucose assessment', 'Continue oral medication, dietary sodium restriction', 'Patient reports mild morning headaches. Blood pressure 135/85 mmHg.', 'ACTIVE', '2026-11-06 18:30:00', '2026-12-06 18:30:00', '2026-09-23 18:30:00', '2026-11-22 18:38:33', '2026-12-12 18:37:05', 'MED001'),
('MED-REC-2026-0002', 'INM002', 'PRN001', 'STF004', 'A+', 'None documented', 'Bronchial Asthma', 'Childhood asthma, occasional exercise-induced exacerbations.', 'Salbutamol Inhaler 100mcg PRN', 'Mild intermittent asthma', 'Chest auscultation clear bilaterally, normal peak expiratory flow rate', 'Inhaler therapy as required, avoid dust exposure in workshop', 'Advised to avoid high-dust vocational assignments.', 'ACTIVE', '2026-11-02 18:30:00', '2026-12-02 18:30:00', '2026-10-08 18:30:00', '2026-11-22 18:38:33', '2026-11-27 07:59:27', 'MED002'),
('MED-REC-2026-0003', 'INM003', 'PRN001', 'STF004', 'B+', 'Sulfa drugs', 'Chronic Gastritis, Lumbar Spondylosis', 'Recurrent dyspepsia, lower back pain exacerbated by physical exertion.', 'Omeprazole 20mg OD, Paracetamol 1g TDS PRN', 'Active gastritis, chronic lower lumbar mechanical strain', 'Abdomen soft, epigastric tenderness present on deep palpation', 'Proton pump inhibitor course, physiotherapy back strengthening exercises', 'Prescribed low-spice institution diet and ergonomic mattress approval.', 'ACTIVE', '2026-11-17 18:30:00', '2026-12-17 18:30:00', '2026-10-23 18:30:00', '2026-11-22 18:38:33', '2026-11-27 07:59:27', 'MED003'),
('MED-REC-2026-0004', 'INM004', 'PRN001', 'STF004', 'AB-', 'Aspirin', 'Depression, Chronic Insomnia', 'Previous mild depressive episode following intake admission.', 'Sertraline 50mg OD, Clonazepam 0.5mg nocte', 'Mild depressive disorder with reactive sleep disturbance', 'Mental state examination: cooperative, oriented x3, flat affect', 'Bi-weekly counseling with rehabilitation psychologist, sleep hygiene', 'Monitoring response to SSRI therapy; good adherence reported.', 'ACTIVE', '2026-11-20 18:30:00', '2026-11-27 18:30:00', '2026-11-07 18:30:00', '2026-11-22 18:38:33', '2026-11-27 07:59:27', 'MED004');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `mfa_recovery_codes`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `mfa_recovery_codes`;
CREATE TABLE `mfa_recovery_codes` (
  `user_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `code_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_used` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `code_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`code_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `fk_recovery_user` FOREIGN KEY (`user_id`) REFERENCES `useraccount` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `mfa_recovery_codes`
LOCK TABLES `mfa_recovery_codes` WRITE;
INSERT INTO `mfa_recovery_codes` (`user_id`, `code_hash`, `is_used`, `created_at`, `code_id`) VALUES
('USR002', 'b6c0a6ada6ec675db07c90f3e9950d07428e620648e145352485285d6270881a', 0, '2026-11-22 14:14:45', 'MRC001'),
('USR002', '207b07e97702ecf249593b34324a33fdcbe7d034252580809a9b5f2dfaadad6c', 0, '2026-11-22 14:14:45', 'MRC002'),
('USR002', 'edbd10662d0e7041dc80e20e73390c01cc3c4b2c8ac9af2e888b06ea9bbbb6a9', 0, '2026-11-22 14:14:45', 'MRC003'),
('USR002', '4104475d36f76c6f3e5d437fd48479f83560eca6d90bb73e31cffacadda3188d', 0, '2026-11-22 14:14:45', 'MRC004'),
('USR002', '3d95d80cd7eaecb588f5626db3d8cee2a8db0f8bbf468639b75d73088871382c', 0, '2026-11-22 14:14:45', 'MRC005'),
('USR002', 'e38c2081d935b3fb18bed784a45d91618436d2c89acab73cc23426b4feef00bf', 0, '2026-11-22 14:14:45', 'MRC006'),
('USR002', '0aa9b6dfb695da6069bfa731efb734a308069bb2b4b789d50722bf8a31d9ac85', 0, '2026-11-22 14:14:45', 'MRC007'),
('USR002', 'a70fddc8c45133b73305085ed22d3d61410394c5d16b3efc14e63345ec43f4c4', 0, '2026-11-22 14:14:45', 'MRC008'),
('USR004', 'e911ba826b8567d83aa5cc049be8c8654afe87f539facf36c394825dea809add', 0, '2026-12-02 20:05:42', 'MRC009'),
('USR004', '616d3704cc7346197d23beaf18a700e37a3e3f23c360d7ec10bf95910ab9746b', 0, '2026-12-02 20:05:42', 'MRC010'),
('USR004', '35dd077e728e180c86e6d7f33620a7f2fb9ce864d8324a7453d3d30bd93d63e2', 0, '2026-12-02 20:05:42', 'MRC011'),
('USR004', 'bbd452a5aa51b08f203da80e9483d7d5bf672a0e8d2bc374f18c6380f5a8d8c6', 0, '2026-12-02 20:05:42', 'MRC012'),
('USR004', '809ff3ebe86b6cbf4f8bd4a77eec25c5d892e333f670ae43ba9752f8989348ff', 0, '2026-12-02 20:05:42', 'MRC013'),
('USR004', 'd46ff489de8785b7252ca1d73c9b536429b04e4bc542b7d2a68012a1caf62e0d', 0, '2026-12-02 20:05:42', 'MRC014'),
('USR004', '9d768c8eba14f538822d700ad15607a460c3c73e093155d12f5b6959694bc495', 0, '2026-12-02 20:05:42', 'MRC015'),
('USR004', 'b637de1a13ab166f879a7a53b3ddb38b085000da9f95dd28d1d450d89a36288e', 0, '2026-12-02 20:05:42', 'MRC016'),
('USR005', '2959460031a9134eab1b073ff126eb2bea84e668d560465dcbec8761e9b9ac35', 0, '2026-12-02 20:13:49', 'MRC017'),
('USR005', '6e975e85312a64f0696791892325c3fa07f42dddd507ab13f9855a96ab62c668', 0, '2026-12-02 20:13:49', 'MRC018'),
('USR005', 'e22af3287ad89ebfb957f475230769498836746dad468f045840ad1d6e89368a', 0, '2026-12-02 20:13:49', 'MRC019'),
('USR005', '454aacffd9b2df0728dcaa5cb40282a2346b32a5a19a280b3eccfaa9ec2c9e8c', 0, '2026-12-02 20:13:49', 'MRC020'),
('USR005', 'a68d0d65725da2a68d7330e7aa800295a4779b84ad74c194e0dcb23c5d0b8a35', 0, '2026-12-02 20:13:49', 'MRC021'),
('USR005', '54e4ad6c017c7fb1cafd1bd8b9da8451cbc6b2c40b48c6817ee2be9e5da5344d', 0, '2026-12-02 20:13:49', 'MRC022'),
('USR005', '06c34736ffe3bb6c17a57ec7a3c5ed34ae6b1a842ab4b42f80bd3a8a4b26b235', 0, '2026-12-02 20:13:49', 'MRC023'),
('USR005', '471741d08da193a9813e1acf639becef4a8af2bb965f60bad5afdccba40f3ddf', 0, '2026-12-02 20:13:49', 'MRC024'),
('USR003', '553f595bd6ee19e9a321a7e681004a928ff40b9c1f7d24ac75f68a82da6bf980', 0, '2026-12-08 18:20:53', 'MRC025'),
('USR003', 'a94e80343e05083aaba2d01113c31acad2888d595be4a7b57a65f73b4cc45bcc', 0, '2026-12-08 18:20:53', 'MRC026'),
('USR003', '82de35dfae754173446f06c5f2e262f34e9bc662a2ef10faf3b96a30d5a76396', 0, '2026-12-08 18:20:53', 'MRC027'),
('USR003', 'e5062d0c7ef2d180f0c68378ce916eceece0ddb0ac73c08fb9c823ff9853ed42', 0, '2026-12-08 18:20:53', 'MRC028'),
('USR003', '2f3963e3ba265265294dd0819e16b635b8742a3253310ccaaec7bcdd36fdd1af', 0, '2026-12-08 18:20:53', 'MRC029'),
('USR003', 'a11f789a9355e104b3b2a924ffa34f9bcceb7bba47d08e0f76b0160073edb946', 0, '2026-12-08 18:20:53', 'MRC030'),
('USR003', '810aa33df1761d7080deef43fa05a343db640d54aa3489a8b2dc1af4b646153d', 0, '2026-12-08 18:20:53', 'MRC031'),
('USR003', '94280043201b3cf831a25b9b38b56e46d641d401bca87c58aaca258a9eadc9f1', 0, '2026-12-08 18:20:53', 'MRC032'),
('USR006', 'f0788850df8cf0e647412e02d7d1f0eebd9c7ff8592ffade9e2d723de69490f4', 0, '2026-12-09 18:02:14', 'MRC033'),
('USR006', '416c5dd21fc0363123e2f1281a38c4858eecb0eecf9dbb40c2daeb8214a3d163', 0, '2026-12-09 18:02:14', 'MRC034'),
('USR006', 'fc1268bdc1fb3873ad744cfc2b1c5492d46cccbc93fda191419409fad5f370fc', 0, '2026-12-09 18:02:14', 'MRC035'),
('USR006', '7c8b3a5ad61c03d1a79099a0772ff6914c4ee854e91a5ee7c00391482a4a784a', 0, '2026-12-09 18:02:14', 'MRC036'),
('USR006', 'f9fa88a30a6bcb7e24ddc021f611ca4cf152c987c7f47461d3a091f062ba1b3c', 0, '2026-12-09 18:02:14', 'MRC037'),
('USR006', '73982ec3438e8cfe907c3f0d6ca684b518a7d4041f602cd40f099c0f42cbff1a', 0, '2026-12-09 18:02:14', 'MRC038'),
('USR006', '82d00d52921941775cd555870dd5d44c1bea4db226ba2275184e012860c2919a', 0, '2026-12-09 18:02:14', 'MRC039'),
('USR006', '98187d3ee16c2c5c04f65b54fe19ec640f1ff3a8ea97ce63039aec53b6a894d5', 0, '2026-12-09 18:02:14', 'MRC040');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `password_reset_tokens`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `password_reset_tokens`;
CREATE TABLE `password_reset_tokens` (
  `user_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `token_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `is_used` tinyint(1) DEFAULT '0',
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `reset_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`reset_id`),
  KEY `user_id` (`user_id`),
  KEY `idx_reset_hash` (`token_hash`),
  CONSTRAINT `fk_reset_user` FOREIGN KEY (`user_id`) REFERENCES `useraccount` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `password_reset_tokens`
LOCK TABLES `password_reset_tokens` WRITE;
INSERT INTO `password_reset_tokens` (`user_id`, `token_hash`, `expires_at`, `is_used`, `used_at`, `created_at`, `reset_id`) VALUES
('USR001', '084985211ae2be99b27abc1dbeee275b546033d7df9a2705eb12611e053eebfc', '2026-11-18 09:09:43', 1, NULL, '2026-11-18 08:54:43', 'PWR001'),
('USR001', '6edf0f30f82b3b2a1c9cfa6b01fbe70eb86818d294a2d0c1138739f89cd1d43c', '2026-11-18 09:12:33', 1, NULL, '2026-11-18 08:57:33', 'PWR002'),
('USR001', 'b4fbaa793fe575e432cfb3992d4a8dfc5c23f50b95d801539fb572065b185f32', '2026-11-18 09:16:51', 1, NULL, '2026-11-18 09:01:51', 'PWR003'),
('USR001', '12df8e07c0efd5c614329c14ebebfba2525cff7a6073ebb1675306c404b08e65', '2026-11-18 12:35:08', 1, NULL, '2026-11-18 12:20:08', 'PWR004'),
('USR001', '4a885783e957256e49427c47b19e3b0511b6fe1195adc48324961cda3123f6c1', '2026-11-19 17:44:11', 1, NULL, '2026-11-19 17:29:11', 'PWR005'),
('USR001', '6e688977428ab2351363e5c5c69b4af7de53d2c411fb170f0f2333343050234c', '2026-11-19 17:44:59', 1, NULL, '2026-11-19 17:29:59', 'PWR006'),
('USR001', 'fa7506771c011e954d82c14dff868d8de459959048cdcfb71d63e041fc27ed4e', '2026-11-19 17:51:37', 1, '2026-11-19 18:42:36', '2026-11-19 17:36:37', 'PWR007'),
('USR001', '11b1e610d41122c81a18f31f1e279fef4608ff182975d211d99bd0f2abea25b7', '2026-11-19 18:57:36', 1, '2026-11-19 18:45:43', '2026-11-19 18:42:36', 'PWR008'),
('USR001', '36423c559c8952d47f29a64b0dcaccae7288cc403ee5d51ba40f433ba77038c0', '2026-11-19 19:00:43', 1, '2026-11-19 19:05:09', '2026-11-19 18:45:43', 'PWR009'),
('USR001', '6a7742f94310f4c35cc1e92d42e2331bd180e9de22edca029458f292aed75cd0', '2026-11-19 19:20:09', 1, '2026-11-19 19:07:22', '2026-11-19 19:05:09', 'PWR010'),
('USR001', 'c846164d1e2d1ae2a5f6d7f0e00478bb517ce905305c646a0222b65110bb985a', '2026-11-19 19:22:22', 1, '2026-11-19 19:10:04', '2026-11-19 19:07:22', 'PWR011'),
('USR001', '0b66098a68d1707f251c54852131c5bfa93ed61e239bcb47680103469a6f939a', '2026-11-19 19:25:04', 1, '2026-11-19 19:11:18', '2026-11-19 19:10:04', 'PWR012'),
('USR001', '8c2dc1f9efafc9e139bcf37072571cf7aeb43ca1ee9ceb3536a3af7e9d1b1396', '2026-11-19 19:26:18', 1, '2026-11-19 19:22:47', '2026-11-19 19:11:18', 'PWR013'),
('USR001', '99f99dd8e44df7a22f7cd282e9aac8e5f5cdc3b337c9e020a5e58d3cfba82faf', '2026-11-19 19:37:47', 1, '2026-11-20 04:32:05', '2026-11-19 19:22:47', 'PWR014'),
('USR001', '66fb04a09e0786726b609b75a3dc1eef6160ec203f7a7daafa35f2622d83501b', '2026-11-20 04:47:05', 1, '2026-11-20 05:12:49', '2026-11-20 04:32:05', 'PWR015'),
('USR001', 'fca1b132bdd9dcbc4129bcf63d13fc0a24dfaed12bb5306e2b3eecd50b943fbe', '2026-11-20 05:27:49', 1, '2026-11-20 08:24:37', '2026-11-20 05:12:49', 'PWR016'),
('USR001', '439c53b7e7bf7d7220bbf70130a8309a00fcc628533f0e556405f99a1ac2b1e2', '2026-11-20 08:39:37', 1, '2026-11-20 08:28:27', '2026-11-20 08:24:37', 'PWR017'),
('USR002', '77d9d1fa1047e575223110befa2ad421278832d107de2038c4f5fe77c97b3ba8', '2026-11-20 16:04:27', 1, '2026-11-20 16:03:06', '2026-11-20 15:49:27', 'PWR018'),
('USR002', 'f0da46b9085bcee2335b38b7b1ccc5083e9f5325d5b2ef5ead679602c93241a4', '2026-11-20 16:18:06', 1, '2026-11-20 16:12:26', '2026-11-20 16:03:06', 'PWR019'),
('USR002', '604f30d36870570e93c274691705c17031fbd13fc0fd20784551d118cc68886f', '2026-11-20 16:27:26', 1, '2026-11-20 16:23:32', '2026-11-20 16:12:26', 'PWR020'),
('USR002', '2090224a22fce8ef532b5eaab281d549c9d310b2572f36b6e3dcc7e07a895d0b', '2026-11-20 16:38:32', 1, '2026-11-20 16:25:56', '2026-11-20 16:23:32', 'PWR021'),
('USR002', 'b51b5ad8392069368b703efcba029da307c88a2b63461d7e0b867d1d71ab7ba6', '2026-11-20 16:40:56', 1, '2026-11-20 16:28:00', '2026-11-20 16:25:56', 'PWR022'),
('USR001', '7775032f68c1ce6b67cc94ffd08ce708c476c388b2277562067dda51fa822586', '2026-11-30 10:56:35', 1, '2026-11-30 10:44:11', '2026-11-30 10:41:35', 'PWR023'),
('USR001', '33603a4cf8babc62b54ec44911a5043e568c270952c6429e15953ba82c590165', '2026-12-03 05:08:30', 1, '2026-12-03 04:54:32', '2026-12-03 04:53:30', 'PWR024'),
('USR001', '8c880ce4c5b4a81ec4531a32c1f98721187b7c2265c041619dca0dc9e3b714e7', '2026-12-03 17:48:03', 1, '2026-12-03 17:35:49', '2026-12-03 17:33:03', 'PWR025');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `prison`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `prison`;
CREATE TABLE `prison` (
  `prison_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `prison_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `prison_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `district` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contact_number` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `capacity` int NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`prison_id`),
  UNIQUE KEY `prison_code` (`prison_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `prison`
LOCK TABLES `prison` WRITE;
INSERT INTO `prison` (`prison_code`, `prison_name`, `prison_type`, `address`, `district`, `contact_number`, `capacity`, `status`, `prison_id`) VALUES
('PRIS-WEL-01', 'Welikada Maximum Security Prison', 'Maximum Security', 'Baseline Road, Colombo 08', 'Colombo', '+94 11 269 5211', 850, 'ACTIVE', 'PRN001'),
('PRIS-COL-02', 'Colombo Central Remand Prison', 'Remand Prison', 'Magazine Road, Colombo 09', 'Colombo', '+94 11 269 1122', 600, 'ACTIVE', 'PRN002'),
('PRIS-BOG-03', 'Bogambara Correctional Facility', 'Closed Prison', 'Kandy Central', 'Kandy', '+94 81 222 3445', 550, 'ACTIVE', 'PRN003'),
('PRIS-MAH-04', 'Mahara Central Prison', 'General Medium Custody', 'Ragama Road', 'Gampaha', '+94 11 295 8234', 500, 'ACTIVE', 'PRN004');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `prison_transfer`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `prison_transfer`;
CREATE TABLE `prison_transfer` (
  `transfer_reference` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `from_prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `to_prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `request_date` date NOT NULL,
  `scheduled_date` date DEFAULT NULL,
  `transfer_reason` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `requested_by` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `transfer_status` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `priority` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MEDIUM',
  `remarks` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `transfer_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`transfer_id`),
  UNIQUE KEY `transfer_reference` (`transfer_reference`),
  KEY `fk_trf_inmate` (`inmate_id`),
  KEY `fk_trf_to` (`to_prison_id`),
  KEY `fk_trf_staff` (`requested_by`),
  KEY `idx_trf_status` (`transfer_status`),
  KEY `idx_trf_date` (`request_date`),
  KEY `idx_trf_from` (`from_prison_id`),
  CONSTRAINT `fk_trf_from` FOREIGN KEY (`from_prison_id`) REFERENCES `prison` (`prison_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_trf_inmate` FOREIGN KEY (`inmate_id`) REFERENCES `inmate` (`inmate_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_trf_staff` FOREIGN KEY (`requested_by`) REFERENCES `staff` (`staff_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trf_to` FOREIGN KEY (`to_prison_id`) REFERENCES `prison` (`prison_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `prison_transfer`
LOCK TABLES `prison_transfer` WRITE;
INSERT INTO `prison_transfer` (`transfer_reference`, `inmate_id`, `from_prison_id`, `to_prison_id`, `request_date`, `scheduled_date`, `transfer_reason`, `requested_by`, `transfer_status`, `priority`, `remarks`, `created_at`, `updated_at`, `transfer_id`) VALUES
('TRF-2026-0041', 'INM003', 'PRN001', 'PRN003', '2026-11-19 18:30:00', '2026-11-19 18:30:00', 'Court Appearance Production at Kandy High Court', 'STF001', 'PENDING', 'HIGH', 'Requires armed perimeter escort and prisoner escort van', '2026-11-20 11:14:03', '2026-11-27 07:59:26', 'TRF001'),
('TRF-2026-0042', 'INM007', 'PRN001', 'PRN002', '2026-11-17 18:30:00', '2026-12-10 18:30:00', 'Medical Evaluation at National Hospital Colombo', 'STF001', 'IN_TRANSIT', 'URGENT', 'Cardiology specialist clinic consultation scheduled', '2026-11-20 11:14:03', '2026-12-11 09:41:49', 'TRF002'),
('TRF-2026-0039', 'INM009', 'PRN001', 'PRN004', '2026-11-12 18:30:00', '2026-11-12 18:30:00', 'Overcrowding capacity rebalancing directive', 'STF001', 'COMPLETED', 'MEDIUM', 'Successfully relocated to Mahara central custody', '2026-11-20 11:14:03', '2026-11-27 07:59:26', 'TRF003'),
('TRF-2026-0004', 'INM015', 'PRN001', 'PRN002', '2026-12-10 18:30:00', '2026-12-19 18:30:00', 'Court-Related Requirements', 'STF002', 'PENDING', 'MEDIUM', NULL, '2026-12-11 09:42:37', '2026-12-11 09:42:37', 'TRF004');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `programenrollment`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `programenrollment`;
CREATE TABLE `programenrollment` (
  `enrollment_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `program_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `enrolled_by` int DEFAULT NULL,
  `enrollment_date` date NOT NULL,
  `attendance` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `completion_date` date DEFAULT NULL,
  `completion_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `overall_progress` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `performance` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `skills_acquired` text COLLATE utf8mb4_unicode_ci,
  `rehabilitation_progress` text COLLATE utf8mb4_unicode_ci,
  `officer_remarks` text COLLATE utf8mb4_unicode_ci,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `enrollment_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`enrollment_id`),
  UNIQUE KEY `idx_enrollment_code_uniq` (`enrollment_code`),
  KEY `fk_programenrollment_inmate` (`inmate_id`),
  KEY `fk_rehab_program` (`program_id`),
  CONSTRAINT `fk_rehab_inmate` FOREIGN KEY (`inmate_id`) REFERENCES `inmate` (`inmate_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rehab_program` FOREIGN KEY (`program_id`) REFERENCES `rehabilitationprogram` (`program_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `programenrollment`
LOCK TABLES `programenrollment` WRITE;
INSERT INTO `programenrollment` (`enrollment_code`, `program_id`, `inmate_id`, `prison_id`, `enrolled_by`, `enrollment_date`, `attendance`, `completion_date`, `completion_status`, `overall_progress`, `performance`, `skills_acquired`, `rehabilitation_progress`, `officer_remarks`, `updated_at`, `enrollment_id`) VALUES
('RE001', 'RBG001', 'INM001', 'PRN001', NULL, '2026-01-19 18:30:00', '95%', NULL, 'IN_PROGRESS', 'Good', 'Satisfactory', 'Measuring, timber cutting, planar operations', 'Shows active interest in woodcraft design.', 'Conduct in workshop is exemplary.', '2026-11-27 07:59:28', 'REN001'),
('RE002', 'RBG002', 'INM002', 'PRN001', NULL, '2026-02-04 18:30:00', '92%', NULL, 'IN_PROGRESS', 'Very Good', 'Above Average', 'Single needle machine, seam locking, pattern cut', 'Punctual and cooperative with instructors.', 'Eligible for vocational certificate testing.', '2026-11-27 07:59:28', 'REN002'),
('RE003', 'RBG003', 'INM004', 'PRN001', NULL, '2026-01-11 18:30:00', '98%', NULL, 'IN_PROGRESS', 'Excellent', 'High', 'Mindfulness exercises, anger mitigation techniques', 'Significant reduction in behavioral agitation reported.', 'Positive attitude during group sessions.', '2026-11-27 07:59:28', 'REN003'),
('RE004', 'RBG004', 'INM005', 'PRN001', NULL, '2026-03-04 18:30:00', '88%', NULL, 'IN_PROGRESS', 'Average', 'Satisfactory', 'Keyboard typing, MS Word fundamentals', 'Improving rapidly in literacy tests.', 'Assigned to tutor peer learners.', '2026-11-27 07:59:28', 'REN004');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `rehabilitationprogram`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `rehabilitationprogram`;
CREATE TABLE `rehabilitationprogram` (
  `program_code` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `assigned_officer_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `program_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `program_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `objectives` text COLLATE utf8mb4_unicode_ci,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `duration` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `capacity` int DEFAULT NULL,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `program_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`program_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `rehabilitationprogram`
LOCK TABLES `rehabilitationprogram` WRITE;
INSERT INTO `rehabilitationprogram` (`program_code`, `prison_id`, `assigned_officer_id`, `program_name`, `program_type`, `description`, `objectives`, `start_date`, `end_date`, `duration`, `location`, `capacity`, `status`, `created_at`, `updated_at`, `program_id`) VALUES
('PRG-2026-001', 'PRN001', 'STF005', 'Carpentry & Joinery Vocational Training', 'VOCATIONAL', 'Certified timber craft and furniture construction under NVQ Level 2 certification.', 'Impart marketable joinery and timber manufacturing skills for post-release employment.', '2026-01-14 18:30:00', '2026-07-14 18:30:00', '6 Months', 'Block C Vocational Workshop', 20, 'ACTIVE', '2026-11-22 19:31:33', '2026-11-27 07:59:28', 'RBG001'),
('PRG-2026-002', 'PRN001', 'STF005', 'Industrial Tailoring & Apparel Production', 'VOCATIONAL', 'Apparel design, industrial machine stitching, and garment assembly line training.', 'Provide certified machine tailoring skills suitable for industrial garment factories.', '2026-01-31 18:30:00', '2026-07-31 18:30:00', '6 Months', 'Main Industrial Building - Unit 2', 25, 'ACTIVE', '2026-11-22 19:31:33', '2026-11-27 07:59:28', 'RBG002'),
('PRG-2026-003', 'PRN001', 'STF005', 'Mindfulness Meditation & Cognitive Behavioral Support', 'PSYCHOSOCIAL', 'Daily morning guided mindfulness, anger management workshops, and behavioral therapy sessions.', 'Promote emotional regulation, reduce prison stress, and support mental rehabilitation.', '2026-01-09 18:30:00', '2026-12-30 18:30:00', 'Ongoing', 'Welfare Center Meditation Hall', 30, 'ACTIVE', '2026-11-22 19:31:33', '2026-11-27 07:59:28', 'RBG003'),
('PRG-2026-004', 'PRN001', 'STF005', 'Basic English Literacy & IT Skills Foundation', 'EDUCATIONAL', 'English reading/writing, basic arithmetic, and introductory computer literacy skills.', 'Equip inmates with fundamental digital literacy and communication skills.', '2026-02-28 18:30:00', '2026-08-31 18:30:00', '6 Months', 'Education Center Computer Lab', 15, 'ACTIVE', '2026-11-22 19:31:33', '2026-11-27 07:59:28', 'RBG004');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `releases`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `releases`;
CREATE TABLE `releases` (
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `release_date` date NOT NULL,
  `release_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `release_authority` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `court_order_reference` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sentence_completion_date` date DEFAULT NULL,
  `release_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `destination` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remarks` text COLLATE utf8mb4_unicode_ci,
  `release_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`release_id`),
  KEY `fk_releases_inmate` (`inmate_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `releases`
LOCK TABLES `releases` WRITE;
INSERT INTO `releases` (`inmate_id`, `prison_id`, `release_date`, `release_type`, `release_authority`, `court_order_reference`, `sentence_completion_date`, `release_status`, `destination`, `remarks`, `release_id`) VALUES
('INM004', 'PRN001', '2026-11-19 18:30:00', 'Bail', 'Colombo Magistrate Court', 'BAIL-MC-2026-401', '2026-11-19 18:30:00', 'COMPLETED', 'Dehiwala, Western Province', 'Judicial bail conditions verified and release order executed', 'REL001'),
('INM005', 'PRN001', '2026-03-09 18:30:00', 'Parole', 'National Parole Board', 'NPB-PAROLE-2026-12', '2026-03-09 18:30:00', 'COMPLETED', 'Moratuwa, Western Province', 'Supervised parole granted following sentence milestone', 'REL002');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `reports`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `reports`;
CREATE TABLE `reports` (
  `report_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `report_type` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `report_title` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `generated_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `date_from` date DEFAULT NULL,
  `date_to` date DEFAULT NULL,
  `file_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_url` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_type` enum('PDF','XLSX','CSV') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('GENERATING','COMPLETED','FAILED','EXPIRED') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'GENERATING',
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `snapshot_data` longtext COLLATE utf8mb4_unicode_ci,
  `staff_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_account_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `generated_by_role` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `report_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`report_id`),
  UNIQUE KEY `idx_report_code_uniq` (`report_code`),
  KEY `idx_reports_type` (`report_type`),
  KEY `idx_reports_generated_date` (`generated_date`),
  KEY `idx_reports_staff` (`staff_id`),
  KEY `idx_reports_prison` (`prison_id`),
  KEY `idx_reports_account` (`user_account_id`),
  KEY `idx_reports_status` (`status`),
  CONSTRAINT `fk_reports_prison` FOREIGN KEY (`prison_id`) REFERENCES `prison` (`prison_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_reports_staff` FOREIGN KEY (`staff_id`) REFERENCES `staff` (`staff_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_reports_user_account` FOREIGN KEY (`user_account_id`) REFERENCES `useraccount` (`user_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `reports`
LOCK TABLES `reports` WRITE;
INSERT INTO `reports` (`report_code`, `report_type`, `report_title`, `generated_date`, `date_from`, `date_to`, `file_name`, `file_url`, `file_type`, `status`, `description`, `snapshot_data`, `staff_id`, `prison_id`, `user_account_id`, `generated_by_role`, `created_at`, `report_id`) VALUES
('REP002', 'STAFF_ROSTER', 'Staff Roster', '2026-11-25 17:40:51', NULL, NULL, 'staff_roster_80cc5d174d41d9ec0152465bc2286869.pdf', 'storage/reports/staff_roster_80cc5d174d41d9ec0152465bc2286869.pdf', 'PDF', 'COMPLETED', 'Staff Roster Report — 5 records', NULL, 'STF001', NULL, 'USR001', 'SYSTEM_ADMIN', '2026-11-25 17:40:51', 'RPT001'),
('REP003', 'PRISON_OVERVIEW', 'Prison Overview', '2026-11-25 17:40:51', NULL, NULL, 'prison_overview_088a5f47841c5bfb9b494539c4b21a7a.xlsx', 'storage/reports/prison_overview_088a5f47841c5bfb9b494539c4b21a7a.xlsx', 'XLSX', 'COMPLETED', 'Prison Overview Report — 4 records', NULL, 'STF001', NULL, 'USR001', 'SYSTEM_ADMIN', '2026-11-25 17:40:51', 'RPT002'),
('RPT003', 'USER_ACCOUNTS', 'User Accounts Summary', '2026-12-09 18:08:49', '2024-02-02 18:30:00', '2026-08-11 18:30:00', 'user_accounts_ee900565633d175505a2b9937addc83a.pdf', 'storage/reports/user_accounts_ee900565633d175505a2b9937addc83a.pdf', 'PDF', 'FAILED', 'Generation failed: reportCode is not defined', NULL, 'STF001', NULL, 'USR001', 'SYSTEM_ADMIN', '2026-12-09 18:08:49', 'RPT003'),
('RPT004', 'USER_ACCOUNTS', 'User Accounts Summary', '2026-12-09 18:32:44', '2024-10-09 18:30:00', '2026-12-19 18:30:00', 'user_accounts_1002c3122a411d509df9ba8a7aa1285d.pdf', 'storage/reports/user_accounts_1002c3122a411d509df9ba8a7aa1285d.pdf', 'PDF', 'COMPLETED', 'User Accounts Summary Report — 6 records', '{"title":"User Accounts Summary Report","reportType":"USER_ACCOUNTS","columns":["Username","Full Name","Role","Status","2FA","Last Login","Created","Prison"],"keys":["username","full_name","role","account_status","two_factor_enabled","last_login","created_at","prison_name"],"rows":[{"user_id":"USR006","username":"yohan","role":"PRISON_OFFICER","account_status":"ACTIVE","two_factor_enabled":1,"last_login":"2026-12-09T18:03:16.000Z","created_at":"2026-12-09T17:50:03.000Z","full_name":"Yohan Siriwardena","staff_number":"PO-8002","prison_name":"Welikada Maximum Security Prison"},{"user_id":"USR005","username":"rehabilitation_officer","role":"REHABILITATION_OFFICER","account_status":"ACTIVE","two_factor_enabled":1,"last_login":"2026-12-03T04:48:50.000Z","created_at":"2026-12-02T20:08:55.000Z","full_name":"Ruwanthi Senanayake","staff_number":"REH-OFF-001","prison_name":"Welikada Maximum Security Prison"},{"user_id":"USR004","username":"doctor_ruwan","role":"MEDICAL_OFFICER","account_status":"ACTIVE","two_factor_enabled":1,"last_login":"2026-12-03T05:15:38.000Z","created_at":"2026-12-02T10:47:15.000Z","full_name":"Dr. Ruwan Wickramasinghe","staff_number":"MED-DOC-001","prison_name":"Welikada Maximum Security Prison"},{"user_id":"USR003","username":"advocate_nimali","role":"LEGAL_OFFICER","account_status":"ACTIVE","two_factor_enabled":1,"last_login":"2026-12-08T18:23:15.000Z","created_at":"2026-11-20T19:29:17.000Z","full_name":"Advocate Nimali Jayawardena","staff_number":"LEG-NIM-001","prison_name":"Welikada Maximum Security Prison"},{"user_id":"USR002","username":"officer_kasun","role":"PRISON_OFFICER","account_status":"ACTIVE","two_factor_enabled":1,"last_login":"2026-12-03T05:13:11.000Z","created_at":"2026-11-20T11:15:25.000Z","full_name":"Kasun Wickramasinghe","staff_number":"PO-8001","prison_name":"Welikada Maximum Security Prison"},{"user_id":"USR001","username":"dilki","role":"SYSTEM_ADMIN","account_status":"ACTIVE","two_factor_enabled":0,"last_login":"2026-12-09T18:04:47.000Z","created_at":"2026-11-18T07:13:05.000Z","full_name":"Dilki De Silva","staff_number":"ADM-0001","prison_name":"Welikada Maximum Security Prison"}],"summary":{"totalAccounts":6,"active":6,"locked":0},"prisonId":"PRN001","prisonName":"Welikada Maximum Security Prison","generatedBy":"Dilki De Silva","generatedByRole":"SYSTEM_ADMIN","dateFrom":"2024-10-10","dateTo":"2026-12-20","generatedAt":"2026-12-09T18:32:44.213Z"}', 'STF001', 'PRN001', 'USR001', 'SYSTEM_ADMIN', '2026-12-09 18:32:44', 'RPT004');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `sessions`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `sessions`;
CREATE TABLE `sessions` (
  `session_id` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires` int unsigned NOT NULL,
  `data` mediumtext CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`session_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `sessions`
LOCK TABLES `sessions` WRITE;
INSERT INTO `sessions` (`session_id`, `expires`, `data`) VALUES
('-UoRfk5D89g9BC_U1HSTGlz0ecsIvzBJ', 1797111718, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-12T21:41:58.060Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"865e468d66b1cb16accae8505889998f6678ce5620c18e34c733453cfa1f81ed"}'),
('0soJcFizCzl3LGrDVY-r3pzxeNMPKbKt', 1797112389, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-12T21:53:09.470Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"52fd32a39456bff8a7151e2caa289a699602d46db4434a77b8e5d8e2f3f3f242"}'),
('1bmouo59BANCAEgnT2w8kOByl2DEwgcI', 1797164608, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:27.284Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"b449cebfaadff762448dc86ecba4e8280ed15d67a5ebbc2515192215a544a992","authenticatedUser":{"userId":"USR007","staffId":"STF008","username":"trf_p1_807043","role":"PRISON_OFFICER","fullName":"Test trf_p1_807043","staffNumber":"TRFP1-807043","prisonId":"PRN001","loginAt":"2026-12-13T04:23:27.279Z"}}'),
('7w84InMMcWE3qYv9VLfob_40_Swp0X9F', 1797164581, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:00.786Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"05c9c165c6b7fc2e2e61c60833904afd0932f69504dc937262e59e2c504c9849","authenticatedUser":{"userId":"USR007","staffId":"STF008","username":"officer_test_po","role":"PRISON_OFFICER","fullName":"Sergeant Sunil Rathnayake","staffNumber":"PO-TEST-99","prisonId":"PRN001","loginAt":"2026-12-13T04:23:00.782Z"}}'),
('byZdxHOQ6naHLf494SPSLMjlCYckru3d', 1797164581, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:01.103Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"74a138f61771a3b9d92d25f4f3191683a87c3b0a98f1ea3f23f592f0aaa9c76c","authenticatedUser":{"userId":"USR008","staffId":"STF009","username":"legal_test_po","role":"LEGAL_OFFICER","fullName":"Legal RBAC Tester","staffNumber":"LEG-PO-99","prisonId":"PRN001","loginAt":"2026-12-13T04:23:01.099Z"}}'),
('CjD6Fq0Ry85AP7kfKGnESkMGr0aFn_9y', 1797164608, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:27.484Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"9bfdc12c9fefe788a186b456aff40e4279af294b8ac3fadae7f2694977290563","authenticatedUser":{"userId":"USR009","staffId":"STF010","username":"trf_p3_807043","role":"PRISON_OFFICER","fullName":"Test trf_p3_807043","staffNumber":"TRFP3-807043","prisonId":"PRN003","loginAt":"2026-12-13T04:23:27.481Z"}}'),
('d_6ZW2_Ofew48KYGSnfjdBxT2-DqXcen', 1797164610, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:29.848Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"9789ee5593b52315ef6dde7003b669320ffd846d69edf01a94d211841ff11d14"}'),
('D8t--Z_hFPtzrphg4jEZFya4r57k4fBa', 1797106723, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-12T20:18:43.122Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"dfa6a5b75443ca0f1cc762f0f346d6ceac23e913c8d4a0aad342ecac70191003"}'),
('F1Nl753KefNsleG7k45_UPhSM_nV1h0S', 1797164608, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:27.387Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"fdd3cbb3d61f6cf9f81ba66837b1ea067f7bd88ab7d6e5ea33bbf2967cbc6ca4","authenticatedUser":{"userId":"USR008","staffId":"STF009","username":"trf_p2_807043","role":"PRISON_OFFICER","fullName":"Test trf_p2_807043","staffNumber":"TRFP2-807043","prisonId":"PRN002","loginAt":"2026-12-13T04:23:27.383Z"}}'),
('F6CVQGz2HCCPNXntKX_iKgJ5wm9GZ9T3', 1797164581, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:00.956Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"88d4be5e19d56e1e203dac8cf136fd1471001665fb04cb5a99db818cb795318b"}'),
('GNjD50kNMRN-nz9wKv6JQA7ii2-OhsY0', 1797164608, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:27.811Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"26d904882810856037f3db559605dbf8620d54ffdd44577ee7747dcab553e1f0"}'),
('kHZBcyd_UMbZsg5Obl-Uvus_4eiiYY4W', 1797164548, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:22:27.726Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"784513fb8e6f260b08ebb5767011c9ca4f5442b185284d90207734fd38a2c614"}'),
('NFka7nxe7RNtP8hIspuSjnbt93G5xWpW', 1797164610, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:29.524Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"7ab22f6aa237c3961489dd56460c3f64252439f44a987ed34dc4d03e0e76246c","authenticatedUser":{"userId":"USR007","staffId":"STF008","username":"vstoff_809264","role":"PRISON_OFFICER","fullName":"Visitor Test Officer","staffNumber":"VST-STF-809264","prisonId":"PRN001","loginAt":"2026-12-13T04:23:29.519Z"}}'),
('nGU2w6yi1lgZgLII8aZTC3sSPiRyW6uO', 1797164548, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:22:28.052Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"4876f9958d37b880de444af4823e2d35fb58606a89747f61492e05ead04e17b6"}'),
('O-OZ0im9l-_EEDkzdxnD1q2DOawzHCqN', 1797164608, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:27.578Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"dc0a957513e2da597c58612dc55e436b113b85ba966b8b32778a0753dd686894","authenticatedUser":{"userId":"USR010","staffId":"STF011","username":"trf_leg_807043","role":"LEGAL_OFFICER","fullName":"Test trf_leg_807043","staffNumber":"TRFLEG-807043","prisonId":"PRN001","loginAt":"2026-12-13T04:23:27.574Z"}}'),
('osUMXXzyUA14ZzFdgMdSxIMPt04p0nML', 1797164581, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:00.638Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"eaf494d196ff03a09bafc307944c436173fe2056510ebc30c90f7b73a762ea67"}'),
('pDh1lYYZIOS4nh3qU2RqVdungyQqtb9C', 1797127988, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T02:13:08.220Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"ad3d8a39969423e535feb5c35f8343284acb3eb6f3a74bb6b07ca6d8fe8a37ea"}'),
('rwTuzlkelq4434gEVD28yJ3fSgCXSJy4', 1797164608, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:27.849Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"2bc998424a8e9d8940149da1772427a7c219b1d39353cf85aeaefcdb716a58a2"}'),
('s9L5R50cLbxJx6FoUgQfY-6FsI_i4XOr', 1797129564, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T02:39:24.284Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"3c18e0fe3d4d3c3299b810ae1f8435ac47408bb1e70822442402b6a83a5be0d4"}'),
('SV7LZRBPu20B6YFf2OCFnvIpIdGSvjl_', 1797130012, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T02:44:08.000Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"66b7d271085cdf380ce7f825191a451caaf6bab4e03081b30758afffa0802957","authenticatedUser":{"userId":"USR005","staffId":"STF005","username":"rehabilitation_officer","role":"REHABILITATION_OFFICER","fullName":"Ruwanthi Senanayake","staffNumber":"REH-OFF-001","prisonId":"PRN001","loginAt":"2026-12-12T18:44:07.988Z"}}'),
('vvhxCS5vTraGqDqM3_WobTgs72w_zLyN', 1797164548, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:22:27.891Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"d579df2b9a4e98f272180ee176dcb4e13a485eb1b59f822ae098c30aa81e1fbc","authenticatedUser":{"userId":"USR008","staffId":"STF009","username":"officer_legal_test","role":"LEGAL_OFFICER","fullName":"Advocate Nimali Jayawardena E2E","staffNumber":"LEG-TEST-88","prisonId":"PRN001","loginAt":"2026-12-13T04:22:27.886Z"}}'),
('W_DM9h92tVCouqafablwHlEPCzLR_um6', 1797126652, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T01:50:51.905Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"e76fd07fa4a0cc915e694318f2f5a9f636e9505ca4c8eac5dded9141eaa3d5cb"}'),
('ZDhMmzMBESSP3d7JBhr6MOh-C0iOVZvv', 1797164610, '{"cookie":{"originalMaxAge":28800000,"expires":"2026-12-13T12:23:29.611Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"79e433b29878325807073c79a054a44e7feb4b964a8b5935792cd002f71b7edd","authenticatedUser":{"userId":"USR008","staffId":"STF009","username":"vstleg_809264","role":"LEGAL_OFFICER","fullName":"Visitor Test Legal","staffNumber":"VST-LEG-809264","prisonId":"PRN001","loginAt":"2026-12-13T04:23:29.607Z"}}');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `staff`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `staff`;
CREATE TABLE `staff` (
  `staff_number` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `NIC` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_of_birth` date NOT NULL,
  `gender` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `designation` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `department` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `date_joined` date NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `staff_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`staff_id`),
  UNIQUE KEY `staff_number` (`staff_number`),
  UNIQUE KEY `NIC` (`NIC`),
  KEY `fk_staff_prison` (`prison_id`),
  CONSTRAINT `fk_staff_prison` FOREIGN KEY (`prison_id`) REFERENCES `prison` (`prison_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `staff`
LOCK TABLES `staff` WRITE;
INSERT INTO `staff` (`staff_number`, `full_name`, `NIC`, `date_of_birth`, `gender`, `designation`, `department`, `prison_id`, `phone`, `email`, `date_joined`, `status`, `created_at`, `updated_at`, `staff_id`) VALUES
('ADM-0001', 'Dilki De Silva', '200027689650', '2000-10-19 18:30:00', 'FEMALE', 'System Administrator', 'Administration', 'PRN001', '0771824628', 'dilkidesilva211@gmail.com', '2023-12-31 18:30:00', 'ACTIVE', '2026-11-18 08:28:48', '2026-12-09 17:28:56', 'STF001'),
('PO-8001', 'Kasun Wickramasinghe', '199018402912', '1990-04-17 18:30:00', 'MALE', 'Senior Prison Officer', 'Custodial Operations', 'PRN001', '+94 77 912 3457', 'dilkidesilva211@gmail.com', '2023-01-14 18:30:00', 'ACTIVE', '2026-11-20 11:14:53', '2026-12-10 10:03:18', 'STF002'),
('LEG-NIM-001', 'Advocate Nimali Jayawardena', '198965432109', '1989-08-10 18:30:00', 'FEMALE', 'Legal Officer', 'Legal Affairs', 'PRN001', '0778899002', 'dilkidesilva211@gmail.com', '2024-02-29 18:30:00', 'ACTIVE', '2026-11-20 19:29:17', '2026-12-12 17:55:12', 'STF003'),
('MED-DOC-001', 'Dr. Ruwan Wickramasinghe', '198412345678', '1984-06-13 18:30:00', 'MALE', 'Chief Medical Officer', 'Medical', 'PRN001', '+94771234889', 'dilkidesilva211@gmail.com', '2022-01-09 18:30:00', 'ACTIVE', '2026-11-22 18:37:27', '2026-12-12 18:39:06', 'STF004'),
('REH-OFF-001', 'Ruwanthi Senanayake', '198956781234', '1989-08-20 18:30:00', 'FEMALE', 'Senior Rehabilitation Officer', 'Rehabilitation', 'PRN001', '+94773344557', 'dilkidesilva211@gmail.com', '2023-02-28 18:30:00', 'ACTIVE', '2026-11-22 19:31:34', '2026-12-12 18:44:51', 'STF005'),
('STF-7223', 'Swetha Bandara', '200027689659', '1990-02-08 18:30:00', 'FEMALE', 'Transport Officer', 'Transport', 'PRN001', '0712457873', 'dilkidesilva211@gmail.com', '2026-12-08 18:30:00', 'ACTIVE', '2026-12-09 17:38:26', '2026-12-09 17:38:26', 'STF006'),
('PO-8002', 'Yohan Siriwardena', '460992038433', '1980-04-07 18:30:00', 'MALE', 'Prison Officer', 'Operations', 'PRN001', '0772444625', 'dilkidesilva211@gmail.com', '2026-12-08 18:30:00', 'ACTIVE', '2026-12-09 17:49:21', '2026-12-09 17:49:21', 'STF007');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `useraccount`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `useraccount`;
CREATE TABLE `useraccount` (
  `user_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `staff_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `two_factor_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `two_factor_secret_encrypted` text COLLATE utf8mb4_unicode_ci,
  `last_totp_timestep` int DEFAULT NULL,
  `failed_login_attempts` int NOT NULL DEFAULT '0',
  `locked_until` datetime DEFAULT NULL,
  `account_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_login` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `user_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `staff_id` (`staff_id`),
  UNIQUE KEY `uk_useraccount_staff` (`staff_id`),
  UNIQUE KEY `idx_user_code_uniq` (`user_code`),
  KEY `idx_username` (`username`),
  KEY `idx_account_status` (`account_status`),
  CONSTRAINT `fk_useraccount_staff` FOREIGN KEY (`staff_id`) REFERENCES `staff` (`staff_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `useraccount`
LOCK TABLES `useraccount` WRITE;
INSERT INTO `useraccount` (`user_code`, `staff_id`, `username`, `password_hash`, `role`, `two_factor_enabled`, `two_factor_secret_encrypted`, `last_totp_timestep`, `failed_login_attempts`, `locked_until`, `account_status`, `last_login`, `created_at`, `updated_at`, `user_id`) VALUES
('UA004', 'STF001', 'dilki', '$argon2id$v=19$m=65536,p=4,t=3$Ebk8KjNDsbgE0G9Ldok03w$+7m54lqhlnmBxzlhnX5PvEC8ihZXAV/TDiHGTee6jsY', 'SYSTEM_ADMIN', 0, NULL, NULL, 0, NULL, 'ACTIVE', '2026-12-12 14:00:08', '2026-11-18 07:13:05', '2026-12-12 14:00:08', 'USR001'),
('UA010', 'STF002', 'officer_kasun', '$argon2id$v=19$m=65536,p=4,t=3$YCcvMu8ozr8tEU4rga/8BA$Sjbm5I5hNEjEherrYlbN+Wc2mppzofTWsyDBDcMiuyo', 'PRISON_OFFICER', 1, '106376f892545af8e994ae42:bc5ac2ae901b9c4fcb59e009998ebf62:7ac81271509a72c8d02a74c213f9f36b132416a51ae837ba60f8da60bba560dd', 59902773, 0, NULL, 'ACTIVE', '2026-12-12 13:46:50', '2026-11-20 11:15:25', '2026-12-12 13:46:50', 'USR002'),
('UA020', 'STF003', 'advocate_nimali', '$argon2id$v=19$m=65536,p=4,t=3$YUC4fcOAKcmOHOip1egJkQ$aXbEK/G327Pb10SbK11Mu3fjST8ZzDb435C6ErTedVU', 'LEGAL_OFFICER', 1, '6c0643011a690b5d627059c5:801d67e38fe7793728121896166da1f9:a85f1795433ff1ee6820a6f13824d94f98e89c54e7af4234c4fefc519ce4a306', 59903269, 0, NULL, 'ACTIVE', '2026-12-12 17:54:38', '2026-11-20 19:29:17', '2026-12-12 17:54:38', 'USR003'),
('USR004', 'STF004', 'doctor_ruwan', '$argon2id$v=19$m=65536,p=4,t=3$dbfLy7OyvzNUJN+djCb05w$0IUtwIvf0KSrIOol0CrwKVbNQcEwOHNnIqFp6l/fk0U', 'MEDICAL_OFFICER', 1, '3b045ba6c4fcf40037f67875:a69006ef4d84e02993448dce8950401d:430801ed78fe93cb16f6847dd2796d8badf5f17a204324280191f8380a0190f0', 59903344, 0, NULL, 'ACTIVE', '2026-12-12 18:32:09', '2026-12-02 10:47:15', '2026-12-12 18:32:09', 'USR004'),
('USR005', 'STF005', 'rehabilitation_officer', '$argon2id$v=19$m=65536,p=4,t=3$udQCzt6/CuBR+hXcq1Mb3g$hEMtZ+zKn+xvvt00lxQtULDfARHPE2v4RNWQGbphsPY', 'REHABILITATION_OFFICER', 1, 'a5ccccfefe4b12af01065222:451ad2b7376ba9924925e8b99e72c89c:dc84eeef76ebf276531fd5ff34a80cdfb64ea8c7d2a960ba41b36bdb025c4776', 59903368, 0, NULL, 'ACTIVE', '2026-12-12 18:44:07', '2026-12-02 20:08:55', '2026-12-12 18:44:07', 'USR005'),
('USR006', 'STF007', 'yohan', '$argon2id$v=19$m=65536,p=4,t=3$y90KbJGUym0nXaN2Wdz6dw$2RYGuUX5c6+A8XpoSlvKsMl+1M6pwyP1hBTXlsUVz2E', 'PRISON_OFFICER', 1, '2f5ba8aefdfb0e53c1ca5474:71d1f62256087a88c653ee623ee53f43:3ef30bddd3890da5f06015da217f89eab1a039b53e8bbc84c2935923558f5b55', 59894646, 0, NULL, 'ACTIVE', '2026-12-09 18:03:16', '2026-12-09 17:50:03', '2026-12-09 18:03:16', 'USR006');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `visit`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `visit`;
CREATE TABLE `visit` (
  `visitor_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `inmate_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prison_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `visit_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `visit_date` date NOT NULL,
  `visit_time` time NOT NULL,
  `booking_date` datetime DEFAULT NULL,
  `check_in_time` datetime DEFAULT NULL,
  `check_out_time` datetime DEFAULT NULL,
  `visitor_pass_number` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `visit_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'COMPLETED',
  `recorded_by` int DEFAULT NULL,
  `visit_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`visit_id`),
  KEY `fk_visit_inmate` (`inmate_id`),
  KEY `fk_visit_visitor` (`visitor_id`),
  CONSTRAINT `fk_visit_inmate` FOREIGN KEY (`inmate_id`) REFERENCES `inmate` (`inmate_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_visit_visitor` FOREIGN KEY (`visitor_id`) REFERENCES `visitor` (`visitor_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `visit`
LOCK TABLES `visit` WRITE;
INSERT INTO `visit` (`visitor_id`, `inmate_id`, `prison_id`, `visit_type`, `visit_date`, `visit_time`, `booking_date`, `check_in_time`, `check_out_time`, `visitor_pass_number`, `visit_status`, `recorded_by`, `visit_id`) VALUES
('VIS001', 'INM002', 'PRN001', 'Family Visit', '2026-11-19 18:30:00', '10:30:00', '2026-11-20 11:14:03', '2026-11-20 04:55:00', '2026-11-20 05:30:00', 'PASS-WEL-801', 'COMPLETED', NULL, 'VST001'),
('VIS005', 'INM010', 'PRN001', 'Legal Consultation', '2026-11-19 18:30:00', '11:15:00', '2026-11-20 11:14:03', '2026-11-20 05:40:00', '2026-11-20 06:25:00', 'PASS-WEL-802', 'COMPLETED', NULL, 'VST002'),
('VIS003', 'INM001', 'PRN001', 'Family Visit', '2026-11-19 18:30:00', '14:00:00', '2026-11-20 11:14:03', '2026-11-20 08:20:00', NULL, 'PASS-WEL-803', 'COMPLETED', NULL, 'VST003'),
('VIS004', 'INM007', 'PRN001', 'Family Visit', '2026-11-19 18:30:00', '15:30:00', '2026-11-20 11:14:03', NULL, NULL, 'PASS-WEL-804', 'COMPLETED', NULL, 'VST004'),
('VIS007', 'INM018', 'PRN001', 'Family Visit', '2026-12-09 18:30:00', '10:00:00', '2026-12-10 17:56:02', '2026-12-10 17:56:20', '2026-12-10 17:56:25', 'PASS-WEL-805', 'COMPLETED', NULL, 'VST005');
UNLOCK TABLES;

-- --------------------------------------------------------
-- Table structure for table `visitor`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `visitor`;
CREATE TABLE `visitor` (
  `visitor_number` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `identification_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `identification_number` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `relationship_to_inmate` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `verification_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `visitor_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`visitor_id`),
  UNIQUE KEY `visitor_number` (`visitor_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table `visitor`
LOCK TABLES `visitor` WRITE;
INSERT INTO `visitor` (`visitor_number`, `full_name`, `identification_type`, `identification_number`, `address`, `phone`, `relationship_to_inmate`, `verification_status`, `status`, `visitor_id`) VALUES
('VIS-001', 'Nimali Silva', 'NIC', '199452301823', 'No. 45, Temple Road, Colombo 10', '+94 71 234 5678', 'Wife', 'VERIFIED', 'ACTIVE', 'VIS001'),
('VIS-002', 'Pushpa Fernando', 'NIC', '196582304912', 'No. 12/A, Station Lane, Ragama', '+94 72 345 6789', 'Mother', 'VERIFIED', 'ACTIVE', 'VIS002'),
('VIS-003', 'Sunil Perera', 'NIC', '196023401923', 'No. 88, Galle Road, Moratuwa', '+94 77 123 4567', 'Father', 'VERIFIED', 'ACTIVE', 'VIS003'),
('VIS-004', 'Malini Gunawardena', 'NIC', '198960203845', 'No. 104, Negombo Road, Wattala', '+94 70 789 0123', 'Wife', 'VERIFIED', 'ACTIVE', 'VIS004'),
('VIS-005', 'Attorney Harsha Senaratne', 'NIC', '198210304912', 'Chambers at Hultsdorf Street, Colombo 12', '+94 77 987 6543', 'Legal Counsel', 'VERIFIED', 'ACTIVE', 'VIS005'),
('VIS-574', 'Kumara Perera', 'NIC', '197512345678', NULL, '0712345678', 'Brother', 'VERIFIED', 'ACTIVE', 'VIS006'),
('VIS-007', 'Deshani Kodikara', 'NIC', '879853657876', 'No.22, Galle', '+94778938769', 'Sibling', 'VERIFIED', 'ACTIVE', 'VIS007');
UNLOCK TABLES;

SET FOREIGN_KEY_CHECKS=1;
