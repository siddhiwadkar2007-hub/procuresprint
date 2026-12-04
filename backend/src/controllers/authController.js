const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { pool, query } = require('../config/db');
const { recordAudit } = require('../services/auditService');
const { sendPasswordResetEmail } = require('../services/emailService');

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

async function getFullUserContext(user) {
  let department = null;
  let startup = null;

  if (user.role === 'government') {
    const depts = await query('SELECT * FROM government_departments WHERE user_id = ? LIMIT 1', [user.id]);
    department = depts[0] || null;
  } else if (user.role === 'startup') {
    const startups = await query('SELECT * FROM startup_profiles WHERE user_id = ? LIMIT 1', [user.id]);
    startup = startups[0] || null;
  }

  return {
    id: user.id,
    name: user.name,
    username: user.username || null,
    email: user.email,
    role: user.role,
    status: user.status,
    phone: user.phone,
    expertise_domain: user.expertise_domain,
    organization_name: user.organization_name,
    department,
    startup,
  };
}

async function register(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      organization_name,
      // Government optional fields
      department_name,
      ministry_or_agency,
      jurisdiction,
      designation,
      office_location,
      // Startup optional fields
      startup_name,
      industry_category,
      technologies,
      skills_capabilities,
      description,
      website_url,
      city_state,
    } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'Name, email, password, and role are required.' });
    }

    if (!['government', 'startup'].includes(role)) {
      return res.status(403).json({
        message: 'Public registration is only available for Government and Startup accounts. Admin and Expert accounts are provisioned by administrators.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const [existing] = await conn.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [email.trim().toLowerCase()]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const orgName =
      role === 'government'
        ? department_name || organization_name || `${name} Department`
        : startup_name || organization_name || `${name} Ventures`;

    await conn.beginTransaction();

    const [userRes] = await conn.execute(
      `INSERT INTO users (name, email, password_hash, role, status, phone, organization_name)
       VALUES (?, ?, ?, ?, 'active', ?, ?)`,
      [name.trim(), email.trim().toLowerCase(), passwordHash, role, phone || null, orgName]
    );
    const userId = userRes.insertId;

    if (role === 'government') {
      await conn.execute(
        `INSERT INTO government_departments (user_id, department_name, ministry_or_agency, jurisdiction, designation, office_location, official_email)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          department_name || organization_name || `${name} Department`,
          ministry_or_agency || 'Public Innovation Department',
          jurisdiction || 'State / National',
          designation || 'Innovation Nodal Officer',
          office_location || 'India',
          email.trim().toLowerCase(),
        ]
      );
    } else if (role === 'startup') {
      await conn.execute(
        `INSERT INTO startup_profiles (
          user_id, startup_name, founder_name, contact_email, contact_phone,
          description, industry_category, technologies, skills_capabilities, website_url, city_state
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          startup_name || organization_name || `${name} Startup`,
          name.trim(),
          email.trim().toLowerCase(),
          phone || null,
          description || 'Innovative technology startup focused on public-sector problem solving.',
          industry_category || 'GovTech & Digital Governance',
          technologies || 'Node.js, React, REST APIs',
          skills_capabilities || 'Software Engineering, Pilot Implementation',
          website_url || null,
          city_state || 'India',
        ]
      );
    }

    await conn.commit();

    const [createdUsers] = await conn.execute('SELECT * FROM users WHERE id = ?', [userId]);
    const createdUser = createdUsers[0];
    const token = signToken(createdUser);
    const profile = await getFullUserContext(createdUser);

    await recordAudit({
      user: createdUser,
      action: 'USER_REGISTERED',
      entityType: 'user',
      entityId: userId,
      details: `Registered new ${role} account (${createdUser.email})`,
      req,
    });

    return res.status(201).json({
      message: 'Registration successful.',
      token,
      user: profile,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function login(req, res, next) {
  try {
    const { username, email, identifier, password, expected_role } = req.body;
    const loginKey = (username || identifier || email || '').trim().toLowerCase();
    if (!loginKey || !password) {
      return res.status(400).json({ message: 'Username and password are required.' });
    }

    const users = await query(
      'SELECT * FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1',
      [loginKey, loginKey]
    );
    if (!users.length) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const user = users[0];
    if (user.role === 'admin') {
      return res.status(403).json({
        message: 'Administrator accounts must sign in using the Admin role option or Admin Login portal.',
      });
    }

    if (expected_role && user.role !== expected_role) {
      return res.status(403).json({
        message: `This account belongs to the "${user.role}" role. Please select the matching role option.`,
      });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        message: `Your account status is "${user.status}". Please wait for administrator approval or contact support.`,
      });
    }

    const token = signToken(user);
    const profile = await getFullUserContext(user);

    await recordAudit({
      user,
      action: 'USER_LOGIN',
      entityType: 'user',
      entityId: user.id,
      details: `${user.role} user signed in (${user.username || user.email})`,
      req,
    });

    res.json({ token, user: profile });
  } catch (err) {
    next(err);
  }
}

async function adminLogin(req, res, next) {
  try {
    const { username, email, identifier, password } = req.body;
    const loginKey = (username || identifier || email || '').trim().toLowerCase();
    if (!loginKey || !password) {
      return res.status(400).json({ message: 'Administrator username and password are required.' });
    }

    const users = await query(
      'SELECT * FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1',
      [loginKey, loginKey]
    );
    if (!users.length) {
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    const user = users[0];
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. This portal is restricted to authorized administrators.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ message: 'Administrator account is not active.' });
    }

    const token = signToken(user);
    const profile = await getFullUserContext(user);

    await recordAudit({
      user,
      action: 'ADMIN_LOGIN',
      entityType: 'user',
      entityId: user.id,
      details: `Administrator signed in (${user.username || user.email})`,
      req,
    });

    res.json({ token, user: profile });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const profile = await getFullUserContext(req.user);
    res.json({ user: profile });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { current_password, new_password, confirm_password } = req.body;
    if (!current_password || !new_password || !confirm_password) {
      return res.status(400).json({ message: 'Current password, new password, and confirm password are required.' });
    }
    if (new_password !== confirm_password) {
      return res.status(400).json({ message: 'New password and confirm password do not match.' });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
    }

    const users = await query('SELECT id, name, email, role, password_hash FROM users WHERE id = ? LIMIT 1', [
      req.user.id,
    ]);
    if (!users.length) {
      return res.status(404).json({ message: 'User account not found.' });
    }

    const valid = await bcrypt.compare(current_password, users[0].password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

    await recordAudit({
      user: users[0],
      action: 'PASSWORD_CHANGED',
      entityType: 'user',
      entityId: req.user.id,
      details: `${users[0].role} user changed account password (${users[0].email})`,
      req,
    });

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ message: 'Please enter your registered email address.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const users = await query('SELECT id, name, email, role, status FROM users WHERE email = ? LIMIT 1', [
      normalizedEmail,
    ]);

    if (!users.length) {
      return res.json({
        message: 'If an account with that email exists, a password reset link has been sent via SMTP.',
      });
    }

    const user = users[0];
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))`,
      [user.id, tokenHash]
    );

    const requestOrigin = req.get('origin') || `${req.protocol}://${req.get('host')}`;
    const resetUrl = `${requestOrigin || config.frontendUrl}/reset-password?token=${rawToken}`;
    const emailResult = await sendPasswordResetEmail({
      toEmail: user.email,
      toName: user.name,
      resetUrl,
    });

    await recordAudit({
      user,
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'user',
      entityId: user.id,
      details: `SMTP password reset link dispatched to ${user.email} (${emailResult.mode})`,
      req,
    });

    res.json({
      message:
        emailResult.mode === 'configured_smtp'
          ? `Password reset link sent to ${user.email}. Check your inbox.`
          : `Password reset email dispatched via Ethereal Test SMTP (configure SMTP_USER/SMTP_PASS in backend/.env for real inbox delivery).`,
      previewUrl: emailResult.previewUrl || null,
    });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, new_password, confirm_password } = req.body;
    if (!token || !new_password || !confirm_password) {
      return res.status(400).json({ message: 'Reset token, new password, and confirm password are required.' });
    }
    if (new_password !== confirm_password) {
      return res.status(400).json({ message: 'New password and confirm password do not match.' });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
    const rows = await query(
      `SELECT prt.*, u.name, u.email, u.role
       FROM password_reset_tokens prt
       JOIN users u ON prt.user_id = u.id
       WHERE prt.token_hash = ? AND prt.used_at IS NULL AND prt.expires_at > NOW()
       LIMIT 1`,
      [tokenHash]
    );

    if (!rows.length) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired. Please request a new one.' });
    }

    const record = rows[0];
    const newHash = await bcrypt.hash(new_password, 10);

    await query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, record.user_id]);
    await query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [record.id]);

    await recordAudit({
      user: { id: record.user_id, name: record.name, role: record.role },
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'user',
      entityId: record.user_id,
      details: `Completed SMTP password reset for ${record.email}`,
      req,
    });

    res.json({ message: 'Password reset successful! You can now sign in with your new password.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  adminLogin,
  getMe,
  changePassword,
  forgotPassword,
  resetPassword,
};
