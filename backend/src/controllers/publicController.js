const { query } = require('../config/db');

async function getStats(req, res, next) {
  try {
    const [challenges] = await query(
      "SELECT COUNT(*) AS count FROM challenges WHERE status IN ('Published', 'Completed')"
    );
    const [openChallenges] = await query(
      "SELECT COUNT(*) AS count FROM challenges WHERE status = 'Published'"
    );
    const [startups] = await query(
      "SELECT COUNT(*) AS count FROM startup_profiles sp JOIN users u ON sp.user_id = u.id WHERE u.status = 'active'"
    );
    const [departments] = await query('SELECT COUNT(*) AS count FROM government_departments');
    const [pilots] = await query('SELECT COUNT(*) AS count FROM pilot_projects');
    const [scaleApproved] = await query(
      "SELECT COUNT(*) AS count FROM scale_up_decisions WHERE decision = 'Approved for Scale-up'"
    );
    const [verifiedMilestones] = await query(
      "SELECT COUNT(*) AS count FROM pilot_milestones WHERE status = 'Verified'"
    );

    res.json({
      source: 'live_database',
      stats: {
        publishedChallenges: openChallenges.count,
        totalPublicChallenges: challenges.count,
        registeredStartups: startups.count,
        governmentDepartments: departments.count,
        controlledPilots: pilots.count,
        scaleUpApproved: scaleApproved.count,
        verifiedMilestones: verifiedMilestones.count,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getPublishedChallenges(req, res, next) {
  try {
    const { category, search, limit } = req.query;
    const params = [];
    let sql = `
      SELECT c.*, gd.department_name, gd.ministry_or_agency, gd.office_location,
        (SELECT COUNT(*) FROM challenge_kpis ck WHERE ck.challenge_id = c.id) AS kpi_count,
        (SELECT COUNT(*) FROM proposals p WHERE p.challenge_id = c.id) AS proposal_count
      FROM challenges c
      JOIN government_departments gd ON c.department_id = gd.id
      WHERE c.status IN ('Published', 'Completed')
    `;

    if (category && category !== 'All') {
      sql += ' AND c.category = ?';
      params.push(category);
    }

    if (search) {
      sql += ' AND (c.title LIKE ? OR c.description LIKE ? OR c.required_technologies LIKE ? OR gd.department_name LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    sql += " ORDER BY FIELD(c.status, 'Published', 'Completed'), c.published_at DESC, c.created_at DESC";

    if (limit && Number(limit) > 0) {
      sql += ` LIMIT ${Math.min(50, Number(limit))}`;
    }

    const rows = await query(sql, params);
    res.json({ challenges: rows });
  } catch (err) {
    next(err);
  }
}

async function getPublicChallengeById(req, res, next) {
  try {
    const { id } = req.params;
    const rows = await query(
      `SELECT c.*, gd.department_name, gd.ministry_or_agency, gd.jurisdiction, gd.office_location, gd.description AS department_description
       FROM challenges c
       JOIN government_departments gd ON c.department_id = gd.id
       WHERE c.id = ? AND c.status IN ('Published', 'Completed', 'Closed')
       LIMIT 1`,
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'Challenge not found or not publicly available.' });
    }

    const kpis = await query('SELECT * FROM challenge_kpis WHERE challenge_id = ? ORDER BY id ASC', [id]);
    const [proposalStats] = await query(
      'SELECT COUNT(*) AS total_proposals FROM proposals WHERE challenge_id = ?',
      [id]
    );

    res.json({
      challenge: rows[0],
      kpis,
      proposalCount: proposalStats.total_proposals,
    });
  } catch (err) {
    next(err);
  }
}

async function submitContactInquiry(req, res, next) {
  try {
    const { name, email, organization, role_type, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'Name, email, subject, and message are required.' });
    }

    const result = await query(
      `INSERT INTO contact_inquiries (name, email, organization, role_type, subject, message)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), email.trim(), organization || null, role_type || 'General', subject.trim(), message.trim()]
    );

    res.status(201).json({
      message: 'Your inquiry has been recorded. Our procurement innovation desk will respond shortly.',
      id: result.insertId,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStats,
  getPublishedChallenges,
  getPublicChallengeById,
  submitContactInquiry,
};
