'use strict';
const nodemailer = require('nodemailer');
require('dotenv').config();

let transporter = null;
let _cachedUser = null;
let _cachedPass = null;
let _cachedHost = null;
let _cachedPort = null;

function getMailFrom() {
  return process.env.MAIL_FROM || process.env.SMTP_FROM || `Smart Jail Management System <${process.env.SMTP_USER || 'noreply@jail.gov.lk'}>`;
}

function getTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD || '';
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  // Rebuild transporter only if credentials or config changed
  if (transporter && _cachedUser === user && _cachedPass === pass && _cachedHost === host && _cachedPort === port) {
    return transporter;
  }

  if (!user || !pass) {
    console.warn(
      '[Mail] SMTP_USER or SMTP_PASS/SMTP_PASSWORD is not set in backend/.env. ' +
      'Email delivery will fail until credentials are configured.'
    );
  }

  const isGmail = host.includes('gmail.com');

  const config = isGmail
    ? {
        service: 'gmail',
        auth: user && pass ? { user, pass } : undefined,
        tls: {
          rejectUnauthorized: false
        }
      }
    : {
        host,
        port,
        secure,
        ...(user && pass
          ? {
              auth: { user, pass },
              ...(port === 587
                ? {
                    requireTLS: true
                  }
                : {})
            }
          : {}),
        tls: {
          rejectUnauthorized: false
        }
      };

  transporter = nodemailer.createTransport(config);
  _cachedUser = user;
  _cachedPass = pass;
  _cachedHost = host;
  _cachedPort = port;
  return transporter;
}

/** Forces cached transporter to rebuild on next call (after .env changes). */
function resetTransporter() {
  transporter = null;
  _cachedUser = null;
  _cachedPass = null;
  _cachedHost = null;
  _cachedPort = null;
}

module.exports = { getTransporter, resetTransporter, getMailFrom };
