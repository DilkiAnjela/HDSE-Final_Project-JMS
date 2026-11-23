const readline = require('readline');
const pool = require('../src/config/database');
const { hashPassword, validatePasswordStrength } = require('../src/services/passwordService');
const { encryptSecret } = require('../src/utils/cryptoUtils');
const { createMfaRecoveryCodes } = require('../src/services/twoFactorService');
const otplib = require('otplib');
const qrcode = require('qrcode-terminal');
const { logAuditEvent } = require('../src/services/auditService');

const authenticator = otplib.authenticator || otplib.default?.authenticator || otplib;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function prompt(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

async function runBootstrap() {
  console.log('\n======================================================');
  console.log(' SMART JAIL MANAGEMENT SYSTEM - INITIAL ADMIN SETUP');
  console.log('======================================================\n');

  try {
    // 1. Check if a SYSTEM_ADMIN already exists
    const [existingAdmins] = await pool.query(
      "SELECT user_id, username FROM useraccount WHERE role = 'SYSTEM_ADMIN' LIMIT 1"
    );

    if (existingAdmins.length > 0) {
      console.log(`[INFO] A System Administrator account ('${existingAdmins[0].username}') already exists.`);
      console.log('Bootstrap is disabled to prevent unauthorized account creation or credential overwrite.\n');
      process.exit(0);
    }

    console.log('No administrator account found. Setting up the initial System Administrator...\n');

    // 2. Collect input
    const username = (await prompt('Administrator Username: ')).trim();
    if (!username || username.length < 3) {
      console.error('\nError: Username must be at least 3 characters.');
      process.exit(1);
    }

    const fullName = (await prompt('Administrator Full Name: ')).trim();
    if (!fullName) {
      console.error('\nError: Full Name is required.');
      process.exit(1);
    }

    const nic = (await prompt('NIC Number (e.g., 198512345678 or 851234567V): ')).trim();
    if (!nic) {
      console.error('\nError: NIC is required.');
      process.exit(1);
    }

    const email = (await prompt('Official Email Address: ')).trim();
    const phone = (await prompt('Contact Phone Number: ')).trim();

    const password = await prompt('Master Password (min 8 chars, Upper, Lower, Number, Special): ');
    const strength = validatePasswordStrength(password);
    if (!strength.isValid) {
      console.error(`\nError: ${strength.error}`);
      process.exit(1);
    }

    const confirmPassword = await prompt('Confirm Password: ');
    if (password !== confirmPassword) {
      console.error('\nError: Passwords do not match.');
      process.exit(1);
    }

    console.log('\n[1/4] Generating Argon2id password hash...');
    const passwordHash = await hashPassword(password);

    console.log('[2/4] Generating Google Authenticator TOTP credentials...');
    const totpSecret = otplib.generateSecret ? otplib.generateSecret() : authenticator.generateSecret();
    const otpauthUrl = typeof otplib.generateURI === 'function'
      ? otplib.generateURI({ issuer: 'Smart Jail Management System', label: username, secret: totpSecret })
      : authenticator.keyuri(username, 'Smart Jail Management System', totpSecret);
    const encryptedSecret = encryptSecret(totpSecret);

    console.log('[3/4] Writing administrator and staff records to database...');
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      // Insert into staff
      const staffNumber = `ADM-${Date.now().toString().slice(-4)}`;
      const [staffRes] = await connection.execute(
        `INSERT INTO staff (
          staff_number, full_name, NIC, date_of_birth, gender,
          designation, department, phone, email, date_joined, status
        ) VALUES (?, ?, ?, '1985-01-01', 'OTHER', 'System Administrator', 'IT & Security', ?, ?, CURDATE(), 'ACTIVE')`,
        [staffNumber, fullName, nic, phone || null, email || null]
      );
      const staffId = staffRes.insertId;

      // Insert into useraccount
      const [userRes] = await connection.execute(
        `INSERT INTO useraccount (
          staff_id, username, password_hash, role,
          two_factor_enabled, two_factor_secret_encrypted,
          failed_login_attempts, locked_until, account_status, created_at
        ) VALUES (?, ?, ?, 'SYSTEM_ADMIN', 1, ?, 0, NULL, 'ACTIVE', NOW())`,
        [staffId, username, passwordHash, encryptedSecret]
      );
      const userId = userRes.insertId;

      await connection.commit();

      // Generate single-use recovery codes
      const recoveryCodes = await createMfaRecoveryCodes(userId);

      // Audit Log
      await logAuditEvent({
        userId,
        actionType: 'SYSTEM_ADMIN_INITIAL_BOOTSTRAP',
        details: { username, staffNumber, staffId }
      });

      console.log('\n[4/4] Setup Complete!\n');
      console.log('======================================================');
      console.log(` Administrator Account Created: ${username}`);
      console.log(` Staff Number: ${staffNumber} | Staff ID: ${staffId}`);
      console.log('======================================================\n');
      console.log('Scan the QR code below using Google Authenticator:');
      
      qrcode.generate(otpauthUrl, { small: true });

      console.log('\nOr enter this Secret Key manually: ' + totpSecret);
      console.log('\nIMPORTANT: Save these single-use emergency recovery codes securely:');
      recoveryCodes.forEach((code, idx) => {
        console.log(`  [${idx + 1}] ${code}`);
      });
      console.log('\nYou can now log in at http://localhost:5173/login\n');

    } catch (dbErr) {
      await connection.rollback();
      throw dbErr;
    } finally {
      connection.release();
    }

  } catch (err) {
    console.error('\nBootstrap Error:', err.message);
  } finally {
    rl.close();
    process.exit(0);
  }
}

runBootstrap();
