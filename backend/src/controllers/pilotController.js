const { pool, query } = require('../config/db');
const { saveUploadedFile } = require('../middleware/upload');
const { recordAudit } = require('../services/auditService');
const { createNotification, notifyExperts, notifyAdmins } = require('../services/notificationService');

function toDateStr(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

function addDays(dateStr, days) {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + Number(days || 0));
  return dt.toISOString().slice(0, 10);
}

/**
 * Government Creates Pilot Configuration
 * Government decides ONLY: pilot title, description, start/end dates, duration in days,
 * total number of milestones, and overall expected outcome.
 * The Expert decides what work will be done in each milestone.
 */
async function createPilot(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const {
      selection_id,
      proposal_id,
      pilot_title,
      description,
      scope,
      duration_days,
      total_milestones_planned,
      expected_outcomes,
      approved_budget = 0,
      start_date,
      end_date,
      assigned_expert_id,
      extra_kpis = [],
      milestones,
    } = req.body;

    if (Array.isArray(milestones) && milestones.length > 0) {
      return res.status(400).json({
        message:
          'Government only decides the total number of milestones and pilot configuration. The Expert decides what work will be done in each milestone.',
      });
    }

    if (!selection_id && !proposal_id) {
      return res.status(400).json({ message: 'Approved startup selection is required.' });
    }

    if (!pilot_title?.trim() || !description?.trim() || !expected_outcomes?.trim()) {
      return res.status(400).json({
        message: 'Pilot title, pilot description, and overall expected outcome are required.',
      });
    }

    const parsedDuration = Number(duration_days);
    if (!Number.isInteger(parsedDuration) || parsedDuration < 1 || parsedDuration > 1825) {
      return res.status(400).json({ message: 'Total testing duration in days must be a positive whole number.' });
    }

    const parsedMilestoneCount = Number(total_milestones_planned);
    if (!Number.isInteger(parsedMilestoneCount) || parsedMilestoneCount < 1 || parsedMilestoneCount > 100) {
      return res.status(400).json({ message: 'Total number of milestones must be a positive whole number.' });
    }

    if (parsedMilestoneCount > parsedDuration) {
      return res.status(400).json({
        message: `Total number of milestones (${parsedMilestoneCount}) cannot exceed pilot testing duration (${parsedDuration} days).`,
      });
    }

    if (!start_date || !end_date) {
      return res.status(400).json({ message: 'Pilot start date and pilot end date are required.' });
    }

    const computedStart = toDateStr(start_date);
    const computedEnd = toDateStr(end_date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(computedStart) || !/^\d{4}-\d{2}-\d{2}$/.test(computedEnd)) {
      return res.status(400).json({ message: 'Valid pilot start date and end date are required.' });
    }
    if (computedEnd < computedStart) {
      return res.status(400).json({ message: 'Pilot end date cannot be earlier than the pilot start date.' });
    }

    const parsedBudget = Number(approved_budget || 0);
    if (Number.isNaN(parsedBudget) || parsedBudget < 0) {
      return res.status(400).json({ message: 'Approved pilot budget cannot be negative.' });
    }

    let challengeId;
    let startupId;
    let departmentId;
    let startupUserId;
    let startupName;
    let challengeTitle;
    let expertId = assigned_expert_id ? Number(assigned_expert_id) : null;

    if (selection_id) {
      const [selections] = await conn.execute(
        `SELECT ss.*, c.department_id, c.title AS challenge_title,
          c.assigned_expert_id AS challenge_expert_id,
          uapp.role AS approver_role,
          sp.user_id AS startup_user_id, sp.startup_name
         FROM startup_selections ss
         JOIN challenges c ON ss.challenge_id = c.id
         JOIN startup_profiles sp ON ss.startup_id = sp.id
         LEFT JOIN users uapp ON ss.approved_by = uapp.id
         WHERE ss.id = ? LIMIT 1`,
        [selection_id]
      );
      if (!selections.length) {
        return res.status(404).json({ message: 'Approved startup selection not found.' });
      }
      const sel = selections[0];

      if (sel.invitation_status !== 'Accepted') {
        return res.status(403).json({
          message: `Cannot set up pilot yet. Startup selection status is "${sel.invitation_status}". Only accepted startups can have a pilot configured.`,
        });
      }

      const [existingPilot] = await conn.execute(
        'SELECT id FROM pilot_projects WHERE selection_id = ? OR (challenge_id = ? AND startup_id = ?) LIMIT 1',
        [selection_id, sel.challenge_id, sel.startup_id]
      );
      if (existingPilot.length > 0) {
        return res.status(409).json({
          message: 'A pilot already exists for this startup and problem. Open it from Pilot Testing to edit.',
        });
      }

      challengeId = sel.challenge_id;
      startupId = sel.startup_id;
      departmentId = sel.department_id;
      startupUserId = sel.startup_user_id;
      startupName = sel.startup_name;
      challengeTitle = sel.challenge_title;
      expertId =
        expertId ||
        sel.challenge_expert_id ||
        (sel.approver_role === 'expert' ? sel.approved_by : null);
    } else {
      const [proposals] = await conn.execute(
        `SELECT p.*, c.department_id, c.title AS challenge_title,
          c.assigned_expert_id AS challenge_expert_id,
          sp.user_id AS startup_user_id, sp.startup_name
         FROM proposals p
         JOIN challenges c ON p.challenge_id = c.id
         JOIN startup_profiles sp ON p.startup_id = sp.id
         WHERE p.id = ? LIMIT 1`,
        [proposal_id]
      );
      if (!proposals.length) {
        return res.status(404).json({ message: 'Proposal not found.' });
      }
      const proposal = proposals[0];
      if (proposal.status !== 'Selected') {
        return res.status(400).json({ message: 'A pilot can only be created for a Selected proposal.' });
      }
      const [existingPilot] = await conn.execute(
        'SELECT id FROM pilot_projects WHERE proposal_id = ? OR (challenge_id = ? AND startup_id = ?) LIMIT 1',
        [proposal_id, proposal.challenge_id, proposal.startup_id]
      );
      if (existingPilot.length > 0) {
        return res.status(409).json({ message: 'A pilot project already exists for this startup and problem.' });
      }

      challengeId = proposal.challenge_id;
      startupId = proposal.startup_id;
      departmentId = proposal.department_id;
      startupUserId = proposal.startup_user_id;
      startupName = proposal.startup_name;
      challengeTitle = proposal.challenge_title;
      expertId = expertId || proposal.assigned_expert_id || proposal.challenge_expert_id || null;
    }

    const [depts] = await conn.execute('SELECT id, department_name FROM government_departments WHERE user_id = ? LIMIT 1', [
      req.user.id,
    ]);
    if (req.user.role === 'government' && (!depts.length || depts[0].id !== departmentId)) {
      return res.status(403).json({ message: 'You can only configure pilots for your department challenges.' });
    }

    const durationLabel = `${parsedDuration} days`;

    await conn.beginTransaction();

    const [pilotRes] = await conn.execute(
      `INSERT INTO pilot_projects (
        challenge_id, proposal_id, selection_id, startup_id, department_id, assigned_expert_id,
        pilot_title, description, scope, duration_days, pilot_duration_label, total_milestones_planned,
        approved_budget, expected_outcomes, start_date, end_date, milestone_plan_status, status, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Not Started', 'Awaiting Expert Milestone Planning', ?)`,
      [
        challengeId,
        proposal_id || null,
        selection_id || null,
        startupId,
        departmentId,
        expertId,
        pilot_title.trim(),
        description.trim(),
        (scope || description).trim(),
        parsedDuration,
        durationLabel,
        parsedMilestoneCount,
        parsedBudget,
        expected_outcomes.trim(),
        computedStart,
        computedEnd,
        req.user.id,
      ]
    );
    const pilotId = pilotRes.insertId;

    await conn.execute(
      `INSERT INTO pilot_plan_revisions (pilot_id, action_type, actor_id, actor_role, remarks, milestone_snapshot)
       VALUES (?, 'Pilot Configured', ?, ?, ?, NULL)`,
      [
        pilotId,
        req.user.id,
        req.user.role,
        `Pilot "${pilot_title.trim()}" configured (${durationLabel}, ${computedStart} to ${computedEnd}) with ${parsedMilestoneCount} milestones planned for Expert work assignment.`,
      ]
    );

    // Copy challenge KPIs into pilot KPI results tracking
    const [challengeKpis] = await conn.execute('SELECT * FROM challenge_kpis WHERE challenge_id = ?', [challengeId]);
    for (const ck of challengeKpis) {
      await conn.execute(
        `INSERT INTO kpi_results (pilot_id, challenge_kpi_id, kpi_name, metric_unit, target_value, validation_status)
         VALUES (?, ?, ?, ?, ?, 'Pending')`,
        [pilotId, ck.id, ck.kpi_name, ck.metric_unit, ck.target_value]
      );
    }

    if (Array.isArray(extra_kpis)) {
      for (const ek of extra_kpis) {
        if (!ek.kpi_name || !ek.target_value) continue;
        await conn.execute(
          `INSERT INTO kpi_results (pilot_id, challenge_kpi_id, kpi_name, metric_unit, target_value, validation_status)
           VALUES (?, NULL, ?, ?, ?, 'Pending')`,
          [pilotId, ek.kpi_name.trim(), (ek.metric_unit || '%').trim(), String(ek.target_value).trim()]
        );
      }
    }

    await notifyExperts(conn, {
      title: 'New Pilot Configured — Define Milestone Work',
      message: `${depts[0]?.department_name || 'Government Department'} configured pilot "${pilot_title.trim()}" for ${startupName} (${durationLabel}, ${parsedMilestoneCount} milestones). Please define what work will be completed in each milestone.`,
      type: 'PILOT_CONFIGURED',
      entityType: 'pilot',
      entityId: pilotId,
      linkUrl: `/expert/milestones?tab=planning&pilotId=${pilotId}`,
      specificExpertId: expertId,
    });

    await conn.commit();

    await recordAudit({
      user: req.user,
      action: 'PILOT_CONFIGURED_FOR_PLANNING',
      entityType: 'pilot',
      entityId: pilotId,
      details: `Configured pilot "${pilot_title.trim()}" (${durationLabel}, ${parsedMilestoneCount} milestones) for "${challengeTitle}". Status: Awaiting Expert Milestone Planning.`,
      req,
    });

    res.status(201).json({
      message: `Pilot "${pilot_title.trim()}" saved (${parsedMilestoneCount} milestones configured). Status is "Awaiting Expert Milestone Planning" and the assigned Expert has been notified to define the milestone work.`,
      pilotId,
      status: 'Awaiting Expert Milestone Planning',
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

/**
 * Government Reopens and Edits Pilot Configuration (before Expert submits/approves milestone plan)
 */
async function updatePilotPlan(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const {
      pilot_title,
      description,
      scope,
      duration_days,
      total_milestones_planned,
      expected_outcomes,
      start_date,
      end_date,
      milestones,
    } = req.body;

    if (Array.isArray(milestones) && milestones.length > 0) {
      return res.status(400).json({
        message: 'Government only sets total number of milestones. Expert defines individual milestone work.',
      });
    }

    const [pilots] = await conn.execute(
      `SELECT pp.*, gd.user_id AS gov_user_id, gd.department_name, sp.startup_name
       FROM pilot_projects pp
       JOIN government_departments gd ON pp.department_id = gd.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       WHERE pp.id = ? LIMIT 1`,
      [id]
    );
    if (!pilots.length) {
      return res.status(404).json({ message: 'Pilot project not found.' });
    }
    const pilot = pilots[0];

    if (pilot.gov_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Only the owning Government department can edit this pilot configuration.' });
    }

    const editableStatuses = [
      'Awaiting Expert Milestone Planning',
      'Awaiting Expert Milestone Plan',
      'Awaiting Expert Review',
      'Changes Requested',
      'Pending',
    ];
    if (!editableStatuses.includes(pilot.status)) {
      return res.status(400).json({
        message: `Pilot configuration cannot be edited while status is "${pilot.status}".`,
      });
    }

    if (!pilot_title?.trim() || !description?.trim() || !expected_outcomes?.trim()) {
      return res.status(400).json({
        message: 'Pilot title, pilot description, and overall expected outcome are required.',
      });
    }

    const parsedDuration = Number(duration_days);
    if (!Number.isInteger(parsedDuration) || parsedDuration < 1 || parsedDuration > 1825) {
      return res.status(400).json({ message: 'Total testing duration in days must be a positive whole number.' });
    }

    const parsedMilestoneCount = Number(total_milestones_planned);
    if (!Number.isInteger(parsedMilestoneCount) || parsedMilestoneCount < 1 || parsedMilestoneCount > 100) {
      return res.status(400).json({ message: 'Total number of milestones must be a positive whole number.' });
    }
    if (parsedMilestoneCount > parsedDuration) {
      return res.status(400).json({
        message: `Total number of milestones (${parsedMilestoneCount}) cannot exceed pilot testing duration (${parsedDuration} days).`,
      });
    }

    const computedStart = toDateStr(start_date);
    const computedEnd = toDateStr(end_date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(computedStart) || !/^\d{4}-\d{2}-\d{2}$/.test(computedEnd)) {
      return res.status(400).json({ message: 'Valid pilot start date and end date are required.' });
    }
    if (computedEnd < computedStart) {
      return res.status(400).json({ message: 'Pilot end date cannot be earlier than pilot start date.' });
    }

    const durationLabel = `${parsedDuration} days`;

    await conn.beginTransaction();

    await conn.execute(
      `UPDATE pilot_projects SET
        pilot_title = ?, description = ?, scope = ?, duration_days = ?, pilot_duration_label = ?,
        total_milestones_planned = ?, expected_outcomes = ?, start_date = ?, end_date = ?,
        status = 'Awaiting Expert Milestone Planning'
       WHERE id = ?`,
      [
        pilot_title.trim(),
        description.trim(),
        (scope || description).trim(),
        parsedDuration,
        durationLabel,
        parsedMilestoneCount,
        expected_outcomes.trim(),
        computedStart,
        computedEnd,
        id,
      ]
    );

    await conn.execute(
      `INSERT INTO pilot_plan_revisions (pilot_id, action_type, actor_id, actor_role, remarks, milestone_snapshot)
       VALUES (?, 'Pilot Configured', ?, 'government', ?, NULL)`,
      [
        id,
        req.user.id,
        `Updated pilot "${pilot_title.trim()}" (${durationLabel}, ${parsedMilestoneCount} milestones planned).`,
      ]
    );

    await notifyExperts(conn, {
      title: 'Pilot Configuration Updated',
      message: `${pilot.department_name} updated pilot "${pilot_title.trim()}" (${durationLabel}, ${parsedMilestoneCount} milestones).`,
      type: 'PILOT_CONFIGURED',
      entityType: 'pilot',
      entityId: Number(id),
      linkUrl: `/expert/milestones?tab=planning&pilotId=${id}`,
      specificExpertId: pilot.assigned_expert_id,
    });

    await conn.commit();

    await recordAudit({
      user: req.user,
      action: 'PILOT_CONFIGURATION_UPDATED',
      entityType: 'pilot',
      entityId: Number(id),
      details: `Updated pilot "${pilot_title.trim()}" (${durationLabel}, ${parsedMilestoneCount} milestones).`,
      req,
    });

    res.json({
      message: `Pilot configuration updated (${durationLabel}, ${parsedMilestoneCount} milestones). Expert has been notified.`,
      status: 'Awaiting Expert Milestone Planning',
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

/**
 * Step 2: Expert Creates or Revises the Complete Technical Milestone Plan
 * Strict backend constraints:
 * - Only Expert role (and assigned expert if set)
 * - Exact milestone count === pilot.total_milestones_planned
 * - All milestone start_date and due_date must fall within [pilot.start_date, pilot.end_date]
 * - Sequential chronological deadline check
 * - Total milestone payment_amount cannot exceed Government's approved_budget
 */
async function saveMilestonePlan(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { milestones = [], plan_notes = '' } = req.body;

    const [pilots] = await conn.execute(
      `SELECT pp.*, c.title AS challenge_title, gd.user_id AS gov_user_id, gd.department_name,
        sp.startup_name
       FROM pilot_projects pp
       JOIN challenges c ON pp.challenge_id = c.id
       JOIN government_departments gd ON pp.department_id = gd.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       WHERE pp.id = ? LIMIT 1`,
      [id]
    );
    if (!pilots.length) {
      return res.status(404).json({ message: 'Pilot project not found.' });
    }
    const pilot = pilots[0];

    if (pilot.assigned_expert_id && pilot.assigned_expert_id !== req.user.id) {
      return res.status(403).json({
        message: 'Only the Expert assigned to this problem/pilot can submit its milestone plan.',
      });
    }

    if (!['Awaiting Expert Review', 'Awaiting Expert Milestone Planning', 'Awaiting Expert Milestone Plan', 'Changes Requested'].includes(pilot.status)) {
      return res.status(403).json({
        message: `Milestone plan cannot be modified while pilot status is "${pilot.status}".`,
      });
    }

    const expectedCount = Number(pilot.total_milestones_planned || 0);
    if (!Array.isArray(milestones) || milestones.length !== expectedCount) {
      return res.status(400).json({
        message: `Government specified exactly ${expectedCount} milestones. You submitted ${Array.isArray(milestones) ? milestones.length : 0}. The milestone count cannot be changed.`,
      });
    }

    const pilotStart = toDateStr(pilot.start_date);
    const pilotEnd = toDateStr(pilot.end_date);
    const approvedBudget = Number(pilot.approved_budget || 0);
    let totalPlannedBudget = 0;

    for (let i = 0; i < milestones.length; i++) {
      const m = milestones[i];
      const num = i + 1;

      if (
        !m.title?.trim() ||
        !m.description?.trim() ||
        !m.technical_requirements?.trim() ||
        !m.expected_deliverables?.trim() ||
        !m.start_date ||
        !m.due_date ||
        !(m.evaluation_criteria?.trim() || m.completion_requirements?.trim())
      ) {
        return res.status(400).json({
          message: `Milestone #${num} must include title, work description, technical requirements, expected deliverables, start date, completion deadline, and testing/evaluation criteria.`,
        });
      }

      const mStart = toDateStr(m.start_date);
      const mDue = toDateStr(m.due_date);

      if (mStart > mDue) {
        return res.status(400).json({
          message: `Milestone #${num} start date (${mStart}) cannot be after completion deadline (${mDue}).`,
        });
      }

      if (mStart < pilotStart || mDue > pilotEnd) {
        return res.status(400).json({
          message: `Milestone #${num} dates (${mStart} to ${mDue}) must fit within Government's pilot duration window (${pilotStart} to ${pilotEnd}).`,
        });
      }

      if (i > 0) {
        const prevDue = toDateStr(milestones[i - 1].due_date);
        if (mDue < prevDue) {
          return res.status(400).json({
            message: `Milestone #${num} deadline (${mDue}) cannot be earlier than Milestone #${num - 1} deadline (${prevDue}).`,
          });
        }
      }

      const amt = Number(m.payment_amount || 0);
      if (Number.isNaN(amt) || amt < 0) {
        return res.status(400).json({ message: `Milestone #${num} payment amount cannot be negative.` });
      }
      totalPlannedBudget += amt;
    }

    if (totalPlannedBudget > approvedBudget + 0.001) {
      return res.status(400).json({
        message: `Total milestone payments (${totalPlannedBudget}) cannot exceed Government's approved total budget (${approvedBudget}).`,
      });
    }

    await conn.beginTransaction();

    // Remove previous draft/revision milestones (safe because plan is not approved yet)
    await conn.execute('DELETE FROM pilot_milestones WHERE pilot_id = ?', [id]);

    for (let i = 0; i < milestones.length; i++) {
      const m = milestones[i];
      const evalCriteria = (m.evaluation_criteria || m.completion_requirements || '').trim();
      await conn.execute(
        `INSERT INTO pilot_milestones (
          pilot_id, title, description, technical_requirements, expected_deliverables,
          start_date, due_date, payment_amount, completion_requirements, evaluation_criteria,
          expert_instructions, sequence_order, status, progress_percent
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Locked', 0)`,
        [
          id,
          m.title.trim(),
          m.description.trim(),
          m.technical_requirements.trim(),
          m.expected_deliverables.trim(),
          toDateStr(m.start_date),
          toDateStr(m.due_date),
          Number(m.payment_amount || 0),
          evalCriteria,
          evalCriteria,
          m.expert_instructions?.trim() || null,
          i + 1,
        ]
      );
    }

    await conn.execute(
      `UPDATE pilot_projects SET
        assigned_expert_id = COALESCE(assigned_expert_id, ?),
        milestone_plan_status = 'Submitted for Government Approval',
        status = 'Awaiting Government Plan Approval',
        plan_submitted_at = NOW()
       WHERE id = ?`,
      [req.user.id, id]
    );

    await conn.execute(
      `INSERT INTO pilot_plan_revisions (pilot_id, action_type, actor_id, actor_role, remarks, milestone_snapshot)
       VALUES (?, 'Plan Submitted', ?, 'expert', ?, ?)`,
      [
        id,
        req.user.id,
        plan_notes?.trim() || `Submitted ${milestones.length}-milestone technical plan for Government approval.`,
        JSON.stringify(milestones),
      ]
    );

    // Notification: Expert submits milestone plan -> Government
    await createNotification(conn, {
      userId: pilot.gov_user_id,
      title: 'Milestone Plan Submitted for Approval',
      message: `Expert ${req.user.name} submitted the ${milestones.length}-milestone technical plan for "${pilot.pilot_title}". Review work descriptions, deliverables, and deadlines to approve or request changes.`,
      type: 'MILESTONE_PLAN_SUBMITTED',
      entityType: 'pilot',
      entityId: Number(id),
      linkUrl: `/government/pilots/${id}`,
    });

    await conn.commit();

    await recordAudit({
      user: req.user,
      action: 'MILESTONE_PLAN_SUBMITTED',
      entityType: 'pilot',
      entityId: Number(id),
      details: `Expert ${req.user.name} submitted ${milestones.length} milestones for pilot "${pilot.pilot_title}" (total planned payment: ${totalPlannedBudget})`,
      req,
    });

    res.status(201).json({
      message: 'Complete milestone plan submitted to Government department for approval.',
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

/**
 * Step 3: Government Reviews & Approves or Requests Changes on Milestone Plan
 */
async function reviewMilestonePlan(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { decision, remarks = '' } = req.body; // 'approve' | 'request_changes'

    if (!['approve', 'request_changes'].includes(decision)) {
      return res.status(400).json({ message: 'Decision must be "approve" or "request_changes".' });
    }

    if (decision === 'request_changes' && !remarks.trim()) {
      return res.status(400).json({ message: 'Remarks are required when requesting changes to the milestone plan.' });
    }

    const [pilots] = await conn.execute(
      `SELECT pp.*, c.title AS challenge_title, gd.user_id AS gov_user_id, gd.department_name,
        sp.user_id AS startup_user_id, sp.startup_name
       FROM pilot_projects pp
       JOIN challenges c ON pp.challenge_id = c.id
       JOIN government_departments gd ON pp.department_id = gd.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       WHERE pp.id = ? LIMIT 1`,
      [id]
    );
    if (!pilots.length) {
      return res.status(404).json({ message: 'Pilot project not found.' });
    }
    const pilot = pilots[0];

    if (pilot.gov_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Only the owning Government department can review this milestone plan.' });
    }

    if (pilot.status !== 'Awaiting Government Plan Approval') {
      return res.status(400).json({
        message: `Milestone plan cannot be reviewed while pilot status is "${pilot.status}".`,
      });
    }

    const [milestones] = await conn.execute(
      'SELECT * FROM pilot_milestones WHERE pilot_id = ? ORDER BY sequence_order ASC',
      [id]
    );
    if (decision === 'approve' && milestones.length !== Number(pilot.total_milestones_planned)) {
      return res.status(400).json({
        message: 'Cannot approve plan until all planned milestones are present.',
      });
    }

    await conn.beginTransaction();

    if (decision === 'request_changes') {
      await conn.execute(
        `UPDATE pilot_projects SET
          milestone_plan_status = 'Changes Requested',
          status = 'Changes Requested',
          plan_reviewed_by = ?,
          plan_reviewed_at = NOW(),
          plan_review_remarks = ?
         WHERE id = ?`,
        [req.user.id, remarks.trim(), id]
      );

      await conn.execute(
        `INSERT INTO pilot_plan_revisions (pilot_id, action_type, actor_id, actor_role, remarks, milestone_snapshot)
         VALUES (?, 'Changes Requested', ?, 'government', ?, ?)`,
        [id, req.user.id, remarks.trim(), JSON.stringify(milestones)]
      );

      // Notification: Government requests milestone plan changes -> Expert
      await notifyExperts(conn, {
        title: 'Changes Requested on Milestone Plan',
        message: `${pilot.department_name} requested changes on the milestone plan for "${pilot.pilot_title}": ${remarks.trim()}`,
        type: 'MILESTONE_PLAN_CHANGES_REQUESTED',
        entityType: 'pilot',
        entityId: Number(id),
        linkUrl: `/expert/milestones?tab=planning&pilotId=${id}`,
        specificExpertId: pilot.assigned_expert_id,
      });

      await conn.commit();

      await recordAudit({
        user: req.user,
        action: 'MILESTONE_PLAN_CHANGES_REQUESTED',
        entityType: 'pilot',
        entityId: Number(id),
        details: `${pilot.department_name} requested changes on milestone plan for "${pilot.pilot_title}": ${remarks.trim()}`,
        req,
      });

      return res.json({
        message: 'Revision remarks sent to the assigned Expert. Pilot status returned to "Changes Requested".',
        status: 'Changes Requested',
      });
    } else {
      const approvalNote = remarks.trim() || 'Complete milestone plan approved by Government.';

      await conn.execute(
        `UPDATE pilot_projects SET
          milestone_plan_status = 'Approved',
          status = 'Approved - Ready to Start',
          plan_reviewed_by = ?,
          plan_reviewed_at = NOW(),
          plan_review_remarks = ?
         WHERE id = ?`,
        [req.user.id, approvalNote, id]
      );

      // Ensure ONLY Milestone 1 is unlocked initially; #2+ remain Locked
      await conn.execute("UPDATE pilot_milestones SET status = 'Locked', unlocked_at = NULL WHERE pilot_id = ?", [id]);
      await conn.execute(
        "UPDATE pilot_milestones SET status = 'Active', unlocked_at = NOW() WHERE pilot_id = ? AND sequence_order = 1",
        [id]
      );

      await conn.execute(
        `INSERT INTO pilot_plan_revisions (pilot_id, action_type, actor_id, actor_role, remarks, milestone_snapshot)
         VALUES (?, 'Plan Approved', ?, 'government', ?, ?)`,
        [id, req.user.id, approvalNote, JSON.stringify(milestones)]
      );

      // Notification: Government approves milestone plan -> Startup, Expert and Admin
      await createNotification(conn, {
        userId: pilot.startup_user_id,
        title: 'Pilot Milestone Plan Approved — Ready to Start',
        message: `${pilot.department_name} approved the ${milestones.length}-milestone plan for "${pilot.pilot_title}". Milestone 1 is unlocked—click "Start Milestone" to begin!`,
        type: 'MILESTONE_PLAN_APPROVED',
        entityType: 'pilot',
        entityId: Number(id),
        linkUrl: `/startup/pilots/${id}`,
      });

      await notifyExperts(conn, {
        title: 'Milestone Plan Approved by Government',
        message: `${pilot.department_name} approved your milestone plan for "${pilot.pilot_title}". The pilot is now Ready to Start.`,
        type: 'MILESTONE_PLAN_APPROVED',
        entityType: 'pilot',
        entityId: Number(id),
        linkUrl: `/expert/milestones?pilotId=${id}`,
        specificExpertId: pilot.assigned_expert_id,
      });

      await notifyAdmins(conn, {
        title: 'Pilot Milestone Plan Approved',
        message: `${pilot.department_name} approved the milestone plan for "${pilot.pilot_title}" (${pilot.startup_name}). Status: Approved - Ready to Start.`,
        type: 'MILESTONE_PLAN_APPROVED',
        entityType: 'pilot',
        entityId: Number(id),
        linkUrl: '/admin/pilots',
      });

      await conn.commit();

      await recordAudit({
        user: req.user,
        action: 'MILESTONE_PLAN_APPROVED',
        entityType: 'pilot',
        entityId: Number(id),
        details: `${pilot.department_name} approved milestone plan for "${pilot.pilot_title}". Status: Approved - Ready to Start; Milestone 1 unlocked.`,
        req,
      });

      return res.json({
        message:
          'Milestone plan approved! Pilot status is now "Approved - Ready to Start", Milestone 1 is unlocked for the startup, and Startup, Expert, and Admin have been notified.',
        status: 'Approved - Ready to Start',
      });
    }
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function listPilots(req, res, next) {
  try {
    let whereClause = 'WHERE 1=1';
    const params = [];

    if (req.user.role === 'government') {
      whereClause += ' AND gd.user_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'startup') {
      // Startups can only view pilots once Government has approved the milestone plan
      whereClause += " AND sp.user_id = ? AND pp.milestone_plan_status = 'Approved'";
      params.push(req.user.id);
    } else if (req.user.role === 'expert') {
      whereClause += ' AND (pp.assigned_expert_id IS NULL OR pp.assigned_expert_id = ?)';
      params.push(req.user.id);
    }

    const pilots = await query(
      `SELECT pp.*, c.title AS challenge_title, c.category AS challenge_category,
        c.description AS challenge_description, c.required_technologies, c.required_skills,
        sp.startup_name, sp.description AS startup_description, sp.technologies AS startup_technologies,
        sp.skills_capabilities, sp.industry_category, sp.city_state, sp.founder_name,
        gd.department_name,
        u.name AS expert_name,
        sd.decision AS scale_up_decision, sd.decided_at AS scale_up_decided_at,
        (SELECT COUNT(*) FROM pilot_milestones pm WHERE pm.pilot_id = pp.id) AS total_milestones,
        (SELECT COUNT(*) FROM pilot_milestones pm WHERE pm.pilot_id = pp.id AND pm.status = 'Completed') AS completed_milestones,
        (SELECT COUNT(*) FROM pilot_milestones pm WHERE pm.pilot_id = pp.id AND pm.status IN ('Submitted for Expert Review', 'Submitted for Admin Review')) AS pending_admin_milestones,
        (SELECT COUNT(*) FROM pilot_milestones pm WHERE pm.pilot_id = pp.id AND pm.status IN ('Approved by Expert', 'Approved by Admin')) AS pending_payment_milestones,
        (SELECT COUNT(*) FROM kpi_results kr WHERE kr.pilot_id = pp.id) AS total_kpis,
        (SELECT COUNT(*) FROM kpi_results kr WHERE kr.pilot_id = pp.id AND kr.validation_status = 'Verified') AS verified_kpis
       FROM pilot_projects pp
       JOIN challenges c ON pp.challenge_id = c.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       JOIN government_departments gd ON pp.department_id = gd.id
       LEFT JOIN users u ON pp.assigned_expert_id = u.id
       LEFT JOIN scale_up_decisions sd ON sd.pilot_id = pp.id
       ${whereClause}
       ORDER BY pp.created_at DESC`,
      params
    );

    res.json({ pilots });
  } catch (err) {
    next(err);
  }
}

async function checkPilotAccess(pilotId, user) {
  const rows = await query(
    `SELECT pp.*, c.title AS challenge_title, c.category AS challenge_category,
      c.description AS challenge_description, c.required_technologies, c.required_skills,
      c.expected_outcomes AS challenge_expected_outcomes,
      sp.startup_name, sp.user_id AS startup_user_id, sp.founder_name, sp.contact_email AS startup_email,
      sp.description AS startup_description, sp.technologies AS startup_technologies,
      sp.skills_capabilities, sp.industry_category, sp.city_state, sp.website_url AS startup_website,
      gd.department_name, gd.ministry_or_agency, gd.user_id AS gov_user_id,
      u.name AS expert_name, u.email AS expert_email, u.expertise_domain AS expert_domain
     FROM pilot_projects pp
     JOIN challenges c ON pp.challenge_id = c.id
     JOIN startup_profiles sp ON pp.startup_id = sp.id
     JOIN government_departments gd ON pp.department_id = gd.id
     LEFT JOIN users u ON pp.assigned_expert_id = u.id
     WHERE pp.id = ? LIMIT 1`,
    [pilotId]
  );

  if (!rows.length) return { error: 404, message: 'Pilot project not found.' };
  const pilot = rows[0];

  if (user.role === 'admin' || user.role === 'expert') return { pilot };
  if (user.role === 'government' && pilot.gov_user_id === user.id) return { pilot };
  if (user.role === 'startup' && pilot.startup_user_id === user.id) {
    if (pilot.milestone_plan_status !== 'Approved') {
      return {
        error: 403,
        message: 'This pilot milestone plan is still under preparation/approval and is not yet active for the startup.',
      };
    }
    return { pilot };
  }

  return { error: 403, message: 'You are not authorized to access this pilot project.' };
}

async function getPilotById(req, res, next) {
  try {
    const { id } = req.params;
    const access = await checkPilotAccess(id, req.user);
    if (access.error) {
      return res.status(access.error).json({ message: access.message });
    }

    const milestones = await query(
      `SELECT pm.*, adm.name AS admin_reviewer_name,
        mp.id AS payment_id, mp.payment_reference, mp.amount AS paid_amount,
        mp.payment_status, mp.authorized_at, mp.remarks AS payment_remarks,
        authu.name AS payment_authorized_by_name
       FROM pilot_milestones pm
       LEFT JOIN users adm ON pm.admin_reviewed_by = adm.id
       LEFT JOIN milestone_payments mp ON mp.milestone_id = pm.id
       LEFT JOIN users authu ON mp.authorized_by = authu.id
       WHERE pm.pilot_id = ?
       ORDER BY pm.sequence_order ASC, pm.id ASC`,
      [id]
    );

    let evidence = await query(
      `SELECT es.*, sub.name AS submitted_by_name, ver.name AS verified_by_name
       FROM evidence_submissions es
       JOIN users sub ON es.submitted_by = sub.id
       LEFT JOIN users ver ON es.verified_by = ver.id
       WHERE es.pilot_id = ?
       ORDER BY es.submitted_at DESC`,
      [id]
    );

    if (req.user.role === 'startup') {
      const unlockedIds = new Set(milestones.filter((m) => m.status !== 'Locked').map((m) => m.id));
      evidence = evidence.filter((ev) => unlockedIds.has(ev.milestone_id));
    }

    const kpiResults = await query(
      `SELECT kr.*, val.name AS validated_by_name
       FROM kpi_results kr
       LEFT JOIN users val ON kr.validated_by = val.id
       WHERE kr.pilot_id = ?
       ORDER BY kr.id ASC`,
      [id]
    );

    const decisions = await query(
      `SELECT sd.*, u.name AS decided_by_name
       FROM scale_up_decisions sd
       JOIN users u ON sd.decided_by = u.id
       WHERE sd.pilot_id = ? LIMIT 1`,
      [id]
    );

    const planRevisions = await query(
      `SELECT ppr.*, u.name AS actor_name
       FROM pilot_plan_revisions ppr
       JOIN users u ON ppr.actor_id = u.id
       WHERE ppr.pilot_id = ?
       ORDER BY ppr.created_at DESC, ppr.id DESC`,
      [id]
    );

    res.json({
      pilot: access.pilot,
      milestones,
      evidence,
      kpiResults,
      scaleUpDecision: decisions[0] || null,
      planRevisions,
    });
  } catch (err) {
    next(err);
  }
}

async function startMilestone(req, res, next) {
  try {
    const { milestoneId } = req.params;

    const rows = await query(
      `SELECT pm.*, sp.user_id AS startup_user_id, pp.pilot_title, pp.id AS pilot_id,
        pp.status AS pilot_status, pp.milestone_plan_status
       FROM pilot_milestones pm
       JOIN pilot_projects pp ON pm.pilot_id = pp.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       WHERE pm.id = ? LIMIT 1`,
      [milestoneId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Milestone not found.' });
    }
    const milestone = rows[0];

    if (milestone.startup_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Only the assigned startup can start this milestone.' });
    }

    if (milestone.milestone_plan_status !== 'Approved') {
      return res.status(403).json({
        message: 'Milestone cannot be started until Government approves the milestone plan.',
      });
    }

    if (milestone.status !== 'Active') {
      return res.status(403).json({
        message:
          milestone.status === 'Locked'
            ? 'This milestone is locked until the previous milestone is approved and payment authorization is recorded.'
            : `Cannot start milestone from "${milestone.status}" state.`,
      });
    }

    await query(
      "UPDATE pilot_milestones SET status = 'In Progress', started_at = NOW(), progress_percent = 20 WHERE id = ?",
      [milestoneId]
    );

    if (milestone.pilot_status === 'Approved - Ready to Start') {
      await query("UPDATE pilot_projects SET status = 'In Progress' WHERE id = ?", [milestone.pilot_id]);
    }

    await recordAudit({
      user: req.user,
      action: 'MILESTONE_STARTED',
      entityType: 'milestone',
      entityId: Number(milestoneId),
      details: `Startup started Milestone #${milestone.sequence_order} ("${milestone.title}") on "${milestone.pilot_title}"`,
      req,
    });

    res.json({ message: `Milestone ${milestone.sequence_order} started and now In Progress.` });
  } catch (err) {
    next(err);
  }
}

async function updateMilestoneProgress(req, res, next) {
  try {
    const { milestoneId } = req.params;
    const { progress_percent } = req.body;

    const rows = await query(
      `SELECT pm.*, sp.user_id AS startup_user_id, pp.milestone_plan_status
       FROM pilot_milestones pm
       JOIN pilot_projects pp ON pm.pilot_id = pp.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       WHERE pm.id = ? LIMIT 1`,
      [milestoneId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Milestone not found.' });
    }
    const milestone = rows[0];

    if (milestone.startup_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Only the assigned startup can update milestone progress.' });
    }

    if (milestone.milestone_plan_status !== 'Approved' || !['Active', 'In Progress', 'Rejected'].includes(milestone.status)) {
      return res.status(403).json({
        message: `Cannot update progress while milestone status is "${milestone.status}". Only the unlocked active milestone can be updated.`,
      });
    }

    const pct = Math.min(100, Math.max(0, Number(progress_percent) || 0));
    await query('UPDATE pilot_milestones SET progress_percent = ? WHERE id = ?', [pct, milestoneId]);

    await recordAudit({
      user: req.user,
      action: 'MILESTONE_PROGRESS_UPDATED',
      entityType: 'milestone',
      entityId: Number(milestoneId),
      details: `Updated Milestone #${milestone.sequence_order} ("${milestone.title}") progress to ${pct}%`,
      req,
    });

    res.json({ message: 'Milestone progress updated.' });
  } catch (err) {
    next(err);
  }
}

async function submitEvidence(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { milestoneId } = req.params;
    const { title, summary, test_methodology, observations, completion_remarks, artifact_url } = req.body;

    if (!title || !summary || !completion_remarks) {
      return res.status(400).json({
        message: 'Report title, work summary, and completion remarks are required.',
      });
    }

    const [rows] = await conn.execute(
      `SELECT pm.*, pp.id AS pilot_id, pp.pilot_title, pp.assigned_expert_id, pp.milestone_plan_status,
        sp.user_id AS startup_user_id, sp.startup_name
       FROM pilot_milestones pm
       JOIN pilot_projects pp ON pm.pilot_id = pp.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       WHERE pm.id = ? LIMIT 1`,
      [milestoneId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Milestone not found.' });
    }
    const milestone = rows[0];

    if (milestone.startup_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Only the assigned startup can submit milestone evidence.' });
    }

    if (milestone.milestone_plan_status !== 'Approved') {
      return res.status(403).json({
        message: 'Milestone submissions are blocked until Government approves the milestone plan.',
      });
    }

    // STRICT SEQUENTIAL ENFORCEMENT: Cannot submit locked, already submitted, approved, or completed milestones
    if (!['Active', 'In Progress', 'Rejected'].includes(milestone.status)) {
      return res.status(403).json({
        message:
          milestone.status === 'Locked'
            ? 'This milestone is locked. Complete and finalize payment authorization for the previous milestone first.'
            : `Milestone cannot be submitted while in "${milestone.status}" state.`,
      });
    }

    await conn.beginTransaction();

    const attachmentPath = req.file ? await saveUploadedFile(conn, req.file) : null;

    const [result] = await conn.execute(
      `INSERT INTO evidence_submissions (
        milestone_id, pilot_id, submitted_by, title, summary,
        test_methodology, observations, completion_remarks, artifact_url, attachment_path, verification_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted')`,
      [
        milestoneId,
        milestone.pilot_id,
        req.user.id,
        title.trim(),
        summary.trim(),
        test_methodology || null,
        observations || null,
        completion_remarks.trim(),
        artifact_url || null,
        attachmentPath,
      ]
    );

    await conn.execute(
      "UPDATE pilot_milestones SET status = 'Submitted for Expert Review', progress_percent = 100 WHERE id = ?",
      [milestoneId]
    );

    // Notification: Startup submits milestone -> Expert and Admin
    await notifyExperts(conn, {
      title: 'Milestone Submitted for Expert Evaluation',
      message: `${milestone.startup_name} submitted Milestone ${milestone.sequence_order} ("${milestone.title}") for pilot "${milestone.pilot_title}".`,
      type: 'MILESTONE_SUBMITTED',
      entityType: 'milestone',
      entityId: Number(milestoneId),
      linkUrl: `/expert/milestones?tab=evaluation&pilotId=${milestone.pilot_id}`,
      specificExpertId: milestone.assigned_expert_id,
    });

    await notifyAdmins(conn, {
      title: 'Startup Submitted Milestone Evidence',
      message: `${milestone.startup_name} submitted Milestone ${milestone.sequence_order} ("${milestone.title}") on "${milestone.pilot_title}" for Expert evaluation.`,
      type: 'MILESTONE_SUBMITTED',
      entityType: 'milestone',
      entityId: Number(milestoneId),
      linkUrl: '/admin/pilots',
    });

    await conn.commit();

    await recordAudit({
      user: req.user,
      action: 'MILESTONE_SUBMITTED',
      entityType: 'milestone',
      entityId: Number(milestoneId),
      details: `${milestone.startup_name} submitted Milestone #${milestone.sequence_order} ("${milestone.title}") for Expert evaluation`,
      req,
    });

    res.status(201).json({
      message: 'Milestone report and evidence submitted for Expert Evaluation. Next milestone remains locked.',
      evidenceId: result.insertId,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function adminReviewMilestone(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { milestoneId } = req.params;
    const { decision, admin_remarks } = req.body; // 'approve' or 'reject'

    if (!['approve', 'reject'].includes(decision)) {
      return res.status(400).json({ message: 'Decision must be "approve" or "reject".' });
    }
    if (!admin_remarks || !admin_remarks.trim()) {
      return res.status(400).json({ message: 'Expert evaluation remarks are required.' });
    }

    const [rows] = await conn.execute(
      `SELECT pm.*, pp.pilot_title, pp.startup_id, pp.department_id, pp.assigned_expert_id,
        sp.user_id AS startup_user_id, sp.startup_name,
        gd.user_id AS gov_user_id, gd.department_name
       FROM pilot_milestones pm
       JOIN pilot_projects pp ON pm.pilot_id = pp.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       JOIN government_departments gd ON pp.department_id = gd.id
       WHERE pm.id = ? LIMIT 1`,
      [milestoneId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Milestone not found.' });
    }
    const milestone = rows[0];

    if (milestone.assigned_expert_id && milestone.assigned_expert_id !== req.user.id) {
      return res.status(403).json({
        message: 'Only the Expert assigned to this pilot can evaluate submitted milestones.',
      });
    }

    // STRICT ENFORCEMENT: Expert must NOT approve/reject an unsubmitted milestone
    if (!['Submitted for Expert Review', 'Submitted for Admin Review'].includes(milestone.status)) {
      return res.status(400).json({
        message: `Expert evaluation is only permitted when milestone is submitted for review (current status: "${milestone.status}").`,
      });
    }

    await conn.beginTransaction();

    if (decision === 'approve') {
      await conn.execute(
        `UPDATE pilot_milestones SET
          status = 'Approved by Expert',
          admin_reviewed_by = ?,
          admin_reviewed_at = NOW(),
          admin_remarks = ?
         WHERE id = ?`,
        [req.user.id, admin_remarks.trim(), milestoneId]
      );

      await conn.execute(
        `UPDATE evidence_submissions SET
          verification_status = 'Approved by Expert',
          reviewer_remarks = ?,
          verified_by = ?,
          verified_at = NOW()
         WHERE milestone_id = ? AND verification_status = 'Submitted'`,
        [admin_remarks.trim(), req.user.id, milestoneId]
      );

      // Prepare Pending Authorization payment record if applicable (or 0 for no-payment steps)
      const [existingPay] = await conn.execute(
        'SELECT id FROM milestone_payments WHERE milestone_id = ? LIMIT 1',
        [milestoneId]
      );
      const payRef = `PAY-PS-${new Date().getFullYear()}-M${milestoneId}-${Math.floor(1000 + Math.random() * 9000)}`;
      if (!existingPay.length) {
        await conn.execute(
          `INSERT INTO milestone_payments (
            pilot_id, milestone_id, startup_id, department_id, payment_reference, amount, payment_status
          ) VALUES (?, ?, ?, ?, ?, ?, 'Pending Authorization')`,
          [
            milestone.pilot_id,
            milestoneId,
            milestone.startup_id,
            milestone.department_id,
            payRef,
            milestone.payment_amount,
          ]
        );
      } else {
        await conn.execute(
          "UPDATE milestone_payments SET payment_status = 'Pending Authorization' WHERE milestone_id = ?",
          [milestoneId]
        );
      }

      // Notification: Expert approves milestone -> Startup, Government and Admin
      await createNotification(conn, {
        userId: milestone.gov_user_id,
        title: 'Milestone Approved by Expert — Authorization Pending',
        message: `Milestone ${milestone.sequence_order} ("${milestone.title}") for "${milestone.pilot_title}" was approved by Expert. Please record payment authorization (or No Payment Applicable) to unlock the next milestone.`,
        type: 'PAYMENT_PENDING',
        entityType: 'pilot',
        entityId: milestone.pilot_id,
        linkUrl: `/government/pilots/${milestone.pilot_id}`,
      });

      await createNotification(conn, {
        userId: milestone.startup_user_id,
        title: `Milestone ${milestone.sequence_order} Approved by Expert`,
        message: `Expert approved Milestone ${milestone.sequence_order} ("${milestone.title}"). Next milestone will unlock after Government authorization.`,
        type: 'MILESTONE_APPROVED',
        entityType: 'pilot',
        entityId: milestone.pilot_id,
        linkUrl: `/startup/pilots/${milestone.pilot_id}`,
      });

      await notifyAdmins(conn, {
        title: `Milestone ${milestone.sequence_order} Approved by Expert`,
        message: `Expert ${req.user.name} approved Milestone ${milestone.sequence_order} ("${milestone.title}") on "${milestone.pilot_title}".`,
        type: 'MILESTONE_APPROVED',
        entityType: 'pilot',
        entityId: milestone.pilot_id,
        linkUrl: '/admin/pilots',
      });

      await conn.commit();

      await recordAudit({
        user: req.user,
        action: 'MILESTONE_APPROVED_BY_EXPERT',
        entityType: 'milestone',
        entityId: Number(milestoneId),
        details: `Expert ${req.user.name} approved Milestone #${milestone.sequence_order} ("${milestone.title}") for ${milestone.startup_name}. Government notified for authorization.`,
        req,
      });

      return res.json({
        message: 'Milestone approved by Expert. Government department, Startup, and Admin have been notified.',
      });
    } else {
      // Reject / Request Correction
      await conn.execute(
        `UPDATE pilot_milestones SET
          status = 'Rejected',
          admin_reviewed_by = ?,
          admin_reviewed_at = NOW(),
          admin_remarks = ?
         WHERE id = ?`,
        [req.user.id, admin_remarks.trim(), milestoneId]
      );

      await conn.execute(
        `UPDATE evidence_submissions SET
          verification_status = 'Rejected',
          reviewer_remarks = ?,
          verified_by = ?,
          verified_at = NOW()
         WHERE milestone_id = ? AND verification_status = 'Submitted'`,
        [admin_remarks.trim(), req.user.id, milestoneId]
      );

      // Notification: Expert rejects milestone -> Startup, Government and Admin
      await createNotification(conn, {
        userId: milestone.startup_user_id,
        title: `Correction Requested — Milestone ${milestone.sequence_order}`,
        message: `Expert requested corrections on Milestone ${milestone.sequence_order} ("${milestone.title}"): ${admin_remarks.trim()}`,
        type: 'MILESTONE_REJECTED',
        entityType: 'pilot',
        entityId: milestone.pilot_id,
        linkUrl: `/startup/pilots/${milestone.pilot_id}`,
      });

      await createNotification(conn, {
        userId: milestone.gov_user_id,
        title: `Milestone ${milestone.sequence_order} Returned for Corrections`,
        message: `Expert ${req.user.name} rejected Milestone ${milestone.sequence_order} ("${milestone.title}") on "${milestone.pilot_title}" and asked ${milestone.startup_name} to resubmit.`,
        type: 'MILESTONE_REJECTED',
        entityType: 'pilot',
        entityId: milestone.pilot_id,
        linkUrl: `/government/pilots/${milestone.pilot_id}`,
      });

      await notifyAdmins(conn, {
        title: `Milestone ${milestone.sequence_order} Rejected by Expert`,
        message: `Expert ${req.user.name} requested corrections on Milestone ${milestone.sequence_order} ("${milestone.title}") for "${milestone.pilot_title}".`,
        type: 'MILESTONE_REJECTED',
        entityType: 'pilot',
        entityId: milestone.pilot_id,
        linkUrl: '/admin/pilots',
      });

      await conn.commit();

      await recordAudit({
        user: req.user,
        action: 'MILESTONE_REJECTED_BY_EXPERT',
        entityType: 'milestone',
        entityId: Number(milestoneId),
        details: `Expert ${req.user.name} rejected / requested correction on Milestone #${milestone.sequence_order} ("${milestone.title}"): ${admin_remarks.trim()}`,
        req,
      });

      return res.json({
        message: 'Milestone correction requested. Startup, Government, and Admin have been notified.',
      });
    }
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function authorizeMilestonePayment(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { milestoneId } = req.params;
    const { payment_status = 'Payment Generated', remarks = '', no_payment_applicable = false } = req.body;

    const effectiveStatus = no_payment_applicable ? 'No Payment Applicable' : payment_status;
    const allowedStatuses = ['Payment Generated', 'Payment Released', 'Payment Failed', 'No Payment Applicable'];
    if (!allowedStatuses.includes(effectiveStatus)) {
      return res.status(400).json({ message: 'Invalid payment authorization status.' });
    }

    const [rows] = await conn.execute(
      `SELECT pm.*, pp.pilot_title, pp.startup_id, pp.department_id, pp.assigned_expert_id,
        sp.user_id AS startup_user_id, sp.startup_name,
        gd.user_id AS gov_user_id, gd.department_name
       FROM pilot_milestones pm
       JOIN pilot_projects pp ON pm.pilot_id = pp.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       JOIN government_departments gd ON pp.department_id = gd.id
       WHERE pm.id = ? LIMIT 1`,
      [milestoneId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Milestone not found.' });
    }
    const milestone = rows[0];

    if (milestone.gov_user_id !== req.user.id) {
      return res.status(403).json({
        message: 'Only the owning Government department can authorize payment for this milestone.',
      });
    }

    // STRICT ENFORCEMENT: Government MUST NOT authorize payment before Expert approves the milestone!
    if (!['Approved by Expert', 'Approved by Admin'].includes(milestone.status)) {
      return res.status(403).json({
        message: `Payment cannot be authorized because milestone status is "${milestone.status}". Expert approval ("Approved by Expert") is required first.`,
      });
    }

    await conn.beginTransaction();

    const isNoPayment = effectiveStatus === 'No Payment Applicable';
    const prefix = isNoPayment ? 'NOPAY' : 'PAY';
    const payRef = `${prefix}-PS-${new Date().getFullYear()}-M${milestoneId}-${Math.floor(1000 + Math.random() * 9000)}`;
    const recordAmount = isNoPayment ? 0 : Number(milestone.payment_amount || 0);
    const defaultRemark = isNoPayment
      ? 'No payment applicable — Government authorized milestone completion and progression.'
      : 'Payment authorization recorded by Government department (prototype record, no external gateway).';

    const [existingPay] = await conn.execute(
      'SELECT * FROM milestone_payments WHERE milestone_id = ? LIMIT 1',
      [milestoneId]
    );

    if (existingPay.length) {
      if (['Payment Generated', 'Payment Released', 'No Payment Applicable'].includes(existingPay[0].payment_status)) {
        await conn.rollback();
        return res.status(409).json({ message: 'Authorization has already been recorded for this milestone.' });
      }
      await conn.execute(
        `UPDATE milestone_payments SET
          payment_reference = ?,
          amount = ?,
          payment_status = ?,
          authorized_by = ?,
          authorized_at = NOW(),
          remarks = ?
         WHERE milestone_id = ?`,
        [
          isNoPayment ? payRef : existingPay[0].payment_reference || payRef,
          recordAmount,
          effectiveStatus,
          req.user.id,
          remarks || defaultRemark,
          milestoneId,
        ]
      );
    } else {
      await conn.execute(
        `INSERT INTO milestone_payments (
          pilot_id, milestone_id, startup_id, department_id, payment_reference,
          amount, payment_status, authorized_by, authorized_at, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)`,
        [
          milestone.pilot_id,
          milestoneId,
          milestone.startup_id,
          milestone.department_id,
          payRef,
          recordAmount,
          effectiveStatus,
          req.user.id,
          remarks || defaultRemark,
        ]
      );
    }

    const [savedPayRows] = await conn.execute('SELECT * FROM milestone_payments WHERE milestone_id = ? LIMIT 1', [
      milestoneId,
    ]);
    const savedPayment = savedPayRows[0];

    let unlockedMilestone = null;
    let allCompleted = false;

    if (['Payment Generated', 'Payment Released', 'No Payment Applicable'].includes(effectiveStatus)) {
      await conn.execute(
        "UPDATE pilot_milestones SET status = 'Completed', completed_at = NOW() WHERE id = ?",
        [milestoneId]
      );

      // Notification: Government records payment authorization or no-payment approval -> Startup, Expert and Admin
      const authSummary = isNoPayment
        ? `Government recorded "No Payment Applicable" (${savedPayment.payment_reference}) for Milestone ${milestone.sequence_order} ("${milestone.title}") on "${milestone.pilot_title}".`
        : `Government recorded "${effectiveStatus}" (${savedPayment.payment_reference}) for Milestone ${milestone.sequence_order} ("${milestone.title}") on "${milestone.pilot_title}".`;

      await createNotification(conn, {
        userId: milestone.startup_user_id,
        title: isNoPayment
          ? `No-Payment Authorization Recorded — Milestone ${milestone.sequence_order}`
          : `Payment Authorization Recorded — Milestone ${milestone.sequence_order}`,
        message: authSummary,
        type: 'PAYMENT_GENERATED',
        entityType: 'pilot',
        entityId: milestone.pilot_id,
        linkUrl: `/startup/pilots/${milestone.pilot_id}`,
      });

      await notifyExperts(conn, {
        title: `Milestone ${milestone.sequence_order} Authorization Recorded`,
        message: authSummary,
        type: 'PAYMENT_GENERATED',
        entityType: 'pilot',
        entityId: milestone.pilot_id,
        linkUrl: `/expert/milestones?tab=evaluation&pilotId=${milestone.pilot_id}`,
        specificExpertId: milestone.assigned_expert_id,
      });

      await notifyAdmins(conn, {
        title: `Milestone ${milestone.sequence_order} Payment Authorization Recorded`,
        message: authSummary,
        type: 'PAYMENT_GENERATED',
        entityType: 'pilot',
        entityId: milestone.pilot_id,
        linkUrl: '/admin/pilots',
      });

      // Unlock next sequential milestone
      const [nextRows] = await conn.execute(
        `SELECT * FROM pilot_milestones
         WHERE pilot_id = ? AND sequence_order > ?
         ORDER BY sequence_order ASC LIMIT 1`,
        [milestone.pilot_id, milestone.sequence_order]
      );

      if (nextRows.length > 0) {
        const nextM = nextRows[0];
        await conn.execute(
          "UPDATE pilot_milestones SET status = 'Active', unlocked_at = NOW() WHERE id = ?",
          [nextM.id]
        );
        unlockedMilestone = nextM;

        // Notification: Next milestone unlocks -> Startup
        await createNotification(conn, {
          userId: milestone.startup_user_id,
          title: `Milestone ${nextM.sequence_order} Unlocked!`,
          message: `Milestone ${nextM.sequence_order} ("${nextM.title}") is now active and available on "${milestone.pilot_title}". Click "Start Milestone" to begin.`,
          type: 'MILESTONE_UNLOCKED',
          entityType: 'pilot',
          entityId: milestone.pilot_id,
          linkUrl: `/startup/pilots/${milestone.pilot_id}`,
        });
      } else {
        allCompleted = true;
        await conn.execute(
          "UPDATE pilot_projects SET status = 'Completed' WHERE id = ? AND status IN ('In Progress', 'Approved - Ready to Start')",
          [milestone.pilot_id]
        );

        const doneMsg = `All milestones for pilot "${milestone.pilot_title}" (${milestone.startup_name}) have been completed and authorized!`;

        // Notification: All milestones completed -> Government, Expert, Startup and Admin
        await createNotification(conn, {
          userId: milestone.gov_user_id,
          title: 'All Pilot Milestones Completed',
          message: doneMsg,
          type: 'PILOT_ALL_MILESTONES_COMPLETED',
          entityType: 'pilot',
          entityId: milestone.pilot_id,
          linkUrl: `/government/pilots/${milestone.pilot_id}`,
        });
        await createNotification(conn, {
          userId: milestone.startup_user_id,
          title: 'All Pilot Milestones Completed',
          message: doneMsg,
          type: 'PILOT_ALL_MILESTONES_COMPLETED',
          entityType: 'pilot',
          entityId: milestone.pilot_id,
          linkUrl: `/startup/pilots/${milestone.pilot_id}`,
        });
        await notifyExperts(conn, {
          title: 'All Pilot Milestones Completed',
          message: doneMsg,
          type: 'PILOT_ALL_MILESTONES_COMPLETED',
          entityType: 'pilot',
          entityId: milestone.pilot_id,
          linkUrl: `/expert/milestones?tab=evaluation&pilotId=${milestone.pilot_id}`,
          specificExpertId: milestone.assigned_expert_id,
        });
        await notifyAdmins(conn, {
          title: 'All Pilot Milestones Completed',
          message: doneMsg,
          type: 'PILOT_ALL_MILESTONES_COMPLETED',
          entityType: 'pilot',
          entityId: milestone.pilot_id,
          linkUrl: '/admin/pilots',
        });
      }
    } else {
      // Payment Failed -> do NOT complete milestone or unlock next
      await createNotification(conn, {
        userId: milestone.startup_user_id,
        title: `Payment Authorization Failed — Milestone ${milestone.sequence_order}`,
        message: `Payment record ${savedPayment.payment_reference} for Milestone ${milestone.sequence_order} was marked as Payment Failed. Next milestone remains locked until authorization succeeds.`,
        type: 'PAYMENT_FAILED',
        entityType: 'pilot',
        entityId: milestone.pilot_id,
        linkUrl: `/startup/pilots/${milestone.pilot_id}`,
      });
    }

    await conn.commit();

    await recordAudit({
      user: req.user,
      action:
        effectiveStatus === 'Payment Failed'
          ? 'PAYMENT_FAILED'
          : isNoPayment
          ? 'NO_PAYMENT_PROGRESSION_AUTHORIZED'
          : 'PAYMENT_GENERATED',
      entityType: 'milestone',
      entityId: Number(milestoneId),
      details: `${effectiveStatus} (${savedPayment.payment_reference}, amount ${savedPayment.amount}) for Milestone #${milestone.sequence_order} ("${milestone.title}")${
        unlockedMilestone ? `; unlocked Milestone #${unlockedMilestone.sequence_order}` : allCompleted ? '; all milestones completed' : ''
      }`,
      req,
    });

    res.json({
      message:
        effectiveStatus === 'Payment Failed'
          ? 'Payment recorded as Payment Failed. Next milestone remains locked.'
          : unlockedMilestone
          ? `${isNoPayment ? 'No Payment Applicable recorded' : `Payment authorized (${savedPayment.payment_reference})`}. Milestone ${milestone.sequence_order} marked Completed and Milestone ${unlockedMilestone.sequence_order} unlocked.`
          : `${isNoPayment ? 'No Payment Applicable recorded' : `Payment authorized (${savedPayment.payment_reference})`}. All pilot milestones are now Completed.`,
      payment: savedPayment,
      unlockedMilestoneId: unlockedMilestone?.id || null,
      allCompleted,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function updatePaymentStatus(req, res, next) {
  try {
    const { paymentId } = req.params;
    const { payment_status, remarks } = req.body;

    const valid = ['Payment Generated', 'Payment Released', 'Payment Failed', 'No Payment Applicable'];
    if (!valid.includes(payment_status)) {
      return res.status(400).json({ message: 'Invalid payment status.' });
    }

    const rows = await query(
      `SELECT mp.*, gd.user_id AS gov_user_id, pm.title AS milestone_title, pm.sequence_order
       FROM milestone_payments mp
       JOIN government_departments gd ON mp.department_id = gd.id
       JOIN pilot_milestones pm ON mp.milestone_id = pm.id
       WHERE mp.id = ? LIMIT 1`,
      [paymentId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Payment record not found.' });
    }
    const pay = rows[0];

    if (req.user.role === 'government' && pay.gov_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    await query(
      'UPDATE milestone_payments SET payment_status = ?, remarks = COALESCE(?, remarks) WHERE id = ?',
      [payment_status, remarks || null, paymentId]
    );

    await recordAudit({
      user: req.user,
      action: 'PAYMENT_STATUS_UPDATED',
      entityType: 'payment',
      entityId: Number(paymentId),
      details: `Updated payment ${pay.payment_reference} status to "${payment_status}" for Milestone #${pay.sequence_order}`,
      req,
    });

    res.json({ message: `Payment status updated to ${payment_status}.` });
  } catch (err) {
    next(err);
  }
}

async function listAdminMilestoneSubmissions(req, res, next) {
  try {
    const { status = 'All' } = req.query;
    const params = [];
    let sql = `
      SELECT pm.*, pp.pilot_title, pp.id AS pilot_id, c.title AS challenge_title,
        sp.startup_name, gd.department_name,
        adm.name AS admin_reviewer_name,
        mp.id AS payment_id, mp.payment_reference, mp.payment_status, mp.authorized_at
      FROM pilot_milestones pm
      JOIN pilot_projects pp ON pm.pilot_id = pp.id
      JOIN challenges c ON pp.challenge_id = c.id
      JOIN startup_profiles sp ON pp.startup_id = sp.id
      JOIN government_departments gd ON pp.department_id = gd.id
      LEFT JOIN users adm ON pm.admin_reviewed_by = adm.id
      LEFT JOIN milestone_payments mp ON mp.milestone_id = pm.id
      WHERE 1=1
    `;

    if (req.user.role === 'expert') {
      sql += ' AND (pp.assigned_expert_id IS NULL OR pp.assigned_expert_id = ?)';
      params.push(req.user.id);
    }

    if (status && status !== 'All') {
      if (status === 'Submitted for Admin Review' || status === 'Submitted for Expert Review') {
        sql += " AND pm.status IN ('Submitted for Expert Review', 'Submitted for Admin Review')";
      } else if (status === 'Approved by Admin' || status === 'Approved by Expert') {
        sql += " AND pm.status IN ('Approved by Expert', 'Approved by Admin')";
      } else {
        sql += ' AND pm.status = ?';
        params.push(status);
      }
    }

    sql +=
      " ORDER BY FIELD(pm.status, 'Submitted for Expert Review', 'Submitted for Admin Review', 'Approved by Expert', 'Approved by Admin', 'Rejected', 'Active', 'Completed', 'Locked'), pm.updated_at DESC";

    const milestones = await query(sql, params);

    for (const m of milestones) {
      m.evidence = await query(
        `SELECT es.*, u.name AS submitted_by_name
         FROM evidence_submissions es
         JOIN users u ON es.submitted_by = u.id
         WHERE es.milestone_id = ?
         ORDER BY es.submitted_at DESC`,
        [m.id]
      );
    }

    res.json({ milestones });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createPilot,
  updatePilotPlan,
  saveMilestonePlan,
  reviewMilestonePlan,
  listPilots,
  getPilotById,
  startMilestone,
  updateMilestoneProgress,
  submitEvidence,
  adminReviewMilestone,
  authorizeMilestonePayment,
  updatePaymentStatus,
  listAdminMilestoneSubmissions,
};
