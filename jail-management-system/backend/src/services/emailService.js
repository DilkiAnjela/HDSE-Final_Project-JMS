'use strict';
const pool = require('../config/database');
const { getTransporter, getMailFrom } = require('../config/mail');
const { generateNextCode } = require('./idGeneratorService');
require('dotenv').config();

/**
 * Sends an email and persists the attempt in email_outbox.
 *
 * @param {Object} params
 * @param {string} params.to
 * @param {string} params.subject
 * @param {string} params.html
 * @param {string} [params.text]
 * @returns {Promise<{success: boolean, outboxId: number, messageId?: string}>}
 */
async function sendEmail({ to, subject, html, text = '' }) {
  const from = getMailFrom();
  const smtpUser = process.env.SMTP_USER || '';
  const smtpPass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD || '';

  if (!smtpUser || !smtpPass) {
    const cfgErr = 'SMTP credentials not configured (SMTP_USER or SMTP_PASS/SMTP_PASSWORD missing in .env).';
    console.error(`[EmailService] ${cfgErr}`);

    // Log the failed attempt to the outbox
    try {
      const failId = await generateNextCode('EMAIL_OUTBOX');
      await pool.execute(
        `INSERT INTO email_outbox (id, recipient, subject, body_html, body_text, status, attempts, error_message, created_at)
         VALUES (?, ?, ?, ?, ?, 'FAILED', 0, ?, NOW())`,
        [failId, to, subject, html, text, cfgErr.slice(0, 500)]
      );
    } catch (dbErr) {
      console.warn('[EmailService] Could not log to email_outbox:', dbErr.message);
    }

    throw new Error(cfgErr);
  }

  // Insert into email_outbox with SENDING status
  const outboxId = await generateNextCode('EMAIL_OUTBOX');
  await pool.execute(
    `INSERT INTO email_outbox (id, recipient, subject, body_html, body_text, status, attempts, created_at)
     VALUES (?, ?, ?, ?, ?, 'SENDING', 0, NOW())`,
    [outboxId, to, subject, html, text]
  );

  // Attempt SMTP delivery
  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({ from, to, subject, text, html });

    // Mark SENT
    await pool.execute(
      `UPDATE email_outbox SET status = 'SENT', attempts = attempts + 1, sent_at = NOW(), error_message = NULL
       WHERE id = ?`,
      [outboxId]
    );

    console.log(`[EmailService] Email sent successfully to ${to} (MessageId: ${info.messageId})`);
    return { success: true, outboxId, messageId: info.messageId };
  } catch (error) {
    const errorMsg = (error.message || 'SMTP delivery failure').slice(0, 500);
    console.error(`[EmailService] Failed to deliver email to ${to}:`, errorMsg);

    await pool.execute(
      `UPDATE email_outbox SET status = 'FAILED', attempts = attempts + 1, error_message = ?
       WHERE id = ?`,
      [errorMsg, outboxId]
    );

    throw error;
  }
}

/**
 * Retries a failed outbox record by ID.
 * @param {number} outboxId
 */
async function retryOutboxEmail(outboxId) {
  const [rows] = await pool.execute('SELECT * FROM email_outbox WHERE id = ?', [outboxId]);
  if (rows.length === 0) throw new Error('Outbox record not found');
  const record = rows[0];
  return sendEmail({
    to: record.recipient,
    subject: record.subject,
    html: record.body_html,
    text: record.body_text
  });
}

module.exports = { sendEmail, retryOutboxEmail };
