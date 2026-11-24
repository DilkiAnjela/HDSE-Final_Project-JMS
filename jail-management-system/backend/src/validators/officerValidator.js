'use strict';

const { z } = require('zod');

const registerPrisonerSchema = z.object({
  first_name: z.string().trim().min(1, 'First name is required').max(100),
  last_name: z.string().trim().min(1, 'Last name is required').max(100),
  NIC: z.string().trim().max(50).optional().nullable(),
  national_id: z.string().trim().max(50).optional().nullable(),
  date_of_birth: z.string().min(1, 'Date of birth is required'),
  gender: z.string().min(1, 'Gender is required'),
  cell_id: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]).optional().nullable(),
  offence: z.string().trim().max(255).optional().nullable(),
  reason_for_detention: z.string().trim().max(255).optional().nullable(),
  admission_type: z.string().trim().max(50).optional().nullable(),
  admission_date: z.string().optional().nullable(),
  security_level: z.string().optional().nullable(),
  sentence_type: z.string().trim().max(50).optional().nullable(),
  court_case_reference: z.string().trim().max(100).optional().nullable(),
  inmate_number: z.string().trim().max(50).optional().nullable(),
  remarks: z.string().trim().max(500).optional().nullable()
});

const registerVisitorSchema = z.object({
  inmate_id: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]),
  visitor_name: z.string().trim().max(150).optional().nullable(),
  full_name: z.string().trim().max(150).optional().nullable(),
  identification_number: z.string().trim().min(1, 'Identification number is required').max(50),
  relationship: z.string().trim().max(50).optional().nullable(),
  relationship_to_inmate: z.string().trim().max(50).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  contact_number: z.string().trim().max(30).optional().nullable(),
  visit_date: z.string().optional().nullable(),
  visit_time: z.string().max(20).optional().nullable(),
  visit_type: z.string().max(50).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable()
});

const createIncidentSchema = z.object({
  inmate_id: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]).optional().nullable(),
  incident_type: z.string().trim().min(1, 'Incident type is required').max(100),
  severity: z.string().trim().min(1, 'Severity is required'),
  location: z.string().trim().min(1, 'Incident location is required').max(100),
  description: z.string().trim().min(1, 'Detailed description is required'),
  action_taken: z.string().trim().max(500).optional().nullable(),
  incident_status: z.string().optional().nullable(),
  remarks: z.string().trim().max(500).optional().nullable()
});

const requestTransferSchema = z.object({
  inmate_id: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]),
  to_prison_id: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]),
  transfer_date: z.string().optional().nullable(),
  transfer_reason: z.string().trim().min(1, 'Transfer reason is required').max(500),
  priority: z.string().optional().nullable(),
  remarks: z.string().trim().max(500).optional().nullable()
});

module.exports = {
  registerPrisonerSchema,
  registerVisitorSchema,
  createIncidentSchema,
  requestTransferSchema
};
