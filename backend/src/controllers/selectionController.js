const { pool, query } = require('../config/db');
const { matchStartupsToChallenge } = require('../services/aiMatcher');
const { createNotification, notifyExperts } = require('../services/notificationService');
const { recordAudit } = require('../services/auditService');

async function approveStartupForChallenge(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { challenge_id, startup_id, admin_remarks = '' } = req.body;
    if (!challenge_id || !startup_id) {
      return res.status(400).json({ message: 'Challenge and startup selection are required.' });
    }

    const [challenges] = await conn.execute(
      `SELECT c.*, gd.user_id AS gov_user_id, gd.department_name
       FROM challenges c
       JOIN government_departments gd ON c.department_id = gd.id
       WHERE c.id = ? LIMIT 1`,
      [challenge_id]
    );
    if (!challenges.length) {
      return res.status(404).json({ message: 'Government problem not found.' });
    }
    const challenge = challenges[0];

    const [startups] = await conn.execute(
      `SELECT sp.*, u.status AS user_status
       FROM startup_profiles sp
       JOIN users u ON sp.user_id = u.id
       WHERE sp.id = ? AND u.status = 'active' LIMIT 1`,
      [startup_id]
    );
    if (!startups.length) {
      return res.status(404).json({ message: 'Active startup profile not found.' });
    }
    const startup = startups[0];

    // Enforce one active/accepted startup per problem (unless previous selection was rejected)
    const [existingActive] = await conn.execute(
      `SELECT ss.*, sp.startup_name
       FROM startup_selections ss
       JOIN startup_profiles sp ON ss.startup_id = sp.id
       WHERE ss.challenge_id = ? AND ss.invitation_status IN ('Pending', 'Accepted')
       LIMIT 1`,
      [challenge_id]
    );
    if (existingActive.length > 0) {
      return res.status(409).json({
        message: `${existingActive[0].startup_name} is already ${existingActive[0].invitation_status.toLowerCase()} for this problem.`,
      });
    }

    const [match] = matchStartupsToChallenge(challenge, [startup]);
    const aiScore = match ? match.match_percentage : 0;
    const aiExplanation = match ? match.explanation : '';

    await conn.beginTransaction();

    const [existingPair] = await conn.execute(
      'SELECT id FROM startup_selections WHERE challenge_id = ? AND startup_id = ? LIMIT 1',
      [challenge_id, startup_id]
    );

    let selectionId;
    if (existingPair.length > 0) {
      selectionId = existingPair[0].id;
      await conn.execute(
        `UPDATE startup_selections SET
          approved_by = ?, ai_match_score = ?, ai_match_explanation = ?,
          admin_remarks = ?, invitation_status = 'Pending', startup_remarks = NULL,
          approved_at = NOW(), responded_at = NULL
         WHERE id = ?`,
        [req.user.id, aiScore, aiExplanation, admin_remarks || 'Approved by Expert after AI match evaluation.', selectionId]
      );
    } else {
      const [ins] = await conn.execute(
        `INSERT INTO startup_selections (
          challenge_id, startup_id, approved_by, ai_match_score, ai_match_explanation, admin_remarks, invitation_status
        ) VALUES (?, ?, ?, ?, ?, ?, 'Pending')`,
        [
          challenge_id,
          startup_id,
          req.user.id,
          aiScore,
          aiExplanation,
          admin_remarks || 'Approved by Expert after AI match evaluation.',
        ]
      );
      selectionId = ins.insertId;
    }

    // Notify selected startup
    await createNotification(conn, {
      userId: startup.user_id,
      title: 'Selection Invitation Received',
      message: `Expert panel approved ${startup.startup_name} for "${challenge.title}" (${challenge.department_name}). Please Accept or Reject the invitation.`,
      type: 'STARTUP_SELECTED',
      entityType: 'selection',
      entityId: selectionId,
      linkUrl: '/startup/invitations',
    });

    // Notify government department
    await createNotification(conn, {
      userId: challenge.gov_user_id,
      title: 'Startup Approved for Your Problem',
      message: `Expert approved ${startup.startup_name} (${aiScore}% match) for "${challenge.title}". Waiting for startup acceptance.`,
      type: 'STARTUP_APPROVED',
      entityType: 'selection',
      entityId: selectionId,
      linkUrl: '/government/approved-startups',
    });

    await conn.commit();

    await recordAudit({
      user: req.user,
      action: 'STARTUP_APPROVED_BY_EXPERT',
      entityType: 'selection',
      entityId: selectionId,
      details: `Expert ${req.user.name} approved ${startup.startup_name} (${aiScore}% match) for "${challenge.title}"`,
      req,
    });

    res.status(201).json({
      message: `${startup.startup_name} approved! Notifications sent to the startup and ${challenge.department_name}.`,
      selectionId,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function listAdminSelections(req, res, next) {
  try {
    const selections = await query(
      `SELECT ss.*, c.title AS challenge_title, c.category, gd.department_name,
        sp.startup_name, sp.industry_category, sp.technologies, sp.skills_capabilities, sp.city_state,
        (SELECT pp.id FROM pilot_projects pp WHERE pp.selection_id = ss.id LIMIT 1) AS pilot_id
       FROM startup_selections ss
       JOIN challenges c ON ss.challenge_id = c.id
       JOIN government_departments gd ON c.department_id = gd.id
       JOIN startup_profiles sp ON ss.startup_id = sp.id
       ORDER BY ss.approved_at DESC`
    );
    res.json({ selections });
  } catch (err) {
    next(err);
  }
}

async function listGovernmentSelections(req, res, next) {
  try {
    const acceptedOnly = req.query.acceptedOnly === '1' || req.query.acceptedOnly === 'true';
    const challengeId = req.query.challengeId ? Number(req.query.challengeId) : null;
    const params = [req.user.id];
    let extraWhere = '';

    if (acceptedOnly) {
      extraWhere += " AND ss.invitation_status = 'Accepted'";
    }
    if (challengeId) {
      extraWhere += ' AND ss.challenge_id = ?';
      params.push(challengeId);
    }

    const selections = await query(
      `SELECT ss.*, c.title AS challenge_title, c.category, c.description AS challenge_description,
        c.status AS challenge_status, c.required_skills, c.required_technologies,
        c.expected_outcomes AS challenge_expected_outcomes, c.submission_deadline, c.assigned_expert_id,
        uexp.name AS assigned_expert_name,
        uapp.name AS approved_by_name, uapp.role AS approved_by_role,
        sp.startup_name, sp.founder_name, sp.contact_email, sp.contact_phone,
        sp.description AS startup_description, sp.solution_summary, sp.industry_category,
        sp.technologies, sp.skills_capabilities, sp.previous_experience, sp.eligibility_info,
        sp.registration_stage, sp.team_size, sp.city_state, sp.website_url,
        pr.id AS proposal_id, pr.proposal_title, pr.solution_approach, pr.implementation_plan,
        pr.proposed_technologies, pr.expected_impact, pr.timeline_weeks,
        pp.id AS pilot_id, pp.pilot_title, pp.description AS pilot_description, pp.status AS pilot_status,
        pp.duration_days, pp.pilot_duration_label, pp.total_milestones_planned,
        pp.start_date AS pilot_start_date, pp.end_date AS pilot_end_date,
        pp.expected_outcomes AS pilot_expected_outcomes, pp.milestone_plan_status,
        (SELECT COUNT(*) FROM pilot_milestones pm WHERE pm.pilot_id = pp.id) AS milestone_count
       FROM startup_selections ss
       JOIN challenges c ON ss.challenge_id = c.id
       JOIN government_departments gd ON c.department_id = gd.id
       JOIN startup_profiles sp ON ss.startup_id = sp.id
       LEFT JOIN users uexp ON c.assigned_expert_id = uexp.id
       LEFT JOIN users uapp ON ss.approved_by = uapp.id
       LEFT JOIN proposals pr ON pr.challenge_id = ss.challenge_id AND pr.startup_id = ss.startup_id
       LEFT JOIN pilot_projects pp ON pp.selection_id = ss.id
       WHERE gd.user_id = ?${extraWhere}
       ORDER BY FIELD(ss.invitation_status, 'Accepted', 'Pending', 'Rejected'), ss.approved_at DESC`,
      params
    );
    res.json({ selections });
  } catch (err) {
    next(err);
  }
}

async function listStartupInvitations(req, res, next) {
  try {
    const invitations = await query(
      `SELECT ss.*, c.title AS challenge_title, c.category, c.description AS challenge_description,
        c.required_technologies, c.expected_outcomes, c.submission_deadline,
        gd.department_name, gd.ministry_or_agency,
        (SELECT pp.id FROM pilot_projects pp WHERE pp.selection_id = ss.id LIMIT 1) AS pilot_id,
        (SELECT pp.status FROM pilot_projects pp WHERE pp.selection_id = ss.id LIMIT 1) AS pilot_status,
        (SELECT pp.milestone_plan_status FROM pilot_projects pp WHERE pp.selection_id = ss.id LIMIT 1) AS milestone_plan_status,
        (SELECT pp.pilot_duration_label FROM pilot_projects pp WHERE pp.selection_id = ss.id LIMIT 1) AS pilot_duration_label,
        (SELECT pp.total_milestones_planned FROM pilot_projects pp WHERE pp.selection_id = ss.id LIMIT 1) AS total_milestones_planned
       FROM startup_selections ss
       JOIN challenges c ON ss.challenge_id = c.id
       JOIN government_departments gd ON c.department_id = gd.id
       JOIN startup_profiles sp ON ss.startup_id = sp.id
       WHERE sp.user_id = ?
       ORDER BY FIELD(ss.invitation_status, 'Pending', 'Accepted', 'Rejected'), ss.approved_at DESC`,
      [req.user.id]
    );
    res.json({ invitations });
  } catch (err) {
    next(err);
  }
}

async function respondToInvitation(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { response, startup_remarks = '' } = req.body;

    if (!['Accepted', 'Rejected'].includes(response)) {
      return res.status(400).json({ message: 'Response must be Accepted or Rejected.' });
    }

    const [rows] = await conn.execute(
      `SELECT ss.*, sp.user_id AS startup_user_id, sp.startup_name,
        c.title AS challenge_title, gd.user_id AS gov_user_id, gd.department_name
       FROM startup_selections ss
       JOIN startup_profiles sp ON ss.startup_id = sp.id
       JOIN challenges c ON ss.challenge_id = c.id
       JOIN government_departments gd ON c.department_id = gd.id
       WHERE ss.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Selection invitation not found.' });
    }
    const sel = rows[0];

    if (sel.startup_user_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only respond to your own startup invitations.' });
    }

    if (sel.invitation_status !== 'Pending') {
      return res.status(400).json({ message: `Invitation has already been ${sel.invitation_status}.` });
    }

    await conn.beginTransaction();

    await conn.execute(
      `UPDATE startup_selections SET invitation_status = ?, startup_remarks = ?, responded_at = NOW()
       WHERE id = ?`,
      [response, startup_remarks || null, id]
    );

    if (response === 'Accepted') {
      await createNotification(conn, {
        userId: sel.gov_user_id,
        title: 'Startup Accepted Selection Invitation',
        message: `${sel.startup_name} accepted the invitation for "${sel.challenge_title}". Configure total duration, milestone count, expected outcome, and budget to send to the Expert for milestone planning.`,
        type: 'INVITATION_ACCEPTED',
        entityType: 'selection',
        entityId: Number(id),
        linkUrl: '/government/approved-startups',
      });

      await notifyExperts(conn, {
        title: 'Startup Accepted Invitation',
        message: `${sel.startup_name} accepted selection for "${sel.challenge_title}".`,
        type: 'INVITATION_ACCEPTED',
        entityType: 'selection',
        entityId: Number(id),
        linkUrl: '/expert/evaluation',
      });
    } else {
      await createNotification(conn, {
        userId: sel.gov_user_id,
        title: 'Startup Declined Invitation',
        message: `${sel.startup_name} declined the selection invitation for "${sel.challenge_title}". Expert can evaluate another startup.`,
        type: 'INVITATION_REJECTED',
        entityType: 'selection',
        entityId: Number(id),
        linkUrl: '/government/approved-startups',
      });

      await notifyExperts(conn, {
        title: 'Startup Declined Selection',
        message: `${sel.startup_name} declined selection for "${sel.challenge_title}". You can evaluate and approve another eligible startup.`,
        type: 'INVITATION_REJECTED',
        entityType: 'selection',
        entityId: Number(id),
        linkUrl: '/expert/problems',
      });
    }

    await conn.commit();

    await recordAudit({
      user: req.user,
      action: response === 'Accepted' ? 'INVITATION_ACCEPTED' : 'INVITATION_REJECTED',
      entityType: 'selection',
      entityId: Number(id),
      details: `${sel.startup_name} ${response.toLowerCase()} selection invitation for "${sel.challenge_title}"`,
      req,
    });

    res.json({
      message:
        response === 'Accepted'
          ? 'Problem accepted! Government department has been notified to set the pilot time period and send to the Expert for task planning.'
          : 'Problem invitation declined.',
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

module.exports = {
  approveStartupForChallenge,
  listAdminSelections,
  listGovernmentSelections,
  listStartupInvitations,
  respondToInvitation,
};
