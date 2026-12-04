const { query } = require('../config/db');
const { matchStartupsToChallenge } = require('../services/aiMatcher');
const { recordAudit } = require('../services/auditService');

async function submitProposal(req, res, next) {
  try {
    const {
      challenge_id,
      proposal_title,
      solution_approach,
      implementation_plan,
      proposed_technologies,
      expected_impact,
      timeline_weeks = 8,
    } = req.body;

    if (!challenge_id || !proposal_title || !solution_approach || !implementation_plan || !proposed_technologies) {
      return res.status(400).json({ message: 'Please fill all required proposal fields.' });
    }

    const startups = await query('SELECT * FROM startup_profiles WHERE user_id = ? LIMIT 1', [req.user.id]);
    if (!startups.length) {
      return res.status(404).json({ message: 'Startup profile not found. Complete your profile first.' });
    }
    const startup = startups[0];

    const challenges = await query('SELECT * FROM challenges WHERE id = ? LIMIT 1', [challenge_id]);
    if (!challenges.length) {
      return res.status(404).json({ message: 'Challenge not found.' });
    }
    const challenge = challenges[0];

    if (challenge.status !== 'Published') {
      return res.status(400).json({ message: 'Proposals can only be submitted to Published challenges.' });
    }

    const existing = await query(
      'SELECT id FROM proposals WHERE challenge_id = ? AND startup_id = ? LIMIT 1',
      [challenge_id, startup.id]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Your startup has already submitted a proposal for this challenge.' });
    }

    // Compute AI match score & explanation server-side
    const [match] = matchStartupsToChallenge(challenge, [startup]);
    const aiScore = match ? match.match_percentage : 0;
    const aiExplanation = match ? match.explanation : 'Match evaluation pending.';

    const result = await query(
      `INSERT INTO proposals (
        challenge_id, startup_id, proposal_title, solution_approach,
        implementation_plan, proposed_technologies, expected_impact,
        timeline_weeks, ai_match_score, ai_match_explanation, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted')`,
      [
        challenge_id,
        startup.id,
        proposal_title.trim(),
        solution_approach.trim(),
        implementation_plan.trim(),
        proposed_technologies.trim(),
        (expected_impact || 'Expected measurable improvement against challenge KPIs.').trim(),
        Number(timeline_weeks) || 8,
        aiScore,
        aiExplanation,
      ]
    );

    await recordAudit({
      user: req.user,
      action: 'PROPOSAL_SUBMITTED',
      entityType: 'proposal',
      entityId: result.insertId,
      details: `${startup.startup_name} submitted proposal "${proposal_title}" for challenge #${challenge_id} (AI Match: ${aiScore}%)`,
      req,
    });

    res.status(201).json({
      message: 'Proposal submitted successfully.',
      proposalId: result.insertId,
      ai_match_score: aiScore,
    });
  } catch (err) {
    next(err);
  }
}

async function listMyProposals(req, res, next) {
  try {
    const startups = await query('SELECT id FROM startup_profiles WHERE user_id = ? LIMIT 1', [req.user.id]);
    if (!startups.length) {
      return res.status(404).json({ message: 'Startup profile not found.' });
    }
    const startupId = startups[0].id;

    const proposals = await query(
      `SELECT p.*, c.title AS challenge_title, c.category AS challenge_category, c.status AS challenge_status,
        gd.department_name,
        u.name AS assigned_expert_name,
        (SELECT AVG(ee.overall_score) FROM expert_evaluations ee WHERE ee.proposal_id = p.id) AS avg_expert_score,
        (SELECT pp.id FROM pilot_projects pp WHERE pp.proposal_id = p.id LIMIT 1) AS pilot_id
       FROM proposals p
       JOIN challenges c ON p.challenge_id = c.id
       JOIN government_departments gd ON c.department_id = gd.id
       LEFT JOIN users u ON p.assigned_expert_id = u.id
       WHERE p.startup_id = ?
       ORDER BY p.created_at DESC`,
      [startupId]
    );

    res.json({ proposals });
  } catch (err) {
    next(err);
  }
}

async function listProposalsForChallenge(req, res, next) {
  try {
    const { challengeId } = req.params;
    const challenges = await query('SELECT * FROM challenges WHERE id = ? LIMIT 1', [challengeId]);
    if (!challenges.length) {
      return res.status(404).json({ message: 'Challenge not found.' });
    }

    if (req.user.role === 'government') {
      const depts = await query('SELECT id FROM government_departments WHERE user_id = ? LIMIT 1', [req.user.id]);
      if (!depts.length || depts[0].id !== challenges[0].department_id) {
        return res.status(403).json({ message: 'Access denied to another department challenge.' });
      }
    }

    const proposals = await query(
      `SELECT p.*, sp.startup_name, sp.founder_name, sp.industry_category, sp.technologies AS startup_technologies,
        sp.skills_capabilities, sp.city_state, sp.website_url, sp.previous_experience,
        u.name AS assigned_expert_name, u.expertise_domain AS assigned_expert_domain,
        (SELECT pp.id FROM pilot_projects pp WHERE pp.proposal_id = p.id LIMIT 1) AS pilot_id
       FROM proposals p
       JOIN startup_profiles sp ON p.startup_id = sp.id
       LEFT JOIN users u ON p.assigned_expert_id = u.id
       WHERE p.challenge_id = ?
       ORDER BY p.ai_match_score DESC, p.created_at DESC`,
      [challengeId]
    );

    for (const prop of proposals) {
      prop.evaluations = await query(
        `SELECT ee.*, u.name AS expert_name, u.expertise_domain
         FROM expert_evaluations ee
         JOIN users u ON ee.expert_id = u.id
         WHERE ee.proposal_id = ?
         ORDER BY ee.evaluated_at DESC`,
        [prop.id]
      );
    }

    res.json({ proposals });
  } catch (err) {
    next(err);
  }
}

async function assignExpert(req, res, next) {
  try {
    const { id } = req.params;
    const { expert_id } = req.body;
    if (!expert_id) {
      return res.status(400).json({ message: 'Please select an expert to assign.' });
    }

    const proposals = await query(
      `SELECT p.*, c.department_id, c.title AS challenge_title
       FROM proposals p
       JOIN challenges c ON p.challenge_id = c.id
       WHERE p.id = ? LIMIT 1`,
      [id]
    );
    if (!proposals.length) {
      return res.status(404).json({ message: 'Proposal not found.' });
    }

    if (req.user.role === 'government') {
      const depts = await query('SELECT id FROM government_departments WHERE user_id = ? LIMIT 1', [req.user.id]);
      if (!depts.length || depts[0].id !== proposals[0].department_id) {
        return res.status(403).json({ message: 'You can only assign experts to your department challenges.' });
      }
    }

    const experts = await query(
      "SELECT id, name FROM users WHERE id = ? AND role = 'expert' AND status = 'active' LIMIT 1",
      [expert_id]
    );
    if (!experts.length) {
      return res.status(404).json({ message: 'Active expert account not found.' });
    }

    const nextStatus = proposals[0].status === 'Submitted' ? 'Under Review' : proposals[0].status;
    await query('UPDATE proposals SET assigned_expert_id = ?, status = ? WHERE id = ?', [
      expert_id,
      nextStatus,
      id,
    ]);

    await recordAudit({
      user: req.user,
      action: 'EXPERT_ASSIGNED_TO_PROPOSAL',
      entityType: 'proposal',
      entityId: Number(id),
      details: `Assigned expert ${experts[0].name} to evaluate proposal "${proposals[0].proposal_title}"`,
      req,
    });

    res.json({ message: `Assigned ${experts[0].name} for proposal evaluation.` });
  } catch (err) {
    next(err);
  }
}

async function decideSelection(req, res, next) {
  try {
    const { id } = req.params;
    const { status, selection_remarks } = req.body;

    if (!['Selected', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Decision status must be Selected or Rejected.' });
    }

    const proposals = await query(
      `SELECT p.*, c.department_id, sp.startup_name
       FROM proposals p
       JOIN challenges c ON p.challenge_id = c.id
       JOIN startup_profiles sp ON p.startup_id = sp.id
       WHERE p.id = ? LIMIT 1`,
      [id]
    );
    if (!proposals.length) {
      return res.status(404).json({ message: 'Proposal not found.' });
    }

    if (req.user.role === 'government') {
      const depts = await query('SELECT id FROM government_departments WHERE user_id = ? LIMIT 1', [req.user.id]);
      if (!depts.length || depts[0].id !== proposals[0].department_id) {
        return res.status(403).json({ message: 'You can only make selection decisions for your department challenges.' });
      }
    }

    await query(
      `UPDATE proposals SET status = ?, selection_remarks = ?, selected_by = ?, selected_at = NOW()
       WHERE id = ?`,
      [status, selection_remarks || null, req.user.id, id]
    );

    await recordAudit({
      user: req.user,
      action: status === 'Selected' ? 'STARTUP_SELECTED' : 'PROPOSAL_REJECTED',
      entityType: 'proposal',
      entityId: Number(id),
      details: `${status} proposal "${proposals[0].proposal_title}" by ${proposals[0].startup_name}`,
      req,
    });

    res.json({ message: `Proposal marked as ${status}.` });
  } catch (err) {
    next(err);
  }
}

async function listActiveExperts(req, res, next) {
  try {
    const experts = await query(
      "SELECT id, name, email, expertise_domain, organization_name FROM users WHERE role = 'expert' AND status = 'active' ORDER BY name ASC"
    );
    res.json({ experts });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  submitProposal,
  listMyProposals,
  listProposalsForChallenge,
  assignExpert,
  decideSelection,
  listActiveExperts,
};
