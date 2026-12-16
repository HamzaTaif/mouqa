// Local red-flag screening only. No requests, storage, redirects, or HTML generation.
// Indicators informed by HEC's public scam alert, the FTC's financial aid scam
// guide, UNICEF Careers' fraud warning and UK NCSC guidance on shortened URLs.
function screenScholarship(input, programs, ur = false) {
  const say = (en, roman) => (ur ? roman : en);
  const signals = [], hosts = [], seen = new Set(), providers = new Set();
  const flag = (weight, en, ru, explain, detail) => {
    if (seen.has(en)) return;
    seen.add(en);
    signals.push({ title: say(en, ru), detail: say(explain, detail), weight });
  };
  const check = 'review', high = 'high';
  const raw = String(input ?? '');
  if (raw.length > 24000) {
    flag(
      check,
      'Long message',
      'Lamba paigham',
      'Only the first 24,000 characters were checked.',
      'Sirf pehle 24,000 huroof check kiye gaye hain.'
    );
  }
  const body = raw.slice(0, 24000).normalize('NFKC');
  const cleanHost = url => url.hostname.toLowerCase().replace(/\.$/, '');
  const catalog = new Map(), known = new Map(), ids = new Set();
  function add(host, id) {
    if (!known.has(host)) known.set(host, new Set());
    if (ids.has(id)) known.get(host).add(id);
  }
  for (const p of programs || []) {
    if (!p || p.archived || p.status === 'archived' || p.id === 'sbp-summer') continue;
    try {
      const u = new URL(p.url);
      if (u.protocol !== 'https:' || u.username || u.password || u.port) continue;
      ids.add(p.id);
      catalog.set(p.id, u);
      add(cleanHost(u), p.id);
    } catch {
      /* Exclude incomplete source records. */
    }
  }
  for (const [host, id] of [
    ['hec.gov.pk', 'hec-need'],
    ['eservices.hec.gov.pk', 'hec-need'],
    ['jobs.unicef.org', 'unicef'],
    ['unicef.org', 'unicef'],
    ['undp.org', 'undp'],
    ['www.turkiyeburslari.gov.tr', 'turkiye'],
    ['harvard.edu', 'cs50x'],
    ['www.harvard.edu', 'cs50x'],
    ['usefp.org', 'usefp'],
    ['www.usefp.org', 'usefp'],
    ['daad.de', 'daad'],
    ['www.daad.de', 'daad'],
  ]) {
    add(host, id);
  }
  const addId = id => {
    if (ids.has(id)) providers.add(id);
  };
  const brands = [
    [/\b(hec|higher education commission)\b/, 'hec-need', /^(?:hec|h3c)(?:$|[-.]|gov|scholar|portal|online)/],
    [/\bunicef\b/, 'unicef', /^(?:unicef|un1cef|unlcef)/],
    [/\bundp\b/, 'undp', /^undp/],
    [/\b(erasmus|mundus)\b/, 'erasmus', /^erasmus/],
    [/\b(harvard|cs50[xp]?)\b/, 'cs50x', /^harvard/],
    [/\bturki(?:ye|sh) scholarships?\b/, 'turkiye', /^turkiyeburslari/],
    [/\bdigi ?skills?\b/, 'digiskills', /^digiskills/],
    [/\b(kp|kpk) internships?\b/, 'kp-internships', /^internships\.kp/],
    [/\bhult prize\b/, 'hult', /^hultprize/],
    [/\bbreakthrough junior\b/, 'breakthrough', /^breakthroughjunior/],
    [/\b(usefp|fulbright)\b/, 'usefp', /^usefp/],
    [/\bdaad\b/, 'daad', /^daad/],
    [/\blums\b/, 'lums-nop', /^(?:lums|nop\.lums)/],
  ];
  const shorteners = new Set([
    'bit.ly', 'tinyurl.com', 't.co', 'shorturl.at', 'is.gd', 'cutt.ly', 'rb.gy',
    'rebrand.ly', 'ow.ly', 'buff.ly', 'tiny.cc', 'lnkd.in', 'goo.gl', 'short.io',
    'bitly.com', 'forms.gle', 'wa.me',
  ]);
  const freeMailHosts = new Set([
    'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com', 'aol.com', 'ymail.com', 'proton.me', 'protonmail.com'
  ]);
  const hostsSeen = new Set();
  let external = false;
  let hasFreeWebmail = false;

  const malformed = () =>
    flag(
      check,
      'Unclear address',
      'Ghair wazeh pata',
      'I could not reliably read part of the address. Find the provider independently.',
      'Pata saaf samajh nahi aaya. Idaray ki website khud dhoondein.'
    );
  const userinfo = () =>
    flag(
      high,
      'Hidden destination',
      'Asal pata chhupa hai',
      'An address contains login information before the host. The part after @ determines the destination.',
      'Link mein host se pehle login ki maloomat hai. Asal pata @ ke baad aata hai.'
    );

  function inspect(rawToken) {
    let t = rawToken.replace(/^[([{:]+/, '').replace(/[.,;!?)\]}:]+$/, '');
    if (!t) return false;
    const prefix = /^(?:https?:)?\/\//i.test(t);
    let isEmailToken = false;
    if (!prefix) {
      if (/^(?:www\.[^\s/]+|hec\.gov\.pk|unicef\.org)@/i.test(t)) userinfo();
      if (/^[^/?#:@]+@[^@]*\.[^@]+$/.test(t)) {
        t = t.slice(t.indexOf('@') + 1);
        isEmailToken = true;
      } else if (!/^(?:[\p{L}\p{N}._-]+\.(?:[\p{L}]{2,63}|xn--[a-z0-9-]+)|\d{1,3}(?:\.\d{1,3}){3})(?:[/:?#]|$)/iu.test(t)) {
        return false;
      }
    }
    if (t.length > 4096) {
      malformed();
      return true;
    }
    let u;
    try {
      u = new URL(prefix ? (t.startsWith('//') ? 'https:' + t : t) : 'https://' + t);
    } catch {
      malformed();
      return true;
    }
    if (u.username || u.password) userinfo();
    const host = cleanHost(u);
    if (
      !host ||
      host.length > 253 ||
      !(
        /^\[[a-f0-9:]+\]$/.test(host) ||
        host.split('.').every(p => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(p))
      )
    ) {
      malformed();
      return true;
    }
    if (isEmailToken && freeMailHosts.has(host.replace(/^www\./, ''))) {
      hasFreeWebmail = true;
    }
    const exact = known.has(host);
    if (!hostsSeen.has(host)) {
      if (hosts.length < 16) hosts.push({ host, known: exact });
      else
        flag(
          check,
          'Many addresses',
          'Bohat se patay',
          'Only the first 16 different hosts are displayed.',
          'Sirf pehle 16 mukhtalif hosts dikhaye hain.'
        );
      hostsSeen.add(host);
    }
    if (u.protocol === 'http:' || u.port) {
      flag(
        check,
        'Connection needs review',
        'Connection check karein',
        'This address uses plain HTTP or an unusual port. Do not enter personal information.',
        'Pata HTTP ya alag port use karta hai. Zaati maloomat na dein.'
      );
    }
    if (/(?:https?[:%]|%2f%2f)/i.test(u.search + u.hash)) {
      flag(
        check,
        'Another address in the link',
        'Link mein doosra pata',
        'The link contains another destination. I cannot check redirects.',
        'Is link mein doosra pata bhi hai. Redirect check nahi kiya gaya.'
      );
    }
    if (exact) {
      const candidates = [...known.get(host)];
      const match = candidates.find(id => catalog.get(id).pathname === u.pathname);
      if (match) addId(match);
      else candidates.slice(0, 2).forEach(addId);
      return true;
    }
    external = true;
    if (shorteners.has(host.replace(/^www\./, ''))) {
      flag(
        check,
        'Short or indirect link',
        'Mukhtasar ya doosra link',
        'The final page is unclear. Use the provider’s own website.',
        'Aakhri manzil wazeh nahi. Idaray ki apni website kholein.'
      );
      return true;
    }
    if (/(^|\.)xn--/.test(host)) {
      flag(
        check,
        'Encoded domain',
        'Code mein likha domain',
        'International characters can resemble familiar letters. Compare the exact spelling.',
        'Kuch huroof milte julte lagte hain. Asal spelling milayein.'
      );
    }
    let imitation = false;
    for (const [domain, related] of known) {
      const root = domain.replace(/^www\./, '');
      if (host.includes(root) && !host.endsWith('.' + root) && host !== root) {
        imitation = true;
        related.forEach(addId);
      }
    }
    for (const [, id, looksLike] of brands) {
      const label = host.replace(/^www\./, '');
      if (looksLike.test(label) && ![...known.keys()].some(h => host.endsWith('.' + h.replace(/^www\./, '')))) {
        imitation = true;
        addId(id);
      }
    }
    if (imitation) {
      flag(
        high,
        'Possible lookalike address',
        'Milta julta pata',
        'A provider name appears on a different domain. Verify the offer through the provider directly.',
        'Idaray ka naam doosray domain par hai. Idaray se seedha tasdeeq karein.'
      );
    } else {
      flag(
        check,
        'Unconfirmed host',
        'Host ki tasdeeq baqi hai',
        'This host is outside the local provider list. That alone does not establish fraud.',
        'Yeh host hamari fehrist mein nahi. Sirf is baat se fraud sabit nahi hota.'
      );
    }
    return true;
  }

  const visible = body.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '');
  if (visible !== body || /\b(?:javascript|data|file|ftp):/i.test(visible)) malformed();
  const msg = visible
    .replace(/[’‘]/g, "'")
    .replace(/(\d),(\d)/g, '$1$2')
    .replace(/[^\s<>"“”(),;]+/gu, t => (inspect(t) ? '' : t));
  const prose = msg.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let mentioned = false;
  for (const [re, id] of brands) {
    if (re.test(prose)) {
      addId(id);
      mentioned = true;
    }
  }
  if (mentioned && hasFreeWebmail) {
    flag(
      high,
      'Unofficial sender email',
      'Ghair-sarkari email pata',
      'An official institution is named alongside a free personal email address. Legitimate awards use official domains.',
      'Kisi idaray ke naam ke sath aam free email istimal ho rahi hai. Asli idaray apna official domain istimal karte hain.'
    );
  } else if (mentioned && external && !seen.has('Possible lookalike address')) {
    flag(
      check,
      'Check the sender',
      'Bhejne walay ki tasdeeq karein',
      'A named institution and an outside address appear together. Contact the institution through a separate channel.',
      'Idaray ke naam ke sath doosra pata hai. Idaray se alag zariye se rabta karein.'
    );
  }

  const clauses = prose
    .replace(/\b(?:don t|don’t|dont)\b/g, "don't")
    .replace(/(\d),(\d)/g, '$1$2')
    .split(/[.!?,;\n]|\b(?:but|however|lekin|magar|instead|phir bhi)\b/)
    .map(s => s.replace(/[-_:]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  for (const s of clauses) {
    const noRequest =
      /\b(?:never|do not|don'?t|does not|will not|won't|avoid|must not|should not|not required to)\s+(?:\w+\s+){0,3}(?:pay|send|transfer|ask|request|charge|share|disclose|give|provide|tell|guarantee)\b/.test(
        s
      );
    const noFee =
      /\b(?:no|without|zero|koi nahi)\s+(?:\w+\s+){0,3}(?:fees?|payment|charges?|deposit|costs?)\b|\b(?:fee|payment|deposit|charges?)\s+(?:is |are |ki |deni |lagti |daini )?(?:not required|not charged|waived|nahi|nahin|nhi|nai)\b|\b(?:mat|na|kabhi nahi) (?:bhej\w*|dein|dena|karein|karo|jama)\b/.test(
        s
      );
    const money =
      /\b(jazz ?cash|easy ?paisa|easypaisa|bank transfer|wire transfer|western union|gift cards?|bitcoin|crypto|usdt|personal account|mobile wallet)\b/.test(
        s
      );
    const pay =
      /\b(pay|send|transfer|deposit|wire|submit|bhej\w*|jama|bhar\w*|ada|karwa\w*|do|dein|dena|dijiye|lagay|lagegi)\b/.test(
        s
      );
    const amount =
      /\b(?:pkr|rs|rupees?|rupay|rupaye|paisay|paise|raqam|dollars?|amount|cash|money|payment|fees?|deposit|charges?|\d{3,})\b|\$\d/.test(
        s
      );
    const advance =
      /\b(?:processing|application|registration|redemption|advance|upfront|verification|refundable|booking|release|security|transfer|administrative|admin|activation|handling|confirmation) (?:fees?|costs?|charge[s]?|payment|deposit|amount|money)\b|\b(?:pay|payment) (?:in advance|upfront|first|to (?:claim|release|secure))\b/.test(
        s
      );
    const receiving =
      /\b(?:(?:stipend|scholarship|grant|university|programme|provider) (?:will |can |is )?(?:paid to|covers?|pays?|payout|disburs\w*)|receive\w* (?:the |a |their |your )?(?:stipend|scholarship|grant))\b/.test(
        s
      ) &&
      !advance &&
      !/\b(pay|send|bhej\w*|jama)\b/.test(s);

    if (
      !receiving &&
      !noRequest &&
      !noFee &&
      (advance ||
        (money && (amount || pay)) ||
        (pay && amount && /\b(?:pay|transfer|send|bhej\w*|jama|bhar\w*|ada|pehle|claim|reserve|release)\b/.test(s)))
    ) {
      flag(
        high,
        'Payment request',
        'Raqam ki darkhwast',
        'Verify any advance charge independently. Do not transfer money to claim a scholarship.',
        'Pehle maangi gayi fees ki alag se tasdeeq karein. Scholarship lene ke liye paise na bhejein.'
      );
    }

    const secret =
      /\b(?:otps?|o t p|one time (?:password|code|pin)|verification code|security code|passwords?|passcode|pin|cvv|login details|bank(?:ing)? (?:account|details|information)|card (?:details|number)|credentials|cnic)\b/.test(
        s
      );
    const ask =
      /\b(?:send|give|tell|forward|enter|provide|submit|reply|share|disclose|confirm|need|require\w*|verify|message|whatsapp|text|upload|bhej\w*|batay\w*|batao|bata\s+do|mang\w*|dein|dena|dijiye|do|likh\w*|chahiye)\b/.test(
        s
      );
    const noSecret =
      /\b(?:mat|na|nahi|nahin|nhi|nai) (?:bhej\w*|bat\w*|den\w*|dein|kar\w*|share|maang\w*|mang\w*)\b|\b(?:no|without) (?:otp|password|verification code)\b|\b(?:otp|password) (?:is )?not required\b/.test(
        s
      );
    if (secret && ask && !noRequest && !noSecret) {
      flag(
        high,
        'Private information requested',
        'Khaas maloomat maangi gayi',
        'Never tell another person your password, PIN or one-time code. Verify any request for financial details separately.',
        'Kisi ko password, PIN ya OTP na batayein. Bank ki maloomat ki darkhwast alag se check karein.'
      );
    }

    const claim = /\b(?:scholarship|grant|award|selection|seat|admission|select|wazifa|wazeefa|approval|funding|internship|visa)\b/.test(s);
    if (
      claim &&
      /\b(?:guarantee[d]?|guaranty|pakki|pakka|paki|paka|yaqeeni|confirm hai|100 percent confirmed|sure shot|selected without interview|no interview required)\b/.test(
        s
      ) &&
      !noRequest &&
      !/\b(?:not|no|never|without|nahi|nahin|nhi|nai|cannot|can t|can't|isn t|isn't)\b/.test(s)
    ) {
      flag(
        high,
        'Promised selection',
        'Selection ka wada',
        'A guarantee of winning a scholarship or skipping selection checks is a warning sign. Verify the selection process.',
        'Scholarship pakki hone ya baghair interview selection ka wada khatray ki alamat hai. Tareeqa check karein.'
      );
    }

    if (
      /\b(?:free laptop|lucky draw|congratulations you won|won a scholarship|\$\d{4,}\s*(?:cash|prize)|muft laptop|inaam nikla)\b/.test(
        s
      ) &&
      !noRequest
    ) {
      flag(
        check,
        'Unrealistic promise',
        'Ghair-yaqeeni wada',
        'Unsolicited prizes, free laptops or sudden large payouts often signal a scam. Verify with the official institution.',
        'Muft laptop, lucky draw ya achanak baray inam ka wada aksar fraud hota hai. Idaray se tasdeeq karein.'
      );
    }

    if (
      /\b(?:urgent(?:ly)?|immediately|act now|hurry|last chance|today only|only today|within \d+ (?:minutes?|hours?)|lose your (?:seat|place)|right now|abhi|foran|fauran|jaldi|sirf aaj|aaj hi|warna)\b/.test(
        s
      ) &&
      !/\b(?:not urgent|no rush|no hurry|no pressure|jaldi nahi|abhi nahi)\b/.test(s)
    ) {
      flag(
        check,
        'Pressure to hurry',
        'Jaldi ka dabao',
        'Pause and confirm the deadline with the provider.',
        'Ruk kar aakhri tareekh idaray se check karein.'
      );
    }
  }

  signals.sort((a, b) => Number(b.weight === high) - Number(a.weight === high));
  const level = signals[0]?.weight || 'unknown';
  const advice =
    (level === high
      ? say(
          'Do not send money or personal information. Confirm this offer directly with the official institution. ',
          'Raqam ya zaati maloomat mat bhejein. Is offer ki tasdeeq seedha official idaray se karein. '
        )
      : '') +
    say(
      'This check cannot verify an offer. Find the provider separately and confirm the details there.',
      'Yeh jaanch offer ki tasdeeq nahi karti. Idaray ki website khud dhoond kar tafseel check karein.'
    );
  return { level, signals, hosts, providers: [...providers], advice };
}
