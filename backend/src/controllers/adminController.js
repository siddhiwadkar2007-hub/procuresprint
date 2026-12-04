const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { recordAudit } = require('../services/auditService');

async function getAdminOverview(req, res, next) {
  try {
    const [usersCount] = await query('SELECT COUNT(*) AS count FROM users');
    const [pendingUsers] = await query("SELECT COUNT(*) AS count FROM users WHERE status = 'pending'");
    const [challengesCount] = await query('SELECT COUNT(*) AS count FROM challenges');
    const [pendingProblems] = await query("SELECT COUNT(*) AS count FROM challenges WHERE status = 'Pending Approval'");
    const [pilotsCount] = await query('SELECT COUNT(*) AS count FROM pilot_projects');
    const [categoriesCount] = await query('SELECT COUNT(*) AS count FROM platform_categories WHERE is_active = 1');

    res.json({
      summary: {
        totalUsers: usersCount.count,
        pendingUsers: pendingUsers.count,
        totalChallenges: challengesCount.count,
        pendingProblems: pendingProblems.count,
        totalPilots: pilotsCount.count,
        activeCategories: categoriesCount.count,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const { role, status, search } = req.query;
    let sql = `
      SELECT id, name, email, role, status, phone, expertise_domain, organization_name, created_at
      FROM users WHERE 1=1
    `;
    const params = [];
    if (role && role !== 'All') {
      sql += ' AND role = ?';
      params.push(role);
    }
    if (status && status !== 'All') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (search) {
      sql += ' AND (name LIKE ? OR email LIKE ? OR organization_name LIKE ?)';
      const t = `%${search}%`;
      params.push(t, t, t);
    }
    sql += " ORDER BY FIELD(status, 'pending', 'active', 'suspended', 'rejected'), created_at DESC";

    const users = await query(sql, params);
    res.json({ users });
  } catch (err) {
    next(err);
  }
}

async function getUserProfileById(req, res, next) {
  try {
    const { id } = req.params;
    const users = await query(
      'SELECT id, name, email, role, status, phone, expertise_domain, organization_name, created_at FROM users WHERE id = ? LIMIT 1',
      [id]
    );
    if (!users.length) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const user = users[0];

    let department = null;
    let startup = null;
    if (user.role === 'government') {
      const depts = await query('SELECT * FROM government_departments WHERE user_id = ? LIMIT 1', [id]);
      department = depts[0] || null;
    } else if (user.role === 'startup') {
      const sts = await query('SELECT * FROM startup_profiles WHERE user_id = ? LIMIT 1', [id]);
      startup = sts[0] || null;
    }

    res.json({ user, department, startup });
  } catch (err) {
    next(err);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const valid = ['pending', 'active', 'rejected', 'suspended'];
    if (!valid.includes(status)) {
      return res.status(400).json({ message: 'Invalid user status.' });
    }

    if (Number(id) === req.user.id && status !== 'active') {
      return res.status(400).json({ message: 'You cannot deactivate your own administrator account.' });
    }

    const users = await query('SELECT id, name, email, role, status FROM users WHERE id = ? LIMIT 1', [id]);
    if (!users.length) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await query('UPDATE users SET status = ? WHERE id = ?', [status, id]);

    await recordAudit({
      user: req.user,
      action: 'USER_STATUS_UPDATED',
      entityType: 'user',
      entityId: Number(id),
      details: `Updated account status for ${users[0].name} (${users[0].email}) from ${users[0].status} to ${status}`,
      req,
    });

    res.json({ message: `User status updated to ${status}.` });
  } catch (err) {
    next(err);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    const { role, expertise_domain } = req.body;
    const validRoles = ['government', 'startup', 'expert', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role.' });
    }

    if (Number(id) === req.user.id && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot remove administrator permissions from your own account.' });
    }

    const users = await query('SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1', [id]);
    if (!users.length) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await query(
      'UPDATE users SET role = ?, expertise_domain = COALESCE(?, expertise_domain) WHERE id = ?',
      [role, expertise_domain || null, id]
    );

    await recordAudit({
      user: req.user,
      action: 'USER_ROLE_UPDATED',
      entityType: 'user',
      entityId: Number(id),
      details: `Changed role for ${users[0].name} (${users[0].email}) from ${users[0].role} to ${role}`,
      req,
    });

    res.json({ message: `Updated role to ${role}.` });
  } catch (err) {
    next(err);
  }
}

async function createExpertAccount(req, res, next) {
  try {
    const { name, email, password, phone, expertise_domain, organization_name } = req.body;
    if (!name || !email || !password || !expertise_domain) {
      return res.status(400).json({ message: 'Name, email, password, and expertise domain are required.' });
    }

    const existing = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [email.trim().toLowerCase()]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (name, email, password_hash, role, status, phone, expertise_domain, organization_name)
       VALUES (?, ?, ?, 'expert', 'active', ?, ?, ?)`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        hash,
        phone || null,
        expertise_domain.trim(),
        organization_name || 'Independent Expert Panel',
      ]
    );

    await recordAudit({
      user: req.user,
      action: 'EXPERT_ACCOUNT_CREATED',
      entityType: 'user',
      entityId: result.insertId,
      details: `Provisioned authorized expert account for ${name} (${email})`,
      req,
    });

    res.status(201).json({
      message: 'Expert account created successfully.',
      expertId: result.insertId,
    });
  } catch (err) {
    next(err);
  }
}

async function getMonitoringOverview(req, res, next) {
  try {
    const pilots = await query(
      `SELECT pp.*, c.title AS challenge_title, c.category,
        sp.startup_name, gd.department_name, u.name AS expert_name,
        sd.decision AS scale_up_decision,
        (SELECT COUNT(*) FROM pilot_milestones pm WHERE pm.pilot_id = pp.id) AS total_milestones,
        (SELECT COUNT(*) FROM pilot_milestones pm WHERE pm.pilot_id = pp.id AND pm.status = 'Completed') AS completed_milestones,
        (SELECT COUNT(*) FROM pilot_milestones pm WHERE pm.pilot_id = pp.id AND pm.due_date < CURDATE() AND pm.status != 'Completed') AS delayed_milestones,
        (SELECT COUNT(*) FROM pilot_milestones pm WHERE pm.pilot_id = pp.id AND pm.status IN ('Submitted for Expert Review', 'Submitted for Admin Review')) AS pending_expert_reviews,
        (SELECT COUNT(*) FROM pilot_milestones pm WHERE pm.pilot_id = pp.id AND pm.status IN ('Approved by Expert', 'Approved by Admin')) AS pending_payment_auths
       FROM pilot_projects pp
       JOIN challenges c ON pp.challenge_id = c.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       JOIN government_departments gd ON pp.department_id = gd.id
       LEFT JOIN users u ON pp.assigned_expert_id = u.id
       LEFT JOIN scale_up_decisions sd ON sd.pilot_id = pp.id
       ORDER BY pp.created_at DESC`
    );

    const delayedOrPendingMilestones = await query(
      `SELECT pm.id, pm.pilot_id, pm.sequence_order, pm.title, pm.due_date, pm.status, pm.payment_amount,
        pp.pilot_title, c.title AS challenge_title, sp.startup_name, gd.department_name,
        CASE WHEN pm.due_date < CURDATE() AND pm.status != 'Completed' THEN 1 ELSE 0 END AS is_overdue
       FROM pilot_milestones pm
       JOIN pilot_projects pp ON pm.pilot_id = pp.id
       JOIN challenges c ON pp.challenge_id = c.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       JOIN government_departments gd ON pp.department_id = gd.id
       WHERE pm.status IN ('Submitted for Expert Review', 'Submitted for Admin Review', 'Approved by Expert', 'Approved by Admin', 'Rejected')
          OR (pm.due_date < CURDATE() AND pm.status != 'Completed')
       ORDER BY is_overdue DESC, pm.due_date ASC`
    );

    const expertEvaluations = await query(
      `SELECT ee.*, u.name AS expert_name, u.expertise_domain,
        p.proposal_title, c.title AS challenge_title, sp.startup_name
       FROM expert_evaluations ee
       JOIN users u ON ee.expert_id = u.id
       JOIN proposals p ON ee.proposal_id = p.id
       JOIN challenges c ON p.challenge_id = c.id
       JOIN startup_profiles sp ON p.startup_id = sp.id
       ORDER BY ee.evaluated_at DESC`
    );

    const milestoneExpertReviews = await query(
      `SELECT pm.id, pm.sequence_order, pm.title, pm.status, pm.admin_remarks AS expert_remarks,
        pm.admin_reviewed_at AS reviewed_at, u.name AS reviewer_name,
        pp.pilot_title, c.title AS challenge_title, sp.startup_name
       FROM pilot_milestones pm
       JOIN pilot_projects pp ON pm.pilot_id = pp.id
       JOIN challenges c ON pp.challenge_id = c.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       LEFT JOIN users u ON pm.admin_reviewed_by = u.id
       WHERE pm.admin_remarks IS NOT NULL
       ORDER BY pm.admin_reviewed_at DESC`
    );

    const paymentRecords = await query(
      `SELECT mp.*, pm.sequence_order, pm.title AS milestone_title,
        pp.pilot_title, sp.startup_name, gd.department_name, u.name AS authorized_by_name
       FROM milestone_payments mp
       JOIN pilot_milestones pm ON mp.milestone_id = pm.id
       JOIN pilot_projects pp ON mp.pilot_id = pp.id
       JOIN startup_profiles sp ON mp.startup_id = sp.id
       JOIN government_departments gd ON mp.department_id = gd.id
       LEFT JOIN users u ON mp.authorized_by = u.id
       ORDER BY mp.updated_at DESC`
    );

    res.json({
      pilots,
      delayedOrPendingMilestones,
      expertEvaluations,
      milestoneExpertReviews,
      paymentRecords,
    });
  } catch (err) {
    next(err);
  }
}

async function listCategories(req, res, next) {
  try {
    const categories = await query('SELECT * FROM platform_categories ORDER BY name ASC');
    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const { name, description, suggested_technologies } = req.body;
    if (!name || !suggested_technologies) {
      return res.status(400).json({ message: 'Category name and suggested technologies are required.' });
    }
    const result = await query(
      'INSERT INTO platform_categories (name, description, suggested_technologies, is_active) VALUES (?, ?, ?, 1)',
      [name.trim(), description || null, suggested_technologies.trim()]
    );

    await recordAudit({
      user: req.user,
      action: 'PLATFORM_CATEGORY_CREATED',
      entityType: 'category',
      entityId: result.insertId,
      details: `Added platform category "${name.trim()}"`,
      req,
    });

    res.status(201).json({ message: 'Category added.', id: result.insertId });
  } catch (err) {
    next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const { name, description, suggested_technologies, is_active } = req.body;
    const existing = await query('SELECT * FROM platform_categories WHERE id = ? LIMIT 1', [id]);
    if (!existing.length) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    await query(
      'UPDATE platform_categories SET name = ?, description = ?, suggested_technologies = ?, is_active = ? WHERE id = ?',
      [
        name ?? existing[0].name,
        description ?? existing[0].description,
        suggested_technologies ?? existing[0].suggested_technologies,
        is_active !== undefined ? Number(Boolean(is_active)) : existing[0].is_active,
        id,
      ]
    );

    await recordAudit({
      user: req.user,
      action: 'PLATFORM_CATEGORY_UPDATED',
      entityType: 'category',
      entityId: Number(id),
      details: `Updated platform category "${name ?? existing[0].name}"`,
      req,
    });

    res.json({ message: 'Category updated.' });
  } catch (err) {
    next(err);
  }
}

async function listSystemNotifications(req, res, next) {
  try {
    const notifications = await query(
      `SELECT n.*, u.name AS recipient_name, u.role AS recipient_role
       FROM notifications n
       JOIN users u ON n.user_id = u.id
       ORDER BY n.created_at DESC, n.id DESC
       LIMIT 60`
    );
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
}

async function listAuditLogs(req, res, next) {
  try {
    const { action, limit = 100 } = req.query;
    const params = [];
    let sql = 'SELECT * FROM audit_logs WHERE 1=1';

    if (action && action !== 'All') {
      sql += ' AND action = ?';
      params.push(action);
    }

    if (req.user.role === 'startup') {
      sql += ' AND user_id = ?';
      params.push(req.user.id);
    }

    sql += ` ORDER BY created_at DESC, id DESC LIMIT ${Math.min(300, Number(limit) || 100)}`;
    const logs = await query(sql, params);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

async function listAllProposalsAdmin(req, res, next) {
  try {
    const proposals = await query(
      `SELECT p.*, c.title AS challenge_title, gd.department_name, sp.startup_name, u.name AS assigned_expert_name
       FROM proposals p
       JOIN challenges c ON p.challenge_id = c.id
       JOIN government_departments gd ON c.department_id = gd.id
       JOIN startup_profiles sp ON p.startup_id = sp.id
       LEFT JOIN users u ON p.assigned_expert_id = u.id
       ORDER BY p.created_at DESC`
    );
    res.json({ proposals });
  } catch (err) {
    next(err);
  }
}

async function listContactInquiries(req, res, next) {
  try {
    const inquiries = await query('SELECT * FROM contact_inquiries ORDER BY created_at DESC LIMIT 50');
    res.json({ inquiries });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAdminOverview,
  listUsers,
  getUserProfileById,
  updateUserStatus,
  updateUserRole,
  createExpertAccount,
  getMonitoringOverview,
  listCategories,
  createCategory,
  updateCategory,
  listSystemNotifications,
  listAuditLogs,
  listAllProposalsAdmin,
  listContactInquiries,
};
