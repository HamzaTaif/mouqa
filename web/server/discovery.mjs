// Only fixed public listings are requested. No search terms, user data or submitted URLs
// are forwarded. The presence of a listing never implies an open application window.
const hec = {
  url: 'https://www.hec.gov.pk/Site/Scholarship/default.aspx',
  title: 'HEC scholarships directory',
  marker: /scholarships/i,
  path: /^\/english\/scholarshipsgrants\/[a-z0-9_./%-]+\.aspx$/i,
  label: /need.based|balochistan|fata|undergraduate|reimbursement|indigenous/i,
};
const turkey = {
  '/fulltimeprograms': 'Full-time scholarships',
  '/shorttermprograms': 'Short-term scholarships',
  '/partneredprograms': 'Joint scholarships',
};
const providers = new Map(
  Object.entries({
    outreachy: {
      url: 'https://www.outreachy.org/docs/applicant/',
      title: 'Outreachy applicant guide',
      marker: /outreachy/i,
      path: /^\/apply\/(?:project-selection\/)?$/,
    },
    'wbg-pioneers': {
      url: 'https://www.worldbank.org/ext/en/careers/talent-programs/wbg-pioneers',
      title: 'World Bank Group Pioneers',
      marker: /wbg pioneers/i,
      path: /^\/ext\/en\/careers\/talent-programs\/[a-z0-9-]+\/?$/i,
    },
    'kp-internships': {
      kp: true,
      url: 'https://internships.kp.gov.pk/find-internships',
      title: 'KP Internship Portal',
      marker: /internship/i,
      path: /^\/view-internship\/\d+\/?$/,
    },
    unicef: {
      url: 'https://jobs.unicef.org/en-us/filter/?search-keyword=&work-type=internship',
      title: 'UNICEF internship vacancies',
      marker: /vacancies|unicef|internship/i,
      path: /^\/en-us\/job\/\d+(?:\/[a-z0-9_%-]*)?\/?$/i,
      label: /\binterns?\b|internship|stage\b|pasant[ií]a/i,
    },
    'hec-need': hec,
    'hec-bf': hec,
    turkiye: {
      url: 'https://turkiyeburslari.gov.tr/scholarshipsprograms',
      title: 'Türkiye Scholarships',
      marker: /scholarship programs|türkiye scholarships/i,
      path: /^\/(fulltime|shortterm|partnered)programs\/?$/i,
      names: turkey,
    },
    erasmus: {
      url: 'https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en',
      title: 'Erasmus Mundus catalogue',
      marker: /erasmus mundus/i,
      path: /^\/scholarships\/erasmus-mundus-catalogue_en\/[a-z0-9_%-]+$/i,
    },
    undp: {
      url: 'https://www.undp.org/careers/people-programmes',
      title: 'UNDP People Programmes',
      marker: /people programmes|undp internships/i,
      path: /^\/careers\/undp-graduate-programme\/?$/i,
    },
    'bisp-taleemi': {
      url: 'https://www.bisp.gov.pk/Detail/YzNlY2Q2ZGYtNjIwZS00MjNiLWFhMmEtZGM5NWNkMjZhMjQ3',
      title: 'Benazir Taleemi Wazaif',
      marker: /taleemi waza?if/i,
      path: /^\/Detail\/[a-z0-9_=-]+$/i,
      label: /taleemi|educational stipend|scholarship/i,
    },
    'uwc-pakistan': {
      url: 'https://pk.uwc.org/how-to-apply/',
      title: 'UWC Pakistan applications',
      marker: /uwc pakistan|uwc selection criteria/i,
      path: /^\/(our-schools-colleges|short-courses\/about-short-courses|eligibility-criteria-pakistan|uwc-selection-criteria)\/?$/i,
    },
    'shaukat-khanum': {
      url: 'https://shaukatkhanum.org.pk/join-us/volunteering/',
      title: 'Shaukat Khanum volunteering',
      marker: /volunteering|volunteer and internship|shaukat khanum/i,
      path: /^\/join-us\/(student-ambassador|internship|volunteer)\/?$/i,
    },
    kpef: {
      url: 'https://ef.kp.gov.pk/eligibility-criteria',
      title: 'Khyber Pakhtunkhwa Education Foundation',
      marker: /kpef|khyber pakhtunkhwa education foundation/i,
      path: /^\/(scholarship\/merit_cum_inaffordability|approved-institutes)\/?$/i,
    },
    'lums-nop': {
      url: 'https://nop.lums.edu.pk/how-to-apply-nop',
      title: 'LUMS National Outreach Programme',
      marker: /national outreach program/i,
      path: /^\/(nop-resources|resources|nop-process-pipeline|faqs)\/?$/i,
    },
    'reach-oxford': {
      url: 'https://www.ox.ac.uk/admissions/undergraduate/fees-and-funding/oxford-bursaries-and-scholarships',
      title: 'Oxford undergraduate scholarships',
      marker: /oxford bursaries and scholarships|reach oxford scholarship/i,
      path: /^\/admissions\/undergraduate\/fees-and-funding\/oxford-bursaries-and-scholarships\/[a-z0-9-]+\/?$/i,
      label: /reach oxford|simon and june li|international scholarship/i,
    },
    usefp: {
      url: 'https://www.usefp.org/',
      title: 'USEFP Pakistan',
      marker: /usefp|fulbright/i,
      path: /^\/(?:scholarships|programs)\/[a-z0-9_./-]*$/i,
      label: /fulbright|ugrad|exchange|scholarship|fellowship/i,
    },
    daad: {
      url: 'https://www.daad.de/en/studying-and-researching-in-germany/scholarships-and-funding/',
      title: 'DAAD Scholarships',
      marker: /daad|scholarships/i,
      path: /^\/en\/studying-and-researching-in-germany\/scholarships-and-funding\/[a-z0-9_./-]*$/i,
      label: /scholarship|daad|funding|database/i,
    },
  })
);

const MAX_BYTES = 1024 * 1024;
const TTL = 600000;
const caches = new WeakMap();
const entities = {
  amp: '&',
  nbsp: ' ',
  quot: '"',
  apos: "'",
  ndash: '–',
  mdash: '—',
  rsquo: '’',
  lt: '<',
  gt: '>',
};

function decode(value) {
  return value.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,6});/gi, (original, code) => {
    if (!code.startsWith('#')) return Object.hasOwn(entities, code) ? entities[code] : original;
    const cp = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
  });
}

const pkDay = stamp => Math.floor((stamp + 5 * 3600000) / 86400000);

function kpInfo(name, html, start) {
  const segment = html
    .slice(start, start + 8192)
    .split(/<a\s+[^>]{0,1500}view-internship\//i, 1)[0];
  const text = decode(segment.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ');
  if (/\b(?:archived|closed)\b/i.test(name + ' ' + text)) return { excluded: true, deadline: null };
  const date = /\bapply before\s*:?\s*([a-z]{3,9} \d{1,2},? \d{4}|\d{1,2} [a-z]{3,9},? \d{4}|\d{4}-\d{2}-\d{2})\b/i.exec(
    text
  );
  if (!date) return { excluded: false, deadline: null };
  const parsed = Date.parse(date[1] + ' 00:00:00 GMT');
  const excluded = Number.isFinite(parsed) && Math.floor(parsed / 86400000) < pkDay(Date.now());
  return { excluded, deadline: date[1] };
}

function extract(provider, page) {
  const links = [];
  const origin = new URL(provider.url).origin;
  const html = page.replace(
    /<!--[\s\S]*?-->|<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
    ' '
  );
  if (
    !provider.marker.test(html) ||
    /<title[^>]*>\s*(?:just a moment|access denied|captcha|error\b|404\b)/i.test(html)
  ) {
    return null;
  }
  const anchors = /<a\s+([^<>]{1,1500})>([\s\S]{1,1800}?)<\/a\s*>/gi;
  let remaining = 1600;
  let verifiedDeadline = null;

  for (const anchor of html.matchAll(anchors)) {
    const [, attrs, body] = anchor;
    if (!remaining-- || links.length === 3) break;
    const match = /(?:^|\s)href\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'<>]+))/i.exec(attrs);
    if (!match) continue;
    const href = decode(match[1] || match[2] || match[3]).trim();
    if (!href || href.length > 768 || /[\\\x00-\x1f\x7f]|%(?:2f|5c|2e|25)/i.test(href)) continue;
    let target;
    try {
      target = new URL(href, provider.url);
    } catch {
      continue;
    }
    if (
      target.origin !== origin ||
      target.username ||
      target.password ||
      !provider.path.test(target.pathname)
    ) {
      continue;
    }
    const url = origin + target.pathname;
    if (url === provider.url || links.some(l => l.url === url)) continue;
    const override = provider.names?.[target.pathname.toLowerCase().replace(/\/$/, '')];
    const name = override || decode(body.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (
      name.length < 4 ||
      name.length > 300 ||
      /[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(name) ||
      /^(?:more|read more|view|view details|apply now|apply|click here)$/i.test(name) ||
      (provider.label && !provider.label.test(name))
    ) {
      continue;
    }
    if (provider.kp) {
      const info = kpInfo(name, html, anchor.index + anchor[0].length);
      if (info.excluded) continue;
      if (!verifiedDeadline && info.deadline) verifiedDeadline = info.deadline;
    }
    links.push({ name: name.length > 160 ? name.slice(0, 157) + '…' : name, url });
  }
  return { title: provider.title, links, deadline: verifiedDeadline };
}

async function readPage(provider, fetcher, signal) {
  const res = await fetcher(provider.url, {
    method: 'GET',
    redirect: 'error',
    credentials: 'omit',
    signal,
    headers: { Accept: 'text/html, application/xhtml+xml' },
  });
  if (
    res.status !== 200 ||
    res.redirected ||
    (res.url && res.url !== provider.url) ||
    !/^(?:text\/html|application\/xhtml\+xml)(?:;|$)/i.test(res.headers.get('content-type') || '') ||
    Number(res.headers.get('content-length')) > MAX_BYTES ||
    !res.body
  ) {
    await res.body?.cancel();
    return null;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let page = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      page += decoder.decode(value, { stream: true });
    }
    return extract(provider, page + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

async function check(provider, fetcher, cache) {
  const entry = cache.get(provider.url);
  if (
    entry &&
    (!provider.kp || pkDay(entry.at) === pkDay(Date.now())) &&
    Date.now() - entry.at < (entry.value ? TTL : 30000)
  ) {
    return entry;
  }
  const controller = new AbortController();
  let timer;
  try {
    const value = await Promise.race([
      readPage(provider, fetcher, controller.signal),
      new Promise(resolve => {
        timer = setTimeout(() => {
          controller.abort();
          resolve(null);
        }, 4500);
      }),
    ]).catch(() => null);
    const record = { value, at: Date.now() };
    cache.set(provider.url, record);
    return record;
  } finally {
    clearTimeout(timer);
  }
}

export async function discover(programs, fetcher = fetch) {
  const cache = caches.get(fetcher) || new Map();
  caches.set(fetcher, cache);
  const selected = new Map();
  for (const program of Array.isArray(programs) ? programs : []) {
    const provider = providers.get(program?.id);
    if (provider && !selected.has(provider.url)) {
      selected.set(provider.url, { provider, id: program.id });
    }
    if (selected.size === 5) break;
  }
  const records = await Promise.all(
    Array.from(selected.values(), async ({ provider, id }) => ({
      id,
      ...(await check(provider, fetcher, cache)),
    }))
  );
  const checked = records.filter(record => record.value);
  return {
    checkedAt: new Date(Math.min(Date.now(), ...checked.map(r => r.at))).toISOString(),
    sources: checked.map(({ id, value }) => ({
      id,
      title: value.title,
      deadline: value.deadline || null,
      links: value.links.map(link => ({ ...link })),
    })),
  };
}
