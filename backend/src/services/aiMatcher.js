/**
 * Pure Node.js AI-Assisted Startup Matching Engine
 * Uses TF-IDF weighting + Cosine Similarity + Keyword/Skill/Technology Overlap + Category Alignment.
 * Note: Advisory assistance only; never auto-selects or auto-approves startups.
 */

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at', 'by', 'for',
  'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after',
  'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under',
  'again', 'further', 'once', 'here', 'there', 'all', 'any', 'both', 'each', 'few', 'more',
  'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
  'too', 'very', 'can', 'will', 'just', 'should', 'now', 'is', 'are', 'was', 'were', 'be',
  'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'this', 'that', 'these',
  'those', 'of', 'as', 'it', 'its', 'they', 'their', 'we', 'our', 'using', 'based', 'used',
  'system', 'solution', 'platform', 'government', 'department', 'startup', 'across', 'real',
  'provide', 'enable', 'improve', 'reduce', 'high', 'low', 'new', 'able', 'need', 'must'
]);

function normalizeToken(token) {
  let t = token.toLowerCase().trim();
  if (t.length > 4) {
    if (t.endsWith('ing')) t = t.slice(0, -3);
    else if (t.endsWith('ied')) t = t.slice(0, -3) + 'y';
    else if (t.endsWith('es') && !t.endsWith('ss')) t = t.slice(0, -2);
    else if (t.endsWith('s') && !t.endsWith('ss')) t = t.slice(0, -1);
  }
  return t;
}

function tokenize(text) {
  if (!text) return [];
  const raw = String(text)
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const tokens = [];
  for (const word of raw) {
    if (word.length < 2 || STOPWORDS.has(word)) continue;
    const norm = normalizeToken(word);
    if (norm.length >= 2 && !STOPWORDS.has(norm)) {
      tokens.push(norm);
    }
  }
  return tokens;
}

function splitKeywords(text) {
  if (!text) return [];
  return String(text)
    .split(/[,;\n|]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function computeTfVector(tokens) {
  const counts = new Map();
  for (const t of tokens) {
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  const len = tokens.length || 1;
  const tf = new Map();
  for (const [term, count] of counts.entries()) {
    tf.set(term, count / len);
  }
  return tf;
}

function computeCosineSimilarity(vecA, vecB) {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, valA] of vecA.entries()) {
    normA += valA * valA;
    if (vecB.has(term)) {
      dot += valA * vecB.get(term);
    }
  }
  for (const valB of vecB.values()) {
    normB += valB * valB;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function findMatchedTerms(requiredList, startupTextBlob, startupList) {
  const blobLower = String(startupTextBlob || '').toLowerCase();
  const startupNormItems = startupList.map((item) => ({
    raw: item,
    lower: item.toLowerCase(),
    tokens: tokenize(item),
  }));

  const matched = [];
  for (const reqItem of requiredList) {
    const reqLower = reqItem.toLowerCase();
    const reqTokens = tokenize(reqItem);

    // Direct phrase match inside startup blob
    if (blobLower.includes(reqLower)) {
      matched.push(reqItem);
      continue;
    }

    // Check token-level overlap with any startup item
    const hasTokenOverlap = startupNormItems.some((sItem) => {
      if (sItem.lower.includes(reqLower) || reqLower.includes(sItem.lower)) return true;
      if (reqTokens.length === 0) return false;
      const overlapCount = reqTokens.filter((t) => sItem.tokens.includes(t)).length;
      return overlapCount >= Math.max(1, Math.ceil(reqTokens.length * 0.6));
    });

    if (hasTokenOverlap) {
      matched.push(reqItem);
    }
  }
  return matched;
}

function computeCategoryScore(challengeCategory, startupCategory, startupBlob) {
  const cCat = String(challengeCategory || '').toLowerCase().trim();
  const sCat = String(startupCategory || '').toLowerCase().trim();
  if (!cCat || !sCat) return 0;
  if (cCat === sCat) return 1.0;

  const cTokens = tokenize(cCat);
  const sTokens = tokenize(sCat);
  const overlap = cTokens.filter((t) => sTokens.includes(t));
  if (overlap.length > 0) return 0.7;

  // Check if challenge category tokens appear meaningfully in startup domain text
  const blobTokens = new Set(tokenize(startupBlob));
  const blobOverlap = cTokens.filter((t) => blobTokens.has(t));
  if (blobOverlap.length > 0) return 0.35;

  return 0;
}

/**
 * Rank a list of startups against a single challenge using TF-IDF Cosine Similarity + Keyword & Category matching.
 */
function matchStartupsToChallenge(challenge, startups) {
  if (!challenge || !Array.isArray(startups) || startups.length === 0) {
    return [];
  }

  const challengeText = [
    challenge.title,
    challenge.title, // slight emphasis on title
    challenge.category,
    challenge.description,
    challenge.required_skills,
    challenge.required_technologies,
    challenge.expected_outcomes,
  ]
    .filter(Boolean)
    .join(' ');

  const challengeTokens = tokenize(challengeText);

  const docs = [
    { id: 'challenge', tokens: challengeTokens },
    ...startups.map((s) => ({
      id: s.id,
      tokens: tokenize(
        [
          s.startup_name,
          s.industry_category,
          s.industry_category,
          s.description,
          s.solution_summary,
          s.technologies,
          s.technologies,
          s.skills_capabilities,
          s.skills_capabilities,
          s.previous_experience,
        ]
          .filter(Boolean)
          .join(' ')
      ),
    })),
  ];

  // Document frequency across corpus
  const df = new Map();
  for (const doc of docs) {
    const uniqueTerms = new Set(doc.tokens);
    for (const term of uniqueTerms) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  const totalDocs = docs.length;
  const idf = new Map();
  for (const [term, count] of df.entries()) {
    idf.set(term, Math.log((totalDocs + 1) / (count + 1)) + 1);
  }

  function toTfIdf(tokens) {
    const tf = computeTfVector(tokens);
    const vec = new Map();
    for (const [term, tfVal] of tf.entries()) {
      vec.set(term, tfVal * (idf.get(term) || 1));
    }
    return vec;
  }

  const challengeVec = toTfIdf(challengeTokens);
  const reqSkills = splitKeywords(challenge.required_skills);
  const reqTechs = splitKeywords(challenge.required_technologies);

  const results = startups.map((startup, idx) => {
    const startupDoc = docs[idx + 1];
    const startupVec = toTfIdf(startupDoc.tokens);
    const cosineSim = computeCosineSimilarity(challengeVec, startupVec);

    const startupSkills = splitKeywords(startup.skills_capabilities);
    const startupTechs = splitKeywords(startup.technologies);
    const startupFullText = [
      startup.description,
      startup.solution_summary,
      startup.technologies,
      startup.skills_capabilities,
      startup.previous_experience,
    ].join(' ');

    const matchingSkills = findMatchedTerms(reqSkills, startupFullText, [
      ...startupSkills,
      ...startupTechs,
    ]);
    const matchingTechnologies = findMatchedTerms(reqTechs, startupFullText, [
      ...startupTechs,
      ...startupSkills,
    ]);

    const skillRatio = reqSkills.length > 0 ? matchingSkills.length / reqSkills.length : 0;
    const techRatio = reqTechs.length > 0 ? matchingTechnologies.length / reqTechs.length : 0;
    const keywordOverlapScore =
      reqSkills.length + reqTechs.length > 0
        ? (skillRatio + techRatio) / (reqSkills.length > 0 && reqTechs.length > 0 ? 2 : 1)
        : 0;

    const categoryScore = computeCategoryScore(
      challenge.category,
      startup.industry_category,
      startupFullText
    );

    // Weighted score (calibrated to 0 - 100%)
    // Boost cosine slightly via sqrt damping so realistic sparse text vectors map intuitively
    const semanticComponent = Math.min(1, Math.sqrt(cosineSim) * 1.15);
    const rawScore =
      semanticComponent * 45 + keywordOverlapScore * 40 + categoryScore * 15;
    const matchPercentage = Number(Math.min(98, Math.max(4, rawScore)).toFixed(1));

    // Build clear explanation
    const reasons = [];
    if (categoryScore >= 1.0) {
      reasons.push(`Direct industry alignment in ${challenge.category}`);
    } else if (categoryScore > 0) {
      reasons.push(`Partial domain overlap with ${challenge.category}`);
    } else {
      reasons.push(`Different primary sector (${startup.industry_category})`);
    }

    if (matchingTechnologies.length > 0) {
      reasons.push(`Matched technologies: ${matchingTechnologies.join(', ')}`);
    }
    if (matchingSkills.length > 0) {
      reasons.push(`Matched capabilities: ${matchingSkills.join(', ')}`);
    }
    if (matchingTechnologies.length === 0 && matchingSkills.length === 0) {
      reasons.push('Limited direct skill/technology keyword overlap');
    }

    reasons.push(`TF-IDF semantic similarity: ${(cosineSim * 100).toFixed(1)}%`);

    return {
      startup_id: startup.id,
      user_id: startup.user_id,
      startup_name: startup.startup_name,
      industry_category: startup.industry_category,
      city_state: startup.city_state,
      registration_stage: startup.registration_stage,
      website_url: startup.website_url,
      match_percentage: matchPercentage,
      cosine_similarity: Number((cosineSim * 100).toFixed(1)),
      category_alignment: Number((categoryScore * 100).toFixed(0)),
      matching_skills: matchingSkills,
      matching_technologies: matchingTechnologies,
      explanation: `${reasons.join('. ')}.`,
      advisory_note:
        'Advisory score generated via Node.js TF-IDF + cosine similarity; final selection rests with Government & Expert reviewers.',
    };
  });

  results.sort((a, b) => b.match_percentage - a.match_percentage);
  return results;
}

/**
 * Score a single startup against multiple challenges (for Startup Portal view).
 */
function matchChallengesForStartup(startup, challenges) {
  if (!startup || !Array.isArray(challenges) || challenges.length === 0) {
    return [];
  }
  return challenges.map((challenge) => {
    const [match] = matchStartupsToChallenge(challenge, [startup]);
    return {
      challenge_id: challenge.id,
      ...match,
    };
  });
}

module.exports = {
  matchStartupsToChallenge,
  matchChallengesForStartup,
};
