// Pip answers from the bundled records only. Never echo a query into UI text.
function askPip(text,ur,programs,profile={}) {
  const tr=(en,roman)=>ur?roman:en;
  const clean=s=>String(s||'').slice(0,600).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const q=clean(text), has=re=>re.test(q);
  const help=tr('Ask me about a skill, study level or programme. Try “Free coding courses” or “Internships in KP”.','Apni skill, taleem ya programme ka naam batayein. Misal ke taur par “Muft coding courses” ya “KP mein internships”.');
  const deadline=has(/\b(deadlines?|closing|date|dates|last day|kab|akhri|aakhri|tareekh|tarikh|open now|still open|abhi khul|expired)\b/);
  const reminder=has(/\b(remind\w*|alerts?|notify|calendar|yaad|ics)\b/);
  const dateText=tr('I don’t have live deadlines. Check the current intake and closing date on the official site.','Mere paas live deadlines nahi hain. Official website par naya session aur aakhri tareekh check karein.');
  const how=tr('Choose “Remind me”, pick a time, then open the downloaded .ics file in your calendar and enable alerts.','“Yaad dilayein” chunein, waqt tay karein, phir .ics file calendar mein khol kar alerts on karein.');
  const apply=has(/\b(apply|application|documents?|register|registration|darkhwast|admission|kaghazat|eligible|eligibility|ahliyat|sharaait|requirements?|qualify)\b/);
  const instructions=tr('Check the official requirements, documents and dates before applying. The provider decides eligibility.','Apply karne se pehle official sharaait, documents aur tareekh dekhein. Ahliyat ka faisla idara karta hai.');
  const named=[
    ['hec-bf',/\b(balochistan|fata)\b/],['erasmus',/\b(erasmus|mundus)\b/],['undp',/\bundp\b/],
    ['sbp-summer',/\b(sbp|state bank)\b/],['hult',/\bhult\b/],['nstc',/\b(nstc|national science talent)\b/],
    ['cs50p',/\b(cs ?50p|harvard python)\b/],['digiskills-3d',/\bdigi ?skills? 3d\b/],
    ['hec-need',/\b(hec|need based)\b/],['turkiye',/\b(turkiye|turkey|turkish|turki)\b/],
    ['kp-internships',/\b(kp internship portal|khyber pakhtunkhwa internships?)\b/],
    ['unicef',/\bunicef\b/],['digiskills',/\bdigi ?skills?\b/],
    ['cs50x',/\b(cs ?50x?|harvard)\b/],['pmnia',/\b(pmnia|national innovation|innovation award|prime minister)\b/],
    ['breakthrough',/\bbreakthrough\b/],
    ['bisp-taleemi',/\b(bisp|benazir|tale+mi|kafa+lat)\b/],['uwc-pakistan',/\buwc\b/],
    ['lums-nop',/\b(lums|nop|national outreach)\b/],['kpef',/\b(kpef|education foundation)\b/],
    ['reach-oxford',/\boxford\b/],['shaukat-khanum',/\b(shaukat khan[au]m|skmch)\b/],
    ['outreachy',/\boutreachy\b/],['wbg-pioneers',/\b(world bank|wbg|pioneers)\b/],
    ['usefp',/\b(usefp|fulbright)\b/],['daad',/\bdaad\b/]
  ].filter(([,re])=>has(re)).map(([id])=>id);
  const categories=[
    ['scholarships',/\b(scholarships?|scholarshipen|scholarshipain|scholorships?|wazifa|wazeefa|wazaif|bursaries)\b/],
    ['internships',/\b(intern\w*|traineeships?)\b/],
    ['courses',/\b(courses?|classes|learn|learning|training|seekh\w*|sekh\w*|sikh\w*|parhna)\b/],
    ['competitions',/\b(competitions?|contests?|challenges?|awards?|muqabl\w*|mukabl\w*|pitch|startup|hackathon)\b/]
  ].filter(([,re])=>has(re)).map(([cat])=>cat);
  const level=has(/\b(matric|school|o levels?|secondary)\b/)?'school':
    has(/\b(fsc|ics|intermediate|inter|college|a levels?|fa)\b/)?'college':
    has(/\b(phd|postgrad\w*|mphil|masters?|ms|msc)\b/)?'postgrad':
    has(/\b(bs|bsc|bscs|bachelors?|undergrad\w*|university)\b/)?'bachelors':'';
  const local=has(/\b(pk|pakistan|pakistani|local|locally|kp|kpk|peshawar|khyber|yahan|qareeb|nearby)\b/);
  const global=has(/\b(global|globally|abroad|international|overseas|worldwide|bahar|baahir|bairun|duniya|foreign)\b/);
  const scope=local===global?'':local?'pk':'global';
  const fees=has(/\b(fees?|tuition|financial|afford\w*|need based|paise|paisay|pese|kharcha|kharchay|madad chahiye)\b/);
  const full=has(/\b(full|fully|100 percent|poori|mukammal)\b/);
  const free=has(/\b(free|muft|mufat|bina fees|without fees)\b/);
  const aid=fees||free||full||has(/\b(aid|fund\w*|paid|stipend|stipends|mahana|salary)\b/);
  const explicit=has(/\b(opportunit\w*|matches|match|recommend\w*|suggest\w*|mauq\w*|mouq\w*|program\w*|options|skills?|profile|everything|all|sab|saari|sari)\b/);
  const vocab=new Set(programs.flatMap(p=>p.tags.split(' ')));
  const tokens=s=>[...new Set(clean(s).split(' ').map(t=>({kpk:'kp',graphic:'graphics',designer:'design',modeling:'modelling',coder:'coding',code:'coding',developer:'software',tech:'technology',maths:'math'})[t]||t).filter(t=>vocab.has(t)&&!['it','matric','international','undergraduate','fees','aid','tuition','masters','phd'].includes(t)))];
  const topic=tokens(q), prior=tokens(profile?.skills);
  const ask=!!(named.length||categories.length||topic.length||level||scope||aid||explicit);
  if(!ask) {
    if(deadline||reminder)return [deadline?dateText:'',reminder?how:''].filter(Boolean).join(' ');
    if(apply)return instructions;
    if(has(/\b(bookmark|save|saved|mehfooz)\b/))return tr('Tap a programme’s bookmark to keep it in Saved on this device.','Programme ka bookmark dabayein. Woh isi device par Mehfooz mein milega.');
    return help;
  }
  const ranked=[];
  for(const p of programs){
    if(named.length){if(!named.includes(p.id))continue;}
    else{
      if(categories.length&&!categories.includes(p.category))continue;
      if(scope&&p.scope!==scope)continue;
      if(level&&!p.levels.includes(level))continue;
      if(aid&&!p.aid&&p.category!=='competitions')continue;
      if(aid&&p.category==='competitions'&&!/funding/.test(p.en))continue;
      if(full&&!/housing|full scholarships/.test(p.en))continue;
    }
    const words=new Set(p.tags.split(' '));
    const hits=topic.filter(x=>words.has(x)).length;
    const skill=prior.filter(x=>words.has(x)).length;
    const score=hits*9+topic.filter(t=>clean(p.name).split(' ').includes(t)).length*5+skill*2+(p.levels.includes(profile?.level)?3:0)+(p.aid&&profile?.support==='help'?2:0)
      +((fees||aid&&!free)&&p.category==='scholarships'?7:0)+(free&&p.category==='courses'?8:0)
      +(has(/\b(stipend|paid|mahana)\b/)&&/stipend/.test(p.en)?9:0);
    ranked.push({p,score,hits});
  }
  const rows=ranked.sort((a,b)=>b.score-a.score);
  if(!rows.length)return tr('I found no close match in this guide. Try a broader location or a different programme type.','Is guide mein qareebi match nahi mila. Jagah ya programme ki qisam badal kar dekhein.');
  const matches=rows.filter(r=>r.hits), pool=matches.length?matches:rows;
  const order=['scholarships','internships','courses','competitions'];
  const perCat=categories.length===1||named.length?4:3;
  const groups=order.map(cat=>({
    cat,
    ids:pool.filter(r=>r.p.category===cat).slice(0,perCat).map(r=>r.p.id)
  })).filter(g=>g.ids.length);
  const first=programs.find(p=>p.id===groups[0].ids[0]), detail=tr(first.en,first.ur);
  const status=tr('Confirm openings and requirements on the official site.','Official website par openings aur sharaait check karein.');
  const uncertain=topic.length&&!matches.length&&!named.length;
  const note=full?tr('Check which expenses are excluded.','Dekhein kaun se kharchay shamil nahi hain.'):
    uncertain?tr('These are broader options. Check the exact subject or location.','Yeh aam options hain. Apna mazmoon ya shehar zaroor check karein.'):apply?instructions:status;
  const catNames={scholarships:'Scholarships',internships:'Internships',courses:'Courses',competitions:tr('Competitions','Muqablay')};
  const summary=groups.length>1
    ?tr('I separated matching options by category: ','Maine matches ko alag alag categories mein taqseem kar diya hai: ')+groups.map(g=>catNames[g.cat]).join(', ')+'. '+note
    :detail+' '+note;
  const answer=deadline||reminder?[deadline?dateText:'',reminder?how:''].filter(Boolean).join(' '):summary;
  return {text:answer,ids:groups.flatMap(g=>g.ids),groups};
}
