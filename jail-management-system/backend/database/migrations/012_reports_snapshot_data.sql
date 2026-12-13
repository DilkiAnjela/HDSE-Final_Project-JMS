-- Safe migration: Store point-in-time historical report snapshots in `reports`
-- Preserves all existing report records, primary keys, and foreign keys.

ALTER TABLE reports
  ADD COLUMN IF NOT EXISTS snapshot_data LONGTEXT NULL AFTER description;
