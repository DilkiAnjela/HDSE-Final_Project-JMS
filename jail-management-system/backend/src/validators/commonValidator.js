'use strict';

const { z } = require('zod');

/**
 * Common Zod Schemas for Route Parameters and Query String Validation
 */

const idParamSchema = z.object({
  id: z.string().trim().min(1, 'ID parameter is required').max(30, 'ID parameter must be at most 30 characters').regex(/^[A-Za-z0-9_-]+$/, 'ID parameter must be a valid alphanumeric identifier')
});

const paginationQuerySchema = z.object({
  page: z.string().regex(/^\d+$/, 'Page must be a positive integer').optional(),
  limit: z.string().regex(/^\d+$/, 'Limit must be a positive integer').optional(),
  search: z.string().max(100, 'Search term too long').optional(),
  status: z.string().max(50).optional()
});

module.exports = {
  idParamSchema,
  paginationQuerySchema
};
