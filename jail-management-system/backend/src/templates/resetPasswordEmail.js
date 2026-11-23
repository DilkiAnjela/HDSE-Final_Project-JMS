'use strict';

/**
 * Generates email content for password reset requests matching the JMS design guidelines
 * @param {Object} params
 * @param {string} [params.fullName]
 * @param {string} [params.username]
 * @param {string} params.resetUrl
 * @returns {{subject: string, text: string, html: string}}
 */
function generateResetPasswordEmail({ fullName, username, resetUrl }) {
  const subject = 'Smart Jail Management System - Password Reset Request';
  const displayName = fullName ? fullName : (username ? username : 'User');

  const text = `Dear ${displayName},

We received a request to reset your Smart Jail Management System account password.

Click the button below to create a new password:
${resetUrl}

This link will expire in 15 minutes and can only be used once.

If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.

Regards,
Smart Jail Management System Administration`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body { font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 20px rgba(18, 48, 74, 0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .sub-title { font-size: 13px; color: #667085; margin-top: 4px; }
    .content p { font-size: 15px; line-height: 1.6; color: #334155; margin: 16px 0; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; letter-spacing: 0.5px; transition: background-color 0.2s ease; }
    .notice { font-size: 13px; color: #64748B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 16px; margin: 20px 0; }
    .footer { font-size: 13px; color: #64748B; margin-top: 32px; border-top: 1px solid #E2E8F0; padding-top: 20px; }
    .security-note { font-size: 12px; color: #94A3B8; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
      <div class="sub-title">Department of Prisons &bull; Secure Authentication Service</div>
    </div>
    <div class="content">
      <p>Dear ${displayName},</p>
      <p>We received a request to reset your Smart Jail Management System account password.</p>
      <p>Click the button below to create a new password.</p>
      <div class="btn-container">
        <a href="${resetUrl}" class="btn" target="_blank" rel="noopener noreferrer">RESET PASSWORD</a>
      </div>
      <div class="notice">
        <strong>Important:</strong> This link will expire in 15 minutes and can only be used once.
      </div>
      <p>If you did not request this password reset, please ignore this email. Your existing password will remain unchanged.</p>
    </div>
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System Administration</strong>
      <div class="security-note">
        This is an automated system notification. Please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

module.exports = { generateResetPasswordEmail };
