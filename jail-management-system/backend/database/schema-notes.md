# Database Schema Notes - Authentication & Staff Account Module

## Database
- Engine: MySQL 8+ / MariaDB (InnoDB)
- Database Name: `jaildatabase`
- Connection: Connection pool via `mysql2/promise`

## Tables Used in this Module

### 1. `staff`
- `staff_id`: INT AUTO_INCREMENT PRIMARY KEY
- `staff_number`: VARCHAR(20) NOT NULL UNIQUE
- `full_name`: VARCHAR(150) NOT NULL
- `NIC`: VARCHAR(20) NOT NULL UNIQUE
- `date_of_birth`: DATE NOT NULL
- `gender`: VARCHAR(20) NOT NULL
- `designation`: VARCHAR(100) NOT NULL
- `department`: VARCHAR(100) NOT NULL
- `phone`: VARCHAR(20) NULL
- `email`: VARCHAR(100) NULL
- `date_joined`: DATE NOT NULL
- `status`: VARCHAR(20) NOT NULL (e.g., 'ACTIVE', 'INACTIVE', 'SUSPENDED')

### 2. `useraccount`
- `user_id`: INT AUTO_INCREMENT PRIMARY KEY
- `staff_id`: INT NOT NULL UNIQUE (FK -> staff.staff_id)
- `username`: VARCHAR(50) NOT NULL UNIQUE
- `password_hash`: VARCHAR(255) NULL (permits NULL for accounts awaiting staff self-created password)
- `role`: VARCHAR(50) NOT NULL ('SYSTEM_ADMIN', 'PRISON_OFFICER', 'REHABILITATION_OFFICER', 'MEDICAL_OFFICER', 'LEGAL_OFFICER')
- `two_factor_enabled`: TINYINT(1) NOT NULL DEFAULT 0
- `two_factor_secret_encrypted`: TEXT NULL (AES-256-GCM encrypted)
- `failed_login_attempts`: INT NOT NULL DEFAULT 0
- `locked_until`: DATETIME NULL
- `account_status`: VARCHAR(20) NOT NULL ('PENDING_ACTIVATION', 'PENDING_MFA_SETUP', 'ACTIVE', 'DISABLED')
- `last_login`: DATETIME NULL
- `created_at`: TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
- `updated_at`: TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP

### 3. `account_activation_tokens`
- `token_id`: INT AUTO_INCREMENT PRIMARY KEY
- `user_id`: INT NOT NULL (FK -> useraccount.user_id)
- `token_hash`: VARCHAR(255) NOT NULL (SHA-256 hash of single-use URL token)
- `expires_at`: DATETIME NOT NULL (30 minutes expiry)
- `is_used`: TINYINT(1) DEFAULT 0
- `created_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP

### 4. `password_reset_tokens`
- `reset_id`: INT AUTO_INCREMENT PRIMARY KEY
- `user_id`: INT NOT NULL (FK -> useraccount.user_id)
- `token_hash`: VARCHAR(255) NOT NULL
- `expires_at`: DATETIME NOT NULL (30 minutes expiry)
- `is_used`: TINYINT(1) DEFAULT 0
- `created_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP

### 5. `mfa_recovery_codes`
- `code_id`: INT AUTO_INCREMENT PRIMARY KEY
- `user_id`: INT NOT NULL (FK -> useraccount.user_id)
- `code_hash`: VARCHAR(255) NOT NULL (Argon2 or SHA-256 hash)
- `is_used`: TINYINT(1) DEFAULT 0
- `created_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP

### 6. `audit_logs`
- `log_id`: INT AUTO_INCREMENT PRIMARY KEY
- `user_id`: INT NULL (FK -> useraccount.user_id)
- `action_type`: VARCHAR(100) NOT NULL
- `ip_address`: VARCHAR(45) NULL
- `user_agent`: TEXT NULL
- `details`: TEXT NULL (JSON string with event metadata)
- `created_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP

### 7. `email_outbox`
- `id`: INT AUTO_INCREMENT PRIMARY KEY
- `recipient`: VARCHAR(150) NOT NULL
- `subject`: VARCHAR(255) NOT NULL
- `body_html`: TEXT NOT NULL
- `body_text`: TEXT NULL
- `status`: VARCHAR(20) NOT NULL DEFAULT 'PENDING'
- `attempts`: INT NOT NULL DEFAULT 0
- `error_message`: TEXT NULL
- `created_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP
- `sent_at`: DATETIME NULL

### 8. `sessions`
- Managed automatically by `express-mysql-session`
