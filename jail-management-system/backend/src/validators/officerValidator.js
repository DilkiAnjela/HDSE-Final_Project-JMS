'use strict';

const { z } = require('zod');

const optionalTrimmedString = (maxLen) =>
  z.string().trim().max(maxLen).optional().nullable().transform(val => (val === '' ? null : val));

const ALLOWED_ADMISSION_TYPES = [
  'Remand Prisoner',
  'Convicted / Sentenced Prisoner',
  'Civil Prisoner',
  'Other Court-Ordered Detention',
  // Legacy values preserved for compatibility with existing saved records/callers
  'Court Committal',
  'Transfer-In',
  'Readmission',
  'NEW_COURT_COMMITTAL'
];

const ALLOWED_CLASSIFICATIONS = [
  'CIVIL_PRISONER',
  'REMAND',
  'AWAITING_TRIAL_REMAND',
  'UNDER_EIGHTEEN',
  'PREVIOUSLY_CONVICTED',
  'NOT_PREVIOUSLY_CONVICTED',
  'CLASSIFIED_BY_SENTENCE_PERIOD',
  // Legacy value preserved for existing database records
  'CONVICTED'
];

const POLICE_ESCORT_AUTHORITY_PATTERN = /\b(police\s*station|sri\s*lanka\s*police|police\s*dept|police\s*department|police\s*officer|officer-in-charge|\boic\b|\bfiscal\b)\b/i;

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
  admission_type: optionalTrimmedString(50).refine(
    val => val === null || val === undefined || ALLOWED_ADMISSION_TYPES.includes(val),
    { message: 'Invalid Sri Lankan admission type selected.' }
  ),
  legal_status: z.enum(ALLOWED_CLASSIFICATIONS).optional().nullable().transform(val => val || 'REMAND'),
  committing_authority: optionalTrimmedString(150).refine(
    val => val === null || val === undefined || !POLICE_ESCORT_AUTHORITY_PATTERN.test(val),
    { message: 'Police Officers, Police Stations, or Fiscal escorts cannot be recorded as Committing Authority.' }
  ),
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

const VISIT_TYPES = [
  'Family Visit',
  'Legal Consultation',
  'Official Visit',
  'Special / Welfare Visit'
];

const IDENTIFICATION_TYPES = ['NIC', 'PASSPORT', 'DRIVING_LICENCE'];

function normalizeIdTypeInput(val) {
  const upper = String(val || 'NIC').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (upper === 'DRIVING_LICENSE' || upper === 'DRIVERS_LICENCE' || upper === 'DRIVERS_LICENSE') {
    return 'DRIVING_LICENCE';
  }
  return upper;
}

function validateSriLankanId(idType, idNumber) {
  const normalizedType = normalizeIdTypeInput(idType);
  const val = String(idNumber || '').trim();
  if (!val) return 'Identification number is required.';
  if (normalizedType === 'NIC') {
    if (!/^(?:\d{9}[VXvx]|\d{12})$/.test(val)) {
      return 'Sri Lankan NIC must be 9 digits followed by V/X (e.g. 901234567V) or 12 digits (e.g. 199452301823).';
    }
  } else if (normalizedType === 'PASSPORT') {
    if (!/^[A-Za-z0-9-]{6,20}$/.test(val)) {
      return 'Passport number must be 6 to 20 alphanumeric characters.';
    }
  } else if (normalizedType === 'DRIVING_LICENCE') {
    if (!/^[A-Za-z0-9 -]{5,20}$/.test(val)) {
      return 'Driving Licence number must be 5 to 20 alphanumeric characters.';
    }
  }
  return null;
}

function isValidIsoDate(val) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() + 1 === m && dt.getUTCDate() === d;
}

const registerVisitorSchema = z.object({
  full_name: z.string().trim().max(150).optional().nullable(),
  visitor_name: z.string().trim().max(150).optional().nullable(),
  identification_type: z.string().trim().max(30).optional().default('NIC')
    .transform(normalizeIdTypeInput)
    .refine(val => IDENTIFICATION_TYPES.includes(val), {
      message: 'Identification type must be NIC, Passport, or Driving Licence.'
    }),
  identification_number: z.string().trim().min(1, 'Identification number is required').max(30),
  address: optionalTrimmedString(255),
  phone: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || /^[+\d\s()-]{7,20}$/.test(val),
    { message: 'Phone number must be 7 to 20 digits/characters.' }
  ),
  relationship_to_inmate: optionalTrimmedString(50),
  relationship: optionalTrimmedString(50),
  // Legacy optional fields preserved only for existing combined test/caller compatibility
  inmate_id: z.union([z.string().trim().min(1), z.number().int().positive()]).optional().nullable(),
  prison_id: optionalTrimmedString(30),
  visit_date: optionalTrimmedString(20),
  visit_time: optionalTrimmedString(20),
  visit_type: optionalTrimmedString(50)
}).superRefine((data, ctx) => {
  const effectiveName = (data.full_name || data.visitor_name || '').trim();
  if (!effectiveName || effectiveName.length < 2) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['full_name'],
      message: 'Full name must be at least 2 characters.'
    });
  }
  const idErr = validateSriLankanId(data.identification_type, data.identification_number);
  if (idErr) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['identification_number'],
      message: idErr
    });
  }
});

const updateVisitorSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(150),
  identification_type: z.string().trim().max(30).default('NIC')
    .transform(normalizeIdTypeInput)
    .refine(val => IDENTIFICATION_TYPES.includes(val), {
      message: 'Identification type must be NIC, Passport, or Driving Licence.'
    }),
  identification_number: z.string().trim().min(1, 'Identification number is required').max(30),
  address: optionalTrimmedString(255),
  phone: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || /^[+\d\s()-]{7,20}$/.test(val),
    { message: 'Phone number must be 7 to 20 digits/characters.' }
  ),
  relationship_to_inmate: optionalTrimmedString(50)
}).superRefine((data, ctx) => {
  const idErr = validateSriLankanId(data.identification_type, data.identification_number);
  if (idErr) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['identification_number'],
      message: idErr
    });
  }
});

const updateVisitorStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE'], { message: 'Status must be ACTIVE or INACTIVE.' })
});

const updateVisitorVerificationSchema = z.object({
  verification_status: z.enum(['PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED'], {
    message: 'Verification status must be PENDING, VERIFIED, REJECTED, or EXPIRED.'
  }),
  document_inspected: z.boolean().optional(),
  details_matched: z.boolean().optional(),
  document_expiry_date: optionalTrimmedString(20),
  remarks: optionalTrimmedString(255)
}).superRefine((data, ctx) => {
  if (data.verification_status === 'VERIFIED') {
    if (data.document_inspected !== true) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['document_inspected'],
        message: 'Confirm that the original identification document was physically inspected.'
      });
    }
    if (data.details_matched !== true) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['details_matched'],
        message: 'Confirm that the document details match the registered visitor information.'
      });
    }
  }
  if (data.verification_status === 'EXPIRED') {
    if (!data.document_expiry_date || !isValidIsoDate(data.document_expiry_date)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['document_expiry_date'],
        message: 'Provide a valid document expiry date (YYYY-MM-DD) to establish expiration.'
      });
    } else {
      const todayStr = new Date().toISOString().slice(0, 10);
      if (data.document_expiry_date >= todayStr) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['document_expiry_date'],
          message: 'Document expiry date must be earlier than today to mark verification as EXPIRED.'
        });
      }
    }
  }
});

const visitorFilterQuerySchema = z.object({
  search: z.string().max(100).optional(),
  status: z.string().max(30).optional(),
  verification_status: z.string().max(30).optional(),
  identification_type: z.string().max(30).optional(),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional()
});

const createVisitSchema = z.object({
  // Section A: Visitor Information
  full_name: z.string().trim().min(2, 'Visitor full name is required (at least 2 characters)').max(150),
  identification_type: z.string().trim().max(30).default('NIC')
    .transform(normalizeIdTypeInput)
    .refine(val => IDENTIFICATION_TYPES.includes(val), {
      message: 'Identification type must be NIC, Passport, or Driving Licence.'
    }),
  identification_number: z.string().trim().min(1, 'Identification number is required').max(30),
  address: optionalTrimmedString(255),
  phone: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || /^[+\d\s()-]{7,20}$/.test(val),
    { message: 'Phone number must be 7 to 20 digits/characters.' }
  ),
  relationship_to_inmate: optionalTrimmedString(50),
  // Section B: Visit Information
  prison_id: z.string().trim().min(1, 'Prison is required').max(30),
  inmate_id: z.string().trim().min(1, 'Inmate is required').max(30),
  visit_type: z.enum(VISIT_TYPES, { message: 'Select a valid Sri Lankan visit type.' }),
  visit_date: z.string().trim().refine(isValidIsoDate, { message: 'Visit date must be a valid YYYY-MM-DD date.' }),
  visit_time: z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, {
    message: 'Visit time must be in HH:MM format.'
  }),
  visit_status: z.enum(['PENDING', 'APPROVED']).optional()
}).superRefine((data, ctx) => {
  const idErr = validateSriLankanId(data.identification_type, data.identification_number);
  if (idErr) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['identification_number'],
      message: idErr
    });
  }
});

const updateVisitSchema = z.object({
  visit_type: z.enum(VISIT_TYPES, { message: 'Select a valid Sri Lankan visit type.' }).optional(),
  visit_date: z.string().trim().refine(isValidIsoDate, { message: 'Visit date must be a valid YYYY-MM-DD date.' }).optional(),
  visit_time: z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, {
    message: 'Visit time must be in HH:MM format.'
  }).optional()
}).refine(
  d => d.visit_type !== undefined || d.visit_date !== undefined || d.visit_time !== undefined,
  { message: 'Provide at least one visit field to update.' }
);

const visitFilterQuerySchema = z.object({
  search: z.string().max(100).optional(),
  visit_date: z.string().max(20).optional(),
  prison_id: z.string().max(30).optional(),
  inmate_id: z.string().max(30).optional(),
  visitor_id: z.string().max(30).optional(),
  visit_status: z.string().max(30).optional(),
  visit_type: z.string().max(50).optional(),
  verification_status: z.string().max(30).optional()
});

const createIncidentSchema = z.object({
  inmate_id: optionalTrimmedString(30),
  incident_type: z.string().trim().min(1, 'Incident type is required').max(50),
  incident_date: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || isValidIsoDate(val),
    { message: 'Incident date must be a valid YYYY-MM-DD date.' }
  ),
  incident_time: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(val),
    { message: 'Incident time must be in HH:MM or HH:MM:SS format.' }
  ),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], {
    message: 'Severity must be LOW, MEDIUM, HIGH, or CRITICAL.'
  }),
  location: z.string().trim().min(1, 'Incident location is required').max(150),
  description: z.string().trim().min(1, 'Detailed description is required').max(4000),
  action_taken: optionalTrimmedString(2000),
  investigation_details: optionalTrimmedString(2000),
  incident_status: z.enum(['REPORTED', 'INVESTIGATING', 'UNDER_REVIEW', 'RESOLVED']).optional().default('REPORTED'),
  remarks: optionalTrimmedString(2000)
});

const updateIncidentSchema = z.object({
  inmate_id: optionalTrimmedString(30),
  incident_type: z.string().trim().min(1, 'Incident type is required').max(50).optional(),
  incident_date: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || isValidIsoDate(val),
    { message: 'Incident date must be a valid YYYY-MM-DD date.' }
  ),
  incident_time: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(val),
    { message: 'Incident time must be in HH:MM or HH:MM:SS format.' }
  ),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  location: z.string().trim().min(1).max(150).optional(),
  description: z.string().trim().min(1).max(4000).optional(),
  action_taken: optionalTrimmedString(2000),
  investigation_details: optionalTrimmedString(2000),
  incident_status: z.enum(['REPORTED', 'INVESTIGATING', 'UNDER_REVIEW', 'RESOLVED']).optional(),
  remarks: optionalTrimmedString(2000)
});

const incidentFilterQuerySchema = z.object({
  search: z.string().max(100).optional(),
  incident_type: z.string().max(50).optional(),
  severity: z.string().max(30).optional(),
  incident_status: z.string().max(30).optional(),
  date_from: z.string().max(20).optional(),
  date_to: z.string().max(20).optional(),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional()
});

const requestTransferSchema = z.object({
  inmate_id: z.union([z.string().trim().min(1, 'Inmate is required'), z.number().int().positive()]).transform(val => String(val).trim()),
  destination: z.union([z.string().trim().min(1, 'Destination prison is required').max(255), z.number().int().positive()]).transform(val => String(val).trim()).optional(),
  to_prison_id: z.union([z.string().trim().min(1, 'Destination prison is required'), z.number().int().positive()]).transform(val => String(val).trim()).optional(),
  request_date: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || isValidIsoDate(val),
    { message: 'Transfer date must be a valid YYYY-MM-DD date.' }
  ),
  scheduled_date: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || isValidIsoDate(val),
    { message: 'Scheduled date must be a valid YYYY-MM-DD date.' }
  ),
  transfer_reason: z.string().trim().min(3, 'Transfer reason is required').max(255),
  transfer_status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SCHEDULED', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED']).optional().default('PENDING'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'], {
    message: 'Priority must be LOW, MEDIUM, HIGH, or URGENT.'
  }).optional().default('MEDIUM'),
  remarks: optionalTrimmedString(1000)
}).superRefine((data, ctx) => {
  if (!data.destination && !data.to_prison_id) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['destination'],
      message: 'Destination prison is required.'
    });
  }
  const effectiveTransferDate = data.request_date
    || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());
  if (data.scheduled_date && data.scheduled_date < effectiveTransferDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['scheduled_date'],
      message: 'Scheduled transfer date cannot be earlier than the transfer date.'
    });
  }
  if (['HIGH', 'URGENT'].includes(data.priority)) {
    const remLen = (data.remarks || '').trim().length;
    if (remLen < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['remarks'],
        message: 'Provide a clear explanation (at least 8 characters in remarks) for HIGH or URGENT priority transfers.'
      });
    }
  }
});

const updateTransferSchema = z.object({
  destination: z.union([z.string().trim().min(1).max(255), z.number().int().positive()]).transform(val => String(val).trim()).optional(),
  to_prison_id: z.union([z.string().trim().min(1), z.number().int().positive()]).transform(val => String(val).trim()).optional(),
  request_date: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || isValidIsoDate(val),
    { message: 'Transfer date must be a valid YYYY-MM-DD date.' }
  ),
  scheduled_date: optionalTrimmedString(20).refine(
    val => val === null || val === undefined || isValidIsoDate(val),
    { message: 'Scheduled date must be a valid YYYY-MM-DD date.' }
  ),
  transfer_reason: z.string().trim().min(3).max(255).optional(),
  transfer_status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SCHEDULED', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  remarks: optionalTrimmedString(1000)
}).superRefine((data, ctx) => {
  if (data.request_date && data.scheduled_date && data.scheduled_date < data.request_date) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['scheduled_date'],
      message: 'Scheduled transfer date cannot be earlier than the transfer date.'
    });
  }
});

const scheduleTransferSchema = z.object({
  scheduled_date: z.string().trim().refine(isValidIsoDate, {
    message: 'A valid scheduled date (YYYY-MM-DD) is required.'
  }),
  remarks: optionalTrimmedString(1000)
});

const transferActionRemarksSchema = z.object({
  remarks: optionalTrimmedString(1000)
});

const transferFilterQuerySchema = z.object({
  direction: z.enum(['ALL', 'OUTGOING', 'INCOMING']).optional(),
  search: z.string().max(100).optional(),
  transfer_status: z.string().max(100).optional(),
  priority: z.string().max(20).optional(),
  from_prison_id: z.string().max(30).optional(),
  destination: z.string().max(255).optional(),
  to_prison_id: z.string().max(30).optional(),
  request_date_from: z.string().max(20).optional(),
  request_date_to: z.string().max(20).optional(),
  scheduled_date_from: z.string().max(20).optional(),
  scheduled_date_to: z.string().max(20).optional(),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional()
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
  updateVisitorSchema,
  updateVisitorStatusSchema,
  updateVisitorVerificationSchema,
  visitorFilterQuerySchema,
  createVisitSchema,
  updateVisitSchema,
  visitFilterQuerySchema,
  createIncidentSchema,
  updateIncidentSchema,
  incidentFilterQuerySchema,
  requestTransferSchema,
  updateTransferSchema,
  scheduleTransferSchema,
  transferActionRemarksSchema,
  transferFilterQuerySchema,
  createCellSchema,
  updateCellSchema
};
