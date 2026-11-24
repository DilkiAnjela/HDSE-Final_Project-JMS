/**
 * Institutional Frontend Form Validation Helpers
 */

export function validateRequired(value, fieldLabel = 'This field') {
  if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) {
    return `${fieldLabel} is required.`;
  }
  return null;
}

export function validateEmail(email) {
  if (!email || !email.trim()) return null; // Optional unless combined with required
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateNIC(nic) {
  if (!nic || !nic.trim()) return null;
  // Sri Lankan NIC: 9 digits followed by V/X or modern 12 digits
  const oldNicRegex = /^[0-9]{9}[vVxX]$/;
  const newNicRegex = /^[0-9]{12}$/;
  const trimmed = nic.trim();
  if (!oldNicRegex.test(trimmed) && !newNicRegex.test(trimmed)) {
    return 'Please enter a valid National Identity Card (NIC) number (e.g. 198812345678 or 881234567V).';
  }
  return null;
}

export function validatePhone(phone) {
  if (!phone || !phone.trim()) return null;
  const phoneRegex = /^[0-9+() -]{9,20}$/;
  if (!phoneRegex.test(phone.trim())) {
    return 'Please enter a valid telephone contact number.';
  }
  return null;
}

export function validatePositiveInteger(value, fieldLabel = 'Value') {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return `${fieldLabel} must be a positive whole number.`;
  }
  return null;
}

export function validateDateNotFuture(dateStr, fieldLabel = 'Date') {
  if (!dateStr) return null;
  const inputDate = new Date(dateStr);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (isNaN(inputDate.getTime())) {
    return `Please enter a valid date for ${fieldLabel.toLowerCase()}.`;
  }
  if (inputDate > today) {
    return `${fieldLabel} cannot be a future date.`;
  }
  return null;
}
