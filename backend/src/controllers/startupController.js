const { query } = require('../config/db');
const { recordAudit } = require('../services/auditService');

async function getMyProfile(req, res, next) {
  try {
    const rows = await query('SELECT * FROM startup_profiles WHERE user_id = ? LIMIT 1', [req.user.id]);
    if (!rows.length) {
      return res.status(404).json({ message: 'Startup profile not found.' });
    }
    res.json({ profile: rows[0] });
  } catch (err) {
    next(err);
  }
}

async function updateMyProfile(req, res, next) {
  try {
    const rows = await query('SELECT * FROM startup_profiles WHERE user_id = ? LIMIT 1', [req.user.id]);
    if (!rows.length) {
      return res.status(404).json({ message: 'Startup profile not found.' });
    }
    const existing = rows[0];

    const {
      startup_name,
      founder_name,
      contact_email,
      contact_phone,
      description,
      solution_summary,
      industry_category,
      technologies,
      skills_capabilities,
      previous_experience,
      website_url,
      eligibility_info,
      registration_stage,
      team_size,
      city_state,
    } = req.body;

    await query(
      `UPDATE startup_profiles SET
        startup_name = ?, founder_name = ?, contact_email = ?, contact_phone = ?,
        description = ?, solution_summary = ?, industry_category = ?, technologies = ?,
        skills_capabilities = ?, previous_experience = ?, website_url = ?, eligibility_info = ?,
        registration_stage = ?, team_size = ?, city_state = ?
       WHERE id = ?`,
      [
        startup_name ?? existing.startup_name,
        founder_name ?? existing.founder_name,
        contact_email ?? existing.contact_email,
        contact_phone ?? existing.contact_phone,
        description ?? existing.description,
        solution_summary ?? existing.solution_summary,
        industry_category ?? existing.industry_category,
        technologies ?? existing.technologies,
        skills_capabilities ?? existing.skills_capabilities,
        previous_experience ?? existing.previous_experience,
        website_url ?? existing.website_url,
        eligibility_info ?? existing.eligibility_info,
        registration_stage ?? existing.registration_stage,
        team_size ?? existing.team_size,
        city_state ?? existing.city_state,
        existing.id,
      ]
    );

    if (startup_name) {
      await query('UPDATE users SET organization_name = ? WHERE id = ?', [startup_name, req.user.id]);
    }

    await recordAudit({
      user: req.user,
      action: 'STARTUP_PROFILE_UPDATED',
      entityType: 'startup',
      entityId: existing.id,
      details: `Updated startup profile for ${startup_name ?? existing.startup_name}`,
      req,
    });

    const updated = await query('SELECT * FROM startup_profiles WHERE id = ? LIMIT 1', [existing.id]);
    res.json({ message: 'Startup profile updated successfully.', profile: updated[0] });
  } catch (err) {
    next(err);
  }
}

async function listStartups(req, res, next) {
  try {
    const startups = await query(
      `SELECT sp.*, u.status AS account_status
       FROM startup_profiles sp
       JOIN users u ON sp.user_id = u.id
       WHERE u.status = 'active'
       ORDER BY sp.created_at DESC`
    );
    res.json({ startups });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMyProfile,
  updateMyProfile,
  listStartups,
};
