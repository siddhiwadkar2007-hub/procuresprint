const { query } = require('../config/db');
const { recordAudit } = require('../services/auditService');

async function listAssignedProposals(req, res, next) {
  try {
    const proposals = await query(
      `SELECT p.*, c.title AS challenge_title, c.category AS challenge_category,
        c.description AS challenge_description, c.required_skills, c.required_technologies,
        gd.department_name,
        sp.startup_name, sp.industry_category, sp.technologies AS startup_technologies,
        sp.skills_capabilities, sp.previous_experience, sp.city_state,
        ee.id AS my_evaluation_id, ee.technical_feasibility, ee.innovation_score,
        ee.challenge_relevance, ee.implementation_capability, ee.expected_impact AS eval_expected_impact,
        ee.overall_score, ee.remarks AS eval_remarks, ee.recommendation, ee.evaluated_at
       FROM proposals p
       JOIN challenges c ON p.challenge_id = c.id
       JOIN government_departments gd ON c.department_id = gd.id
       JOIN startup_profiles sp ON p.startup_id = sp.id
       LEFT JOIN expert_evaluations ee ON ee.proposal_id = p.id AND ee.expert_id = ?
       WHERE p.assigned_expert_id = ? OR ee.expert_id = ?
       ORDER BY FIELD(p.status, 'Submitted', 'Under Review', 'Evaluated', 'Selected', 'Rejected'), p.created_at DESC`,
      [req.user.id, req.user.id, req.user.id]
    );

    res.json({ proposals });
  } catch (err) {
    next(err);
  }
}

async function submitEvaluation(req, res, next) {
  try {
    const { proposalId } = req.params;
    const {
      technical_feasibility,
      innovation_score,
      challenge_relevance,
      implementation_capability,
      expected_impact,
      remarks,
      recommendation,
    } = req.body;

    const scores = [
      Number(technical_feasibility),
      Number(innovation_score),
      Number(challenge_relevance),
      Number(implementation_capability),
      Number(expected_impact),
    ];

    if (scores.some((s) => Number.isNaN(s) || s < 1 || s > 10)) {
      return res.status(400).json({ message: 'All 5 evaluation criteria scores must be integers between 1 and 10.' });
    }

    const validRecs = ['Strongly Recommend', 'Recommend', 'Conditional', 'Do Not Recommend'];
    if (!validRecs.includes(recommendation)) {
      return res.status(400).json({ message: 'Invalid recommendation value.' });
    }

    if (!remarks || !remarks.trim()) {
      return res.status(400).json({ message: 'Evaluation remarks are required.' });
    }

    const proposals = await query('SELECT * FROM proposals WHERE id = ? LIMIT 1', [proposalId]);
    if (!proposals.length) {
      return res.status(404).json({ message: 'Proposal not found.' });
    }
    const proposal = proposals[0];

    if (proposal.assigned_expert_id && proposal.assigned_expert_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not assigned to evaluate this proposal.' });
    }

    const overall = Number((scores.reduce((acc, v) => acc + v, 0) / 5).toFixed(2));

    const existing = await query(
      'SELECT id FROM expert_evaluations WHERE proposal_id = ? AND expert_id = ? LIMIT 1',
      [proposalId, req.user.id]
    );

    if (existing.length > 0) {
      await query(
        `UPDATE expert_evaluations SET
          technical_feasibility = ?, innovation_score = ?, challenge_relevance = ?,
          implementation_capability = ?, expected_impact = ?, overall_score = ?,
          remarks = ?, recommendation = ?, evaluated_at = NOW()
         WHERE id = ?`,
        [...scores, overall, remarks.trim(), recommendation, existing[0].id]
      );
    } else {
      await query(
        `INSERT INTO expert_evaluations (
          proposal_id, expert_id, technical_feasibility, innovation_score,
          challenge_relevance, implementation_capability, expected_impact,
          overall_score, remarks, recommendation
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [proposalId, req.user.id, ...scores, overall, remarks.trim(), recommendation]
      );
    }

    if (['Submitted', 'Under Review'].includes(proposal.status)) {
      await query("UPDATE proposals SET status = 'Evaluated' WHERE id = ?", [proposalId]);
    }

    await recordAudit({
      user: req.user,
      action: 'EXPERT_EVALUATION_SUBMITTED',
      entityType: 'proposal',
      entityId: Number(proposalId),
      details: `Expert ${req.user.name} evaluated proposal #${proposalId} (Score: ${overall}/10, ${recommendation})`,
      req,
    });

    res.json({
      message: 'Expert evaluation recorded successfully.',
      overall_score: overall,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listAssignedProposals,
  submitEvaluation,
};
