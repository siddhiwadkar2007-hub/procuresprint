const { query } = require('../config/db');
const { matchStartupsToChallenge, matchChallengesForStartup } = require('../services/aiMatcher');

async function getMatchedStartupsForChallenge(req, res, next) {
  try {
    const { challengeId } = req.params;
    const challenges = await query(
      `SELECT c.*, gd.department_name
       FROM challenges c
       JOIN government_departments gd ON c.department_id = gd.id
       WHERE c.id = ? LIMIT 1`,
      [challengeId]
    );

    if (!challenges.length) {
      return res.status(404).json({ message: 'Challenge not found.' });
    }
    const challenge = challenges[0];

    if (req.user.role === 'government') {
      const depts = await query('SELECT id FROM government_departments WHERE user_id = ? LIMIT 1', [req.user.id]);
      if (!depts.length || depts[0].id !== challenge.department_id) {
        return res.status(403).json({ message: 'Access denied to another department challenge.' });
      }
    }

    const startups = await query(
      `SELECT sp.*
       FROM startup_profiles sp
       JOIN users u ON sp.user_id = u.id
       WHERE u.status = 'active'`
    );
    const startupById = new Map(startups.map((s) => [s.id, s]));

    const existingProposals = await query(
      'SELECT id, startup_id, status FROM proposals WHERE challenge_id = ?',
      [challengeId]
    );
    const proposalByStartup = new Map(existingProposals.map((p) => [p.startup_id, p]));

    const existingSelections = await query(
      'SELECT id, startup_id, invitation_status, approved_at FROM startup_selections WHERE challenge_id = ?',
      [challengeId]
    );
    const selectionByStartup = new Map(existingSelections.map((s) => [s.startup_id, s]));
    const activeSelection = existingSelections.find((s) => ['Pending', 'Accepted'].includes(s.invitation_status));

    const rankedMatches = matchStartupsToChallenge(challenge, startups).map((m) => {
      const prop = proposalByStartup.get(m.startup_id);
      const sel = selectionByStartup.get(m.startup_id);
      const profile = startupById.get(m.startup_id);
      return {
        ...m,
        description: profile?.description || '',
        solution_summary: profile?.solution_summary || '',
        technologies: profile?.technologies || '',
        skills_capabilities: profile?.skills_capabilities || '',
        founder_name: profile?.founder_name || '',
        contact_email: profile?.contact_email || '',
        previous_experience: profile?.previous_experience || '',
        eligibility_info: profile?.eligibility_info || '',
        team_size: profile?.team_size || null,
        has_submitted_proposal: Boolean(prop),
        proposal_id: prop ? prop.id : null,
        proposal_status: prop ? prop.status : null,
        selection_id: sel ? sel.id : null,
        invitation_status: sel ? sel.invitation_status : null,
      };
    });

    res.json({
      challenge: {
        id: challenge.id,
        title: challenge.title,
        category: challenge.category,
        department_name: challenge.department_name,
      },
      activeSelection: activeSelection || null,
      advisoryDisclaimer:
        'AI matching uses Node.js TF-IDF + cosine similarity + keyword/category scoring as decision support only.',
      matches: rankedMatches,
    });
  } catch (err) {
    next(err);
  }
}

async function getRecommendedChallengesForStartup(req, res, next) {
  try {
    const startups = await query('SELECT * FROM startup_profiles WHERE user_id = ? LIMIT 1', [req.user.id]);
    if (!startups.length) {
      return res.status(404).json({ message: 'Startup profile not found.' });
    }
    const startup = startups[0];

    const challenges = await query(
      `SELECT c.*, gd.department_name, gd.ministry_or_agency, gd.office_location,
        (SELECT COUNT(*) FROM challenge_kpis ck WHERE ck.challenge_id = c.id) AS kpi_count
       FROM challenges c
       JOIN government_departments gd ON c.department_id = gd.id
       WHERE c.status = 'Published'
       ORDER BY c.published_at DESC, c.created_at DESC`
    );

    const myProposals = await query('SELECT id, challenge_id, status FROM proposals WHERE startup_id = ?', [startup.id]);
    const proposalMap = new Map(myProposals.map((p) => [p.challenge_id, p]));

    const matchResults = matchChallengesForStartup(startup, challenges);
    const matchByChallenge = new Map(matchResults.map((m) => [m.challenge_id, m]));

    const enriched = challenges.map((ch) => {
      const m = matchByChallenge.get(ch.id);
      const prop = proposalMap.get(ch.id);
      return {
        ...ch,
        ai_match: m || null,
        my_proposal_id: prop ? prop.id : null,
        my_proposal_status: prop ? prop.status : null,
      };
    });

    enriched.sort((a, b) => (b.ai_match?.match_percentage || 0) - (a.ai_match?.match_percentage || 0));

    res.json({
      startup_name: startup.startup_name,
      challenges: enriched,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMatchedStartupsForChallenge,
  getRecommendedChallengesForStartup,
};
