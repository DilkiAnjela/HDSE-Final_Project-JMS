require('dotenv').config();

const ROLES = Object.freeze({
  SYSTEM_ADMIN: 'SYSTEM_ADMIN',
  PRISON_OFFICER: 'PRISON_OFFICER',
  REHABILITATION_OFFICER: 'REHABILITATION_OFFICER',
  MEDICAL_OFFICER: 'MEDICAL_OFFICER',
  LEGAL_OFFICER: 'LEGAL_OFFICER'
});

const ALL_ROLES = Object.values(ROLES);

const ACCOUNT_STATUS = Object.freeze({
  PENDING_ACTIVATION: 'PENDING_ACTIVATION',
  PENDING_MFA_SETUP: 'PENDING_MFA_SETUP',
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DISABLED: 'DISABLED'
});

const EMPLOYMENT_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  SUSPENDED: 'SUSPENDED'
});

const ARGON2_CONFIG = Object.freeze({
  type: 2, // argon2id
  memoryCost: 65536, // 64 MB
  timeCost: 3,
  parallelism: 4
});

const PASSWORD_POLICY = {
  MIN_LENGTH: 12,
  REGEX: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^~_\-+=\[\]{}|:;,.])[A-Za-z\d@$!%*?&#^~_\-+=\[\]{}|:;,.]{12,}$/,
  MESSAGE: 'Password must be at least 12 characters long and include at least one uppercase letter, one lowercase letter, one number, and one special character.'
};

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;
const TOKEN_EXPIRY_MINUTES = 15; // Password reset links expire after 15 minutes
const ACTIVATION_TOKEN_EXPIRY_HOURS = 24; // Account activation links expire after 24 hours

module.exports = {
  ROLES,
  ALL_ROLES,
  ACCOUNT_STATUS,
  EMPLOYMENT_STATUS,
  ARGON2_CONFIG,
  PASSWORD_POLICY,
  MAX_LOGIN_ATTEMPTS,
  LOCKOUT_DURATION_MINUTES,
  TOKEN_EXPIRY_MINUTES,
  ACTIVATION_TOKEN_EXPIRY_HOURS
};
