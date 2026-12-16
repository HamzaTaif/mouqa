(() => {
'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const icons={
 shield:'<path d="M12 2 3.8 5v6.2Q4 18 12 22q8-4 8.2-10.8V5z"/><path d="m8.5 11.5 2.5 2.4 4.8-5"/>',
 scope:'<circle cx="10.6" cy="10.6" r="7.6"/><path d="m16 16 5.3 5.3M7.7 10.5h5.8M10.6 7.6v5.8"/>',
 globe:'<circle cx="12" cy="12" r="9.25"/><ellipse cx="12" cy="12" rx="4.2" ry="9.25"/><path d="M3 9h18M3 15h18"/>',
 bookmark:'<path d="M5.5 4.4A1.9 1.9 0 0 1 7.4 2.5h9.2a1.9 1.9 0 0 1 1.9 1.9v17L12 17l-6.5 4.4Z"/>',
 moon:'<path d="M20.8 14.7A9.1 9.1 0 0 1 9.3 3.2a9.2 9.2 0 1 0 11.5 11.5Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
 bell:'<path d="M17.9 10a5.9 5.9 0 1 0-11.8 0c0 4-1.2 6-2.5 7.6h16.8C19.1 16 17.9 14 17.9 10ZM10 20q2 3 4 0M12 2v2"/>',
 move:'<path d="M5.5 6.5c-3 .8-4.4 2.4-4.4 4 0 3.3 4.7 5.2 11.1 5.2 5.7 0 10.5-2 10.5-5.1 0-1.7-1.5-3.1-4.1-4.1M9 12l3.6 3.7L9 19.2"/><circle cx="12" cy="6.5" r="2.3"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',ext:'<path d="m5 19 14-14M6 5h13v13"/>',cal:'<path d="M4 6h16v15H4zM7 3v5M17 3v5M4 11h16"/>'
};
const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';
all('[data-ico]').forEach(e=>e.outerHTML=ico(e.dataset.ico));
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('mauqa-'+k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem('mauqa-'+k,JSON.stringify(v));return true}catch{return false}};
let ur=!!read('ur',false),dark=!!read('white-night',false);
const tr=(a,b)=>ur?b:a;
const dialog=$('dialog'), box=$('#body'), notice=$('#notice');
const programs=window.opportunities, find=id=>programs.find(p=>p.id===id);
const saved=new Set([].concat(read('saved',[])).filter(find));
const category={scholarships:'Scholarships',internships:'Internships',courses:'Courses',competitions:tr('Competitions','Muqablay')};
function labels(){
  setAccountLabel();refreshHome();
  document.documentElement.lang=tr('en','ur-Latn');
  document.documentElement.classList.toggle('night',dark);
  document.title=tr('Mauqa • Student opportunities','Mauqa • Talaba ke liye mauqay');
  $('meta[name=theme-color]').content=dark?'#0c211b':'#ffffff';
  all('[data-t]').forEach(e=>e.textContent=tr(...e.dataset.t.split('|')));
  all('#lang span').forEach((s,i)=>s.classList.toggle('chosen',Number(ur)===i));
  $('#lang').ariaLabel=tr('Roman Urdu mein dekhein','Switch to English');
  $('#saved').ariaLabel=tr('Saved opportunities','Mehfooz mauqay');
  $('#theme').innerHTML=ico(dark?'sun':'moon');
  $('#theme').ariaLabel=dark?tr('Day mode','Din ka rang'):tr('Night mode','Raat ka rang');
  $('[data-do=close]').ariaLabel=tr('Close','Band karein');
  category.competitions=tr('Competitions','Muqablay');
  all('.star').forEach(b=>b.firstElementChild.textContent=category[b.dataset.cat]);
  if(window.MauqaFeed?.isOpen())window.MauqaFeed.render();
}
let seed=12677;
const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
for(let i=0;i<77;i++){
  const p=document.createElement('i'),glint=i%10===0,size=glint?rand()*10+5:rand()*2.6+1;
  if(glint)p.className='glint';
  p.style.cssText='width:'+size+'px;height:'+size+'px;top:'+rand()*100+'%;left:'+rand()*100+'%;--fade:'+(rand()*.43+.21)+';--speed:'+(rand()*3+1.9)+'s;--lag:-'+rand()*4+'s';
  $('#dust').append(p);
}
window.mauqaPoints=[["scholarships", 129, 129, 38, 48], ["internships", 436, 85, 4, 41], ["courses", 510, 313, 58, 42], ["competitions", 207, 395, 30, 39], ["Bellatrix", 91, 293, -35, 14], ["Deneb", 282, 65, -62, 14], ["Vega", 525, 161, -42, 10], ["Caph", 556, 235, -58, 16], ["Altair", 421, 420, -52, 12], ["Maia", 311, 465, -13, 7], ["Rigel", 151, 328, -90, 6], ["Tau", 58, 201, -66, 6], ["Polaris", 214, 105, -2, 5], ["Arcturus", 349, 120, -105, 6], ["Capella", 437, 355, -65, 6], ["Antares", 299, 375, -16, 10], ["Spica", 184, 221, -88, 7], ["Castor", 38, 358, 60, 7], ["Atlas", 487, 440, 15, 6], ["Aries", 380, 48, -3, 5], ["Zeta", 514, 70, -40, 7]];
async function loadModel(name){
  const res=await fetch('../assets/Mauqa-'+name+'.glb');
  if(!res.ok)throw Error('Missing model '+name);
  return new Uint8Array(await res.arrayBuffer());
}
if(!window.__mauqa3dInit){
  window.__mauqa3dInit=true;
  loadModel('Sparrow').then(data=>{
    const sparrow=mountBird($('#guide canvas'),data);
    if(sparrow){
      $('#guide img').hidden=true;$('#guide canvas').hidden=false;
      for(const ev of ['mouseenter','focus','mouseleave','blur'])$('#guide').addEventListener(ev,()=>sparrow.setActive(ev==='focus'||ev==='mouseenter'));
    }
  }).catch(()=>{});
  all('.star').forEach((el,k)=>{
    const [name,x,y]=window.mauqaPoints[k];el.style.left=100*x/620+'%';el.style.top=100*y/540+'%';
  });
  loadModel('Constellation').then(data=>mountSky($('#orbit'),data,all('.star'))).catch(()=>mountSky($('#orbit'),new Uint8Array(),all('.star')));
}
function panel(title,html,isGuide=false){
  box.onclick=null;clearTimeout(notice.timer);dialog.classList.remove('finder');
  $('#title').textContent=title;box.innerHTML=html;
  notice.textContent='';dialog.classList.toggle('guide',isGuide);
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  $('[data-do=close]').focus({preventScroll:true});
}
function prompt(action,title){return '<button class="prompt" data-do="'+action+'">'+title+ico('arrow')+'</button>'}
const para=t=>'<p>'+t+'</p>';
const primary=(action,text)=>'<button class="pill full" data-do="'+action+'">'+text+ico('arrow')+'</button>';

let scout=null;
const finderName=()=>tr('Mauqa Scout · Opportunity Finder','Mauqa Scout · Mauqay dhoondein');
const checkerName=()=>tr('Mauqa Shield · Scholarship Check','Mauqa Shield · Scholarship check karein');
const duoButtons=()=>'<div class="duo-tools"><button class="thin" data-do="finder">'+ico('scope')+tr('Opportunity Finder','Mauqay dhoondein')+'</button><button class="thin" data-do="check">'+ico('shield')+tr('Scholarship Check','Scholarship check')+'</button></div>';

function check(){
 panel(checkerName(),'<p>'+tr('Paste a scholarship link, WhatsApp message, email or offer to check for scam warning signs. Remove personal details first.','Fraud ki nishaniyan dekhne ke liye scholarship ka link, WhatsApp paigham, email ya offer paste karein. Pehle zaati maloomat hata dein.')+'</p>'+
 '<form id="screen-offer" autocomplete="off"><label for="offer">'+tr('Message, email or link','Paigham, email ya link')+'</label><textarea id="offer" rows="5" maxlength="24000" required spellcheck="false" autocorrect="off" placeholder="'+tr('Paste the offer here…','Paigham yahan paste karein…')+'"></textarea>'+
 '<div class="split"><small>'+tr('Checked locally on this device only','Sirf is device par jaanch — link nahi kholta')+'</small><button type="button" id="example" class="link">'+tr('Try Example','Misaal dekhein')+'</button></div>'+
 '<button type="submit" class="pill full">'+ico('shield')+tr('Check for warning signs','Khatre ki nishaniyan dekhein')+'</button></form>'+
 '<p class="summary muted helper">'+tr('Mauqa never opens suspicious links or shares pasted text externally.','Mauqa mashkook links nahi kholta aur aap ka paigham bahar nahi bhejta.')+'</p>');
 const field=$('#offer');
 $('#example').onclick=()=>{
   field.value=tr('HEC scholarship guaranteed! Send a Rs 2,000 processing fee via JazzCash today. Share your OTP at https://hec.gov.pk.awards.example','HEC scholarship pakki hai! Aaj hi JazzCash par 2000 rupay processing fee bhejein. Apna OTP share karein https://hec.gov.pk.awards.example');
   field.focus();
 };
 $('#screen-offer').onsubmit=e=>{
   e.preventDefault();
   if(!field.value.trim()){notice.textContent=tr('Paste a link or message first.','Pehle link ya paigham paste karein.');field.focus();return}
   const result=screenScholarship(field.value,programs,ur);
   field.value='';report(result);
 };
}

function report(r){
 const titles={
  high:tr('High Risk — Strong scam warning signs detected','Ziyada Khatra — Fraud ki mazboot nishaniyan mili hain'),
  review:tr('Needs Verification — Requires independent confirmation','Tasdeeq Zaroori — Alag se confirm karein'),
  unknown:tr('No Obvious Warning Signs — Authenticity unconfirmed','Wazeh Khatra Nahi Mila — Asliyat ki tasdeeq baqi hai')
 };
 const headline=titles[r.level]||titles.unknown;
 const banner='<div class="verdict '+r.level+'" role="status">'+ico('shield')+'<div><h3>'+esc(headline)+'</h3><p>'+esc(r.advice)+'</p></div></div>';
 const reasons=r.signals.length
  ?'<h3>'+tr('Possible warning signs','Mumkina khatray ki nishaniyan')+'</h3>'+r.signals.map(s=>'<div class="reason"><strong>'+esc(s.title)+'</strong><p>'+esc(s.detail)+'</p></div>').join('')
  :'';
 const domains=r.hosts.length?'<h3>'+tr('Web addresses found','Paigham mein web patay')+'</h3>'+r.hosts.map(h=>'<p class="host-line"><bdi>'+esc(h.host)+'</bdi><small>'+(h.known?tr('Verified directory domain','Fehrist mein shamil official domain'):tr('Outside official directory','Official fehrist se bahar'))+'</small></p>').join(''):'';
 const independent=r.providers.map(find).filter(Boolean).slice(0,3);
 const sources=independent.length?'<h3>'+tr('Verify directly with official sources','Official idaray se seedha tasdeeq karein')+'</h3>'+independent.map(p=>'<a class="source-link" target="_blank" rel="noopener noreferrer" href="'+esc(p.url)+'">'+esc(p.name)+'</a>').join(''):'';
 panel(checkerName(),banner+reasons+domains+sources+'<div class="reference"><a class="link" target="_blank" rel="noopener noreferrer" href="https://www.hec.gov.pk/english/HECAnnouncements/Pages/Scam.aspx">'+tr('HEC fraud alert','HEC ki hidayaat')+'</a><a class="link" target="_blank" rel="noopener noreferrer" href="https://consumer.ftc.gov/articles/how-avoid-scholarship-and-financial-aid-scams">'+tr('FTC scholarship guide','FTC ki rehnumai')+'</a></div>'+
  '<button data-do="check" class="pill full">'+tr('Check another offer','Doosra offer check karein')+'</button><button data-do="finder" class="subtle">'+tr('Open Opportunity Finder','Mauqa Scout kholein')+'</button>');
}

function refreshHome(){
 $('#start-label').textContent=profile.level?tr('My Opportunities','Mere Mauqay'):tr('Find My Matches','Mere Matches Dhoondein');
}

function setFinderStage(text,spinning){
 const status=$('#finder-status');
 if(!status)return;
 status.textContent=text;
 status.classList.toggle('searching',!!spinning);
}

function startSearch({includeAll=true}={}){
 const run={items:[],area:'all',kind:'all',funding:'all',pending:true,stage:tr('Reading your study preferences…','Aap ki taleemi pasand parh raha hoon…'),sources:[],checkedAt:null,mode:'directory'};
 scout=run;
 if(window.feedCtx)window.feedCtx.scout=run;
 run.items=profile.level?rankMauqa(programs,profile,{includeAll}):[];
 refreshHome();
 if(!student){
   run.pending=false;
   run.stage=tr('Directory matches ready. Sign in to search official sources live.','Fehrist ke matches tayyar hain. Official websites par live talaash ke liye sign in karein.');
   if(window.MauqaFeed?.isOpen())window.MauqaFeed.render();
   return;
 }
 run.pending=true;
 run.stage=tr('Searching official sources…','Official websites par talaash jaari hai…');
 const identity=student.id;
 (async()=>{
   try{
     if(sending)await sending;
     if(scout!==run||student?.id!==identity||syncIssue)return;
     const found=await api('discover',{accountId:identity});
     if(scout!==run||student?.id!==identity)return;
     run.stage=tr('Checking eligibility and organizing your matches…','Ahliyat check kar ke matches tarteeb de raha hoon…');
     if(Array.isArray(found.sources)){
       const selected=new Set(run.items.map(x=>x.p.id));
       run.sources=found.sources.filter(s=>selected.has(s.id));
       run.checkedAt=found.checkedAt;
       run.mode=found.mode||(run.sources.length?'live_verified':'directory_fallback');
     }
   }catch{
     run.mode='directory_fallback';
   }finally{
     run.pending=false;
     if(scout===run&&dialog.open&&$('#finder-list'))showSources();
     if(scout===run&&window.MauqaFeed?.isOpen())window.MauqaFeed.render();
   }
 })();
}

function showSources(){
 const status=$('#finder-status');
 if(!status||!scout)return;
 const {sources,pending,checkedAt,stage,mode}=scout;
 const date=new Date(checkedAt);
 const time=checkedAt&&Number.isFinite(+date)?' · '+date.toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'';
 const message=pending?stage:
   !student?tr('Directory matches ready. Sign in to search official provider websites.','Fehrist ke matches tayyar hain. Official websites par live talaash ke liye sign in karein.'):
   sources.length?tr('Official sources checked','Official websites check huin')+' · '+sources.length+time:
   mode==='offline_directory'?tr('Offline mode: showing curated directory matches.','Offline mode: mehfooz directory matches dikhaye hain.'):
   tr('Directory-based matches shown (official providers could not be reached).','Directory ke matches dikhaye hain (official sites se rabta nahi ho saka).');
 setFinderStage(message,pending);
 const retry=$('#retry-scout');
 if(retry)retry.disabled=pending;
 for(const source of sources){
   const p=find(source.id), area=$('#source-'+source.id);
   if(!p||!area)continue;
   const allowed=[new URL(p.url).origin];
   if(p.id==='unicef')allowed.push('https://jobs.unicef.org');
   if(p.id==='erasmus')allowed.push('https://www.eacea.ec.europa.eu');
   const links=(Array.isArray(source.links)?source.links:[]).slice(0,3).map(l=>{
     try{
       const u=new URL(l.url);
       if(u.protocol!=='https:'||!allowed.includes(u.origin)||u.username||u.password||!l.name)return '';
       return '<a class="source-link" href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">'+esc(l.name)+'</a>';
     }catch{return ''}
   }).join('');
   const dl=source.deadline?'<small class="checked">'+tr('Verified deadline: ','Tasdeeq shuda tareekh: ')+esc(source.deadline)+'</small>':'';
   area.innerHTML=dl+(links?'<details class="helper provider-links"><summary>'+tr('Related links on official site','Official website ke mazeed links')+'</summary>'+links+'</details>':
   '<small class="checked">'+tr('Source reached','Website mili')+' · '+esc(source.title)+'</small>');
 }
}

const levelLabel=lvl=>({
  school:'Matric',
  college:'Intermediate / FSc / ICS',
  bachelors:tr('Bachelor’s','Bachelors'),
  masters:tr('Master’s','Masters'),
  phd:'MPhil / PhD',
  postgrad:'Masters / MPhil / PhD'
})[lvl]||'';

const supportLabel=sup=>({
  full:tr('Full financial support','Poori maali madad'),
  partial:tr('Partial fee support','Adhi fees mein madad'),
  self:tr('Self-funded','Khud fees ada kar sakte hain'),
  help:tr('Financial support','Fees mein madad'),
  either:tr('Self-funded','Khud fees ada kar sakte hain')
})[sup]||'';

function finder(){
 if(!profile.level)return match(false);
 if(dialog.open)dialog.close();
 if(!scout)startSearch({includeAll:true});
 if(window.MauqaFeed){window.MauqaFeed.open('feed');return;}
 const {items,area,kind,funding}=scout;
 listType='finder';
 const level=levelLabel(profile.level);
 const details=[level,profile.field,profile.skills,supportLabel(profile.support)].filter(Boolean).map(esc).join(' · ');
 const within=items.filter(({p})=>area==='all'||p.scope===area);
 const byKind=within.filter(({p})=>kind==='all'||p.category===kind);
 const display=byKind.filter(({p})=>{
   if(funding==='all')return true;
   if(funding==='full')return p.fundingType==='full';
   if(funding==='partial')return p.fundingType==='partial';
   if(funding==='paid')return p.category==='internships'&&p.fundingType==='paid';
   return true;
 });
 const byType=[['all',tr('All','Sab')],['scholarships','Scholarships'],['internships','Internships']];
 const regions=[['all',tr('Everywhere','Har jagah')],['pk','Pakistan'],['global',tr('Global','Duniya bhar')]];
 const fundings=[
   ['all',tr('All funding','Har tarah ki funding')],
   ['full',tr('Fully Funded','Fully Funded')],
   ['partial',tr('Partially Funded','Partially Funded')],
   ['paid',tr('Paid Internships','Paid Internships')]
 ];
 const filters='<div class="finder-controls"><div class="filters">'+byType.map(([k,label])=>'<button class="thin '+(kind===k?'sel':'')+'" aria-pressed="'+(kind===k)+'" data-kind="'+k+'">'+label+' '+(k==='all'?within.length:within.filter(x=>x.p.category===k).length)+'</button>').join('')+'</div>'+
 '<div class="finder-selects"><select id="finder-area" aria-label="'+tr('Location','Jagah')+'">'+regions.map(([k,n])=>'<option value="'+k+'" '+(k===area?'selected':'')+'>'+n+'</option>').join('')+'</select>'+
 '<select id="finder-funding" aria-label="'+tr('Funding','Funding')+'">'+fundings.map(([k,n])=>'<option value="'+k+'" '+(k===funding?'selected':'')+'>'+n+'</option>').join('')+'</select></div></div>';

 const cards=display.map(({p,topics,aid})=>{
   const matched=[level,...topics,aid?tr('Matches your fee preference','Aap ki fees ki zaroorat ke mutabiq'):''].filter(Boolean).map(esc).join(' · ');
   const src=scout.sources.find(s=>s.id===p.id);
   const checkedDate=scout.checkedAt?new Date(scout.checkedAt).toLocaleDateString('en-GB',{dateStyle:'medium'}):(p.checkedBaseline||'2026-12-16');
   const deadlineText=src?.deadline?esc(src.deadline):tr('Check official site','Official website par dekhein');
   return '<article><div class="split"><div><span class="cap">'+(p.category==='scholarships'?'Scholarship':'Internship')+' · '+esc(p.country||(p.scope==='pk'?'Pakistan':tr('Global','Duniya bhar')))+'</span><h3>'+esc(p.name)+'</h3><small>'+esc(p.org)+'</small></div><button class="iconbtn keep" data-keep="'+p.id+'" aria-pressed="'+saved.has(p.id)+'" aria-label="'+tr('Save ','Mehfooz karein ')+esc(p.name)+'">'+ico('bookmark')+'</button></div>'+
    para(esc(tr(p.en,p.ur)))+
    '<div class="meta-grid"><div><b>'+tr('Financial support:','Maali madad:')+'</b> '+esc(tr(p.fundingEn||'',p.fundingUr||''))+'</div>'+
    '<div><b>'+tr('Eligibility:','Ahliyat:')+'</b> '+esc(tr(p.eligEn||'',p.eligUr||''))+'</div>'+
    '<div><b>'+tr('Deadline:','Aakhri tareekh:')+'</b> '+deadlineText+' · <b>'+tr('Checked:','Jaanch:')+'</b> '+esc(checkedDate)+'</div></div>'+
    '<p class="muted summary">'+tr('Why it matches: ','Match ki wajah: ')+matched+'</p>'+
    '<div class="split"><a class="link" target="_blank" rel="noopener noreferrer" href="'+esc(p.url)+'">'+tr('Official application URL','Official website')+ico('ext')+'</a><button class="thin" data-remind="'+p.id+'">'+ico('cal')+tr('Remind me','Yaad dilayein')+'</button></div>'+
    '<div id="source-'+p.id+'"></div></article>';
 }).join('');

 const firstName=student?.name?.trim().split(/\s+/)[0]||profile.first?.trim().split(/\s+/)[0]||'';
 const greet=firstName
  ?'<div class="greet-banner"><strong>'+tr('Welcome back, ','Khush aamdeed, ')+esc(firstName)+'.</strong><span>'+tr('Here are opportunities matching your profile.','Yahan aap ki profile ke mutabiq mauqay hain.')+'</span></div>'
  :'<div class="greet-banner"><strong>'+tr('Personalized matches','Aap ke liye matches')+'</strong><span>'+tr('Here are opportunities matching your profile.','Yahan aap ki profile ke mutabiq mauqay hain.')+'</span></div>';

 const none=para(tr('No matching programmes for these filters. Try adjusting location or funding filters, or explore all programmes.','In filters mein koi match nahi mila. Jagah ya funding filter badlein ya sab programmes dekhein.'))+prompt('explore',tr('Explore all','Sab dekhein'));

 panel(finderName(),greet+'<div class="profile-line"><p>'+details+'</p><button class="link" data-do="match">'+tr('Edit profile','Profile badlein')+'</button></div>'+
  '<div class="finder-state"><span role="status" id="finder-status"></span><button id="retry-scout" class="link" data-do="'+(student?'rescan':'login')+'">'+(student?tr('Refresh','Dobara dekhein'):tr('Sign in','Sign in'))+'</button></div>'+
  filters+'<p class="muted summary">'+tr('Results are ranked transparently from your saved profile. Confirm live dates and eligibility with the provider.','Results aap ki profile ki bunyaad par tarteeb diye gaye hain. Tareekh aur ahliyat official site par zaroor check karein.')+'</p>'+
  '<div id="finder-list">'+(cards||none)+'</div><div class="options finder-foot">'+prompt('check',tr('Check a suspicious scholarship','Mashkook scholarship check karein'))+prompt('allmatches',tr('Include courses and competitions','Courses aur muqablay bhi dekhein'))+'</div>');
 dialog.classList.add('finder');
 $('#finder-area').onchange=e=>{scout.area=e.target.value;finder();$('#finder-area').focus({preventScroll:true})};
 $('#finder-funding').onchange=e=>{scout.funding=e.target.value;finder();$('#finder-funding').focus({preventScroll:true})};
 showSources();
}

const pipIntro=()=>tr('Hey! I’m Pip. How can I help you today?','Salam! Main Pip hoon. Aaj main aap ki kya madad kar sakta hoon?');
function guide(){
 const intro='<div class="lead"><img src="../assets/Pip.png" alt=""><p>'+pipIntro()+'</p></div>';
 const quick='<div class="options pip-quick">'+
   prompt('finder',tr('Find opportunities for me','Mere liye mauqay dhoondo'))+
   prompt('check',tr('Check a suspicious scholarship','Mashkook scholarship check karo'))+
   prompt('saved',tr('Show my saved opportunities','Mere mehfooz mauqay dikhao'))+
   '<button class="prompt" data-query="'+esc(tr('Check upcoming deadlines','Aane wali deadlines dekho'))+'">'+tr('Check upcoming deadlines','Aane wali deadlines dekho')+ico('arrow')+'</button></div>';
 const ask='<form id="ask" class="ask"><input name="q" required maxlength="450" aria-label="Ask Pip" placeholder="'+tr('Ask Pip anything about scholarships, internships or scams…','Pip se scholarships, internships ya fraud ke baare mein poochein…')+'" autocomplete="off"><button class="thin">'+tr('Send','Bhejein')+'</button></form>';
 const ai=aiAvailable&&student?'<label class="consent ai-option"><input id="ai-on" type="checkbox" '+(aiAllowed?'checked':'')+'>'+tr('Use OpenAI for planning. Share questions, recent context, saved choices and study preferences.','OpenAI ke liye sawal, pichli guftagu, mehfooz mauqay aur taleemi pasand share karein.')+'</label>':'';
 panel(tr('Ask Pip','Pip se poochein'),'<div id="chatlog" role="log" aria-live="polite"></div><div id="intro">'+intro+quick+'<div class="starters">'+[
   tr('Find fully funded scholarships for computer science students','Computer science ke liye fully funded scholarships'),
   tr('Show internships in Peshawar','Peshawar mein internships dikhao'),
   tr('Compare UNICEF and UNDP','UNICEF aur UNDP ka farq'),
   tr('Remind me tomorrow','Mujhe kal yaad dilana')
 ].map(q=>'<button class="thin" data-query="'+esc(q)+'">'+q+'</button>').join('')+'</div></div>'+ask+ai+'<div class="chat-foot"><button data-do="career">'+tr('Career paths','Career ke rastay')+'</button><button data-do="match">'+tr('Study profile','Taleemi profile')+'</button><button id="new-chat">'+tr('New chat','Nayi chat')+'</button></div>',true);

 const f=$('#ask'), log=$('#chatlog');
 function update(){
   if(!log.isConnected)return;
   $('#intro').hidden=conversation.length>0;
   log.innerHTML=conversation.map((t,i)=>{
     const cards=t.ids.map(id=>find(id)).filter(Boolean).map((p,idx)=>'<button class="pip-result" data-show="'+p.id+'"><span>'+String(idx+1).padStart(2,'0')+'</span><strong>'+esc(p.name)+'</strong>'+ico('arrow')+'</button>').join('');
     const todo=t.steps?.length?'<ol>'+t.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'';
     const buttons=t.actions.map((a,j)=>{
       const record=find(a.id);
       const label=({save:tr('Save','Save'),remind:tr('Review reminder','Reminder dekhein'),status:tr('Mark as ','Status ')+phases()[a.value],career:tr('Career paths','Career ke rastay'),compare:tr('Compare top two','Pehle do ka muqabla'),saved:tr('See saved','Mehfooz dekhein'),match:tr('Edit profile','Profile badlein')})[a.kind];
       if(!label||(a.kind==='compare'&&t.ids.length<2))return '';
       const txt=label+(record?' · '+record.name:'');
       const done=a.done||(a.kind==='save'&&saved.has(a.id));
       return '<button class="thin" data-run="'+i+'-'+j+'" '+(done?'disabled':'')+'>'+esc(done?tr('Done','Ho gaya')+' · '+(record?.name||''):txt)+'</button>';
     }).join('');
     return '<div class="exchange"><p class="my-message">'+esc(t.question)+'</p><div class="agent-message"><small>Pip · '+esc(t.mode)+'</small><p>'+esc(t.answer)+'</p>'+todo+cards+'<div class="pip-tools">'+buttons+'</div></div></div>';
   }).join('');
   f.querySelector('button').disabled=busyPip;
   log.scrollTop=log.scrollHeight;
 }
 update();
 $('#new-chat').onclick=()=>{conversation=[];busyPip=false;update();f.elements.q.focus()};
 if($('#ai-on'))$('#ai-on').onchange=e=>{aiAllowed=e.target.checked};
 async function run(question){
  if(!question||busyPip)return;
  const screening=screenScholarship(question,programs,ur);
  if(screening.hosts.length||screening.level==='high'||/\b(?:otp|password|cnic|cvv|jazzcash|easypaisa|https?)\b/i.test(question)){
    f.elements.q.value='';return report(screening);
  }
  if(/\b(?:scam|fraud|fake|legit|asli|naqli|jaali|jali)\b/i.test(question))return check();
  if(/\b(?:my matches|my opportunities|mere mauqay|mere matches|opportunity finder|find opportunities for me)\b/i.test(question))return finder();
  const context=conversation.slice(-5).map(({question,answer,ids})=>({question,answer,ids}));
  const options={text:question,ur,profile:{level:profile.level,field:profile.field,skills:profile.skills,support:profile.support},saved:[...saved],history:context};
  let local=planPip({...options,programs,steps:progress,alerts,now:new Date()});
  const pending={question,answer:tr('Checking programmes…','Programmes dekh raha hoon…'),ids:[],actions:[],mode:tr('Working','Kaam jaari hai')};
  conversation.push(pending);if(conversation.length>16)conversation.shift();
  f.elements.q.value='';busyPip=true;update();
  let mode=tr('Programme guide','Rehnumai');
  try{
   if(aiAllowed&&aiAvailable&&student){
     const response=await api('plan',{...options,accountId:student.id});
     if(response.plan){
       const result=response.plan, p=find(result.ids[0]);
       const actions=result.actions.map(a=>a.kind==='remind'?{...a,when:local.actions?.find(v=>v.kind==='remind'&&v.id===a.id)?.when}:a);
       const copy=p?tr(p.en,p.ur)+' '+tr('Confirm dates and requirements on the official site.','Official website par tareekh aur sharaait dekhein.'):local.text;
       local={...result,text:copy,actions};mode=tr('AI planner','AI rehnuma');
     }else mode=tr('Local guide','Maqami rehnuma');
   }
  }catch{mode=tr('Local guide','Maqami rehnuma')}
  if(!conversation.includes(pending))return;
  Object.assign(pending,{answer:local.text,mode,ids:local.ids||[],actions:local.actions||[],steps:local.steps||[]});
  busyPip=false;update();
 }
 f.onsubmit=e=>{e.preventDefault();run(f.elements.q.value.trim())};
 box.onclick=e=>{
   if(!log.isConnected)return;
   const b=e.target.closest('button');
   if(!b)return;
   if(b.dataset.query)return run(b.dataset.query);
   if(!b.dataset.run)return;
   const [i,j]=b.dataset.run.split('-').map(Number),row=conversation[i],a=row.actions[j],p=find(a.id);
   if(a.kind==='remind'){reminder(p?.id);if(a.when){$('#remind-mode').value='custom';$('#remind-mode').dispatchEvent(new Event('change'));$('#reminder').elements.when.value=a.when;}return}
   if(a.kind==='career')return career();
   if(a.kind==='match')return match(false);
   if(a.kind==='saved')return results('saved');
   if(a.kind==='compare'){
     const pair=row.ids.slice(0,2).map(find).filter(Boolean);
     panel(tr('Compare programmes','Programmes ka muqabla'),'<button class="link helper" data-do="guide">'+tr('Back to Pip','Pip par wapas')+'</button>'+pair.map(p=>'<article><div class="cap">'+esc(p.org)+' · '+esc(p.country||(p.scope==='pk'?'Pakistan':tr('Global','Duniya bhar')))+'</div><h3>'+esc(p.name)+'</h3><p>'+esc(tr(p.en,p.ur))+'</p><div class="meta-grid"><div><b>'+tr('Financial support:','Maali madad:')+'</b> '+esc(tr(p.fundingEn||'',p.fundingUr||''))+'</div><div><b>'+tr('Eligibility:','Ahliyat:')+'</b> '+esc(tr(p.eligEn||'',p.eligUr||''))+'</div></div><div class="split"><a target="_blank" rel="noopener noreferrer" href="'+esc(p.url)+'" class="link">'+tr('Official site','Official website')+ico('ext')+'</a><button class="thin" data-show="'+p.id+'">'+tr('View details','Tafseel')+'</button></div></article>').join(''));return;
   }
   if(!p||!['save','status'].includes(a.kind))return;
   saved.add(p.id);if(a.kind==='status')progress[p.id]=a.value;
   const ok=storeStudent('saved',[...saved]);if(a.kind==='status')storeStudent('steps',progress);
   a.done=true;update();
   notice.textContent=!ok?tr('Updated for this visit.','Is martaba ke liye save hua.'):tr('Updated. See Saved for your checklist.','Mehfooz mein checklist dekhein.');
   if(sending)sending.then(()=>{if(syncIssue)notice.textContent=screenError(syncIssue)});
 };
}

function about(){
  panel(tr('How Mauqa works','Mauqa kaise kaam karta hai'),para(tr('Two dedicated agents help you choose. Mauqa Scout discovers scholarships and internships from your saved profile and official sources. Mauqa Shield screens pasted offers for scam signals.','Do agents aap ki madad karte hain. Mauqa Scout aap ki profile aur official websites se mauqay talaash karta hai. Mauqa Shield mashkook offers mein fraud ki nishaniyan dekhta hai.'))+duoButtons()+para(tr('Select a star on the constellation to explore Scholarships, Internships, Courses or Competitions. Drag to rotate the 3D sky.','Scholarships, Internships, Courses ya Competitions dekhne ke liye sitara chunein. 3D aasman ghumane ke liye drag karein.'))+para(tr('Sign in to sync your saved programmes, progress and reminders across devices, or ask Pip for conversational help in English and Roman Urdu.','Apne programmes aur reminders sync karne ke liye sign in karein, ya English aur Roman Urdu mein Pip se madad lein.'))+primary('explore',tr('Explore all','Sab dekhein')));
}

const progress=read('steps',{})||{}, alerts=read('alerts',{})||{};
const phases=()=>[tr('Saved','Mehfooz'),tr('Preparing','Tayyari'),tr('Applied','Apply kar diya'),tr('Selected','Select ho gaya'),tr('Closed','Band')];
let profile={level:'',field:'',skills:'',support:'full',first:'',email:'',reminderPrefs:{emailOptIn:false,defaultOffset:3}},scope='all',catScope='all',listType='explore';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');

function match(onboarding=false){
 const choices=[
   ['',tr('Choose a qualification','Taleem chunein')],
   ['school','Matric'],
   ['college','Intermediate / FSc / ICS'],
   ['bachelors',tr('Bachelor’s','Bachelors')],
   ['masters',tr('Master’s','Masters')],
   ['phd','MPhil / PhD']
 ];
 const supports=[
   ['full',tr('I need full financial support','Mujhe poori maali madad chahiye')],
   ['partial',tr('I can afford partial fees','Main adhi fees de sakta hoon')],
   ['self',tr('I can afford education fees','Main fees ada kar sakta hoon')]
 ];
 const heading=onboarding?tr('Complete your student profile','Apni taleemi profile mukammal karein'):tr('Student profile','Taleemi profile');
 const intro=onboarding
  ?tr('Tell us your study background once. Mauqa Scout will match scholarships and internships automatically.','Apni taleem ek baar batayein. Mauqa Scout khud aap ke liye scholarships aur internships dhoond lega.')
  :tr('No account needed to browse. Your optional email is used only in exported calendar files or email reminders you opt into.','Account ke baghair bhi dekh sakte hain. Email sirf calendar files ya opt-in reminders mein istimal hota hai.');
 panel(heading,
 '<p class="muted">'+intro+'</p><form id="profile"><div class="contact"><label>'+tr('Full name','Poora naam')+'<input name="first" autocomplete="name" maxlength="80" '+(onboarding?'required':'')+'></label><label>'+tr('Email','Email')+'<input name="email" autocomplete="email" type="email" '+(student?'readonly':'')+'></label></div><label>'+tr('Current qualification','Mojooda taleem')+
 '<select name="level" required>'+choices.map(([id,n])=>'<option value="'+id+'">'+n+'</option>').join('')+'</select></label><label>'+tr('Field of study','Shoba / Field of study')+
 '<input autocomplete="off" name="field" maxlength="80" pattern="[^&lt;&gt;]*" placeholder="'+tr('e.g. Computer Science, Pre-Medical, Commerce','Misal: Computer Science, Pre-Medical, Commerce')+'"></label><label>'+tr('Skills and interests','Skills aur dilchaspi')+
 '<input autocomplete="off" name="skills" maxlength="120" pattern="[^&lt;&gt;]*" placeholder="'+tr('e.g. Python, AI, 3D design, research','Misal: Python, AI, 3D design, research')+'"></label><label>'+tr('Financial affordability','Maali surat-e-haal')+
 '<select name="support">'+supports.map(([id,n])=>'<option value="'+id+'">'+n+'</option>').join('')+'</select></label><button class="pill full">'+tr('Save & Find My Matches','Save karein aur Matches dikhaein')+ico('arrow')+'</button></form>');
 const form=$('#profile');
 const mappedLevel=profile.level==='postgrad'?'masters':profile.level;
 const mappedSupport=profile.support==='help'?'full':profile.support==='either'?'self':profile.support;
 if(form.elements.first)form.elements.first.value=student?.name||profile.first||'';
 if(form.elements.email)form.elements.email.value=student?.email||profile.email||'';
 if(form.elements.level)form.elements.level.value=mappedLevel||'';
 if(form.elements.field)form.elements.field.value=profile.field||'';
 if(form.elements.skills)form.elements.skills.value=profile.skills||'';
 if(form.elements.support)form.elements.support.value=mappedSupport||'full';

 form.onsubmit=e=>{
   e.preventDefault();
   const vals=Object.fromEntries(new FormData(form));
   saveProfileValues(vals);
   if(dialog.open)dialog.close();
   if(window.MauqaFeed)window.MauqaFeed.open('feed');
   else finder();
 };
}
function saveProfileValues(vals){
  profile={...profile,level:vals.level,field:vals.field||'',skills:vals.skills||'',support:vals.support,first:vals.first||profile.first,email:student?.email||vals.email||''};
  if(student){
    const newName=vals.first?.trim()||student.name;
    persist(newName);
  }
  startSearch({includeAll:true});
}

function relevant(p){
 const combined=[profile.field,profile.skills].filter(Boolean).join(' ');
 const tokens=combined.toLowerCase().replace(/\b(bscs|computer science|comp sci)\b/g,'computer science cs').replace(/\b(programmer|coder|developer)\b/g,'programming coding').split(/[^a-z0-9]+/).filter(t=>t.length>1&&!['to','and','of','in','i','am','bs','ke','ka','ki','aur','mein','se'].includes(t));
 const topics=[...new Set(tokens.filter(t=>p.tags.split(' ').includes(t)))];
 const aid=['full','partial','help'].includes(profile.support)&&p.aid;
 return {p,topics,aid,score:(aid?3:0)+(topics.length?3+weighted(topics):0)+(p.category==='scholarships'&&aid?2:0)};
}

const checkState=read('checklist',{})||{};
function checklist(p){
 const actions=[
  tr('Check the official requirements and date','Official sharaait aur tareekh check karein'),
  ({
    scholarships:tr('Gather the requested academic and financial records','Mange gaye taleemi aur mali documents jama karein'),
    internships:tr('Tailor your CV and pick a work sample','CV update karein aur apne kaam ki misaal chunein'),
    competitions:tr('Read the judging criteria and prepare your entry','Judging ke usool parhein aur apni entry tayyar karein'),
    courses:tr('Check prerequisites and set aside study time','Zaroori skills dekhein aur parhai ka waqt tay karein')
  })[p.category],
  tr('Complete the official form and save confirmation','Official form jama karein aur tasdeeq save karein')
 ];
 return '<details class="helper"><summary>'+tr('My checklist','Meri checklist')+'</summary>'+actions.map((text,i)=>{
 const k=p.id+'-'+i;
 return '<label><input type="checkbox" data-check="'+k+'" '+(checkState[k]?'checked':'')+'><span>'+text+'</span></label>'
 }).join('')+'</details>'
}
const paths=[
 ['software','Software development','Software development','cs50x','cs50p','Learn programming basics, then build a study planner that saves tasks locally.','Programming ki bunyaad seekhein, phir aisa study planner banayein jo tasks save kare.'],
 ['design','3D design','3D design','digiskills-3d','digiskills','Learn basic shapes and lighting. Model a campus landmark and show three angles in your portfolio.','Shapes aur lighting seekhein. College ki kisi imarat ka model bana kar portfolio mein teen angles dikhayein.'],
 ['research','Research and public service','Research aur khidmat','kp-internships','unicef','Choose a campus problem. Summarise public data in a chart and write a one-page recommendation for a student society.','Campus ka masla chunein. Public data ka chart banayein aur student society ke liye ek safhay ki tajweez likhein.'],
 ['business','Entrepreneurship','Apna karobar','pmnia','hult','Interview three students about one recurring problem. Build a small prototype, test it, then prepare a two-minute pitch.','Teen students se ek maslay par baat karein. Chhota sa prototype bana kar test karein aur do minute ki pitch tayyar karein.']
];
function career(){
 const skillText=[profile.field,profile.skills].filter(Boolean).join(' ');
 const rank=/3d|design|art|graphics|model/i.test(skillText)?1:/research|social|science policy|economics|public/i.test(skillText)?2:/commerce|business|startup|finance/i.test(skillText)?3:0;
 const ordered=[paths[rank],...paths.filter((_,i)=>i!==rank)];
 panel(tr('Try a career path','Career ka rasta chunein'),para(tr('Choose a field to see a starter project and two useful programmes.','Field chunein aur ek chhota project aur do programmes dekhein.'))+ordered.map(p=>'<article><h3>'+tr(p[1],p[2])+'</h3>'+para(tr(p[5],p[6]))+'<div class="options">'+[p[3],p[4]].map(id=>'<button class="prompt" data-show="'+id+'">'+esc(find(id).name)+ico('arrow')+'</button>').join('')+'</div></article>').join(''));
}

const vocab=p=>new Set(p.tags.split(' '));
const weights=new Map();
for(const p of programs)for(const word of vocab(p))weights.set(word,(weights.get(word)||0)+1);
function weighted(topics){return topics.reduce((a,t)=>a+1+Math.log((programs.length+1)/((weights.get(t)||0)+1)),0)}

function tracker(p){
 const at=alerts[p.id]?new Date(alerts[p.id]):null;
 return '<div class="track"><select data-status="'+p.id+'" aria-label="'+tr('Application status','Darkhwast ki halat')+'">'+phases().map((v,i)=>'<option value="'+i+'" '+(Number(progress[p.id]||0)===i?'selected':'')+'>'+v+'</option>').join('')+'</select>'+(at?'<small>'+tr('Reminder','Reminder')+' · '+esc(at.toLocaleString([],{dateStyle:'medium', timeStyle:'short'}))+'</small>':'')+'</div>'
}
document.addEventListener('change',e=>{
 const k=e.target.dataset.check;if(k){checkState[k]=e.target.checked;storeStudent('checklist',checkState);return}
 const id=e.target.dataset.status;
 if(id&&find(id)){progress[id]=Number(e.target.value);storeStudent('steps',progress);if(window.MauqaFeed?.isOpen())window.MauqaFeed.render()}
});

const levelMatches=(p,lvl)=>p.levels.includes(lvl)||((lvl==='masters'||lvl==='phd')&&p.levels.includes('postgrad'));

function results(type,filter='all',preserve=false,catFilter='all'){
 const prior=dialog.scrollTop;
 listType=type;scope=filter;catScope=catFilter;
 const isSaved=type==='saved',isMatch=type==='matches',multiCat=isSaved||isMatch||type==='explore';
 const order=['scholarships','internships','courses','competitions'];
 let baseItems=programs.filter(p=>(!isMatch||p.id!=='sbp-summer')&&(!type.startsWith('one-')||type==='one-'+p.id)&&(!isSaved||saved.has(p.id))&&(!category[type]||p.category===type)&&(!isMatch||levelMatches(p,profile.level))&&(scope==='all'||scope===p.scope)).map(relevant);
 if(isMatch)baseItems.sort((a,b)=>b.score-a.score);
 const counts=Object.fromEntries(order.map(c=>[c,baseItems.filter(x=>x.p.category===c).length]));
 let items=multiCat&&catScope!=='all'?baseItems.filter(x=>x.p.category===catScope):baseItems;
 const title=type.startsWith('one-')?tr('Programme details','Programme ki tafseel'):category[type]||(isSaved?tr('Saved','Mehfooz mauqay'):isMatch?tr('Your matches','Aap ke matches'):tr('Explore programmes','Programmes dekhein'));
 const catFilters=multiCat?'<div class="filters cat-filters" role="group" aria-label="'+tr('Category filter','Category chunein')+'">'+[['all',tr('All','Sab'),baseItems.length],...order.map(c=>[c,category[c],counts[c]])].map(([id,text,n])=>'<button class="thin '+(id===catScope?'sel':'')+'" data-cat-filter="'+id+'" aria-pressed="'+(catScope===id)+'">'+text+' <span class="count">'+n+'</span></button>').join('')+'</div>':'';
 const filters=catFilters+'<div class="filters">'+[['all',tr('All','Sab')],['pk','Pakistan'],['global',tr('Global','Duniya bhar')]].map(([id,text])=>'<button class="thin '+(id===scope?'sel':'')+'" data-scope="'+id+'" aria-pressed="'+(scope===id)+'">'+text+'</button>').join('')+'</div>';
 const small='<p class="muted summary">'+tr('Programme guide only. Check current openings, eligibility and dates on the official site.','Yeh sirf rehnumai hai. Maujooda vacancies, ahliyat aur tareekh official website par check karein.')+'</p>';
 let html=isMatch?'<p class="muted">'+tr('Sorted by study level, skills and fee support.','Taleem, skills aur fees mein madad ke mutabiq tarteeb di gayi hai.')+' <button class="link" data-do="match">'+tr('Edit','Badlein')+'</button></p>':'';
 if(isMatch)html+='<button class="link" data-do="career">'+tr('Explore career paths','Career ke rastay dekhein')+'</button>';
 if(isMatch&&profile.first)html='<p><b>'+esc(profile.first)+'</b></p>'+html;
 if(type.startsWith('one-'))html+='<p><button class="link" data-do="guide">'+tr('Back to Pip','Pip par wapas')+'</button></p>';
 else if(baseItems.length||scope!=='all'||catScope!=='all')html+='<input id="lookup" type="search" aria-label="Search" placeholder="'+tr('Search by name or skill','Naam ya skill se dhoondein')+'">'+filters+'<p id="empty" hidden>'+tr('No matches. Try another keyword.','Koi match nahi mila. Doosra lafz likhein.')+'</p>';
 html+=small;
 if(!items.length)html+=para(isSaved&&!saved.size?tr('Use the bookmark on a programme to keep it here.','Programme ke paas bookmark dabayein taake yahan save ho jaye.'):tr('No programmes in this selection.','Is filter mein koi programme nahi mila.'))+(multiCat&&catScope!=='all'?'<button class="pill full" data-cat-filter="all">'+tr('Show all categories','Sab categories dikhaein')+ico('arrow')+'</button>':primary('explore',tr('See all programmes','Sab programmes dekhein')));
 const card=({p,topics,aid})=>{
   const keep=saved.has(p.id), name=esc(p.name)+(p.id==='sbp-summer'?tr(' (archive)',' (purana record)'):'');
   const why=[tr('Study level','Taleem'),...topics.map(esc),...(aid?[tr('Fee support, free study or stipend','Fees mein madad, muft course ya wazifa')]:[])].join(' · ');
   return '<article data-id="'+p.id+'"><div class="split"><div><span class="cap">'+category[p.category]+' · '+esc(p.country||(p.scope==='pk'?'Pakistan':tr('Global','Duniya bhar')))+'</span><h3>'+name+'</h3><small>'+esc(p.org)+'</small></div><button class="iconbtn keep" data-keep="'+p.id+'" aria-pressed="'+keep+'" aria-label="'+tr('Save ','Mehfooz karein ')+name+'">'+ico('bookmark')+'</button></div>'+para(esc(tr(p.en,p.ur)))+
   '<div class="meta-grid"><div><b>'+tr('Financial support:','Maali madad:')+'</b> '+esc(tr(p.fundingEn||'',p.fundingUr||''))+'</div><div><b>'+tr('Eligibility:','Ahliyat:')+'</b> '+esc(tr(p.eligEn||'',p.eligUr||''))+'</div></div>'+
   (isMatch?'<p class="muted summary">'+tr('Matched on ','Wajah · ')+why+'</p>':'')+'<div class="split"><a class="link" target="_blank" rel="noopener noreferrer" href="'+esc(p.url)+'">'+tr('Official site','Official website')+ico('ext')+'</a><button class="thin" data-remind="'+p.id+'">'+ico('cal')+tr('Remind me','Yaad dilayein')+'</button></div>'+(isSaved?tracker(p)+checklist(p):'')+'</article>';
 };
 if(multiCat&&catScope==='all'&&items.length){
   for(const cat of order){
     const group=items.filter(x=>x.p.category===cat);
     if(!group.length)continue;
     html+='<section class="cat-group" data-group="'+cat+'"><h3 class="cat-head"><span>'+category[cat]+'</span><small>'+group.length+'</small></h3>'+group.map(card).join('')+'</section>';
   }
 }else{
   html+=items.map(card).join('');
 }
 panel(title,html);
 const lookup=$('#lookup');
 if(lookup)lookup.oninput=()=>{
   const q=lookup.value.toLowerCase().trim().split(/\s+/);
   let count=0;
   all('#body article').forEach(el=>{
     const p=find(el.dataset.id);
     const terms=[p.name,p.org,p.tags,p.en,p.ur,p.category,p.country||''].join(' ').toLowerCase();
     el.hidden=!q.every(x=>terms.includes(x));if(!el.hidden)count++;
   });
   all('#body .cat-group').forEach(sec=>{
     sec.hidden=![...sec.querySelectorAll('article')].some(a=>!a.hidden);
   });
   $('#empty').hidden=count!==0;
 };
 if(preserve)dialog.scrollTop=prior;
}

function reminder(id){
 const chosen=find(id);
 const toLocalInput=d=>{const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,16)};
 const nowStr=toLocalInput(new Date());
 const defOffset=String(profile.reminderPrefs?.defaultOffset ?? 3);
 const emailOpted=!!profile.reminderPrefs?.emailOptIn;
 const emailNote=student
   ?(emailAvailable
     ?tr('Send an email reminder to ','Email reminder bhejein ')+esc(student.email)
     :tr('Save email preference (live email delivery activates once server SMTP/Resend keys are configured)','Email pasand save karein (live email server credentials ke baad chalegi)'))
   :tr('Sign in to enable optional email reminders','Email reminders ke liye sign in karein');

 panel(tr('Set a reminder','Reminder lagayein'),para(tr('Choose a deadline offset or custom time in your local time zone. Always verify the official deadline first.','Deadline se pehle din chunein ya apna waqt tay karein. Pehle official website par aakhri tareekh zaroor check karein.'))+
 '<form id="reminder"><label>'+tr('Programme','Programme')+'<select name="program">'+[...programs].sort((a,b)=>Number(saved.has(b.id))-Number(saved.has(a.id))).map(p=>'<option value="'+p.id+'" '+(p.id===chosen?.id?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>'+
 '<label>'+tr('When to remind me','Kab yaad dilayein')+'<select id="remind-mode" name="mode">'+
 '<option value="7" '+(defOffset==='7'?'selected':'')+'>'+tr('7 days before deadline','Deadline se 7 din pehle')+'</option>'+
 '<option value="3" '+(defOffset==='3'?'selected':'')+'>'+tr('3 days before deadline','Deadline se 3 din pehle')+'</option>'+
 '<option value="1" '+(defOffset==='1'?'selected':'')+'>'+tr('1 day before deadline','Deadline se 1 din pehle')+'</option>'+
 '<option value="custom" '+(defOffset==='0'?'selected':'')+'>'+tr('Custom date and time','Apni marzi ka din aur waqt')+'</option></select></label>'+
 '<label id="when-label"><span id="when-title">'+tr('Official deadline date & time','Official deadline ka din aur waqt')+'</span><input type="datetime-local" required name="when" min="'+nowStr+'"></label>'+
 '<p id="remind-preview" class="muted summary"></p>'+
 (student?'<label class="consent"><input type="checkbox" name="emailOpt" '+(emailOpted?'checked':'')+'><span>'+emailNote+'</span></label>':'<p class="muted summary">'+emailNote+'</p>')+
 '<button class="pill full">'+ico('cal')+tr('Save & download calendar reminder','Save karein aur calendar download karein')+'</button></form><p class="muted summary">'+tr('Open the .ics file in your calendar, save the event and allow alerts. Your calendar delivers the alert.','Calendar mein .ics file kholein, event save karein aur alerts on rakhein.')+'</p>');

 const form=$('#reminder'), modeEl=$('#remind-mode'), whenEl=form.elements.when;
 function computeDate(){
   const base=new Date(whenEl.value);
   if(!isFinite(+base))return null;
   if(modeEl.value==='custom')return {remindDate:base,offsetDays:null};
   const days=Number(modeEl.value);
   return {remindDate:new Date(+base-days*86400000),offsetDays:days};
 }
 function syncPreview(){
   const isCustom=modeEl.value==='custom';
   $('#when-title').textContent=isCustom?tr('Remind me on','Reminder ka din aur waqt'):tr('Official deadline date & time','Official deadline ka din aur waqt');
   const res=computeDate();
   $('#remind-preview').textContent=res&&!isCustom
     ?tr('Reminder scheduled for: ','Reminder ka waqt: ')+res.remindDate.toLocaleString([],{dateStyle:'medium',timeStyle:'short'})
     :'';
 }
 modeEl.onchange=syncPreview;
 whenEl.oninput=syncPreview;
 syncPreview();

 form.onsubmit=async e=>{
   e.preventDefault();
   const p=find(form.elements.program.value), calc=computeDate();
   if(!calc||!isFinite(+calc.remindDate)||calc.remindDate<=new Date()){
     notice.textContent=tr('Choose a future reminder time.','Aanay wala waqt chunein.');return;
   }
   const date=calc.remindDate;
   alerts[p.id]=date.toISOString();saved.add(p.id);
   const emailOpt=!!form.elements.emailOpt?.checked;
   profile.reminderPrefs={emailOptIn:emailOpt,defaultOffset:calc.offsetDays??0};
   storeStudent('saved',[...saved]);storeStudent('alerts',alerts);

   if(student&&online&&!syncIssue){
     try{
       await api('save_reminder',{accountId:student.id,programId:p.id,remindAt:date.toISOString(),offsetDays:calc.offsetDays,emailEnabled:emailOpt});
     }catch{/* Local calendar export still succeeds. */}
   }

   const stamp=d=>d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
   const summary=tr('Review ','Check karein ')+p.name;
   const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mauqa//Students//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+p.id+'-'+stamp(date)+'@mauqa.local','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(date),'DTEND:'+stamp(new Date(+date+900000)),'SUMMARY:'+summary,'URL:'+p.url,'DESCRIPTION:'+p.url,'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:'+summary,'END:VALARM','END:VEVENT','END:VCALENDAR',''];
   const contact=student?.email||profile.email;
   if(contact)lines.splice(lines.indexOf('BEGIN:VALARM'),0,'CONTACT:'+contact.replace(/[\r\n,;]/g,''));
   const text=lines.map(x=>x.replace(/(.{65})(?=.)/gu,'$1\r\n ')).join('\r\n');
   const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));link.download=p.id+'-reminder.ics';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),15000);
   notice.textContent=emailOpt&&student
     ?tr('Reminder saved and calendar file downloaded.','Reminder save aur calendar file download ho gayi.')
     :tr('Open the downloaded file to finish adding it to your calendar.','Calendar mein shamil karne ke liye download ki hui file kholein.');
 };
}

let student=null, revision=0, generation=0, ready=false, online=false, hostIdentity=false;
let conversation=[], busyPip=false, aiAvailable=false, aiAllowed=false, emailAvailable=false, dirty=false, sending=null, syncIssue='';
const accountButton=$('#account'),sessionBox=$('#session-message');
const blankProfile=()=>({level:'',field:'',skills:'',support:'full',first:'',email:'',reminderPrefs:{emailOptIn:false,defaultOffset:3}});

function snapshot(){
 return {saved:[...saved],steps:{...progress},alerts:{...alerts},checklist:{...checkState},
 profile:{level:profile.level,field:profile.field||'',skills:profile.skills,support:profile.support,reminderPrefs:profile.reminderPrefs||{emailOptIn:false,defaultOffset:3}}};
}

async function api(op,details={}){
 const response=await fetch('/api/mauqa',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...details}),keepalive:op==='sync',signal:AbortSignal.timeout(18000)});
 const value=await response.json();
 if(!response.ok||value.error)throw new Error(value.error||'unavailable');
 if(['register','session','login','change_password','reset_password'].includes(op)){
   aiAvailable=response.headers.get('X-Mauqa-AI')==='available';
   emailAvailable=response.headers.get('X-Mauqa-Email')==='available';
   hostIdentity=!!value.hostIdentity;
 }
 return value;
}

function screenError(code){
 const messages={
 invalid_name:['Enter your name.','Apna naam likhein.'],
 invalid_email:['Enter a valid email address.','Sahi email likhein.'],
 weak_password:['Use a password with 10–128 characters.','10 se 128 huroof ka password rakhein.'],
 invalid_credentials:['The email or password is incorrect.','Email ya password ghalat hai.'],
 invalid_reset_code:['Invalid or expired reset code.','Reset code ghalat ya purana ho gaya hai.'],
 email_taken:['This email is registered. Sign in to continue.','Yeh email pehle se registered hai. Sign in karein.'],
 conflict:['Another tab changed this account. Reload the latest data before editing.','Doosre tab mein tabdeeli hui hai. Dobara load karein.'],
 auth_required:['Session expired. Please sign in again.','Session khatam hua. Dobara sign in karein.'],
 account_changed:['Account changed in another tab. Reload this page.','Doosre tab mein account badla hai. Page reload karein.'],
 rate_limited:['Too many attempts. Please wait a few minutes.','Kuch minute ruk kar dobara koshish karein.'],
 unavailable:['Account service unavailable. You can still use guest mode.','Account service filhaal band hai. Guest mode istemal karein.']
 };
 return tr(...(messages[code]||messages.unavailable));
}

function setAccountLabel(){
 const short=student?.name?.trim().split(/\s+/)[0]||'';
 accountButton.disabled=!ready;
 accountButton.textContent=student?short:tr('Sign in','Sign in');
 accountButton.classList.toggle('personal',!!student);
 accountButton.ariaLabel=student?tr('My account','Mera account'):tr('Sign in or create account','Sign in ya naya account');
 sessionBox.hidden=!syncIssue;
 sessionBox.textContent=syncIssue?screenError(syncIssue):'';
}

function hydrate(result){
 const data=result.state;
 scout=null;generation++;student=result.user||null;revision=result.version||0;
 aiAllowed=false;conversation=[];busyPip=false;dirty=false;syncIssue='';
 function replace(obj,source){for(const k of Object.keys(obj))delete obj[k];Object.assign(obj,source||{})}
 saved.clear();
 for(const id of (student?data?.saved:read('saved',[]))||[])if(find(id))saved.add(id);
 replace(progress,student?data?.steps:read('steps',{}));
 replace(alerts,student?data?.alerts:read('alerts',{}));
 replace(checkState,student?data?.checklist:read('checklist',{}));
 profile={...blankProfile(),...(data?.profile||{}),first:student?.name||'',email:student?.email||''};
 setAccountLabel();refreshHome();
 syncFeedContext();
 if(window.MauqaFeed?.isOpen())window.MauqaFeed.render();
}

async function restore(){
 try{
   const data=await api('session');
   online=true;
   if(data.user){
     hydrate(data);
     if(profile.level)startSearch({includeAll:true});
     if(dialog.open&&$('#finder-list'))finder();
     else if(dialog.open&&$('#profile'))match(false);
     else if(window.MauqaFeed?.isOpen())window.MauqaFeed.render();
   }
 }catch{online=false}
 finally{ready=true;setAccountLabel();if(window.MauqaFeed?.isOpen())window.MauqaFeed.render()}
}

function persist(newName){
 if(!student)return;
 dirty=true;
 if(!sending&&!syncIssue){
  const gen=generation;
  sending=Promise.resolve().then(async()=>{
   while(gen===generation&&student&&dirty){
     dirty=false;
     try{
       const op=newName?'update_profile':'sync';
       const result=await api(op,{accountId:student.id,version:revision,state:snapshot(),...(newName?{name:newName}:{})});
       if(gen!==generation)return;
       revision=result.version;
       if(result.user)student=result.user;
       setAccountLabel();
     }catch(err){
       if(gen!==generation)return;
       syncIssue=err.message||'unavailable';dirty=true;
       setAccountLabel();
       if(dialog.open)notice.textContent=screenError(syncIssue);
       break;
     }
   }
  }).finally(()=>{sending=null});
 }
 return sending;
}

function storeStudent(key,data){
 if(student){persist();return !syncIssue}
 return write(key,data);
}

function auth(mode='login',prefillEmail=''){
 if(!online){
   panel(tr('Guest mode','Guest mode'),para(screenError('unavailable'))+primary('reconnect',tr('Try again','Dobara koshish')));
   return;
 }
 if(hostIdentity&&!student){
   panel(tr('Your Mauqa account','Aap ka Mauqa account'),para(tr('Sign in to save your profile, applications and reminders across devices.','Profile aur applications har device par dekhne ke liye sign in karein.'))+'<a class="pill full" href="/signin-with-chatgpt?return_to=%2F" target="_top">Continue with ChatGPT</a>');return;
 }
 const reg=mode==='register', change=mode==='change_password', remove=mode==='delete_account', forgot=mode==='forgot_password', reset=mode==='reset_password', manage=change||remove;
 const title=reg?tr('Create your account','Naya account banayein')
  :change?tr('Change password','Password badlein')
  :remove?tr('Delete account','Account mitayein')
  :forgot?tr('Forgot password','Password bhool gaye')
  :reset?tr('Reset password','Naya password set karein')
  :tr('Welcome back','Khush aamdeed');

 let subtitle=tr('Save your matches and continue on any device.','Apne matches save karein aur kisi bhi device par dekhein.');
 if(remove)subtitle=tr('Your profile, bookmarks and progress will be permanently deleted. Enter your password to confirm.','Profile, bookmarks aur progress hamesha ke liye mit jayenge. Tasdeeq ke liye password likhein.');
 else if(change)subtitle=tr('Your other sessions will be signed out.','Doosre devices se sign out ho jayega.');
 else if(forgot)subtitle=tr('Enter your registered email to receive a password reset code.','Password reset code ke liye apna registered email likhein.');
 else if(reset)subtitle=tr('Enter the reset code and choose a new password.','Reset code aur apna naya password likhein.');

 let h='<p class="muted">'+subtitle+'</p><form id="auth-form">';
 if(reg)h+='<label>'+tr('Full name','Poora naam')+'<input required name="name" maxlength="80" autocomplete="name"></label>';
 if(!manage)h+='<label>Email<input required type="email" name="email" maxlength="254" autocomplete="username" value="'+esc(prefillEmail)+'" placeholder="student@example.com"></label>';
 const pw=(key,label,isNew)=>'<label>'+label+'<input required type="password" name="'+key+'" autocomplete="'+(isNew?'new':'current')+'-password" maxlength="128" minlength="10" placeholder="'+tr('10 or more characters','Kam az kam 10 huroof')+'"></label>';
 if(reset){
   h+='<label>'+tr('Reset code','Reset code')+'<input required name="code" maxlength="128" autocomplete="one-time-code"></label>';
   h+=pw('newPassword',tr('New password','Naya password'),true);
 }else if(!forgot){
   h+=pw('password',manage?tr('Current password','Purana password'):'Password',reg);
   if(change)h+=pw('newPassword',tr('New password','Naya password'),true);
 }
 if(reg&&(saved.size||profile.level))h+='<label class="consent"><input type="checkbox" name="import">'+tr('Copy my guest profile and saved items into my account','Guest profile aur mehfooz records mere account mein copy karein')+'</label>';
 h+='<button type="submit" class="pill full'+(remove?' danger':'')+'">'+(reg?tr('Create account','Account banayein'):forgot?tr('Send reset code','Reset code bhejein'):reset?tr('Update password','Password badlein'):manage?title:'Sign in')+'</button></form>';

 if(!manage&&!forgot&&!reset){
   h+='<div class="account-links"><button data-do="forgot">'+tr('Forgot password?','Password bhool gaye?')+'</button><button data-do="'+(reg?'login':'register')+'">'+(reg?tr('Already registered? Sign in','Account hai? Sign in karein'):tr('Create account','Naya account banayein'))+'</button></div>';
 }else if(forgot||reset){
   h+='<div class="account-links"><button data-do="login">'+tr('Back to Sign in','Sign in par wapas')+'</button>'+(forgot?'<button data-do="reset">'+tr('I already have a code','Code mojood hai')+'</button>':'')+'</div>';
 }else{
   h+='<button class="subtle" data-do="account">'+tr('Cancel','Wapas')+'</button>';
 }
 panel(title,h);
 const form=$('#auth-form');
 form.onsubmit=async e=>{
  e.preventDefault();const submit=form.querySelector('button[type=submit]');
  if(submit.disabled)return;submit.disabled=true;notice.textContent='';
  const values=Object.fromEntries(new FormData(form));
  if(values.import)values.state=snapshot();
  delete values.import;
  try{
    if(sending)await sending;
    const result=await api(mode,{...values,accountId:student?.id});
    if(mode==='forgot_password'){
      const email=values.email.trim();
      auth('reset_password',email);
      notice.textContent=result.demoCode
        ?tr('Local reset code (demo mode): ','Maqami reset code (demo): ')+result.demoCode
        :tr('If an account exists for this email, check your inbox for the reset code.','Agar yeh email registered hai to inbox mein reset code check karein.');
      return;
    }
    form.reset();hydrate(result);
    if(mode==='register'){
      match(true);
    }else if(student&&!manage){
      if(!profile.level)match(true);
      else{dialog.close();startSearch({includeAll:true});finder();}
    }else if(student){
      account();
    }else{
      dialog.close();
    }
  }catch(err){notice.textContent=screenError(err.message)}
  finally{submit.disabled=false}
 };
}

function account(){
 if(!student)return auth();
 const done=[...saved].filter(id=>progress[id]===2||progress[id]===3).length;
 const next=Object.entries(alerts).filter(([id,d])=>saved.has(id)&&new Date(d)>new Date()).sort((a,b)=>a[1].localeCompare(b[1]))[0];
 let html='<p class="muted user-email">'+esc(student.email)+'</p><div class="student-summary"><b>'+saved.size+' '+tr('saved','mehfooz')+'</b><b>'+done+' '+tr('applied','apply kiya')+'</b></div>';
 if(next)html+='<p>'+tr('Next reminder','Agli yaad dehani')+' · '+esc(find(next[0])?.name||next[0])+'<br><small>'+esc(new Date(next[1]).toLocaleString())+'</small></p>';
 if(syncIssue)html+=para(screenError(syncIssue))+primary('refresh',tr('Load server copy','Server copy lein'));
 html+='<div class="options">'+prompt('finder',finderName())+prompt('check',checkerName())+prompt('match',tr('Edit student profile','Profile badlein'))+prompt('saved',tr('My saved opportunities','Meri mehfooz opportunities'))+prompt('guide',tr('Ask Pip','Pip se poochein'))+'</div>';
 if(hostIdentity)html+='<a class="subtle" href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out</a>';
 else html+='<div class="account-links"><button data-do="password">'+tr('Change password','Password badlein')+'</button><button data-do="logout">Sign out</button></div><button class="discreet" data-do="remove">'+tr('Delete account','Account mitayein')+'</button>';
 panel(escName(student.name),html);
}

function escName(name){return tr('Welcome back, ','Salam, ')+name.split(/\s+/)[0]}
async function logout(){
 try{
  if(sending)await sending;
  const data=await api('logout');
  hydrate(data);dialog.close();
 }catch(e){notice.textContent=screenError(e.message)}
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('beforeunload',e=>{if(student&&(dirty||sending)){e.preventDefault();e.returnValue=''}});

const actions={
 finder,feed:()=>{if(dialog.open)dialog.close();window.MauqaFeed?.open('feed')},check,allmatches:()=>results('matches'),rescan:()=>{if(scout&&!scout.pending){const {area,kind,funding}=scout;startSearch({includeAll:true});Object.assign(scout,{area,kind,funding});finder()}},
 account,login:()=>auth(),register:()=>auth('register'),forgot:()=>auth('forgot_password'),reset:()=>auth('reset_password'),
 remove:()=>auth('delete_account'),password:()=>auth('change_password'),logout,
 reconnect:async()=>{await restore();account()},refresh:()=>{dirty=false;location.reload()},
 lang:()=>{ur=!ur;write('ur',ur);labels()},
 theme:()=>{dark=!dark;write('white-night',dark);labels()},
 guide, about, career, match:()=>match(false), close:()=>dialog.close(), saved:()=>results('saved'),explore:()=>results('explore'),reminders:()=>reminder()
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const {do:action,cat,scope:area,catFilter,keep,remind}=b.dataset;
 if(b.dataset.kind&&scout){scout.kind=b.dataset.kind;finder();$('[data-kind="'+scout.kind+'"]').focus({preventScroll:true});return}
 if(b.dataset.show&&find(b.dataset.show))return results("one-"+b.dataset.show);
 if(keep){
   if(saved.has(keep)){saved.delete(keep);for(let i=0;i<3;i++)delete checkState[keep+'-'+i];storeStudent('checklist',checkState);delete progress[keep];delete alerts[keep];storeStudent('steps',progress);storeStudent('alerts',alerts);}else saved.add(keep);
   const persistOk=storeStudent('saved',[...saved]);
   if(listType==='saved'&&dialog.open)results('saved',scope,true,catScope);
   else b.setAttribute('aria-pressed',String(saved.has(keep)));
   if(window.MauqaFeed?.isOpen())window.MauqaFeed.render();
   notice.textContent=!persistOk?tr('Changes last until this tab closes.','Tab band hone tak tabdeeli rahegi.'):saved.has(keep)?tr('Added to Saved.','Mehfooz ho gaya.'):tr('Removed from saved.','Mehfooz fehrist se hata diya.');
   clearTimeout(notice.timer);notice.timer=setTimeout(()=>notice.textContent='',1950);
 }else if(catFilter)results(listType,scope,false,catFilter);
 else if(area)results(listType,area,false,catScope);
 else if(remind)reminder(remind);
 else if(cat||category[action])results(cat||action);
 else if(actions[action])actions[action]();
});
dialog.addEventListener('close',()=>{
 if(!dialog.open){box.innerHTML='';box.onclick=null;notice.textContent=''}
});
function syncFeedContext(){
 if(!window.MauqaFeed)return;
 window.feedCtx={
   get profile(){return profile},
   get student(){return student},
   get scout(){return scout},
   set scout(v){scout=v},
   get ur(){return ur},
   get dark(){return dark},
   programs,saved,progress,alerts,checkState,
   tr,esc,ico,phases,levelLabel,supportLabel,find,storeStudent,
   startSearch,match,check,reminder,auth,account,guide,panel,results,checklist,tracker,
   onLanguageToggle:()=>{ur=!ur;write('ur',ur);labels()},
   onThemeToggle:()=>{dark=!dark;write('white-night',dark);labels()},
   onSaveProfile:vals=>saveProfileValues(vals),
 };
 window.MauqaFeed.init(window.feedCtx);
}
labels();
syncFeedContext();
if(location.pathname==='/feed')window.MauqaFeed?.open('feed',false);
restore();
dialog.addEventListener('click',e=>{
 if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
});
})();
