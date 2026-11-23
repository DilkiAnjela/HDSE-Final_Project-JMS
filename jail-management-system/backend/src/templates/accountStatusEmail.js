'use strict';

/**
 * Generates an email notifying a staff member of an administrative status change (Disabled, Suspended, etc.)
 */
function generateAccountStatusChangeEmail({ fullName, username, status, remarks = null }) {
  const subject = 'Your JMS Account Status Has Changed';

  const text = `Dear ${fullName},

This is an official administrative notice regarding your Smart Jail Management System account (${username}).

Current Account Status: ${status}

If you believe this action was taken in error or require reinstatement, please contact your institutional system administrator.

Department of Prisons, Sri Lanka`;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #F4F7F9; margin: 0; padding: 24px; color: #1F2933; }
    .card { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #D9E2E8; padding: 36px; box-shadow: 0 4px 16px rgba(18,48,74,0.06); }
    .header { border-bottom: 2px solid #DC2626; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #12304A; }
    .status-box { background-color: #FEF2F2; border: 1px solid #FCA5A5; color: #991B1B; padding: 14px; border-radius: 8px; margin: 20px 0; font-weight: 600; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="title">Administrative Notice &mdash; Account Status Update</div>
    </div>
    <p>Dear <strong>${fullName}</strong>,</p>
    <p>Please be advised that your access status on the Smart Jail Management System has been updated by the administration.</p>
    
    <div class="status-box">
      Updated Status: ${status}
    </div>

    <p><strong>Account:</strong> <code>${username}</code></p>
    ${remarks ? `<p><strong>Administrative Note:</strong> ${remarks}</p>` : ''}
    <p>Active sessions associated with this account have been terminated. For clarification or assistance, please contact the Department of Prisons Administrative Division.</p>

    <div class="footer">
      Department of Prisons, Sri Lanka &mdash; Security Operations
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

module.exports = { generateAccountStatusChangeEmail };
