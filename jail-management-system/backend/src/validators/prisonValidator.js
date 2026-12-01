'use strict';

const { z } = require('zod');

const optionalTrimmedString = (maxLen) =>
  z.string().trim().max(maxLen).optional().nullable().transform(val => (val === '' ? null : val));

const contactNumberSchema = z
  .string()
  .trim()
  .max(20, 'Contact number must be at most 20 characters')
  .optional()
  .nullable()
  .transform(val => (val === '' ? null : val))
  .refine(
    val => val === null || val === undefined || /^[+0-9()\-\s]{6,20}$/.test(val),
    { message: 'Contact number must contain 6 to 20 valid phone characters (+, digits, spaces, -, parentheses)' }
  );

const listPrisonsQuerySchema = z.object({
  page: z.string().regex(/^\d+$/, 'Page must be a positive integer').optional(),
  limit: z.string().regex(/^\d+$/, 'Limit must be a positive integer').optional(),
  search: z.string().max(100, 'Search term too long').optional(),
  status: z.string().max(50).optional(),
  prison_type: z.string().max(50).optional(),
  district: z.string().max(100).optional()
});

const createPrisonSchema = z.object({
  prison_code: z
    .string()
    .trim()
    .max(20, 'Prison code must be at most 20 characters')
    .optional()
    .nullable()
    .transform(val => (val === '' ? null : val))
    .refine(
      val => val === null || val === undefined || /^[A-Za-z0-9_-]{2,20}$/.test(val),
      { message: 'Prison code must be 2-20 alphanumeric, hyphen, or underscore characters' }
    ),
  prison_name: z.string().trim().min(1, 'Prison name is required').max(150, 'Prison name must be at most 150 characters'),
  prison_type: z.string().trim().min(1, 'Prison type is required').max(50, 'Prison type must be at most 50 characters'),
  address: z.string().trim().min(1, 'Address is required').max(255, 'Address must be at most 255 characters'),
  district: z.string().trim().min(1, 'District is required').max(100, 'District must be at most 100 characters'),
  contact_number: contactNumberSchema,
  capacity: z.coerce
    .number({ invalid_type_error: 'Capacity must be a valid number' })
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .max(50000, 'Capacity cannot exceed 50,000'),
  status: z.enum(['ACTIVE', 'INACTIVE', 'CLOSED'], {
    message: 'Status must be ACTIVE, INACTIVE, or CLOSED'
  }).optional().default('ACTIVE')
});

const updatePrisonSchema = createPrisonSchema.extend({
  prison_code: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || /^[A-Za-z0-9_-]{2,20}$/.test(val),
    { message: 'Prison code must be 2-20 alphanumeric, hyphen, or underscore characters' }
  )
});

const listPrisonCellsQuerySchema = z.object({
  prisonId: z.string().trim().max(30).optional(),
  search: z.string().max(100, 'Search term too long').optional(),
  status: z.enum(['AVAILABLE', 'FULL', 'MAINTENANCE', 'UNAVAILABLE', '']).optional(),
  security_level: z.enum(['LOW', 'MEDIUM', 'HIGH', 'MAXIMUM', '']).optional()
});

module.exports = {
  listPrisonsQuerySchema,
  listPrisonCellsQuerySchema,
  createPrisonSchema,
  updatePrisonSchema
};
