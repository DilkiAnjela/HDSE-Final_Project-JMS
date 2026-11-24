'use strict';

const { z } = require('zod');

/**
 * Common Zod Schemas for Route Parameters and Query String Validation
 */

const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/, 'ID parameter must be a positive integer')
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
