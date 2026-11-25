const fs = require('fs');
const path = require('path');
const pool = require('../src/config/database');

async function runMigrations() {
  console.log('[Migration] Checking schema integrity and applying incremental migrations...');

  // 1. Add last_totp_timestep to useraccount if missing
  const [colCheck] = await pool.query(`
    SELECT COUNT(*) AS cnt 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'useraccount' 
      AND COLUMN_NAME = 'last_totp_timestep'
  `);

  if (colCheck[0].cnt === 0) {
    await pool.query(`
      ALTER TABLE useraccount 
      ADD COLUMN last_totp_timestep INT NULL DEFAULT NULL 
      AFTER two_factor_secret_encrypted
    `);
    console.log('[Migration] Added column last_totp_timestep to useraccount table.');
  } else {
    console.log('[Migration] Column last_totp_timestep already exists.');
  }

  // 2. Ensure password_reset_tokens table and used_at column exist
  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      reset_id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      token_hash VARCHAR(255) NOT NULL,
      expires_at DATETIME NOT NULL,
      is_used TINYINT(1) DEFAULT 0,
      used_at DATETIME NULL DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES useraccount(user_id) ON DELETE CASCADE,
      INDEX idx_reset_token (token_hash),
      INDEX idx_reset_expires (expires_at),
      INDEX idx_reset_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [usedAtCheck] = await pool.query(`
    SELECT COUNT(*) AS cnt 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'password_reset_tokens' 
      AND COLUMN_NAME = 'used_at'
  `);

  if (usedAtCheck[0].cnt === 0) {
    await pool.query(`
      ALTER TABLE password_reset_tokens 
      ADD COLUMN used_at DATETIME NULL DEFAULT NULL 
      AFTER is_used
    `);
    console.log('[Migration] Added column used_at to password_reset_tokens table.');
  } else {
    console.log('[Migration] Column used_at already exists in password_reset_tokens.');
  }

  // 3. Ensure reports table exists
  await pool.query(`
    CREATE TABLE IF NOT EXISTS reports (
      report_id INT AUTO_INCREMENT PRIMARY KEY,
      report_type VARCHAR(100) NOT NULL,
      report_title VARCHAR(200) NOT NULL,
      generated_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      date_from DATE NULL,
      date_to DATE NULL,
      file_name VARCHAR(255) NULL,
      file_url VARCHAR(500) NULL,
      file_type ENUM('PDF', 'XLSX', 'CSV') NULL,
      status ENUM('GENERATING', 'COMPLETED', 'FAILED', 'EXPIRED') NOT NULL DEFAULT 'GENERATING',
      description TEXT NULL,
      staff_id INT NULL,
      prison_id INT NULL,
      user_account_id INT NOT NULL,
      generated_by_role VARCHAR(50) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_reports_type (report_type),
      INDEX idx_reports_generated_date (generated_date),
      INDEX idx_reports_staff (staff_id),
      INDEX idx_reports_prison (prison_id),
      INDEX idx_reports_account (user_account_id),
      INDEX idx_reports_status (status),
      CONSTRAINT fk_reports_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE SET NULL ON UPDATE CASCADE,
      CONSTRAINT fk_reports_prison FOREIGN KEY (prison_id) REFERENCES prison(prison_id) ON DELETE SET NULL ON UPDATE CASCADE,
      CONSTRAINT fk_reports_user_account FOREIGN KEY (user_account_id) REFERENCES useraccount(user_id) ON DELETE RESTRICT ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  console.log('[Migration] Reports table verified.');

  console.log('[Migration] Migration check complete.');
}

if (require.main === module) {
  runMigrations()
    .catch((err) => {
      console.error('[Migration Error]:', err);
      process.exit(1);
    })
    .finally(() => process.exit(0));
}

module.exports = { runMigrations };
