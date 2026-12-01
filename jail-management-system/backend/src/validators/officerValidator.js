'use strict';

const { z } = require('zod');

const optionalTrimmedString = (maxLen) =>
  z.string().trim().max(maxLen).optional().nullable().transform(val => (val === '' ? null : val));

const registerPrisonerSchema = z.object({
  first_name: z.string().trim().min(1, 'First name is required').max(100),
  last_name: z.string().trim().min(1, 'Last name is required').max(100),
  NIC: optionalTrimmedString(20),
  national_id: optionalTrimmedString(20),
  date_of_birth: z.string().trim().min(1, 'Date of birth is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], { message: 'Gender must be MALE, FEMALE, or OTHER' }),
  nationality: z.string().trim().max(50).optional().nullable().transform(val => (val && val.length > 0 ? val : 'Sri Lankan')),
  address: optionalTrimmedString(255),
  prison_id: optionalTrimmedString(30),
  cell_id: z.union([z.string().trim().max(30), z.number().int().positive()]).optional().nullable().transform(val => (val === '' ? null : val)),
  admission_date: optionalTrimmedString(20),
  admission_time: optionalTrimmedString(20),
  admission_type: optionalTrimmedString(50),
  legal_status: z.enum(['REMAND', 'CONVICTED']).optional().nullable().transform(val => val || 'REMAND'),
  committing_authority: optionalTrimmedString(150),
  court_name: optionalTrimmedString(150),
  case_number: optionalTrimmedString(50),
  court_case_reference: optionalTrimmedString(100),
  court_order_reference: optionalTrimmedString(100),
  court_order_date: optionalTrimmedString(20),
  sentence_details: optionalTrimmedString(1000),
  offence: optionalTrimmedString(255),
  offense: optionalTrimmedString(255),
  reason_for_detention: optionalTrimmedString(255),
  security_level: optionalTrimmedString(50),
  sentence_type: optionalTrimmedString(50),
  next_of_kin_name: optionalTrimmedString(150),
  next_of_kin_relationship: optionalTrimmedString(50),
  next_of_kin_NIC: optionalTrimmedString(20),
  next_of_kin_address: optionalTrimmedString(255),
  next_of_kin_phone: optionalTrimmedString(20),
  inmate_number: optionalTrimmedString(20),
  photo: optionalTrimmedString(255),
  remarks: optionalTrimmedString(500)
});

const registerVisitorSchema = z.object({
  inmate_id: z.union([z.string().trim().min(1), z.number().int().positive()]),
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
  inmate_id: z.union([z.string().trim().min(1), z.number().int().positive()]).optional().nullable(),
  incident_type: z.string().trim().min(1, 'Incident type is required').max(100),
  severity: z.string().trim().min(1, 'Severity is required'),
  location: z.string().trim().min(1, 'Incident location is required').max(100),
  description: z.string().trim().min(1, 'Detailed description is required'),
  action_taken: z.string().trim().max(500).optional().nullable(),
  incident_status: z.string().optional().nullable(),
  remarks: z.string().trim().max(500).optional().nullable()
});

const requestTransferSchema = z.object({
  inmate_id: z.union([z.string().trim().min(1), z.number().int().positive()]),
  to_prison_id: z.union([z.string().trim().min(1), z.number().int().positive()]),
  transfer_date: z.string().optional().nullable(),
  transfer_reason: z.string().trim().min(1, 'Transfer reason is required').max(500),
  priority: z.string().optional().nullable(),
  remarks: z.string().trim().max(500).optional().nullable()
});

const cellPayloadSchema = z.object({
  prison_id: optionalTrimmedString(30),
  block: z.string().trim().min(1, 'Block is required').max(50),
  floor: z.coerce.number({ invalid_type_error: 'Floor must be a valid number' }).int('Floor must be a whole number').min(0, 'Floor cannot be negative').max(100),
  cell_number: z.string().trim().min(1, 'Cell number is required').max(20),
  cell_type: z.string().trim().min(1, 'Cell type is required').max(50),
  capacity: z.coerce.number({ invalid_type_error: 'Capacity must be a valid number' }).int('Capacity must be a whole number').min(1, 'Capacity must be at least 1').max(500),
  security_level: z.enum(['LOW', 'MEDIUM', 'HIGH', 'MAXIMUM'], { message: 'Security level must be LOW, MEDIUM, HIGH, or MAXIMUM' }),
  status: z.enum(['AVAILABLE', 'FULL', 'MAINTENANCE', 'UNAVAILABLE'], { message: 'Status must be AVAILABLE, FULL, MAINTENANCE, or UNAVAILABLE' }).optional().default('AVAILABLE'),
  remarks: optionalTrimmedString(1000)
});

const createCellSchema = cellPayloadSchema;
const updateCellSchema = cellPayloadSchema;

module.exports = {
  registerPrisonerSchema,
  registerVisitorSchema,
  createIncidentSchema,
  requestTransferSchema,
  createCellSchema,
  updateCellSchema
};
