'use strict';

/**
 * Generates an email confirming full activation of an account (after password + TOTP setup)
 */
function generateActivationConfirmationEmail({ fullName, username, role, loginUrl = 'http://localhost:5173/login' }) {
  const subject = 'Your JMS Account Is Now Active';

  const text = `Dear ${fullName},

Your Smart Jail Management System account (${username}) has been successfully activated.

Assigned Role: ${role}
Status: ACTIVE (Two-Factor Authentication Configured)

You can now sign in using your credentials and Google Authenticator:
${loginUrl}

Security Reminder:
Never reveal your password or Google Authenticator codes to anyone.

Department of Prisons, Sri Lanka`;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #059669; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .success-badge { display: inline-block; background-color: #ECFDF5; color: #065F46; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 6px; margin: 16px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Account Activation Complete</div>
    </div>
    <p>Dear <strong>${fullName}</strong>,</p>
    <p>Congratulations. Your Smart Jail Management System account has been fully activated with two-factor authentication.</p>
    
    <div class="success-badge">
      &#10004; Account Status: ACTIVE &bull; Role: ${role}
    </div>

    <p><strong>Username:</strong> <code>${username}</code></p>
    
    <div>
      <a href="${loginUrl}" class="btn" target="_blank">Proceed to Sign In</a>
    </div>

    <p style="font-size: 13px; color: #64748B;">For security, keep your Google Authenticator device accessible for all future logins.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Central Correctional Management Portal
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

module.exports = { generateActivationConfirmationEmail };
