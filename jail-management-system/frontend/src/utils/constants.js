export const ROLES = {
  SYSTEM_ADMIN: 'SYSTEM_ADMIN',
  PRISON_OFFICER: 'PRISON_OFFICER',
  REHABILITATION_OFFICER: 'REHABILITATION_OFFICER',
  MEDICAL_OFFICER: 'MEDICAL_OFFICER',
  LEGAL_OFFICER: 'LEGAL_OFFICER'
};

export const ROLE_LABELS = {
  SYSTEM_ADMIN: 'System Administrator',
  PRISON_OFFICER: 'Prison Officer',
  REHABILITATION_OFFICER: 'Rehabilitation Officer',
  MEDICAL_OFFICER: 'Medical Officer',
  LEGAL_OFFICER: 'Legal Officer'
};

export const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({
  value,
  label
}));

export const ACCOUNT_STATUS = {
  PENDING_ACTIVATION: 'PENDING_ACTIVATION',
  PENDING_MFA_SETUP: 'PENDING_MFA_SETUP',
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DISABLED: 'DISABLED'
};

export const ACCOUNT_STATUS_LABELS = {
  PENDING_ACTIVATION: 'Pending Activation',
  PENDING_MFA_SETUP: 'Awaiting MFA Setup',
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  DISABLED: 'Deactivated'
};

export const EMPLOYMENT_STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'SUSPENDED', label: 'Suspended' }
];

export const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' }
];

export const DEPARTMENT_OPTIONS = [
  'Administration',
  'Operations',
  'Security',
  'Medical',
  'Rehabilitation',
  'Legal Affairs',
  'IT & Security',
  'Human Resources',
  'Finance',
  'Transport'
];

export const DESIGNATION_OPTIONS = [
  'System Administrator',
  'Director of Prison IT',
  'Senior Prison Officer',
  'Prison Officer',
  'Rehabilitation Officer',
  'Medical Officer',
  'Legal Officer',
  'Administrative Officer',
  'Security Officer',
  'Transport Officer'
];

export const ROLE_DASHBOARD_ROUTES = {
  SYSTEM_ADMIN: '/admin/dashboard',
  PRISON_OFFICER: '/officer/dashboard',
  REHABILITATION_OFFICER: '/rehabilitation/dashboard',
  MEDICAL_OFFICER: '/medical/dashboard',
  LEGAL_OFFICER: '/legal/dashboard'
};
