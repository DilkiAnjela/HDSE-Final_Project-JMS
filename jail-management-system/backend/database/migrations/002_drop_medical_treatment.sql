-- ============================================================
-- Migration: Remove medical_treatment table
-- Database:  jaildatabase
-- Date:      2026-11-29
-- ============================================================
-- Verified: No other tables have FKs referencing medical_treatment.
-- medical_treatment has 3 outbound FKs only (to inmate, staff, prison).
-- Table can be dropped directly without touching any other table.
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `medical_treatment`;

SET FOREIGN_KEY_CHECKS = 1;

-- Verification query (run after migration):
-- SELECT COUNT(*) FROM information_schema.TABLES
--   WHERE TABLE_SCHEMA = 'jaildatabase' AND TABLE_NAME = 'medical_treatment';
-- Expected result: 0
