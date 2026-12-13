export const CASE_TYPE_OPTIONS = [
  { value: 'MAGISTRATE_COURT', label: 'Magistrate Court' },
  { value: 'HIGH_COURT', label: 'High Court' },
  { value: 'DISTRICT_COURT', label: 'District Court' },
  { value: 'COURT_OF_APPEAL', label: 'Court of Appeal' },
  { value: 'SUPREME_COURT', label: 'Supreme Court' }
];

export const CASE_CATEGORY_OPTIONS = [
  { value: 'CRIMINAL', label: 'Criminal' },
  { value: 'BAIL', label: 'Bail Application' },
  { value: 'APPEAL', label: 'Appeal' },
  { value: 'REMAND_REVIEW', label: 'Remand Review' },
  { value: 'CIVIL', label: 'Civil' }
];

export const CASE_STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Open' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'PENDING_HEARING', label: 'Pending Hearing' },
  { value: 'HEARING_COMPLETED', label: 'Hearing Completed' },
  { value: 'PENDING_ORDER', label: 'Pending Order' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'ARCHIVED', label: 'Archived' }
];

export const LEGAL_STATUS_OPTIONS = [
  { value: 'REMAND', label: 'Remand' },
  { value: 'PENDING_HEARING', label: 'Pending Hearing' },
  { value: 'CONVICTED', label: 'Convicted' },
  { value: 'UNDER_APPEAL', label: 'Under Appeal' },
  { value: 'BAIL_GRANTED', label: 'Bail Granted' },
  { value: 'ACQUITTED', label: 'Acquitted' },
  { value: 'RELEASED', label: 'Released' }
];

export const BAIL_STATUS_OPTIONS = [
  { value: 'NOT_APPLICABLE', label: 'Not Applicable' },
  { value: 'ELIGIBLE', label: 'Eligible' },
  { value: 'APPLIED', label: 'Applied' },
  { value: 'GRANTED', label: 'Granted' },
  { value: 'DENIED', label: 'Denied' },
  { value: 'REVOKED', label: 'Revoked' }
];

export const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' }
];

export const HEARING_TYPE_OPTIONS = [
  { value: 'INITIAL_HEARING', label: 'Initial Hearing' },
  { value: 'TRIAL', label: 'Trial' },
  { value: 'BAIL_APPLICATION', label: 'Bail Application' },
  { value: 'REMAND_EXTENSION', label: 'Remand Extension' },
  { value: 'APPEAL', label: 'Appeal' },
  { value: 'SENTENCING', label: 'Sentencing' },
  { value: 'MENTION', label: 'Mention / Calling' }
];

export const HEARING_STATUS_OPTIONS = [
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'POSTPONED', label: 'Postponed' },
  { value: 'AWAITING_OUTCOME', label: 'Awaiting Outcome' },
  { value: 'CANCELLED', label: 'Cancelled' }
];

export const ATTENDANCE_MODE_OPTIONS = [
  { value: 'PHYSICAL', label: 'Physical Production' },
  { value: 'VIRTUAL_VIDEO', label: 'Virtual / Video Link' },
  { value: 'COUNSEL_ONLY', label: 'Counsel Representation Only' }
];

export const DOCUMENT_TYPE_OPTIONS = [
  { value: 'COURT_ORDER', label: 'Court Order' },
  { value: 'BAIL_ORDER', label: 'Bail Order' },
  { value: 'WARRANT', label: 'Warrant' },
  { value: 'APPEAL', label: 'Appeal Petition' },
  { value: 'CHARGE_SHEET', label: 'Charge Sheet' },
  { value: 'VERDICT', label: 'Judicial Verdict' },
  { value: 'AFFIDAVIT', label: 'Affidavit' },
  { value: 'OTHER', label: 'Other Legal Filing' }
];

export const DOCUMENT_STATUS_OPTIONS = [
  { value: 'VERIFIED', label: 'Verified' },
  { value: 'PENDING_REVIEW', label: 'Pending Review' },
  { value: 'REJECTED', label: 'Rejected' }
];

export const LEGAL_REPORT_TYPES = [
  {
    value: 'LEGAL_CASE_SUMMARY',
    label: 'Legal Case Summary Report',
    description: 'Comprehensive breakdown of all court cases registered in your assigned prison.',
    exportType: 'COURT_CASES'
  },
  {
    value: 'ACTIVE_PENDING_CASES',
    label: 'Active and Pending Cases Report',
    description: 'Open, under-review, and pending-order cases prioritized by urgency and hearing date.',
    exportType: 'COURT_CASES'
  },
  {
    value: 'COURT_HEARINGS_REPORT',
    label: 'Court Hearing Report',
    description: 'Full chronological register of court appearances, courtrooms, and recorded outcomes.',
    exportType: 'COMPLETED_HEARINGS'
  },
  {
    value: 'UPCOMING_HEARINGS',
    label: 'Upcoming Hearing Report',
    description: 'Scheduled future court productions requiring inmate escort coordination.',
    exportType: 'UPCOMING_HEARINGS'
  },
  {
    value: 'COMPLETED_CASES',
    label: 'Completed Cases Report',
    description: 'Closed and archived judicial proceedings with final sentencing notes.',
    exportType: 'SENTENCE_SUMMARY'
  },
  {
    value: 'LEGAL_DOCUMENTS_REPORT',
    label: 'Legal Documents Report',
    description: 'Registry of archived warrants, court orders, bail orders, and verification statuses.',
    exportType: 'COURT_ORDERS'
  }
];

export const ALLOWED_UPLOAD_EXTENSIONS = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'];
export const ALLOWED_UPLOAD_MIMES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png'
];
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatDateInput(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
}

export function formatFileSize(bytes) {
  const num = Number(bytes);
  if (!num || num <= 0) return 'Record Only';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export function getCaseStatusBadge(status) {
  switch (status) {
    case 'OPEN':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'UNDER_REVIEW':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'PENDING_HEARING':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'HEARING_COMPLETED':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'PENDING_ORDER':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'CLOSED':
    case 'ARCHIVED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getPriorityBadge(priority) {
  switch (priority) {
    case 'URGENT':
      return 'bg-red-100 text-red-700 border-red-200';
    case 'HIGH':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'MEDIUM':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function getHearingStatusBadge(status, isOverdue = false) {
  if (isOverdue) {
    return 'bg-red-100 text-red-700 border-red-300';
  }
  switch (status) {
    case 'SCHEDULED':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'COMPLETED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'POSTPONED':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'AWAITING_OUTCOME':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'CANCELLED':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getDocumentStatusBadge(status) {
  switch (status) {
    case 'VERIFIED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'PENDING_REVIEW':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'REJECTED':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function formatEnumLabel(value) {
  if (!value) return '—';
  return String(value)
    .toLowerCase()
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
