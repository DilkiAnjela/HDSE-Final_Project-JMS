'use strict';

/**
 * Generates an account invitation email for System Administrators
 */
function generateAdminInvitationEmail({ fullName, username, activationUrl }) {
  const subject = 'Your JMS Administrator Account Invitation';

  const text = `Dear ${fullName},

An administrative user account has been authorized for you on the Smart Jail Management System (JMS).

Username: ${username}
Role: SYSTEM_ADMIN

To activate your administrative credentials:
${activationUrl}

This link is valid for 24 hours. Mandatory Two-Factor Authentication (TOTP) is required.

Department of Prisons, Sri Lanka`;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background-color: #7C2D12; color: #FED7AA; font-size: 11px; font-weight: 700; letter-spacing: 1px; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; margin-bottom: 16px; }
    .details { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .details p { margin: 6px 0; font-size: 13px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">ELEVATED PRIVILEGES &mdash; SYSTEM ADMINISTRATION</div>
      <div class="title">System Administrator Account Invitation</div>
    </div>
    <p>Dear Administrator <strong>${fullName}</strong>,</p>
    <p>You have been granted System Administrator access to the Smart Jail Management System.</p>
    
    <div class="details">
      <p><strong>Username:</strong> <code>${username}</code></p>
      <p><strong>Role:</strong> SYSTEM_ADMIN</p>
    </div>

    <p>Please click the button below to initialize your credentials:</p>
    <div>
      <a href="${activationUrl}" class="btn" target="_blank">Activate Administrator Account</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">This link is valid for <strong>24 hours</strong>. Mandatory Google Authenticator 2FA setup must be completed.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Security Operations
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

module.exports = { generateAdminInvitationEmail };
