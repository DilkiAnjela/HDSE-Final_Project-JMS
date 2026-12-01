const { z } = require('zod');
const { PASSWORD_POLICY } = require('../config/security');

const loginSchema = z.object({
  username: z.string().min(1, 'Username or email is required').max(100),
  password: z.string().min(1, 'Password is required'),
  portalType: z.enum(['ADMIN', 'STAFF']).optional(),
  designation: z.string().nullable().optional()
});

const mfaVerifySchema = z.object({
  code: z.string().min(1, 'Code is required'),
  isRecoveryCode: z.boolean().optional().default(false)
});

const createPasswordSchema = z.object({
  token: z.string().min(1, 'Activation token is required'),
  password: z.string()
    .min(PASSWORD_POLICY.MIN_LENGTH, `Password must be at least ${PASSWORD_POLICY.MIN_LENGTH} characters`)
    .regex(PASSWORD_POLICY.REGEX, PASSWORD_POLICY.MESSAGE),
  confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword']
});

const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, 'Email address or username is required')
});

const validateResetTokenSchema = z.object({
  token: z.string().min(1, 'Reset token is required')
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z.string()
    .min(PASSWORD_POLICY.MIN_LENGTH, `Password must be at least ${PASSWORD_POLICY.MIN_LENGTH} characters`)
    .regex(PASSWORD_POLICY.REGEX, PASSWORD_POLICY.MESSAGE),
  confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword']
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string()
    .min(PASSWORD_POLICY.MIN_LENGTH, `New password must be at least ${PASSWORD_POLICY.MIN_LENGTH} characters`)
    .regex(PASSWORD_POLICY.REGEX, PASSWORD_POLICY.MESSAGE),
  confirmPassword: z.string()
}).refine(data => data.newPassword === data.confirmPassword, {
  message: 'New passwords do not match',
  path: ['confirmPassword']
});

module.exports = {
  loginSchema,
  mfaVerifySchema,
  createPasswordSchema,
  forgotPasswordSchema,
  validateResetTokenSchema,
  resetPasswordSchema,
  changePasswordSchema
};
