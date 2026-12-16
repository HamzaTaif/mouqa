// Local planning layer. It only proposes actions. The UI owns confirmation and storage.
function planPip({ text = '', ur = false, programs = [], profile = {}, saved = [], steps = {}, alerts = {}, history = [], now = new Date() } = {}) {
  const say = (en, ru) => (ur ? ru : en);
  const clean = s =>
    String(s || '')
      .slice(0, 600)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const q = clean(text), has = re => re.test(q);
  const live = programs.filter(
    p => p.id !== 'sbp-summer' && !p.archived && p.status !== 'archived' && !/\/\/archive\./i.test(p.url)
  );
  const byId = new Map(live.map(p => [p.id, p]));
  const valid = ids => [...new Set((ids || []).filter(id => byId.has(id)))];
  const kept = valid(saved), recent = history.slice(-12).reverse();
  const lists = recent.map(turn => valid(turn.ids)).filter(ids => ids.length);
  const last = lists[0] || [];
  const name = id => byId.get(id).name;
  const detail = id => byId.get(id)[ur ? 'ur' : 'en'];
  const result = (text, ids = [], actions = [], todo = []) => ({
    text,
    ids: valid(ids),
    actions,
    ...(todo.length ? { steps: todo } : {}),
  });
  const open = id => ({ kind: 'open', id });
  const days = new Date(now);
  const local = d =>
    [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-') + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  function pad(x) {
    return String(x).padStart(2, '0');
  }

  function when(raw) {
    const s = String(raw).toLowerCase().slice(0, 600);
    if (!Number.isFinite(+days) || /\b(before|pehle|deadline|expiry)\b/.test(s)) return;
    const d = new Date(days);
    const iso = s.match(/\b(\d{4})-(\d\d?)-(\d\d?)\b/);
    const rel = s.match(/\b(?:in )?(\d{1,3})\s*(minutes?|mins?|hours?|hrs?|days?|din|ghant\w*)\b/);
    const tomorrow = /\b(tomorrow|tmrw|kal)\b/.test(s);
    const today = /\b(today|aaj|aj)\b/.test(s);
    if (iso) {
      d.setFullYear(+iso[1], +iso[2] - 1, +iso[3]);
      if (d.getFullYear() !== +iso[1] || d.getMonth() !== +iso[2] - 1 || d.getDate() !== +iso[3]) return;
    } else if (rel) {
      if (!+rel[1]) return;
      if (!/^(day|din)/.test(rel[2])) return local(new Date(+d + Number(rel[1]) * (/^min/.test(rel[2]) ? 60000 : 3600000)));
      d.setDate(d.getDate() + Number(rel[1]));
    } else if (tomorrow || /\b(day after tomorrow|parson|parso)\b/.test(s)) {
      d.setDate(d.getDate() + (/day after|parso/.test(s) ? 2 : 1));
    } else if (!today) {
      const weekday = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].findIndex(x => s.includes(x));
      if (weekday < 0) return;
      d.setDate(d.getDate() + ((weekday - d.getDay() + 7) % 7 || 7));
    }
    const time =
      s.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje|bajay|bjy)\b/) ||
      s.match(/\b(\d{1,2}):(\d{2})\b/) ||
      s.match(/\b(?:at|subah|shaam|sham|raat)\s+(\d\d?)\b/);
    const evening = /\b(evening|shaam|sham|raat)\b/.test(s);
    let h = time ? +time[1] : evening ? 18 : /\bnoon\b/.test(s) ? 12 : 9;
    const m = Number(time?.[2] || 0), ap = time?.[3];
    if (m > 59 || h > 23 || (['am', 'pm'].includes(ap) && (h < 1 || h > 12))) return;
    if (ap === 'pm' || ap === 'am') h = (h % 12) + (ap === 'pm' ? 12 : 0);
    else if (evening && h < 12) h += 12;
    d.setHours(h, m, 0, 0);
    if (d > days && d.getHours() === h && d.getMinutes() === m) return local(d);
  }

  const archive = has(/\b(sbp|state bank|summer internship program)\b/);
  if (archive) {
    return result(
      say(
        'The State Bank listing is an archive. Check the provider for a new intake.',
        'State Bank ki listing purani hai. Naye session ke liye official website dekhein.'
      )
    );
  }

  const kp = has(/\b(kp|kpk|khyber|peshawar)\b/);
  const aliases = {
    'hec-need': /\bhec\b/,
    'hec-bf': /\b(balochistan|fata|hec bf)\b/,
    'kp-internships': /\b(kp|kpk|peshawar|khyber pakhtunkhwa) internships?\b/,
    'digiskills-3d': /\b(digi ?skills? 3d|3d model+ing)\b/,
    digiskills: /\bdigi ?skills?\b/,
    turkiye: /\b(turki|turkey|turkiye|turkish)\b/,
    erasmus: /\b(erasmus|mundus)\b/,
    cs50x: /\bcs ?50x?\b/,
    cs50p: /\b(cs ?50p|harvard python)\b/,
    pmnia: /\b(pmnia|national innovation|innovation award)\b/,
    nstc: /\b(nstc|national science talent)\b/,
    'bisp-taleemi': /\b(bisp|benazir|tale+mi wa[z]+a[iy]f|kafa+lat)\b/,
    'uwc-pakistan': /\b(uwc|united world colleges?|ib diploma)\b/,
    'lums-nop': /\b(lums|nop|national outreach)\b/,
    kpef: /\b(kpef|kp ef|kp education foundation|khyber pakhtunkhwa education foundation|merit cum inaffordability)\b/,
    'reach-oxford': /\boxford\b/,
    'shaukat-khanum': /\b(shaukat khan[au]m|skmch|skmchrc|skmch rc)\b/,
    outreachy: /\boutreachy\b/,
    'wbg-pioneers': /\b(world bank|wbg|pioneers)\b/,
    usefp: /\b(usefp|fulbright)\b/,
    daad: /\bdaad\b/,
  };

  let named = live
    .map(p => {
      const re = aliases[p.id] || new RegExp('\\b' + clean(p.id) + '\\b');
      const i = q.search(re), j = q.indexOf(clean(p.name));
      return [p.id, i < 0 ? j : j < 0 ? i : Math.min(i, j)];
    })
    .filter(([, pos]) => pos >= 0)
    .sort((a, b) => a[1] - b[1])
    .map(([id]) => id);
  if (named.includes('hec-bf') && !has(/need based/)) named = named.filter(id => id !== 'hec-need');
  if (named.includes('digiskills-3d')) named = named.filter(id => id !== 'digiskills');

  const ordPatterns = [
    /\b(first|1st|pehl[aiye]|pehla|pehli|pehlay)\b/,
    /\b(second|2nd|d[ou]{1,2}sr[aeiy]|doosray|dusray)\b/,
    /\b(third|3rd|teesr[aei]|tisr[aei])\b/,
  ];
  const number = q.match(/\b(?:number|option|programme|program|save|open|compare) (\d)\b/);
  const choices = q.replace(/\b(?:first|second|third|1st|2nd|3rd|pehl[aiye]|doosr[aiye]|teesr[aei]) (?:year|saal|semester)\b/g, '');
  const ordinal = number ? Number(number[1]) - 1 : ordPatterns.findIndex(re => re.test(choices));

  const compare = has(/\b(compare|comparison|versus|vs|farq|faraq|behtar|better|dono mein)\b/);
  const wantsSaved = has(/\b(saved|bookmarks|shortlist|mehfooz|mahfooz)\b/);
  const save = has(/\b(save|bookmark|add to|rakh lo|mehfooz kar\w*|mahfooz kar\w*)\b/);
  const remind = has(/\b(remind\w*|yaad|alert|notify|calendar)\b/);
  const phase = has(/\b(applied|submitted|apply kar diya|jama kar di\w*)\b/)
    ? 2
    : has(/\b(preparing|tayyari|tayari|in progress)\b/)
      ? 1
      : has(/\b(selected|accepted|select ho gaya)\b/)
        ? 3
        : has(/\b(closed|band)\b/)
          ? 4
          : has(/\b(mark.+saved|reset status)\b/)
            ? 0
            : -1;
  const checking = has(/\b(have i|did i|has it|which|what|is it|kya|kab)\b/);
  const status =
    phase >= 0 &&
    !checking &&
    has(/\b(mark|set|update|change|i applied|i already applied|i have applied|kar diya|kar do|submitted|lagao|kar dein|ho gaya)\b/);
  const dateQuery = has(/\b(deadlines?|closing|date|kab|tari[kh]+|tareekh|akhri|aakhri|open now|still open)\b/);
  const showAlerts =
    has(/\b(my reminders?|my alerts?|mere reminders?|mera reminder|reminder kab|when is my reminder|upcoming deadlines?)\b/) &&
    !has(/\b(set|create|lagao|laga do)\b/);
  const active = has(/\b(it|that|these|those|this|both|in dono|dono|isko|isay|is ka|iski|uska|us ki|uski|yeh|iss|wala|wali|un mein|them)\b/);
  const openRequest = has(/\b(open|details|link|website|khol\w*|more about)\b/) && !dateQuery;
  const negated = has(/\b(don t|do not|never|mat|nahi|nahin|cancel|remove|delete|unsave)\b/);
  const queryStatus = has(/\b(status|progress|tracker|halat|did i apply|have i applied|which have i applied|have i submitted)\b/) && !status;
  const source = wantsSaved && !save ? kept : last;
  const target = ordinal >= 0 ? source[ordinal] : named[0] || source[0] || kept[0];

  if ((save || remind || status) && negated) {
    return result(
      say('Nothing changed. You can review your saved items.', 'Kuch nahi badla. Apne mehfooz programmes dekh sakte hain.'),
      [],
      [{ kind: 'saved' }]
    );
  }
  if (ordinal >= 0 && !target) {
    return result(
      say('I can’t find that option. Which programme do you mean?', 'Woh option nahi mila. Kaun sa programme chahiye?'),
      source
    );
  }
  if (showAlerts) {
    const upcoming = kept
      .filter(id => +new Date(alerts?.[id]) > +days)
      .sort((a, b) => new Date(alerts[a]) - new Date(alerts[b]));
    const ids = named.length ? upcoming.filter(id => named.includes(id)) : upcoming;
    return result(
      ids.length
        ? say('Your next calendar times on this device. ', 'Is device par aap ke aglay calendar auqaat. ') +
            ids
              .slice(0, 3)
              .map(id => name(id) + ' · ' + local(new Date(alerts[id])).replace('T', ' '))
              .join(' / ')
        : say('I found no upcoming calendar time here.', 'Yahan koi aane wala reminder nahi mila.'),
      ids.slice(0, 3),
      [{ kind: 'saved' }]
    );
  }
  if (queryStatus || (wantsSaved && !save && !status && !compare && !remind && !openRequest && ordinal < 0)) {
    const labels = ur
      ? ['Mehfooz', 'Tayyari', 'Apply kar diya', 'Select ho gaya', 'Band']
      : ['Saved', 'Preparing', 'Applied', 'Selected', 'Closed'];
    const ids = named.length || ordinal >= 0 || active ? kept.filter(id => id === target) : kept;
    const rows = ids.filter(id => phase < 0 || Number(steps?.[id] || 0) === phase).slice(0, 3);
    return result(
      rows.length
        ? rows.map(id => name(id) + ' · ' + (labels[steps?.[id]] || labels[0])).join(' / ')
        : say('No matching entries in your saved list.', 'Mehfooz fehrist mein aisa programme nahi mila.'),
      rows,
      [{ kind: 'saved' }]
    );
  }
  if (compare) {
    const pool = named.length >= 2 ? named : valid([...named, ...source, ...(wantsSaved ? [] : lists.flat()), ...kept]);
    const pair = pool.slice(0, 2);
    if (pair.length < 2) {
      return result(
        say('Name two programmes to compare, for example UNICEF and UNDP.', 'Do programmes ke naam batayein, jaise UNICEF aur UNDP.'),
        pair
      );
    }
    return result(
      pair.map(id => name(id) + ' — ' + detail(id)).join(' '),
      pair,
      [{ kind: 'compare' }, ...pair.map(open)]
    );
  }
  if (has(/\b(careers?|roadmap|career path|profession|future|become|ban na|banna|mustaqbil)\b/)) {
    const skill = q + ' ' + clean([profile?.field, profile?.skills].filter(Boolean).join(' '));
    const paths = [
      [/\b(3d|design|art|graphics|modeling)\b/, ['digiskills-3d', 'digiskills'], 'Model a campus landmark and render three views for a design portfolio.', 'College ki imarat ka 3D model bana kar teen angles portfolio mein dikhayein.'],
      [/\b(business|entrepreneur|finance|startup|commerce)\b/, ['pmnia', 'hult'], 'Interview three students, build a small prototype and pitch the idea.', 'Teen students se baat karein, prototype banayein aur idea pesh karein.'],
      [/\b(research|public|policy|social|economics)\b/, ['kp-internships', 'unicef'], 'Choose a campus problem, chart public data and write a short recommendation.', 'Campus ka masla chunein, data ka chart banayein aur tajweez likhein.'],
      [/\b(ai|python|software|programming|coding|cs|computer|developer)\b/, ['cs50p', 'cs50x'], 'Learn Python, build a study planner and test it with a classmate.', 'Python seekhein, study planner banayein aur classmate ke sath test karein.'],
    ];
    const path = paths.find(row => row[0].test(q)) || paths.find(row => row[0].test(skill));
    return result(
      path
        ? path[ur ? 3 : 2]
        : say('Choose a path to see a starter project and related programmes.', 'Ek rasta chunein aur starter project ke sath programmes dekhein.'),
      path?.[1] || [],
      [{ kind: 'career' }]
    );
  }

  const localScholarship = kp && has(/\b(scholarships?|wazifa|wazeefa|fees?|wazaif|financial aid|financial support)\b/) && !named.length;
  const filter =
    (has(/\b(which ones|which are|which is|kon sa|kaun sa|kons[ai]|in mein|in main)\b/) && !named.length) ||
    has(/\b(only|sirf|which of|among|in mein|un mein)\b/) ||
    /^(what about|aur) (free|paid|international|local|abroad|remote)/.test(q);
  let scope = filter && last.length ? last.map(id => byId.get(id)) : live;
  if (!named.length) {
    if (has(/\b(free|muft|mufat)\b/) && !has(/\b(scholarships?|fees?)\b/)) scope = scope.filter(p => /\bfree\b/.test(p.en));
    if (has(/\b(remote|ghar se)\b/)) scope = scope.filter(p => /remote|online/.test(p.en));
    if (has(/\b(paid|stipend|mahana)\b/)) scope = scope.filter(p => /\b(stipends?|paid)\b/i.test(p.en));
    if (has(/\b(fully funded|full scholarship|mukammal|poori)\b/)) {
      scope = scope.filter(p => p.fundingType === 'full' || /housing|full scholarships/.test(p.en));
    }
  }

  const terms = q.replace(/\binternational\b/g, 'global').replace(/\bnot (global|local|abroad|pakistan)\b/g, '');
  const effProfile = { ...profile, skills: [profile?.field, profile?.skills].filter(Boolean).join(' ') };
  const reply = askPip(terms, ur, scope, effProfile);
  let found = valid(reply?.ids);

  if (localScholarship) {
    const lvl = has(/\b(matric|o levels?|school)\b/)
      ? 'school'
      : has(/\b(inter|intermediate|college|fsc|fa|ics|a levels?)\b/)
        ? 'college'
        : has(/\b(masters?|ms|msc|mphil|postgrad\w*|phd)\b/)
          ? 'postgrad'
          : has(/\b(bs|bscs|bsc|bachelors?|undergrad\w*)\b/)
            ? 'bachelors'
            : ['masters', 'phd'].includes(profile?.level)
              ? 'postgrad'
              : profile?.level;
    const options = {
      school: ['bisp-taleemi'],
      college: ['bisp-taleemi', 'lums-nop', 'hec-bf'],
      bachelors: ['kpef', 'hec-need', 'hec-bf'],
      postgrad: ['kpef'],
    };
    const selected = Array.isArray(options[lvl]) ? options[lvl] : ['kpef', 'hec-need', 'bisp-taleemi'];
    found = selected.filter(id => scope.some(p => p.id === id));
  }

  if (has(/\b(global|international|abroad|bahar|baahir)\b/) && !named.length && !has(/\b(local|pakistan|pk|kp)\b/)) {
    found = found.filter(id => byId.get(id).scope === 'global');
  }

  const focus = named.length || ordinal >= 0 || active || !found.length ? target : found[0];
  const follow = has(/\b(how|apply|documents?|steps?|next|kaise|kese|requirements?|criteria|eligibility|checklist|plan|tayyari)\b/);

  if (save && !named.length && ordinal < 0 && !active && !has(/\b(sab|all|first|top|save karo|save kar do|ye|ise|issay|dono|both)\b/) && q !== 'save' && q !== 'bookmark') {
    return result(
      say('Which programme should I save? Give its name or say “save the first one”.', 'Kaun sa programme save karun? Naam batayein ya kahein “pehla save karo”.'),
      found.length ? found : last
    );
  }
  if (save || status || remind) {
    const ids = has(/\b(all|both|dono|sab)\b/) ? valid(named.length ? named : last) : valid([focus]);
    if (!ids.length && !remind) {
      return result(say('Which programme? Give me its name or search for a subject first.', 'Kaun sa programme? Naam ya apna subject batayein.'));
    }
    const actions = [];
    for (const id of ids) {
      if (status) actions.push({ kind: 'status', id, value: phase });
      else if (save && !kept.includes(id)) actions.push({ kind: 'save', id });
    }
    if (remind) {
      const t = when(text);
      actions.push({ kind: 'remind', ...(focus ? { id: focus } : {}), ...(t ? { when: t } : {}) });
    }
    if (!actions.length) return result(say('Already in your saved list.', 'Pehle se mehfooz hai.'), ids, [{ kind: 'saved' }]);
    return result(
      remind
        ? say('Review the local time, then import the calendar file to receive the alert.', 'Maqami waqt check karein aur alert ke liye calendar file import karein.')
        : say('Review the proposed change before confirming.', 'Tasdeeq se pehle tabdeeli dekh lein.'),
      ids,
      actions
    );
  }

  if (ordinal >= 0 || (active && !filter && !named.length) || (!found.length && (dateQuery || openRequest || follow) && !named.length)) {
    found = valid([target]);
  } else if (named.length) {
    found = named;
  }

  if (dateQuery) {
    return result(
      say('I don’t have live deadlines. Check the current intake, closing date and time zone on the official site.', 'Mere paas live deadlines nahi hain. Official website par naya session, aakhri tareekh aur time zone dekhein.'),
      found,
      found.map(open)
    );
  }
  if (!found.length && filter && last.length) {
    return result(
      say('I could not confirm that for these programmes. Try a broader search.', 'In programmes ke liye yeh baat confirm nahi hui. Doosray options dekhein.'),
      [],
      [{ kind: 'match' }]
    );
  }
  if (!found.length) {
    return result(typeof reply === 'string' ? reply : say('Try a different skill or programme.', 'Doosri skill ya programme dekhein.'), [], [{ kind: 'match' }]);
  }

  const first = found[0], p = byId.get(first);
  const info =
    detail(first) +
    ' ' +
    (localScholarship && found.includes('hec-bf')
      ? say('The regional HEC scheme is restricted to Balochistan and former FATA. ', 'HEC ki ilaqai scheme sirf Balochistan aur sabiq FATA ke liye hai. ')
      : '') +
    say('Check current openings and eligibility on the official site.', 'Official website par maujooda openings aur ahliyat check karein.');
  const actions = [open(first)];
  if (!kept.includes(first)) actions.push({ kind: 'save', id: first });
  if (found.length >= 2) actions.push({ kind: 'compare' });
  else actions.push({ kind: 'remind', id: first });
  const todo = follow
    ? [
        say('Check official requirements and dates.', 'Official sharaait aur tareekh dekhein.'),
        p.category === 'internships'
          ? say('Update your CV and choose a work sample.', 'CV update karein aur kaam ki misaal chunein.')
          : say('Prepare only the requested material.', 'Sirf maangi gayi cheezein tayyar karein.'),
        say('Submit through the provider and keep proof.', 'Idaray ke zariye apply kar ke tasdeeq sambhalein.'),
      ]
    : [];
  return result(info, found.slice(0, 3), actions, todo);
}
