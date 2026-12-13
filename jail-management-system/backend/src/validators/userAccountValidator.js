const { z } = require('zod');
const { ALL_ROLES, ACCOUNT_STATUS } = require('../config/security');

const createUserAccountSchema = z.object({
  staffId: z.union([z.string().trim().min(1, 'Staff ID is required'), z.number().int().positive('Staff ID is required')]),
  username: z.string().min(3, 'Username must be at least 3 characters').max(50),
  role: z.enum(ALL_ROLES)
});

const updateUserRoleSchema = z.object({
  role: z.enum(ALL_ROLES)
});

const updateUserStatusSchema = z.object({
  account_status: z.enum(Object.values(ACCOUNT_STATUS)).optional(),
  unlock: z.boolean().optional(),
  reason: z.string().trim().max(255).optional()
});

const unlockAccountSchema = z.object({
  reason: z.string().trim().max(255).optional()
});

const updateUserAccountSchema = z.object({
  username: z.string().trim().min(3, 'Username must be at least 3 characters').max(50).optional(),
  role: z.enum(ALL_ROLES).optional()
});

module.exports = {
  createUserAccountSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  unlockAccountSchema,
  updateUserAccountSchema
};
