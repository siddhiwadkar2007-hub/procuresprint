const { pool, query } = require('../config/db');
const { recordAudit } = require('../services/auditService');
const { createNotification, notifyAdmins, notifyExperts } = require('../services/notificationService');

async function getDepartmentIdForUser(userId) {
  const rows = await query('SELECT id FROM government_departments WHERE user_id = ? LIMIT 1', [userId]);
  return rows[0]?.id || null;
}

async function listMyChallenges(req, res, next) {
  try {
    const deptId = await getDepartmentIdForUser(req.user.id);
    if (!deptId) {
      return res.status(404).json({ message: 'Government department profile not found.' });
    }

    const challenges = await query(
      `SELECT c.*, gd.department_name, gd.ministry_or_agency, uexp.name AS assigned_expert_name,
        (SELECT COUNT(*) FROM challenge_kpis ck WHERE ck.challenge_id = c.id) AS kpi_count,
        (SELECT COUNT(*) FROM proposals p WHERE p.challenge_id = c.id) AS proposal_count,
        (SELECT COUNT(*) FROM pilot_projects pp WHERE pp.challenge_id = c.id) AS pilot_count,
        (SELECT COUNT(*) FROM startup_selections ss WHERE ss.challenge_id = c.id AND ss.invitation_status = 'Accepted') AS accepted_startup_count
       FROM challenges c
       JOIN government_departments gd ON c.department_id = gd.id
       LEFT JOIN users uexp ON c.assigned_expert_id = uexp.id
       WHERE c.department_id = ?
       ORDER BY c.created_at ASC`,
      [deptId]
    );

    for (const ch of challenges) {
      ch.kpis = await query('SELECT * FROM challenge_kpis WHERE challenge_id = ? ORDER BY id ASC', [ch.id]);
    }

    res.json({ challenges });
  } catch (err) {
    next(err);
  }
}

async function listChallenges(req, res, next) {
  try {
    const { status, category, search } = req.query;
    const params = [];
    let sql = `
      SELECT c.*, gd.department_name, gd.ministry_or_agency, gd.office_location,
        uexp.name AS assigned_expert_name, uexp.expertise_domain AS assigned_expert_domain,
        (SELECT COUNT(*) FROM challenge_kpis ck WHERE ck.challenge_id = c.id) AS kpi_count,
        (SELECT COUNT(*) FROM proposals p WHERE p.challenge_id = c.id) AS proposal_count,
        (SELECT COUNT(*) FROM pilot_projects pp WHERE pp.challenge_id = c.id) AS pilot_count
      FROM challenges c
      JOIN government_departments gd ON c.department_id = gd.id
      LEFT JOIN users uexp ON c.assigned_expert_id = uexp.id
      WHERE 1=1
    `;

    if (req.user.role === 'startup' || req.user.role === 'expert') {
      sql += " AND c.status IN ('Open', 'Under Evaluation', 'Startup Approved', 'Published', 'Completed')";
    } else if (status && status !== 'All') {
      sql += ' AND c.status = ?';
      params.push(status);
    }

    if (category && category !== 'All') {
      sql += ' AND c.category = ?';
      params.push(category);
    }

    if (search) {
      sql += ' AND (c.title LIKE ? OR c.description LIKE ? OR c.required_technologies LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    sql += " ORDER BY FIELD(c.status, 'Pending Approval', 'Published', 'Draft', 'Closed', 'Rejected', 'Completed'), c.created_at DESC";
    const challenges = await query(sql, params);

    for (const ch of challenges) {
      ch.kpis = await query('SELECT * FROM challenge_kpis WHERE challenge_id = ? ORDER BY id ASC', [ch.id]);
    }

    res.json({ challenges });
  } catch (err) {
    next(err);
  }
}

async function getChallengeById(req, res, next) {
  try {
    const { id } = req.params;
    const rows = await query(
      `SELECT c.*, gd.department_name, gd.ministry_or_agency, gd.jurisdiction, gd.office_location,
        uexp.name AS assigned_expert_name
       FROM challenges c
       JOIN government_departments gd ON c.department_id = gd.id
       LEFT JOIN users uexp ON c.assigned_expert_id = uexp.id
       WHERE c.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Challenge not found.' });
    }

    const challenge = rows[0];
    if (req.user.role === 'startup' && !['Published', 'Completed'].includes(challenge.status)) {
      return res.status(403).json({ message: 'This problem is not yet published.' });
    }

    const kpis = await query('SELECT * FROM challenge_kpis WHERE challenge_id = ? ORDER BY id ASC', [id]);
    res.json({ challenge, kpis });
  } catch (err) {
    next(err);
  }
}

async function createChallenge(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const deptId = await getDepartmentIdForUser(req.user.id);
    if (!deptId) {
      return res.status(404).json({ message: 'Government department profile not found.' });
    }

    const {
      title,
      description,
      category,
      required_skills,
      required_technologies,
      eligibility_requirements,
      submission_deadline,
      expected_outcomes,
      status = 'Pending Approval',
      kpis = [],
    } = req.body;

    if (!title || !description || !category || !required_skills || !required_technologies || !submission_deadline) {
      return res.status(400).json({ message: 'Please fill all required problem fields.' });
    }

    // Government submissions go to Pending Approval before Admin publishes them
    const normalizedStatus = status === 'Draft' ? 'Draft' : 'Pending Approval';

    await conn.beginTransaction();

    const [result] = await conn.execute(
      `INSERT INTO challenges (
        department_id, created_by, title, description, category,
        required_skills, required_technologies, eligibility_requirements,
        submission_deadline, expected_outcomes, status, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      [
        deptId,
        req.user.id,
        title.trim(),
        description.trim(),
        category.trim(),
        required_skills.trim(),
        required_technologies.trim(),
        (eligibility_requirements || 'Registered startups with pilot readiness.').trim(),
        submission_deadline,
        (expected_outcomes || 'Measurable improvement verified during controlled pilot.').trim(),
        normalizedStatus,
      ]
    );

    const challengeId = result.insertId;

    if (Array.isArray(kpis)) {
      for (const kpi of kpis) {
        if (!kpi.kpi_name || !kpi.target_value) continue;
        await conn.execute(
          `INSERT INTO challenge_kpis (challenge_id, kpi_name, metric_unit, baseline_value, target_value, description)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            challengeId,
            kpi.kpi_name.trim(),
            (kpi.metric_unit || '%').trim(),
            kpi.baseline_value ? String(kpi.baseline_value).trim() : null,
            String(kpi.target_value).trim(),
            kpi.description || null,
          ]
        );
      }
    }

    await conn.commit();

    if (normalizedStatus === 'Pending Approval') {
      await notifyAdmins(null, {
        title: 'Problem Pending Admin Approval',
        message: `${req.user.organization_name || req.user.name} submitted "${title.trim()}". Review and approve before publishing.`,
        type: 'PROBLEM_PENDING_APPROVAL',
        entityType: 'challenge',
        entityId: challengeId,
        linkUrl: '/admin/problems',
      });
    }

    await recordAudit({
      user: req.user,
      action: normalizedStatus === 'Pending Approval' ? 'PROBLEM_SUBMITTED_FOR_APPROVAL' : 'CHALLENGE_CREATED',
      entityType: 'challenge',
      entityId: challengeId,
      details: `${normalizedStatus === 'Pending Approval' ? 'Submitted for Admin approval' : 'Saved draft'} problem: ${title}`,
      req,
    });

    res.status(201).json({
      message:
        normalizedStatus === 'Pending Approval'
          ? 'Problem submitted and sent to Admin for approval before publishing.'
          : 'Problem saved as draft.',
      challengeId,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function updateChallenge(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const deptId = await getDepartmentIdForUser(req.user.id);

    const [existing] = await conn.execute('SELECT * FROM challenges WHERE id = ? LIMIT 1', [id]);
    if (!existing.length) {
      return res.status(404).json({ message: 'Problem not found.' });
    }
    if (existing[0].department_id !== deptId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only edit your own department problems.' });
    }

    const {
      title,
      description,
      category,
      required_skills,
      required_technologies,
      eligibility_requirements,
      submission_deadline,
      expected_outcomes,
      status,
      kpis,
    } = req.body;

    let newStatus = status || existing[0].status;
    if (req.user.role === 'government' && newStatus === 'Published' && existing[0].status !== 'Published') {
      newStatus = 'Pending Approval';
    }
    const publishedAt =
      newStatus === 'Published' && !existing[0].published_at ? new Date() : existing[0].published_at;

    await conn.beginTransaction();

    await conn.execute(
      `UPDATE challenges SET
        title = ?, description = ?, category = ?, required_skills = ?,
        required_technologies = ?, eligibility_requirements = ?,
        submission_deadline = ?, expected_outcomes = ?, status = ?, published_at = ?
       WHERE id = ?`,
      [
        title ?? existing[0].title,
        description ?? existing[0].description,
        category ?? existing[0].category,
        required_skills ?? existing[0].required_skills,
        required_technologies ?? existing[0].required_technologies,
        eligibility_requirements ?? existing[0].eligibility_requirements,
        submission_deadline ?? existing[0].submission_deadline,
        expected_outcomes ?? existing[0].expected_outcomes,
        newStatus,
        publishedAt,
        id,
      ]
    );

    if (Array.isArray(kpis)) {
      await conn.execute('DELETE FROM challenge_kpis WHERE challenge_id = ?', [id]);
      for (const kpi of kpis) {
        if (!kpi.kpi_name || !kpi.target_value) continue;
        await conn.execute(
          `INSERT INTO challenge_kpis (challenge_id, kpi_name, metric_unit, baseline_value, target_value, description)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            id,
            kpi.kpi_name.trim(),
            (kpi.metric_unit || '%').trim(),
            kpi.baseline_value ? String(kpi.baseline_value).trim() : null,
            String(kpi.target_value).trim(),
            kpi.description || null,
          ]
        );
      }
    }

    await conn.commit();

    await recordAudit({
      user: req.user,
      action: 'CHALLENGE_UPDATED',
      entityType: 'challenge',
      entityId: Number(id),
      details: `Updated problem #${id} (${title ?? existing[0].title}) [status: ${newStatus}]`,
      req,
    });

    res.json({ message: 'Problem updated successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function updateChallengeStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const validStatuses = ['Draft', 'Pending Approval', 'Published', 'Rejected', 'Closed', 'Completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid problem status.' });
    }

    const rows = await query('SELECT * FROM challenges WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) {
      return res.status(404).json({ message: 'Problem not found.' });
    }

    if (req.user.role === 'government') {
      const deptId = await getDepartmentIdForUser(req.user.id);
      if (rows[0].department_id !== deptId) {
        return res.status(403).json({ message: 'You can only update your own department problems.' });
      }
      if (status === 'Published' && rows[0].status !== 'Published') {
        return res.status(403).json({ message: 'Problems require Admin approval before publishing.' });
      }
    }

    const publishedAt = status === 'Published' && !rows[0].published_at ? new Date() : rows[0].published_at;
    await query('UPDATE challenges SET status = ?, published_at = ? WHERE id = ?', [status, publishedAt, id]);

    await recordAudit({
      user: req.user,
      action: status === 'Published' ? 'CHALLENGE_PUBLISHED' : 'CHALLENGE_STATUS_CHANGED',
      entityType: 'challenge',
      entityId: Number(id),
      details: `Changed problem "${rows[0].title}" status from ${rows[0].status} to ${status}`,
      req,
    });

    res.json({ message: `Problem status updated to ${status}.` });
  } catch (err) {
    next(err);
  }
}

async function adminDecisionChallenge(req, res, next) {
  try {
    const { id } = req.params;
    const { decision, admin_review_remarks = '' } = req.body; // 'Published' or 'Rejected'
    if (!['Published', 'Rejected'].includes(decision)) {
      return res.status(400).json({ message: 'Decision must be Published or Rejected.' });
    }

    const rows = await query(
      `SELECT c.*, gd.user_id AS gov_user_id, gd.department_name
       FROM challenges c
       JOIN government_departments gd ON c.department_id = gd.id
       WHERE c.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Problem not found.' });
    }
    const ch = rows[0];

    const publishedAt = decision === 'Published' ? new Date() : ch.published_at;
    await query(
      'UPDATE challenges SET status = ?, admin_review_remarks = ?, published_at = ? WHERE id = ?',
      [decision, admin_review_remarks || null, publishedAt, id]
    );

    await createNotification(null, {
      userId: ch.gov_user_id,
      title: decision === 'Published' ? 'Problem Approved & Published' : 'Problem Rejected by Admin',
      message:
        decision === 'Published'
          ? `Your problem "${ch.title}" was approved and published by Admin.`
          : `Your problem "${ch.title}" was rejected by Admin${admin_review_remarks ? `: ${admin_review_remarks}` : '.'}`,
      type: decision === 'Published' ? 'PROBLEM_PUBLISHED' : 'PROBLEM_REJECTED',
      entityType: 'challenge',
      entityId: Number(id),
      linkUrl: '/government/challenges',
    });

    if (decision === 'Published') {
      await notifyExperts(null, {
        title: 'New Published Problem for Evaluation',
        message: `"${ch.title}" (${ch.department_name}) is now published and ready for startup evaluation.`,
        type: 'PROBLEM_PUBLISHED',
        entityType: 'challenge',
        entityId: Number(id),
        linkUrl: '/expert/problems',
        specificExpertId: ch.assigned_expert_id || null,
      });
    }

    await recordAudit({
      user: req.user,
      action: decision === 'Published' ? 'ADMIN_APPROVED_PROBLEM' : 'ADMIN_REJECTED_PROBLEM',
      entityType: 'challenge',
      entityId: Number(id),
      details: `Admin set problem "${ch.title}" to ${decision}${admin_review_remarks ? ` (${admin_review_remarks})` : ''}`,
      req,
    });

    res.json({
      message: decision === 'Published' ? 'Problem approved and published.' : 'Problem rejected.',
    });
  } catch (err) {
    next(err);
  }
}

async function assignExpertToChallenge(req, res, next) {
  try {
    const { id } = req.params;
    const { expert_id } = req.body;

    const rows = await query('SELECT * FROM challenges WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) {
      return res.status(404).json({ message: 'Problem not found.' });
    }
    const ch = rows[0];

    if (!expert_id) {
      await query('UPDATE challenges SET assigned_expert_id = NULL WHERE id = ?', [id]);
      return res.json({ message: 'Expert assignment cleared.' });
    }

    const experts = await query(
      "SELECT id, name, email FROM users WHERE id = ? AND role = 'expert' AND status = 'active' LIMIT 1",
      [expert_id]
    );
    if (!experts.length) {
      return res.status(404).json({ message: 'Active expert account not found.' });
    }

    await query('UPDATE challenges SET assigned_expert_id = ? WHERE id = ?', [expert_id, id]);
    await query('UPDATE pilot_projects SET assigned_expert_id = ? WHERE challenge_id = ? AND assigned_expert_id IS NULL', [
      expert_id,
      id,
    ]);

    await notifyExperts(null, {
      title: 'Problem Assigned to You',
      message: `Admin assigned "${ch.title}" to you for startup evaluation and pilot oversight.`,
      type: 'PROBLEM_ASSIGNED',
      entityType: 'challenge',
      entityId: Number(id),
      linkUrl: '/expert/problems',
      specificExpertId: Number(expert_id),
    });

    await recordAudit({
      user: req.user,
      action: 'EXPERT_ASSIGNED_TO_PROBLEM',
      entityType: 'challenge',
      entityId: Number(id),
      details: `Admin assigned expert ${experts[0].name} to problem "${ch.title}"`,
      req,
    });

    res.json({ message: `Assigned expert ${experts[0].name} to "${ch.title}".` });
  } catch (err) {
    next(err);
  }
}

async function deleteChallenge(req, res, next) {
  try {
    const { id } = req.params;
    const rows = await query('SELECT * FROM challenges WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) {
      return res.status(404).json({ message: 'Problem not found.' });
    }

    if (req.user.role === 'government') {
      const deptId = await getDepartmentIdForUser(req.user.id);
      if (rows[0].department_id !== deptId || rows[0].status !== 'Draft') {
        return res.status(403).json({ message: 'Departments can only delete their own draft problems.' });
      }
    }

    await query('DELETE FROM challenges WHERE id = ?', [id]);

    await recordAudit({
      user: req.user,
      action: 'CHALLENGE_DELETED',
      entityType: 'challenge',
      entityId: Number(id),
      details: `Removed problem "${rows[0].title}"`,
      req,
    });

    res.json({ message: 'Problem removed successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMyChallenges,
  listChallenges,
  getChallengeById,
  createChallenge,
  updateChallenge,
  updateChallengeStatus,
  adminDecisionChallenge,
  assignExpertToChallenge,
  deleteChallenge,
};
