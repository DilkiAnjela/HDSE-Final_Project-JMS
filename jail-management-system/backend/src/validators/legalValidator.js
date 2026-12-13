'use strict';

const { z } = require('zod');

const optionalTrimmed = (maxLen) =>
  z.string().trim().max(maxLen).optional().nullable().transform(v => (v === '' ? null : v));

const CASE_TYPES = ['MAGISTRATE_COURT', 'HIGH_COURT', 'COURT_OF_APPEAL', 'SUPREME_COURT', 'DISTRICT_COURT'];
const CASE_CATEGORIES = ['CRIMINAL', 'CIVIL', 'BAIL', 'APPEAL', 'REMAND_REVIEW'];
const LEGAL_STATUSES = ['REMAND', 'PENDING_HEARING', 'CONVICTED', 'UNDER_APPEAL', 'BAIL_GRANTED', 'ACQUITTED', 'RELEASED'];
const BAIL_STATUSES = ['NOT_APPLICABLE', 'ELIGIBLE', 'APPLIED', 'GRANTED', 'DENIED', 'REVOKED'];
const CASE_STATUSES = ['OPEN', 'UNDER_REVIEW', 'PENDING_HEARING', 'HEARING_COMPLETED', 'PENDING_ORDER', 'CLOSED', 'ARCHIVED'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const HEARING_TYPES = ['INITIAL_HEARING', 'TRIAL', 'BAIL_APPLICATION', 'APPEAL', 'REMAND_EXTENSION', 'SENTENCING', 'MENTION'];
const HEARING_STATUSES = ['SCHEDULED', 'COMPLETED', 'POSTPONED', 'AWAITING_OUTCOME', 'CANCELLED'];
const ATTENDANCE_MODES = ['PHYSICAL', 'VIRTUAL_VIDEO', 'COUNSEL_ONLY'];

const DOCUMENT_TYPES = ['COURT_ORDER', 'BAIL_ORDER', 'WARRANT', 'APPEAL', 'CHARGE_SHEET', 'VERDICT', 'AFFIDAVIT', 'OTHER'];
const DOC_STATUSES = ['VERIFIED', 'PENDING_REVIEW', 'REJECTED'];

const createCaseSchema = z.object({
  inmate_id: z.string().trim().min(1, 'Inmate selection is required').max(30),
  case_number: z.string().trim().min(2, 'Case number is required').max(50),
  court_name: z.string().trim().min(2, 'Court name is required').max(150),
  court_location: optionalTrimmed(150),
  case_type: z.enum(CASE_TYPES).optional().default('MAGISTRATE_COURT'),
  case_category: z.enum(CASE_CATEGORIES).optional().default('CRIMINAL'),
  prosecuting_agency: optionalTrimmed(150),
  offence: z.string().trim().min(2, 'Offence / charge is required').max(255),
  case_description: optionalTrimmed(2000),
  filing_date: optionalTrimmed(20),
  next_hearing_date: optionalTrimmed(20),
  hearing_time: optionalTrimmed(20),
  court_room: optionalTrimmed(50),
  hearing_type: z.enum(HEARING_TYPES).optional(),
  legal_status: z.enum(LEGAL_STATUSES).optional().default('PENDING_HEARING'),
  bail_status: z.enum(BAIL_STATUSES).optional().default('NOT_APPLICABLE'),
  bail_amount: z.coerce.number().min(0, 'Bail amount cannot be negative').optional().nullable().default(0),
  case_status: z.enum(CASE_STATUSES).optional().default('OPEN'),
  priority: z.enum(PRIORITIES).optional().default('MEDIUM'),
  sentence_details: optionalTrimmed(2000),
  sentence_start_date: optionalTrimmed(20),
  sentence_end_date: optionalTrimmed(20),
  remarks: optionalTrimmed(1000)
});

const updateCaseSchema = z.object({
  court_name: z.string().trim().min(2, 'Court name must be at least 2 characters').max(150).optional(),
  court_location: optionalTrimmed(150),
  case_type: z.enum(CASE_TYPES).optional(),
  case_category: z.enum(CASE_CATEGORIES).optional(),
  prosecuting_agency: optionalTrimmed(150),
  offence: z.string().trim().min(2, 'Offence must be at least 2 characters').max(255).optional(),
  case_description: optionalTrimmed(2000),
  filing_date: optionalTrimmed(20),
  next_hearing_date: optionalTrimmed(20),
  legal_status: z.enum(LEGAL_STATUSES).optional(),
  bail_status: z.enum(BAIL_STATUSES).optional(),
  bail_amount: z.coerce.number().min(0, 'Bail amount cannot be negative').optional().nullable(),
  case_status: z.enum(CASE_STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  sentence_details: optionalTrimmed(2000),
  sentence_start_date: optionalTrimmed(20),
  sentence_end_date: optionalTrimmed(20),
  remarks: optionalTrimmed(1000)
});

const scheduleHearingSchema = z.object({
  case_id: z.string().trim().min(1, 'Case selection is required').max(30),
  hearing_date: z.string().trim().min(1, 'Hearing date is required').max(20),
  hearing_time: z.string().trim().max(20).optional().default('09:30:00'),
  court_name: z.string().trim().min(2, 'Court name is required').max(150),
  court_room: optionalTrimmed(50),
  judge_name: optionalTrimmed(150),
  hearing_type: z.enum(HEARING_TYPES).optional().default('TRIAL'),
  hearing_status: z.enum(HEARING_STATUSES).optional().default('SCHEDULED'),
  escort_required: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional().default(1),
  attendance_required: z.enum(ATTENDANCE_MODES).optional().default('PHYSICAL'),
  outcome: optionalTrimmed(2000),
  next_hearing_date: optionalTrimmed(20),
  remarks: optionalTrimmed(1000)
});

const updateHearingSchema = z.object({
  hearing_date: z.string().trim().min(1).max(20).optional(),
  hearing_time: z.string().trim().max(20).optional(),
  court_name: z.string().trim().min(2).max(150).optional(),
  court_room: optionalTrimmed(50),
  judge_name: optionalTrimmed(150),
  hearing_type: z.enum(HEARING_TYPES).optional(),
  hearing_status: z.enum(HEARING_STATUSES).optional(),
  escort_required: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional(),
  attendance_required: z.enum(ATTENDANCE_MODES).optional(),
  outcome: optionalTrimmed(2000),
  next_hearing_date: optionalTrimmed(20),
  remarks: optionalTrimmed(1000)
});

const uploadDocumentSchema = z.object({
  inmate_id: z.string().trim().min(1, 'Inmate selection is required').max(30),
  case_id: optionalTrimmed(30),
  document_reference: optionalTrimmed(60),
  document_type: z.enum(DOCUMENT_TYPES).default('COURT_ORDER'),
  title: z.string().trim().min(2, 'Document title is required').max(200),
  verification_status: z.enum(DOC_STATUSES).optional().default('VERIFIED'),
  remarks: optionalTrimmed(1000)
});

const updateDocumentStatusSchema = z.object({
  verification_status: z.enum(DOC_STATUSES),
  remarks: optionalTrimmed(1000)
});

module.exports = {
  createCaseSchema,
  updateCaseSchema,
  scheduleHearingSchema,
  updateHearingSchema,
  uploadDocumentSchema,
  updateDocumentStatusSchema
};
