const { z } = require('zod');
const { ALL_ROLES } = require('../config/security');

const prisonIdSchema = z
  .union([z.string().trim().max(30), z.number().int().positive()])
  .optional()
  .nullable()
  .transform(val => {
    if (val === undefined || val === null || val === '') return null;
    return String(val).trim();
  });

const createStaffSchema = z.object({
  staff_number: z.string().min(2, 'Staff number is required').max(20),
  full_name: z.string().min(2, 'Full name is required').max(150),
  NIC: z.string().min(9, 'NIC must be at least 9 characters').max(20),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date of birth must be YYYY-MM-DD'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  designation: z.string().min(2, 'Designation is required').max(100),
  department: z.string().min(2, 'Department is required').max(100),
  prison_id: prisonIdSchema,
  phone: z.string().max(20).optional().nullable(),
  email: z.string().email('Invalid email address').max(100).optional().nullable(),
  date_joined: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date joined must be YYYY-MM-DD'),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).default('ACTIVE'),

  // Account creation flags (never automatically enabled unless explicitly requested)
  createAccount: z.boolean().default(false),
  username: z.string().max(50).optional().nullable(),
  role: z.enum(ALL_ROLES).optional().nullable()
}).refine(data => {
  if (data.createAccount) {
    return Boolean(data.username && data.username.trim().length >= 3 && data.role);
  }
  return true;
}, {
  message: 'Username (min 3 chars) and Role are required when creating a login account',
  path: ['username']
});

const updateStaffSchema = z.object({
  full_name: z.string().min(2).max(150).optional(),
  NIC: z.string().min(9).max(20).optional(),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  designation: z.string().min(2).max(100).optional(),
  department: z.string().min(2).max(100).optional(),
  prison_id: prisonIdSchema,
  phone: z.string().max(20).optional().nullable(),
  email: z.string().email().max(100).optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional()
});

module.exports = {
  createStaffSchema,
  updateStaffSchema
};
