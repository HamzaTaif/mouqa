// Same ranking in the browser, the Node API and the hosted preview.
// Only fixed programme records flow to the source fetcher. No profile strings.
globalThis.rankMauqa = function rankMauqa(programs, profile = {}, options = {}) {
  const tracks = Array.isArray(options.tracks) && options.tracks.length
    ? options.tracks
    : options.includeAll
      ? ['scholarships', 'internships', 'courses', 'competitions']
      : ['scholarships', 'internships'];
  const validLevels = ['school', 'college', 'bachelors', 'masters', 'phd', 'postgrad'];
  if (!validLevels.includes(profile.level)) return [];

  const levelMatch = (p, lvl) =>
    p.levels.includes(lvl) || ((lvl === 'masters' || lvl === 'phd') && p.levels.includes('postgrad'));

  const groups = [
    ['computer science', 'cs', 'bscs', 'it', 'coding', 'programming', 'python', 'software', 'javascript', 'web development', 'developer', 'computing'],
    ['machine learning', 'ai', 'artificial intelligence', 'data', 'analytics', 'statistics'],
    ['medicine', 'pre medical', 'biology', 'medical', 'mbbs', 'health', 'pharmacy'],
    ['business', 'commerce', 'finance', 'accounting', 'bba', 'banking', 'economics'],
    ['engineering', 'pre engineering', 'mechanical', 'electrical', 'robotics'],
    ['communication', 'communications', 'media', 'journalism', 'writing'],
    ['design', 'art', 'arts', 'graphics', 'animation', '3d'],
    ['research', 'policy', 'humanitarian', 'development studies', 'social sciences'],
    ['math', 'mathematics', 'maths'],
    ['peshawar', 'kpk', 'kp', 'khyber pakhtunkhwa']
  ];

  const clean = value => ' ' + String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const combinedInput = [profile.field, profile.skills].filter(Boolean).join(' ');
  const interests = clean(combinedInput).replace(/\bics\b/g, 'ics computer science');
  const ignored = new Set('i am a in and or the of to my for want study studying need se ke ka ki ko mein aur hai hain hoon bs bsc'.split(' '));
  const tokens = [...new Set(interests.trim().split(' ').filter(t => t.length > 1 && !ignored.has(t)))];
  const has = (s, t) => s.includes(' ' + t + ' ');
  const related = groups.filter(g => g.some(t => has(interests, t)));

  const optionsList = programs.filter(
    p =>
      tracks.includes(p.category) &&
      (options.includeAll ? true : levelMatch(p, profile.level)) &&
      p.id !== 'sbp-summer' &&
      !p.archived &&
      p.status !== 'archived' &&
      !/\/\/archive\./i.test(p.url)
  );

  const needsSupport = ['full', 'partial', 'help'].includes(profile.support);
  const needsFull = profile.support === 'full';

  const ranking = optionsList
    .map(p => {
      const levelFits = levelMatch(p, profile.level);
      const tags = clean(p.tags);
      const direct = tokens.filter(t => has(tags, t));
      const near = related
        .filter(g => !direct.some(x => g.includes(x)))
        .map(g => g.find(t => has(tags, t)))
        .filter(Boolean);
      const rawTopics = [...new Set([...direct, ...near])];
      const topics = rawTopics
        .filter(t => !rawTopics.some(other => other !== t && other.includes(' ') && other.split(' ').includes(t)))
        .slice(0, 3)
        .map(t => (['kp', 'ai', 'it', 'cs', 'ics', 'ux', 'kpk'].includes(t) ? t.toUpperCase() : t));
      const aid = !!p.aid && needsSupport;
      const relevance = direct.reduce(
        (sum, t) => sum + 2 + Math.log((1 + optionsList.length) / (1 + optionsList.filter(x => has(clean(x.tags), t)).length)),
        0
      );
      const regional = p.id === 'hec-bf' && !/\b(?:fata|balochistan)\b/.test(interests);
      const fullBonus = needsFull && ['full', 'paid'].includes(p.fundingType) ? 3 : 0;
      const levelPenalty = levelFits ? 0 : -8;
      const score =
        Math.min(10, relevance + near.length * 1.6) +
        (aid ? 4 : 0) +
        fullBonus +
        (aid && p.id === 'hec-need' ? 2 : 0) -
        (regional ? 6 : 0) +
        levelPenalty;
      const skillBonus = Math.min(28, direct.length * 10 + near.length * 7);
      const aidBonus = aid ? (needsFull && ['full', 'paid'].includes(p.fundingType) ? 16 : 11) : (!needsSupport ? 8 : 0);
      const rawFit = (levelFits ? 52 : 24) + skillBonus + aidBonus + (p.scope === 'pk' ? 4 : 2) - (regional ? 18 : 0);
      const fitScore = Math.max(18, Math.min(98, Math.round(rawFit)));
      const skillMatchCount = direct.length + near.length;
      return { p, topics, aid, score, fitScore, levelFits, skillMatchCount };
    })
    .sort((a, b) => b.score - a.score);

  const first = tracks.map(k => ranking.find(x => x.p.category === k)).filter(Boolean).sort((a, b) => b.score - a.score);
  return [...first, ...ranking.filter(item => !first.includes(item))];
};
