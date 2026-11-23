function generateSecurityNotificationEmail({ fullName, username, action, ipAddress, userAgent }) {
  const subject = `Security Alert: ${action} - Smart Jail Management System`;

  const text = `Dear ${fullName},

This is a security notification for your Smart Jail Management System account (${username}).

Action: ${action}
Timestamp: ${new Date().toUTCString()}
IP Address: ${ipAddress || 'Not recorded'}

If you performed this action, no further steps are necessary.
If you did NOT authorize this change, please contact system administration immediately.

Regards,
Smart Jail Management System`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 8px; border: 1px solid #D9E2E8; padding: 32px; box-shadow: 0 4px 12px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #12304A; padding-bottom: 16px; margin-bottom: 24px; }
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .info-box { background-color: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 6px; padding: 16px; margin: 16px 0; font-size: 14px; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .warning { background-color: #FEF3F2; border-left: 4px solid #C0392B; padding: 12px 16px; margin: 16px 0; font-size: 13px; color: #991B1B; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Security Notification</div>
    <p>Dear <strong>${fullName}</strong>,</p>
    <p>A sensitive security action was recently processed on your account:</p>

    <div class="info-box">
      <strong>Action:</strong> ${action}<br>
      <strong>Time:</strong> ${new Date().toISOString()}<br>
      <strong>IP Address:</strong> ${ipAddress || 'Unknown'}<br>
      <strong>Client:</strong> ${userAgent || 'Unknown'}
    </div>

    <div class="warning">
      If you performed this action, no further steps are required. If you did not perform this action, please alert system security immediately.
    </div>

    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

module.exports = { generateSecurityNotificationEmail };
