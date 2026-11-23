const pool = require('../config/database');
const { getTransporter, getMailFrom } = require('../config/mail');
require('dotenv').config();

let workerInterval = null;

async function processPendingEmails() {
  try {
    const [pendingEmails] = await pool.query(
      `SELECT * FROM email_outbox 
       WHERE status = 'PENDING' AND attempts < 5 
       ORDER BY created_at ASC LIMIT 10`
    );

    if (pendingEmails.length === 0) return;

    const transporter = getTransporter();
    const from = getMailFrom();

    for (const item of pendingEmails) {
      // Atomically claim this record to prevent duplicate transmission by concurrent workers
      const [claim] = await pool.execute(
        `UPDATE email_outbox SET status = 'PROCESSING' WHERE id = ? AND status = 'PENDING'`,
        [item.id]
      );
      if (claim.affectedRows === 0) continue; // Already claimed by another process

      try {
        const info = await transporter.sendMail({
          from,
          to: item.recipient,
          subject: item.subject,
          text: item.body_text,
          html: item.body_html
        });

        await pool.execute(
          `UPDATE email_outbox SET status = 'SENT', attempts = attempts + 1, sent_at = NOW(), error_message = NULL
           WHERE id = ?`,
          [item.id]
        );
      } catch (err) {
        await pool.execute(
          `UPDATE email_outbox SET status = 'FAILED', attempts = attempts + 1, error_message = ?
           WHERE id = ?`,
          [err.message ? err.message.slice(0, 500) : 'Worker delivery failure', item.id]
        );
      }
    }
  } catch (err) {
    console.error('[EmailWorker] Outbox processing error:', err.message);
  }
}

function startEmailOutboxWorker(intervalMs = 60000) {
  if (workerInterval) return;
  workerInterval = setInterval(processPendingEmails, intervalMs);
}

function stopEmailOutboxWorker() {
  if (workerInterval) {
    clearInterval(workerInterval);
    workerInterval = null;
  }
}

module.exports = {
  processPendingEmails,
  startEmailOutboxWorker,
  stopEmailOutboxWorker
};
