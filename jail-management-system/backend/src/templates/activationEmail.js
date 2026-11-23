function generateActivationEmail({ fullName, username, activationUrl }) {
  const subject = 'Activate Your Smart Jail Management System Account';

  const text = `Dear ${fullName},

Your Smart Jail Management System account has been created.
Username: ${username}

Please activate your account using the secure link below:
${activationUrl}

This link expires in 30 minutes.
During activation you will create your own password and configure Google Authenticator.

If you did not expect this email, contact your system administrator.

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
    .logo-text { font-size: 20px; font-weight: 700; color: #12304A; letter-spacing: 0.5px; }
    .title { font-size: 18px; font-weight: 600; color: #12304A; margin-bottom: 16px; }
    .btn { display: inline-block; background-color: #12304A; color: #FFFFFF !important; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
    .footer { font-size: 12px; color: #667085; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .highlight { background-color: #F0F7F9; border-left: 4px solid #6FB8C8; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-text">SMART JAIL MANAGEMENT SYSTEM</div>
    </div>
    <div class="title">Account Activation Invitation</div>
    <p>Dear <strong>${fullName}</strong>,</p>
    <p>Your Smart Jail Management System account has been created.</p>
    
    <div class="highlight">
      <strong>Username:</strong> ${username}
    </div>

    <p>Please activate your account using the secure link below:</p>
    <div>
      <a href="${activationUrl}" class="btn" target="_blank">Activate Account</a>
    </div>

    <p style="color: #667085; font-size: 13px;"><em>This link expires in 30 minutes.</em></p>
    <p>During activation you will create your own password and configure Google Authenticator.</p>
    <p>If you did not expect this email, contact your system administrator immediately.</p>
    
    <div class="footer">
      Regards,<br>
      <strong>Smart Jail Management System</strong>
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

module.exports = { generateActivationEmail };


