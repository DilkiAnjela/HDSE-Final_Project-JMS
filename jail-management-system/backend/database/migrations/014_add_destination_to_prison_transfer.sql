-- 014_add_destination_to_prison_transfer.sql
-- Add nullable destination column (VARCHAR(255)) storing the destination prison's
-- actual prison_name while preserving all existing columns, foreign keys, and records.

ALTER TABLE prison_transfer
ADD COLUMN destination VARCHAR(255) COLLATE utf8mb4_unicode_ci NULL;
