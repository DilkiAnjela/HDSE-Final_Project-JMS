'use strict';

const { z } = require('zod');

const optionalDateString = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform(v => (v === '' ? null : v))
  .refine(v => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), {
    message: 'Date must be a valid YYYY-MM-DD value.'
  });

const optionalTrimmed = (maxLen) =>
  z.string().trim().max(maxLen).optional().nullable().transform(v => (v === '' ? null : v));

const reportIdParamSchema = z.object({
  reportId: z
    .string()
    .trim()
    .min(1, 'Valid report ID is required.')
    .max(30, 'Report ID must be at most 30 characters.')
    .regex(/^[A-Za-z0-9_-]+$/, 'Valid report ID is required.')
});

const generateReportSchema = z
  .object({
    reportType: z.string().trim().min(1, 'Report type is required.').max(100),
    dateFrom: optionalDateString,
    dateTo: optionalDateString,
    prisonId: optionalTrimmed(30),
    inmateId: optionalTrimmed(30),
    medicalRecordId: optionalTrimmed(30),
    bloodGroup: optionalTrimmed(10),
    medicalCondition: optionalTrimmed(100),
    programId: optionalTrimmed(30),
    enrollmentId: optionalTrimmed(30),
    programType: optionalTrimmed(50),
    enrollmentStatus: optionalTrimmed(30),
    completionStatus: optionalTrimmed(30),
    subType: optionalTrimmed(50),
    fileType: z.enum(['PDF', 'XLSX', 'CSV']).optional().default('PDF')
  })
  .refine(data => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo, {
    message: 'Start date cannot be later than end date.',
    path: ['dateTo']
  });

const reportHistoryQuerySchema = z.object({
  page: z.string().regex(/^\d+$/, 'Page must be a positive integer').optional(),
  limit: z.string().regex(/^\d+$/, 'Limit must be a positive integer').optional(),
  search: z.string().max(100).optional(),
  reportType: z.string().max(100).optional(),
  status: z.enum(['GENERATING', 'COMPLETED', 'FAILED', 'EXPIRED', '']).optional(),
  dateFrom: optionalDateString,
  dateTo: optionalDateString,
  generatedBy: z.string().max(100).optional()
});

const reportInmatesQuerySchema = z.object({
  search: z.string().max(100).optional(),
  prisonId: z.string().max(30).optional(),
  limit: z.string().regex(/^\d+$/, 'Limit must be a positive integer').optional()
});

module.exports = {
  reportIdParamSchema,
  generateReportSchema,
  reportHistoryQuerySchema,
  reportInmatesQuerySchema
};
