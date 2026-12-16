(() => {
  'use strict';

  const FIT_THRESHOLD = 60;
  const CATEGORIES = ['scholarships', 'internships', 'courses', 'competitions'];
  let ctx = null;
  let active = false;
  let tab = 'feed';
  let closing = 'any';
  let liveOnly = false;
  let confirmedOnly = false;
  let hideApplied = false;
  let query = '';
  let appStatusFilter = 'all';
  let agentWatchOpen = false;
  let agentStep = 6;
  let agentTimer = null;

  const root = () => document.getElementById('feed-app');
  const page = () => document.querySelector('.page');

  function parseDeadlineDays(str) {
    if (!str) return null;
    const cleaned = String(str).replace(/^(?:apply before|deadline)\s*:?\s*/i, '').trim();
    const ts = Date.parse(cleaned);
    if (!Number.isFinite(ts)) return null;
    const diff = ts - Date.now();
    return Math.ceil(diff / 86400000);
  }

  function isLiveVerified(p, scout) {
    return !!scout?.sources?.some(s => s.id === p.id);
  }

  function buildReasons(item) {
    const { p, topics, aid, levelFits } = item;
    const { profile, tr, levelLabel } = ctx;
    const reasons = [];
    if (profile.field?.trim() && levelFits) {
      reasons.push(tr('Fits your field: ', 'Aap ke shobay ke mutabiq: ') + profile.field.trim());
    } else if (levelFits && profile.level) {
      reasons.push(tr('Matches your study level: ', 'Aap ki taleem ke mutabiq: ') + levelLabel(profile.level));
    }
    if (topics.length) {
      reasons.push(tr('Your skills match: ', 'Aap ki skills match karti hain: ') + topics.join(', '));
    }
    if (aid) {
      reasons.push(tr('Matches your financial support preference', 'Aap ki maali madad ki zaroorat ke mutabiq'));
    }
    if (p.scope === 'pk') {
      reasons.push(tr('Open to students in Pakistan', 'Pakistani students ke liye dastiyab'));
    } else {
      reasons.push(tr('Open internationally (including Pakistan)', 'International aur Pakistani students ke liye'));
    }
    return reasons.slice(0, 4);
  }

  function getBaseItems() {
    const { programs, profile, scout } = ctx;
    if (scout?.items?.length) return scout.items;
    if (profile.level && typeof globalThis.rankMauqa === 'function') {
      return globalThis.rankMauqa(programs, profile, { includeAll: true });
    }
    return programs
      .filter(p => p.id !== 'sbp-summer' && !p.archived && p.status !== 'archived' && !/\/\/archive\./i.test(p.url))
      .map(p => ({ p, topics: [], aid: !!p.aid, score: 5, fitScore: 62, levelFits: true, skillMatchCount: 0 }));
  }

  function filterItems(items) {
    const { scout, progress, find } = ctx;
    const q = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const { area = 'all', kind = 'all', funding = 'all' } = scout || {};

    const afterContext = items.filter(item => {
      const { p } = item;
      if (area !== 'all' && p.scope !== area) return false;
      if (funding !== 'all') {
        if (funding === 'full' && p.fundingType !== 'full') return false;
        if (funding === 'partial' && p.fundingType !== 'partial') return false;
        if (funding === 'paid' && !(p.category === 'internships' && p.fundingType === 'paid')) return false;
      }
      if (q.length) {
        const hay = [p.name, p.org, p.country || '', p.tags, p.en, p.ur, p.category, p.eligEn || ''].join(' ').toLowerCase();
        if (!q.every(tok => hay.includes(tok))) return false;
      }
      if (closing !== 'any') {
        const src = scout?.sources?.find(s => s.id === p.id);
        const days = parseDeadlineDays(src?.deadline || p.deadline);
        if (days === null || days < 0 || days > Number(closing)) return false;
      }
      if (liveOnly && !isLiveVerified(p, scout)) return false;
      if (confirmedOnly && (item.fitScore ?? 0) < FIT_THRESHOLD) return false;
      if (hideApplied && [2, 3, 4].includes(Number(progress[p.id] || 0))) return false;
      return true;
    });

    const counts = {
      all: afterContext.length,
      scholarships: afterContext.filter(x => x.p.category === 'scholarships').length,
      internships: afterContext.filter(x => x.p.category === 'internships').length,
      courses: afterContext.filter(x => x.p.category === 'courses').length,
      competitions: afterContext.filter(x => x.p.category === 'competitions').length,
    };

    const visible = afterContext.filter(x => kind === 'all' || x.p.category === kind);
    return { visible, counts, allCount: items.length };
  }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'MQ';
    return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
  }

  function typeBadge(cat) {
    const map = {
      scholarships: 'SCHOLARSHIP',
      internships: 'INTERNSHIP',
      courses: 'COURSE',
      competitions: 'COMPETITION',
    };
    return map[cat] || String(cat || '').toUpperCase();
  }

  function agentPipelineMarkup() {
    const { scout, student, tr } = ctx;
    const pending = !!scout?.pending;
    const step = pending ? agentStep : 6;
    const agents = [
      { n: '01', name: tr('Profile Analyst', 'Profile Analyst'), desc: tr('Reads qualification, field, skills and fee support.', 'Taleem, shoba, skills aur maali zaroorat samajhta hai.') },
      { n: '02', name: tr('Directory Ranker', 'Directory Ranker'), desc: tr('Scores scholarships, internships, courses & competitions.', 'Scholarships, internships, courses aur muqablon ko rank karta hai.') },
      { n: '03', name: tr('Official Source Scout', 'Official Source Scout'), desc: student ? tr('Checks live official provider pages safely.', 'Official websites ko live check karta hai.') : tr('Sign in to unlock live official provider fetches.', 'Live official check ke liye sign in karein.') },
      { n: '04', name: tr('Deadline & Archive Filter', 'Deadline Filter'), desc: tr('Excludes archived posts and extracts live closing dates.', 'Purane records hata kar deadlines nikaalta hai.') },
      { n: '05', name: tr('Mauqa Shield', 'Mauqa Shield'), desc: tr('Verifies official HTTPS domains and blocks untrusted hosts.', 'Sirf official HTTPS links ko ijazat deta hai.') },
      { n: '06', name: tr('Application Pack Builder', 'Pack Builder'), desc: tr('Assembles match reasons, checklists and reminders.', 'Match ki wajoohaat, checklists aur reminders tayyar karta hai.') },
    ];
    return (
      '<div class="feed-agents-panel">' +
      '<div class="split"><div><strong>' + tr('Six-Agent Discovery Pipeline', 'Chhe Agents ka Talaash Nizam') + '</strong>' +
      '<small class="muted"> · ' + (pending ? tr('Running live sweep…', 'Talaash jaari hai…') : tr('All stages ready', 'Tamam marahil mukammal')) + '</small></div>' +
      '<button class="link" data-feed="toggle-agents">' + tr('Hide', 'Chhupayein') + '</button></div>' +
      '<div class="feed-agents-grid">' +
      agents.map((a, idx) => {
        const state = idx + 1 < step ? 'done' : idx + 1 === step && pending ? 'running' : idx + 1 <= step ? 'done' : 'wait';
        return '<div class="feed-agent-step ' + state + '"><span class="step-num">' + a.n + '</span><div><b>' + ctx.esc(a.name) + '</b><p>' + ctx.esc(a.desc) + '</p></div></div>';
      }).join('') +
      '</div></div>'
    );
  }

  function renderEditionStrip() {
    const { scout, tr, ur } = ctx;
    const today = new Date().toLocaleDateString(ur ? 'en-PK' : 'en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const pending = !!scout?.pending;
    const statusText = pending
      ? tr('Agent searching…', 'Agent talaash kar raha hai…')
      : scout?.mode === 'offline_directory'
        ? tr('Offline directory', 'Offline directory')
        : tr('Agent online', 'Agent online');
    const sweepText = scout?.checkedAt
      ? tr('Verified ', 'Jaanch ') + new Date(scout.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : tr('Live & curated feed', 'Live aur mehfooz feed');
    return (
      '<div class="feed-edition">' +
      '<div class="feed-edition-left"><span>Vol. I · Edition 001</span><span>' + ctx.esc(today) + '</span></div>' +
      '<div class="feed-edition-right"><span class="agent-dot ' + (pending ? 'busy' : 'on') + '"></span><strong>' + ctx.esc(statusText) + '</strong><span class="muted">' + ctx.esc(sweepText) + '</span></div>' +
      '</div>'
    );
  }

  function renderHeader() {
    const { student, profile, saved, dark, ur, tr, esc, ico } = ctx;
    const userName = student?.name?.trim().split(/\s+/)[0] || profile.first?.trim().split(/\s+/)[0] || '';
    const badgeLabel = student ? userName : tr('Sign in', 'Sign in');
    const badgeInit = student ? initials(student.name) : userName ? initials(userName) : 'MQ';
    return (
      '<header class="feed-header">' +
      '<button class="feed-brand" data-feed="home" title="' + esc(tr('Back to Constellation home', 'Wapas home par jayein')) + '">' +
      '<span class="feed-avatar"><img src="../assets/Pip.png" alt=""></span>' +
      '<span><strong>Mauqa</strong><small>' + tr('OPPORTUNITY AGENT', 'OPPORTUNITY AGENT') + '</small></span>' +
      '</button>' +
      '<form id="feed-search-form" class="feed-search">' +
      ico('scope') +
      '<input id="feed-search" type="search" value="' + esc(query) + '" placeholder="' + esc(tr('Search matches or run the agent…', 'Matches dhoondein ya agent chalayein…')) + '" aria-label="' + esc(tr('Search matches', 'Matches dhoondein')) + '">' +
      '<kbd>⌘K</kbd>' +
      '</form>' +
      '<div class="feed-nav-wrap">' +
      '<nav class="feed-nav" aria-label="Feed navigation">' +
      '<button class="' + (tab === 'feed' ? 'active' : '') + '" data-feed-tab="feed">' + tr('Feed', 'Feed') + '</button>' +
      '<button class="' + (tab === 'applications' ? 'active' : '') + '" data-feed-tab="applications">' + tr('Applications', 'Darkhwastein') + (saved.size ? ' <span class="nav-count">' + saved.size + '</span>' : '') + '</button>' +
      '<button class="' + (tab === 'profile' ? 'active' : '') + '" data-feed-tab="profile">' + tr('Profile', 'Profile') + '</button>' +
      '</nav>' +
      '<div class="feed-header-tools">' +
      '<button class="thin feed-lang-btn" data-feed="lang" title="' + esc(tr('Switch to Roman Urdu', 'English mein dekhein')) + '">' + (ur ? 'EN' : 'UR') + '</button>' +
      '<button class="iconbtn feed-theme-btn" data-feed="theme" aria-label="' + esc(dark ? tr('Day mode', 'Din ka rang') : tr('Night mode', 'Raat ka rang')) + '">' + ico(dark ? 'sun' : 'moon') + '</button>' +
      '<button class="feed-user" data-feed="account"><span class="feed-user-init">' + esc(badgeInit) + '</span><span>' + esc(badgeLabel) + '</span></button>' +
      '</div></div></header>'
    );
  }

  function renderFilterBar(counts) {
    const { scout, tr, esc } = ctx;
    const kind = scout?.kind || 'all';
    const area = scout?.area || 'all';
    const funding = scout?.funding || 'all';
    const typeTabs = [
      ['all', tr('All', 'Sab'), counts.all],
      ['scholarships', tr('Scholarship', 'Scholarship'), counts.scholarships],
      ['internships', tr('Internship', 'Internship'), counts.internships],
      ['courses', tr('Course', 'Course'), counts.courses],
      ['competitions', tr('Competition', 'Competition'), counts.competitions],
    ];
    const closingWindows = [
      ['30', tr('30 days', '30 din')],
      ['14', tr('14 days', '14 din')],
      ['7', tr('7 days', '7 din')],
    ];
    return (
      '<section class="feed-filter-bar" aria-label="' + esc(tr('Filter feed', 'Feed filter karein')) + '">' +
      '<div class="feed-filter-row">' +
      '<div class="feed-filter-group">' +
      '<span class="filter-label">' + tr('TYPE', 'QISM') + '</span>' +
      typeTabs.map(([k, label, n]) =>
        '<button class="f-pill ' + (kind === k ? 'sel' : '') + '" data-feed-kind="' + k + '" aria-pressed="' + (kind === k) + '">' + esc(label) + ' <span>' + n + '</span></button>'
      ).join('') +
      '</div>' +
      '<div class="feed-filter-group feed-closing-any">' +
      '<span class="filter-label">' + tr('CLOSING IN', 'AAKHRI WAQT') + '</span>' +
      '<button class="f-pill ' + (closing === 'any' ? 'sel' : '') + '" data-feed-closing="any" aria-pressed="' + (closing === 'any') + '">' + tr('any', 'har waqt') + '</button>' +
      '</div></div>' +
      '<div class="feed-filter-row secondary">' +
      closingWindows.map(([w, label]) =>
        '<button class="f-pill ' + (closing === w ? 'sel' : '') + '" data-feed-closing="' + w + '" aria-pressed="' + (closing === w) + '">' + esc(label) + '</button>'
      ).join('') +
      '<button class="f-pill ' + (liveOnly ? 'sel' : '') + '" data-feed-toggle="live" aria-pressed="' + liveOnly + '">' + tr('Live today', 'Aaj live') + '</button>' +
      '<button class="f-pill ' + (confirmedOnly ? 'sel' : '') + '" data-feed-toggle="confirmed" aria-pressed="' + confirmedOnly + '">' + tr('Confirmed fits only', 'Sirf behtareen matches') + '</button>' +
      '<button class="f-pill ' + (hideApplied ? 'sel' : '') + '" data-feed-toggle="applied" aria-pressed="' + hideApplied + '">' + tr('Hide applied', 'Applied chhupayein') + '</button>' +
      '<select id="feed-area" class="f-select" aria-label="' + esc(tr('Location', 'Jagah')) + '">' +
      [['all', tr('Everywhere', 'Har jagah')], ['pk', 'Pakistan'], ['global', tr('Global', 'Duniya bhar')]].map(([v, n]) => '<option value="' + v + '" ' + (area === v ? 'selected' : '') + '>' + esc(n) + '</option>').join('') +
      '</select>' +
      '<select id="feed-funding" class="f-select" aria-label="' + esc(tr('Funding', 'Funding')) + '">' +
      [['all', tr('All funding', 'Har funding')], ['full', tr('Fully Funded', 'Fully Funded')], ['partial', tr('Partially Funded', 'Partially Funded')], ['paid', tr('Paid Internships', 'Paid Internships')]].map(([v, n]) => '<option value="' + v + '" ' + (funding === v ? 'selected' : '') + '>' + esc(n) + '</option>').join('') +
      '</select>' +
      '</div></section>'
    );
  }

  function renderCard(item, idx) {
    const { p, fitScore, skillMatchCount } = item;
    const { scout, saved, progress, tr, esc, ico, phases } = ctx;
    const src = scout?.sources?.find(s => s.id === p.id);
    const live = !!src;
    const reasons = buildReasons(item);
    const num = String(idx + 1).padStart(2, '0');
    const deadlineText = src?.deadline ? esc(src.deadline) : tr('Check official site', 'Official website dekhein');
    const statusIdx = Number(progress[p.id] || 0);
    const statusText = saved.has(p.id) ? phases()[statusIdx] : '';
    const score = fitScore ?? 65;

    return (
      '<article class="feed-card" data-id="' + esc(p.id) + '">' +
      '<div class="feed-card-body">' +
      '<div class="feed-card-head">' +
      '<h3>' + esc(p.name) + '</h3>' +
      '<span class="feed-badge">' + typeBadge(p.category) + '</span>' +
      (live ? '<span class="feed-badge live">' + tr('LIVE VERIFIED', 'LIVE TASDEEQ') + '</span>' : '') +
      (statusText ? '<span class="feed-badge saved">' + esc(statusText) + '</span>' : '') +
      '</div>' +
      '<p class="feed-card-sub">' + esc(p.org) + ' · ' + esc(p.country || (p.scope === 'pk' ? 'Pakistan' : tr('Global', 'Duniya bhar'))) + ' · ' + esc(tr(p.fundingEn || '', p.fundingUr || '')) + '</p>' +
      '<p class="feed-card-desc">' + esc(tr(p.en, p.ur)) + '</p>' +
      '<p class="feed-card-elig">' + esc(tr(p.eligEn || '', p.eligUr || '')) + '</p>' +
      '<ul class="feed-reasons">' + reasons.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul>' +
      '<div class="feed-card-foot">' +
      '<span>No. <b>' + num + '</b></span>' +
      '<span>' + tr('Deadline', 'Aakhri tareekh') + ' <b>' + deadlineText + '</b></span>' +
      '<span>' + tr('Skills', 'Skills') + ' <b>' + (skillMatchCount ? skillMatchCount + ' ' + tr('matches', 'matches') : tr('Profile fit', 'Profile fit')) + '</b></span>' +
      '<button class="feed-keep ' + (saved.has(p.id) ? 'on' : '') + '" data-keep="' + esc(p.id) + '" aria-pressed="' + saved.has(p.id) + '">' + ico('bookmark') + '<span>' + (saved.has(p.id) ? tr('Saved', 'Mehfooz') : tr('Save', 'Save karein')) + '</span></button>' +
      '</div></div>' +
      '<div class="feed-card-aside">' +
      '<div class="feed-score"><strong>' + score + '</strong><span>/100</span></div>' +
      '<button class="feed-preview-btn" data-feed-preview="' + esc(p.id) + '">' + tr('Preview', 'Jhalak') + '</button>' +
      '<button class="feed-pack-btn" data-feed-pack="' + esc(p.id) + '">' + tr('Open pack →', 'Pack kholein →') + '</button>' +
      '</div></article>'
    );
  }

  function renderSidebar(allCount) {
    const { scout, tr, esc, ico } = ctx;
    const pending = !!scout?.pending;
    return (
      '<aside class="feed-sidebar">' +
      '<div class="side-card side-stats">' +
      '<div class="stat-row"><span>' + tr('Prepared packs', 'Tayyar packs') + '</span><strong>' + allCount + '</strong></div>' +
      '<div class="stat-row"><span>' + tr('Fit threshold', 'Fit threshold') + '</span><strong>' + FIT_THRESHOLD + '</strong></div>' +
      '</div>' +
      '<div class="side-card side-actions">' +
      '<h4>' + tr('Actions', 'Actions') + '</h4>' +
      '<button class="side-btn primary" data-feed="refresh" ' + (pending ? 'disabled' : '') + '>' +
      '<span class="spin-ico ' + (pending ? 'spinning' : '') + '">↻</span>' +
      '<span>' + (pending ? tr('Searching sources…', 'Talaash jaari hai…') : tr('Refresh my matches', 'Matches refresh karein')) + '</span>' +
      '</button>' +
      '<button class="side-btn" data-feed="toggle-agents"><span>▶</span><span>' + tr('Watch the six agents work', 'Chhe agents ko kaam karte dekhein') + '</span></button>' +
      '<button class="side-btn" data-feed="check"><span>' + tr('Check a post from Instagram / LinkedIn', 'Instagram / LinkedIn post check karein') + '</span></button>' +
      '<button class="side-btn" data-feed="reminders">' + ico('bell') + '<span>' + tr('Deadline reminders', 'Deadline reminders') + '</span></button>' +
      '</div></aside>'
    );
  }

  function renderFeedTab() {
    const { profile, student, scout, tr, esc } = ctx;
    const baseItems = getBaseItems();
    const { visible, counts, allCount } = filterItems(baseItems);
    const onboardingBanner = !profile.level
      ? '<div class="feed-notice-bar"><div><strong>' + tr('Personalize your opportunity feed', 'Apni feed ko personalize karein') + '</strong><p>' + tr('Add your study level, field and skills so our six agents can rank everything for you.', 'Apni taleem, shoba aur skills batayein taake agents aap ke liye sab kuch rank karein.') + '</p></div><button class="f-pill sel" data-feed-tab="profile">' + tr('Complete Profile →', 'Profile mukammal karein →') + '</button></div>'
      : '';
    const liveBanner = !student && profile.level
      ? '<div class="feed-notice-bar subtle"><div><strong>' + tr('Curated directory matches ready', 'Directory ke matches tayyar hain') + '</strong><p>' + tr('Sign in to run live checks across official scholarship and internship websites.', 'Official websites par live checks ke liye sign in karein.') + '</p></div><button class="f-pill" data-feed="account">' + tr('Sign in', 'Sign in') + '</button></div>'
      : '';
    const emptyState =
      '<div class="feed-empty"><h3>' + tr('No matches in this filter', 'Is filter mein koi match nahi mila') + '</h3>' +
      '<p>' + (closing !== 'any'
        ? tr('Only verified live deadlines from official providers appear in timed closing windows. Switch back to "any" to view all matched opportunities.', 'Sirf tasdeeq shuda deadlines wale mauqay is window mein dikhte hain. Sab dekhne ke liye "any" chunein.')
        : liveOnly
          ? tr('No live-verified provider matches in the current selection. Sign in and refresh, or turn off "Live today".', 'Abhi koi live tasdeeq shuda match nahi mila. Refresh karein ya "Live today" band karein.')
          : tr('Try clearing one of the active filters or searching a different keyword.', 'Koi filter hatayein ya doosra lafz search karein.')) + '</p>' +
      '<button class="f-pill sel" data-feed="reset-filters">' + tr('Reset all filters', 'Sab filters reset karein') + '</button></div>';

    return (
      '<div class="feed-grid">' +
      '<div class="feed-main">' +
      onboardingBanner +
      liveBanner +
      (agentWatchOpen || scout?.pending ? agentPipelineMarkup() : '') +
      renderFilterBar(counts) +
      '<div class="feed-list">' + (visible.length ? visible.map(renderCard).join('') : emptyState) + '</div>' +
      '</div>' +
      renderSidebar(allCount) +
      '</div>'
    );
  }

  function renderApplicationsTab() {
    const { programs, saved, progress, tr, esc, ico, phases, tracker, checklist } = ctx;
    const savedList = [...saved].map(id => programs.find(p => p.id === id)).filter(Boolean);
    const phaseLabels = phases();
    const filtered = savedList.filter(p => appStatusFilter === 'all' || String(progress[p.id] || 0) === appStatusFilter);

    const pills = [
      ['all', tr('All', 'Sab'), savedList.length],
      ...phaseLabels.map((lbl, i) => [String(i), lbl, savedList.filter(p => Number(progress[p.id] || 0) === i).length]),
    ];

    return (
      '<div class="feed-applications">' +
      '<div class="split feed-subhead"><div><h2>' + tr('My Applications', 'Meri Darkhwastein') + '</h2><p class="muted">' + tr('Track saved programmes, checklists, and deadline reminders.', 'Apne mehfooz programmes, checklists aur reminders manage karein.') + '</p></div>' +
      '<button class="f-pill sel" data-feed-tab="feed">' + tr('← Back to Feed', '← Feed par wapas') + '</button></div>' +
      '<div class="feed-filter-row" style="margin:14px 0 18px">' +
      pills.map(([k, lbl, n]) => '<button class="f-pill ' + (appStatusFilter === k ? 'sel' : '') + '" data-app-status="' + k + '">' + esc(lbl) + ' <span>' + n + '</span></button>').join('') +
      '</div>' +
      (filtered.length
        ? '<div class="feed-list">' + filtered.map(p => (
          '<article class="feed-card" data-id="' + esc(p.id) + '">' +
          '<div class="feed-card-body">' +
          '<div class="feed-card-head"><h3>' + esc(p.name) + '</h3><span class="feed-badge">' + typeBadge(p.category) + '</span></div>' +
          '<p class="feed-card-sub">' + esc(p.org) + ' · ' + esc(p.country || (p.scope === 'pk' ? 'Pakistan' : tr('Global', 'Duniya bhar'))) + '</p>' +
          '<p class="feed-card-desc">' + esc(tr(p.en, p.ur)) + '</p>' +
          tracker(p) +
          checklist(p) +
          '<div class="feed-card-foot" style="margin-top:12px">' +
          '<a class="link" target="_blank" rel="noopener noreferrer" href="' + esc(p.url) + '">' + tr('Official site', 'Official website') + ico('ext') + '</a>' +
          '<button class="thin" data-remind="' + esc(p.id) + '">' + ico('cal') + tr('Remind me', 'Yaad dilayein') + '</button>' +
          '<button class="thin" data-feed-pack="' + esc(p.id) + '">' + tr('Open pack →', 'Pack kholein →') + '</button>' +
          '<button class="feed-keep on" data-keep="' + esc(p.id) + '" aria-pressed="true">' + ico('bookmark') + '<span>' + tr('Remove', 'Hatayein') + '</span></button>' +
          '</div></div></article>'
        )).join('') + '</div>'
        : '<div class="feed-empty"><h3>' + tr('No saved applications here yet', 'Abhi koi mehfooz darkhwast nahi hai') + '</h3><p>' + tr('Bookmark opportunities from your Feed to track checklists and deadlines here.', 'Checklists aur deadlines track karne ke liye Feed se programmes save karein.') + '</p><button class="f-pill sel" data-feed-tab="feed">' + tr('Explore Feed →', 'Feed dekhein →') + '</button></div>') +
      '</div>'
    );
  }

  function renderProfileTab() {
    const { profile, student, tr, esc, ico } = ctx;
    const choices = [
      ['', tr('Choose a qualification', 'Taleem chunein')],
      ['school', 'Matric'],
      ['college', 'Intermediate / FSc / ICS'],
      ['bachelors', tr('Bachelor’s', 'Bachelors')],
      ['masters', tr('Master’s', 'Masters')],
      ['phd', 'MPhil / PhD'],
    ];
    const supports = [
      ['full', tr('I need full financial support', 'Mujhe poori maali madad chahiye')],
      ['partial', tr('I can afford partial fees', 'Main adhi fees de sakta hoon')],
      ['self', tr('I can afford education fees', 'Main fees ada kar sakta hoon')],
    ];
    const mappedLevel = profile.level === 'postgrad' ? 'masters' : (profile.level || '');
    const mappedSupport = profile.support === 'help' ? 'full' : profile.support === 'either' ? 'self' : (profile.support || 'full');

    return (
      '<div class="feed-profile-wrap"><div class="side-card">' +
      '<h2>' + tr('Student Profile', 'Taleemi Profile') + '</h2>' +
      '<p class="muted">' + tr('Update your study background and run the opportunity agent across all scholarships, internships, courses, and competitions.', 'Apni taleem update karein aur tamaam scholarships, internships, courses aur muqablon mein agent chalayein.') + '</p>' +
      '<form id="feed-profile-form">' +
      '<div class="contact"><label>' + tr('Full name', 'Poora naam') + '<input name="first" autocomplete="name" maxlength="80" value="' + esc(student?.name || profile.first || '') + '"></label>' +
      '<label>' + tr('Email', 'Email') + '<input name="email" autocomplete="email" type="email" ' + (student ? 'readonly' : '') + ' value="' + esc(student?.email || profile.email || '') + '"></label></div>' +
      '<label>' + tr('Current qualification', 'Mojooda taleem') + '<select name="level" required>' +
      choices.map(([id, n]) => '<option value="' + id + '" ' + (id === mappedLevel ? 'selected' : '') + '>' + esc(n) + '</option>').join('') +
      '</select></label>' +
      '<label>' + tr('Field of study', 'Shoba / Field of study') + '<input autocomplete="off" name="field" maxlength="80" value="' + esc(profile.field || '') + '" placeholder="' + esc(tr('e.g. Computer Science, Pre-Medical, Commerce', 'Misal: Computer Science, Pre-Medical, Commerce')) + '"></label>' +
      '<label>' + tr('Skills and interests', 'Skills aur dilchaspi') + '<input autocomplete="off" name="skills" maxlength="120" value="' + esc(profile.skills || '') + '" placeholder="' + esc(tr('e.g. Python, AI, 3D design, research', 'Misal: Python, AI, 3D design, research')) + '"></label>' +
      '<label>' + tr('Financial affordability', 'Maali surat-e-haal') + '<select name="support">' +
      supports.map(([id, n]) => '<option value="' + id + '" ' + (id === mappedSupport ? 'selected' : '') + '>' + esc(n) + '</option>').join('') +
      '</select></label>' +
      '<div class="split" style="margin-top:1.4rem"><button type="button" class="thin" data-feed-tab="feed">' + tr('Cancel', 'Wapas') + '</button>' +
      '<button type="submit" class="pill">' + tr('Save & Run Opportunity Agent', 'Save karein aur Agent chalayein') + ico('arrow') + '</button></div>' +
      '</form></div></div>'
    );
  }

  function openPack(id, previewOnly = false) {
    const item = getBaseItems().find(x => x.p.id === id) || { p: ctx.find(id), topics: [], aid: false, fitScore: 65, levelFits: true };
    const p = item?.p;
    if (!p) return;
    const { scout, saved, tr, esc, ico, tracker, checklist, panel } = ctx;
    const src = scout?.sources?.find(s => s.id === p.id);
    const reasons = buildReasons(item);
    const allowed = [new URL(p.url).origin];
    if (p.id === 'unicef') allowed.push('https://jobs.unicef.org');
    if (p.id === 'erasmus') allowed.push('https://www.eacea.ec.europa.eu');
    const links = (Array.isArray(src?.links) ? src.links : []).slice(0, 4).map(l => {
      try {
        const u = new URL(l.url);
        if (u.protocol !== 'https:' || !allowed.includes(u.origin) || u.username || u.password || !l.name) return '';
        return '<a class="source-link" href="' + esc(u.href) + '" target="_blank" rel="noopener noreferrer">' + esc(l.name) + '</a>';
      } catch { return ''; }
    }).join('');

    const html =
      '<div class="split"><div><span class="cap">' + typeBadge(p.category) + ' · ' + esc(p.country || (p.scope === 'pk' ? 'Pakistan' : tr('Global', 'Duniya bhar'))) + '</span><h3>' + esc(p.org) + '</h3></div>' +
      '<div class="feed-score compact"><strong>' + (item.fitScore ?? 65) + '</strong><span>/100</span></div></div>' +
      '<p>' + esc(tr(p.en, p.ur)) + '</p>' +
      '<div class="meta-grid">' +
      '<div><b>' + tr('Financial support:', 'Maali madad:') + '</b> ' + esc(tr(p.fundingEn || '', p.fundingUr || '')) + '</div>' +
      '<div><b>' + tr('Eligibility:', 'Ahliyat:') + '</b> ' + esc(tr(p.eligEn || '', p.eligUr || '')) + '</div>' +
      '<div><b>' + tr('Deadline:', 'Aakhri tareekh:') + '</b> ' + (src?.deadline ? esc(src.deadline) : tr('Check official site', 'Official website dekhein')) + '</div>' +
      '</div>' +
      '<h3>' + tr('Why this matches you', 'Match ki wajoohaat') + '</h3>' +
      '<ul class="feed-reasons pack">' + reasons.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul>' +
      (links ? '<h3>' + tr('Live official links', 'Official website ke links') + '</h3>' + links : '') +
      (!previewOnly ? tracker(p) + checklist(p) : '') +
      '<div class="split" style="margin-top:16px">' +
      '<a class="pill" target="_blank" rel="noopener noreferrer" href="' + esc(p.url) + '">' + tr('Official application URL', 'Official website') + ico('ext') + '</a>' +
      '<div class="row">' +
      '<button class="thin" data-remind="' + esc(p.id) + '">' + ico('cal') + tr('Remind me', 'Yaad dilayein') + '</button>' +
      '<button class="thin keep" data-keep="' + esc(p.id) + '" aria-pressed="' + saved.has(p.id) + '">' + ico('bookmark') + (saved.has(p.id) ? tr('Saved', 'Mehfooz') : tr('Save', 'Save')) + '</button>' +
      '</div></div>';

    panel(previewOnly ? p.name : tr('Application Pack · ', 'Application Pack · ') + p.name, html);
  }

  function startAgentAnimation() {
    clearInterval(agentTimer);
    agentStep = 1;
    agentTimer = setInterval(() => {
      if (!active || !ctx?.scout?.pending) {
        agentStep = 6;
        clearInterval(agentTimer);
        agentTimer = null;
        return;
      }
      agentStep = Math.min(5, agentStep + 1);
      render();
    }, 650);
  }

  function bindEvents() {
    const el = root();
    if (!el || el.dataset.bound) return;
    el.dataset.bound = '1';

    el.addEventListener('input', e => {
      if (e.target.id === 'feed-search') {
        query = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = document.getElementById('feed-search');
        if (next) {
          next.focus({ preventScroll: true });
          try { next.setSelectionRange(pos, pos); } catch {}
        }
      }
    });

    el.addEventListener('change', e => {
      if (e.target.id === 'feed-area' && ctx.scout) {
        ctx.scout.area = e.target.value;
        render();
      } else if (e.target.id === 'feed-funding' && ctx.scout) {
        ctx.scout.funding = e.target.value;
        render();
      }
    });

    el.addEventListener('submit', e => {
      if (e.target.id === 'feed-search-form') {
        e.preventDefault();
        const q = query.trim();
        if (!q) return;
        if (/https?:\/\/|scam|fraud|jazzcash|easypaisa|otp/i.test(q)) {
          ctx.check();
          const offer = document.getElementById('offer');
          if (offer) offer.value = q;
        }
        return;
      }
      if (e.target.id === 'feed-profile-form') {
        e.preventDefault();
        const vals = Object.fromEntries(new FormData(e.target));
        ctx.onSaveProfile(vals);
        tab = 'feed';
        startAgentAnimation();
        render();
      }
    });

    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (d.feed === 'home') return close(true);
      if (d.feed === 'lang') return ctx.onLanguageToggle();
      if (d.feed === 'theme') return ctx.onThemeToggle();
      if (d.feed === 'account') return ctx.account();
      if (d.feed === 'check') return ctx.check();
      if (d.feed === 'reminders') return ctx.reminder();
      if (d.feed === 'toggle-agents') { agentWatchOpen = !agentWatchOpen; return render(); }
      if (d.feed === 'refresh') {
        ctx.startSearch({ includeAll: true });
        startAgentAnimation();
        return render();
      }
      if (d.feed === 'reset-filters') {
        if (ctx.scout) Object.assign(ctx.scout, { kind: 'all', area: 'all', funding: 'all' });
        closing = 'any';
        liveOnly = false;
        confirmedOnly = false;
        hideApplied = false;
        query = '';
        return render();
      }
      if (d.feedTab) { tab = d.feedTab; return render(); }
      if (d.feedKind && ctx.scout) { ctx.scout.kind = d.feedKind; return render(); }
      if (d.feedClosing) { closing = closing === d.feedClosing && d.feedClosing !== 'any' ? 'any' : d.feedClosing; return render(); }
      if (d.feedToggle === 'live') { liveOnly = !liveOnly; return render(); }
      if (d.feedToggle === 'confirmed') { confirmedOnly = !confirmedOnly; return render(); }
      if (d.feedToggle === 'applied') { hideApplied = !hideApplied; return render(); }
      if (d.appStatus) { appStatusFilter = d.appStatus; return render(); }
      if (d.feedPreview) return openPack(d.feedPreview, true);
      if (d.feedPack) return openPack(d.feedPack, false);
    });
  }

  function render() {
    if (!active || !ctx) return;
    const el = root();
    if (!el) return;
    bindEvents();
    el.innerHTML =
      renderEditionStrip() +
      renderHeader() +
      '<main class="feed-shell">' +
      (tab === 'applications' ? renderApplicationsTab() : tab === 'profile' ? renderProfileTab() : renderFeedTab()) +
      '</main>';
  }

  function open(initialTab = 'feed', pushUrl = true) {
    if (!ctx) return;
    active = true;
    tab = initialTab;
    if (!ctx.scout) ctx.startSearch({ includeAll: true });
    if (ctx.scout?.pending) startAgentAnimation();
    if (page()) page().hidden = true;
    if (root()) root().hidden = false;
    document.body.classList.add('in-feed');
    if (pushUrl && location.protocol.startsWith('http') && location.pathname !== '/feed') {
      history.pushState({ mauqaFeed: true }, '', '/feed');
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    render();
  }

  function close(pushUrl = false) {
    active = false;
    clearInterval(agentTimer);
    agentTimer = null;
    if (root()) root().hidden = true;
    if (page()) page().hidden = false;
    document.body.classList.remove('in-feed');
    if (pushUrl && location.protocol.startsWith('http') && location.pathname === '/feed') {
      history.pushState({ mauqaFeed: false }, '', '/');
    }
  }

  document.addEventListener('keydown', e => {
    if (!active) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.getElementById('feed-search')?.focus();
    }
  });

  window.addEventListener('popstate', () => {
    if (location.pathname === '/feed') open('feed', false);
    else if (active) close(false);
  });

  window.MauqaFeed = {
    init(context) { ctx = context; },
    open,
    close,
    render,
    isOpen: () => active,
  };
})();
