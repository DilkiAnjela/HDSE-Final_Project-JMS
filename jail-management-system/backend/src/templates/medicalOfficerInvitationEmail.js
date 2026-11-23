'use strict';

/**
 * Generates an account invitation email tailored for Medical Officers
 */
function generateMedicalOfficerInvitationEmail({ fullName, username, prisonName = 'Welikada Prison Medical Infirmary', activationUrl }) {
  const subject = 'Your Smart Jail Management System Medical Officer Account Invitation';

  const text = `Dear Medical Officer ${fullName},

You have been appointed as a Medical Officer in the Smart Jail Management System (JMS).

Assigned Healthcare Facility / Prison: ${prisonName}
Username: ${username}

To activate your account and access your clinical healthcare management portal:
${activationUrl}

Institutional Healthcare Security & Privacy Directives:
- This link is single-use and will expire in 24 hours.
- You are required to create a secure password (minimum 12 characters, uppercase, lowercase, numbers, and symbols).
- You must configure Google Authenticator (RFC 6238 TOTP) on your mobile device during first-time enrollment.
- All inmate medical records, clinical assessments, treatment histories, and medication orders are strictly confidential medical data.
- Access to clinical data is governed by institutional medical ethics and correctional health privacy policies.
- Never share your login credentials or multi-factor authentication tokens.

Department of Prisons, Sri Lanka
Health & Medical Services Directorate`;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #12304A; color: #6FB8C8; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .notice { font-size: 12px; color: #64748B; background: #FFFBEB; border: 1px solid #FDE68A; padding: 12px; border-radius: 6px; margin-top: 20px; }
    .confidentiality { font-size: 12px; color: #065F46; background: #ECFDF5; border: 1px solid #A7F3D0; padding: 12px; border-radius: 6px; margin-top: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Medical Officer Account Invitation</div>
    </div>
    <p>Dear Dr. <strong>${fullName}</strong>,</p>
    <p>An official Medical Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> ${prisonName}</p>
      <p><strong>Authorized Role:</strong> MEDICAL_OFFICER (Clinical & Inmate Healthcare Directorate)</p>
      <p><strong>Username:</strong> <code>${username}</code></p>
    </div>

    <p>Please click the button below to establish your secure institutional password and enroll in mandatory Google Authenticator (TOTP) two-factor protection:</p>

    <div style="text-align: center;">
      <a href="${activationUrl}" class="btn" target="_blank">Activate Medical Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0; padding-left: 20px;">
        <li>This single-use activation invitation is valid for <strong>24 hours</strong>.</li>
        <li>Your password must be at least 12 characters and contain uppercase, lowercase, numbers, and special characters.</li>
        <li>You will be required to scan a Google Authenticator QR code on your mobile device.</li>
      </ul>
    </div>

    <div class="confidentiality">
      <strong>Healthcare Data Confidentiality Notice:</strong><br>
      As a Medical Officer, you are bound by strict statutory and medical privacy standards governing patient-inmate clinical records, diagnosis, and treatment.
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Health & Medical Services Directorate<br>
      This is an automated institutional message. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

module.exports = { generateMedicalOfficerInvitationEmail };
