'use strict';

/**
 * Generates an account invitation email tailored for Prison Officers
 */
function generateOfficerInvitationEmail({ fullName, username, prisonName = 'Department of Prisons Facility', activationUrl }) {
  const subject = 'Your Smart Jail Management System Account Invitation';

  const text = `Dear ${fullName},

You have been appointed as a Prison Officer in the Smart Jail Management System (JMS).

Assigned Facility: ${prisonName}
Username: ${username}

To activate your account and establish access to your custodial duties:
${activationUrl}

Security Notes:
- This link is single-use and will expire in 24 hours.
- You will be required to create a compliant password (minimum 12 characters) and configure Google Authenticator (TOTP).
- Never share your credentials or two-factor authentication codes.

Department of Prisons, Sri Lanka`;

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
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">DEPARTMENT OF PRISONS, SRI LANKA</div>
      <div class="title">Prison Officer Account Invitation</div>
    </div>
    <p>Dear Officer <strong>${fullName}</strong>,</p>
    <p>An official Prison Officer account has been authorized for you on the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Assigned Facility:</strong> ${prisonName}</p>
      <p><strong>Username:</strong> <code style="color: #12304A; font-weight: 600;">${username}</code></p>
      <p><strong>Authorized Role:</strong> PRISON_OFFICER (Custodial Operations)</p>
    </div>

    <p>To initialize your operational account, please click the secure activation button below:</p>
    <div>
      <a href="${activationUrl}" class="btn" target="_blank">Activate Prison Officer Account</a>
    </div>

    <div class="notice">
      <strong>Important Security Instructions:</strong>
      <ul style="margin: 6px 0 0 16px; padding: 0;">
        <li>This single-use link expires in <strong>24 hours</strong>.</li>
        <li>You will establish a strong 12+ character password.</li>
        <li>Enrollment with <strong>Google Authenticator</strong> is mandatory before dashboard access is permitted.</li>
      </ul>
    </div>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal<br>
      <em>This is an automated notification. Do not reply directly to this email.</em>
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

module.exports = { generateOfficerInvitationEmail };
