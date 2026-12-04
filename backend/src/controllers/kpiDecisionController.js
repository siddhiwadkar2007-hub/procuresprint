const { query } = require('../config/db');
const { recordAudit } = require('../services/auditService');

function computeAchievementPercentage(kpiName, unit, targetStr, achievedStr) {
  const target = parseFloat(String(targetStr).replace(/[^0-9.-]/g, ''));
  const achieved = parseFloat(String(achievedStr).replace(/[^0-9.-]/g, ''));

  if (Number.isNaN(target) || Number.isNaN(achieved) || target <= 0) {
    return 0;
  }

  const lowerIsBetterHints = ['latency', 'time', 'ms', 'minutes', 'seconds', 'error', 'delay', 'cost'];
  const combined = `${kpiName} ${unit}`.toLowerCase();
  const isLowerBetter = lowerIsBetterHints.some((hint) => combined.includes(hint)) && !combined.includes('reduction');

  let pct;
  if (isLowerBetter) {
    pct = achieved <= 0 ? 100 : (target / achieved) * 100;
  } else {
    pct = (achieved / target) * 100;
  }
  return Number(Math.min(150, Math.max(0, pct)).toFixed(1));
}

async function addPilotKpi(req, res, next) {
  try {
    const { pilotId } = req.params;
    const { kpi_name, metric_unit, target_value } = req.body;

    if (!kpi_name || !target_value) {
      return res.status(400).json({ message: 'KPI name and target value are required.' });
    }

    const pilots = await query(
      `SELECT pp.*, gd.user_id AS gov_user_id
       FROM pilot_projects pp
       JOIN government_departments gd ON pp.department_id = gd.id
       WHERE pp.id = ? LIMIT 1`,
      [pilotId]
    );
    if (!pilots.length) {
      return res.status(404).json({ message: 'Pilot not found.' });
    }
    if (req.user.role === 'government' && pilots[0].gov_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const result = await query(
      `INSERT INTO kpi_results (pilot_id, kpi_name, metric_unit, target_value, validation_status)
       VALUES (?, ?, ?, ?, 'Pending')`,
      [pilotId, kpi_name.trim(), (metric_unit || '%').trim(), String(target_value).trim()]
    );

    await recordAudit({
      user: req.user,
      action: 'PILOT_KPI_ADDED',
      entityType: 'kpi',
      entityId: result.insertId,
      details: `Added KPI "${kpi_name}" (Target: ${target_value} ${metric_unit || '%'}) to Pilot #${pilotId}`,
      req,
    });

    res.status(201).json({ message: 'Pilot KPI added successfully.', id: result.insertId });
  } catch (err) {
    next(err);
  }
}

async function submitKpiResult(req, res, next) {
  try {
    const { kpiId } = req.params;
    const { achieved_value, evidence_notes } = req.body;

    if (achieved_value === undefined || achieved_value === null || String(achieved_value).trim() === '') {
      return res.status(400).json({ message: 'Achieved value is required.' });
    }

    const rows = await query(
      `SELECT kr.*, sp.user_id AS startup_user_id
       FROM kpi_results kr
       JOIN pilot_projects pp ON kr.pilot_id = pp.id
       JOIN startup_profiles sp ON pp.startup_id = sp.id
       WHERE kr.id = ? LIMIT 1`,
      [kpiId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'KPI record not found.' });
    }
    const kpi = rows[0];

    if (kpi.startup_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Only the assigned startup can submit KPI test results.' });
    }

    const pct = computeAchievementPercentage(kpi.kpi_name, kpi.metric_unit, kpi.target_value, achieved_value);

    await query(
      `UPDATE kpi_results SET
        achieved_value = ?, achievement_percentage = ?, evidence_notes = ?,
        validation_status = 'Submitted', submitted_by = ?
       WHERE id = ?`,
      [String(achieved_value).trim(), pct, evidence_notes || null, req.user.id, kpiId]
    );

    await recordAudit({
      user: req.user,
      action: 'KPI_RESULT_SUBMITTED',
      entityType: 'kpi',
      entityId: Number(kpiId),
      details: `Submitted KPI "${kpi.kpi_name}" result: ${achieved_value} ${kpi.metric_unit} (${pct}% of target)`,
      req,
    });

    res.json({
      message: 'KPI result submitted for expert validation.',
      achievement_percentage: pct,
    });
  } catch (err) {
    next(err);
  }
}

async function validateKpiResult(req, res, next) {
  try {
    const { kpiId } = req.params;
    const { validation_status, expert_remarks } = req.body;

    if (!['Verified', 'Rejected'].includes(validation_status)) {
      return res.status(400).json({ message: 'Validation status must be Verified or Rejected.' });
    }

    const rows = await query(
      `SELECT kr.*, pp.assigned_expert_id, gd.user_id AS gov_user_id
       FROM kpi_results kr
       JOIN pilot_projects pp ON kr.pilot_id = pp.id
       JOIN government_departments gd ON pp.department_id = gd.id
       WHERE kr.id = ? LIMIT 1`,
      [kpiId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'KPI record not found.' });
    }
    const kpi = rows[0];

    const isAuthorized =
      req.user.role === 'admin' ||
      (req.user.role === 'expert' && kpi.assigned_expert_id === req.user.id) ||
      (req.user.role === 'government' && kpi.gov_user_id === req.user.id);

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Not authorized to validate this KPI.' });
    }

    await query(
      `UPDATE kpi_results SET validation_status = ?, expert_remarks = ?, validated_by = ?, validated_at = NOW()
       WHERE id = ?`,
      [validation_status, expert_remarks || null, req.user.id, kpiId]
    );

    await recordAudit({
      user: req.user,
      action: validation_status === 'Verified' ? 'KPI_VALIDATED' : 'KPI_REJECTED',
      entityType: 'kpi',
      entityId: Number(kpiId),
      details: `${validation_status} KPI "${kpi.kpi_name}" (Achieved: ${kpi.achieved_value || 'N/A'})`,
      req,
    });

    res.json({ message: `KPI marked as ${validation_status}.` });
  } catch (err) {
    next(err);
  }
}

async function recordScaleUpDecision(req, res, next) {
  try {
    const { pilotId } = req.params;
    const { decision, remarks, next_steps_note } = req.body;

    const validDecisions = ['Approved for Scale-up', 'Requires Further Improvement', 'Not Approved'];
    if (!validDecisions.includes(decision)) {
      return res.status(400).json({ message: 'Invalid scale-up decision value.' });
    }
    if (!remarks || !remarks.trim()) {
      return res.status(400).json({ message: 'Decision remarks explaining the outcome are required.' });
    }

    const pilots = await query(
      `SELECT pp.*, gd.user_id AS gov_user_id
       FROM pilot_projects pp
       JOIN government_departments gd ON pp.department_id = gd.id
       WHERE pp.id = ? LIMIT 1`,
      [pilotId]
    );
    if (!pilots.length) {
      return res.status(404).json({ message: 'Pilot project not found.' });
    }
    const pilot = pilots[0];

    if (req.user.role === 'government' && pilot.gov_user_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only record decisions for your department pilots.' });
    }

    const existing = await query('SELECT id FROM scale_up_decisions WHERE pilot_id = ? LIMIT 1', [pilotId]);
    const defaultNote =
      'Disclaimer: Pilot validation supports evidence-based departmental review and does not automatically constitute a commercial contract or procurement sanction.';

    if (existing.length > 0) {
      await query(
        `UPDATE scale_up_decisions SET decision = ?, remarks = ?, next_steps_note = ?, decided_by = ?, decided_at = NOW()
         WHERE pilot_id = ?`,
        [decision, remarks.trim(), next_steps_note || defaultNote, req.user.id, pilotId]
      );
    } else {
      await query(
        `INSERT INTO scale_up_decisions (pilot_id, decision, remarks, next_steps_note, decided_by)
         VALUES (?, ?, ?, ?, ?)`,
        [pilotId, decision, remarks.trim(), next_steps_note || defaultNote, req.user.id]
      );
    }

    const newPilotStatus = decision === 'Requires Further Improvement' ? 'Under Validation' : 'Completed';
    await query('UPDATE pilot_projects SET status = ? WHERE id = ?', [newPilotStatus, pilotId]);

    if (decision === 'Approved for Scale-up') {
      await query("UPDATE challenges SET status = 'Completed' WHERE id = ?", [pilot.challenge_id]);
    }

    await recordAudit({
      user: req.user,
      action: 'SCALE_UP_DECISION_RECORDED',
      entityType: 'pilot',
      entityId: Number(pilotId),
      details: `Recorded final scale-up decision "${decision}" for pilot "${pilot.pilot_title}"`,
      req,
    });

    res.json({ message: `Scale-up decision "${decision}" recorded successfully.` });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  addPilotKpi,
  submitKpiResult,
  validateKpiResult,
  recordScaleUpDecision,
};
