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
