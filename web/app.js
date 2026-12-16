(() => {
'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const icons={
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
}
labels();
let seed=12677;
const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
for(let i=0;i<108;i++){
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
function panel(title,html,isGuide=false){
  $('#title').textContent=title;box.innerHTML=html;
  notice.textContent='';dialog.classList.toggle('guide',isGuide);
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  $('[data-do=close]').focus({preventScroll:true});
}
function prompt(action,title){return '<button class="prompt" data-do="'+action+'">'+title+ico('arrow')+'</button>'}
const para=t=>'<p>'+t+'</p>';
const primary=(action,text)=>'<button class="pill full" data-do="'+action+'">'+text+ico('arrow')+'</button>';
function guide(){
  const intro='<div class="lead"><img alt="" src="'+$('#guide img').src+'">'+para(tr('I’m Pip. What would you like help with?','Main Pip hoon. Kis cheez mein madad chahiye?'))+'</div>';
  panel(tr('Hi there!','Assalam o alaikum!'),intro+'<form id="ask" class="ask"><input name="q" required maxlength="200" aria-label="Ask Pip" placeholder="'+tr('Try “Free coding courses”','Muft coding courses batao')+'"><button class="thin">'+tr('Ask','Poochein')+'</button></form><div id="reply" aria-live="polite"></div><div class="options">'+prompt('match',tr('Find a match for my skills','Meri skills se miltay mauqay'))+prompt('scholarships',tr('Scholarships & fee help','Scholarships aur fees madad'))+prompt('internships',tr('Show me internships','Internships dikhaein'))+prompt('courses',tr('Free & online courses','Muft aur online courses'))+prompt('competitions',tr('Competitions & challenges','Muqablay aur challenges'))+prompt('career',tr('Explore career paths','Career ke rastay dekhein'))+prompt('reminders',tr('Remind me to apply','Apply karna yaad dilayein'))+prompt('saved',tr('My saved opportunities','Mere mehfooz mauqay'))+'</div>',true);
  const f=$('#ask');
  const btn=p=>'<button class="prompt" data-show="'+p.id+'">'+esc(p.name)+ico('arrow')+'</button>';
  f.onsubmit=e=>{
    e.preventDefault();
    const q=f.elements.q.value.trim();if(!q)return;
    const ans=askPip(q,ur,programs,profile);
    let out='<p>'+esc(ans.text||ans)+'</p>';
    if(ans.groups&&ans.groups.length>1){
      out+=ans.groups.map(g=>{
        const list=g.ids.map(find).filter(Boolean);
        return list.length?'<div class="reply-group"><h3 class="cat-head"><span>'+esc(category[g.cat]||g.cat)+'</span><small>'+list.length+'</small></h3>'+list.map(btn).join('')+'</div>':'';
      }).join('');
    }else{
      out+=(ans.ids||[]).map(find).filter(Boolean).map(btn).join('');
    }
    $('#reply').innerHTML=out;
    f.elements.q.select();
  };
}
function about(){
  panel(tr('How Mauqa works','Mauqa kaise kaam karta hai'),para(tr('Select a star to explore a category. Drag the constellation to see its depth.','Category dekhne ke liye sitara chunein. Sitaron ko ghumane ke liye drag karein.'))+para(tr('Enter your education, skills and fee preference to rank the programmes. A match is a starting point. The provider decides eligibility.','Programmes ko apni taleem, skills aur fees ke mutabiq tarteeb dein. Ahliyat ka faisla har idara khud karta hai.'))+para(tr('Save a programme on this device. Check the official dates, then add a reminder to your calendar. Pip can help with each step.','Programme is device par save karein. Official tareekh check kar ke calendar mein reminder lagayein. Pip har qadam par madad kar sakta hai.'))+primary('explore',tr('Explore all','Sab dekhein')));
}
const progress=read('steps',{})||{}, alerts=read('alerts',{})||{};
const phases=()=>[tr('Saved','Mehfooz'),tr('Preparing','Tayyari'),tr('Applied','Apply kar diya'),tr('Selected','Select ho gaya'),tr('Closed','Band')];
let profile={level:'',skills:'',support:'either',first:'',email:''},scope='all',catScope='all',listType='explore';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function match(){
 const choices=[['',tr('Choose a level','Taleem chunein')],['school','Matric'],['college','Intermediate / A levels'],['bachelors',tr('Bachelor’s','Bachelors')],['postgrad','Masters / MPhil / PhD']];
 panel(tr('Find my matches','Mere liye dhoondein'),
 '<p class="muted">'+tr('No account needed. Your optional email goes only in calendar files you export.','Account ki zaroorat nahi. Email sirf export ki hui calendar file mein jata hai.')+'</p><form id="profile"><div class="contact"><label>'+tr('Name (optional)','Naam (ikhtiyari)')+'<input name="first" autocomplete="given-name" maxlength="45"></label><label>'+tr('Email (optional)','Email (ikhtiyari)')+'<input name="email" autocomplete="email" type="email"></label></div><label>'+tr('Current or latest qualification','Aap ki taleem')+
 '<select name="level" required>'+choices.map(([id,n])=>'<option value="'+id+'">'+n+'</option>').join('')+'</select></label><label>'+tr('What do you study or enjoy?','Aap kya parh rahe hain ya kya pasand hai?')+
 '<input autocomplete="off" name="skills" maxlength="120" placeholder="'+tr('e.g. computer science, design','Misal ke taur par coding, design')+'"></label><label>'+tr('Education fees','Taleemi fees')+
 '<select name="support"><option value="either">'+tr('I can pay fees','Main fees de sakta hoon')+'</option><option value="help">'+tr('I need financial support','Mujhe fees mein madad chahiye')+'</option></select></label><button class="pill full">'+tr('Show my matches','Mere matches dikhaein')+ico('arrow')+'</button></form>');
 const form=$('#profile');
 for(const key in profile)if(form.elements[key])form.elements[key].value=profile[key];
 form.onsubmit=e=>{e.preventDefault();profile=Object.fromEntries(new FormData(form));results('matches')};
}
function relevant(p){
 const tokens=profile.skills.toLowerCase().replace(/\b(bscs|computer science|comp sci)\b/g,'computer science cs').replace(/\b(programmer|coder|developer)\b/g,'programming coding').split(/[^a-z0-9]+/).filter(t=>t.length>1&&!['to','and','of','in','i','am','bs','ke','ka','ki','aur','mein','se'].includes(t));
 const topics=[...new Set(tokens.filter(t=>p.tags.split(' ').includes(t)))];
 const aid=profile.support==='help'&&p.aid;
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
 const rank=/3d|design|art|graphics|model/i.test(profile.skills)?1:/research|social|science policy|economics|public/i.test(profile.skills)?2:/commerce|business|startup|finance/i.test(profile.skills)?3:0;
 const ordered=[paths[rank],...paths.filter((_,i)=>i!==rank)];
 panel(tr('Try a career path','Career ka rasta chunein'),para(tr('Choose a field to see a starter project and two useful programmes.','Field chunein aur ek chhota project aur do programmes dekhein.'))+ordered.map(p=>'<article><h3>'+tr(p[1],p[2])+'</h3>'+para(tr(p[5],p[6]))+'<div class="options">'+[p[3],p[4]].map(id=>'<button class="prompt" data-show="'+id+'">'+esc(find(id).name)+ico('arrow')+'</button>').join('')+'</div></article>').join(''));
}
// Local inverse-document-frequency weights give uncommon study terms more influence.
const vocab=p=>new Set(p.tags.split(' '));
const weights=new Map();
for(const p of programs)for(const word of vocab(p))weights.set(word,(weights.get(word)||0)+1);
function weighted(topics){return topics.reduce((a,t)=>a+1+Math.log((programs.length+1)/((weights.get(t)||0)+1)),0)}

function tracker(p){
 const at=alerts[p.id]?new Date(alerts[p.id]):null;
 return '<div class="track"><select data-status="'+p.id+'" aria-label="'+tr('Application status','Darkhwast ki halat')+'">'+phases().map((v,i)=>'<option value="'+i+'" '+(Number(progress[p.id]||0)===i?'selected':'')+'>'+v+'</option>').join('')+'</select>'+(at?'<small>'+tr('Calendar event','Calendar')+' · '+esc(at.toLocaleString([],{dateStyle:'medium', timeStyle:'short'}))+'</small>':'')+'</div>'
}
document.addEventListener('change',e=>{
 const k=e.target.dataset.check;if(k){checkState[k]=e.target.checked;write('checklist',checkState);return}
 const id=e.target.dataset.status;
 if(id&&find(id)){progress[id]=Number(e.target.value);write('steps',progress)}
});
function results(type,filter='all',preserve=false,catFilter='all'){
 const prior=dialog.scrollTop;
 listType=type;scope=filter;catScope=catFilter;
 const isSaved=type==='saved',isMatch=type==='matches',multiCat=isSaved||isMatch||type==='explore';
 const order=['scholarships','internships','courses','competitions'];
 let baseItems=programs.filter(p=>(!isMatch||p.id!=='sbp-summer')&&(!type.startsWith('one-')||type==='one-'+p.id)&&(!isSaved||saved.has(p.id))&&(!category[type]||p.category===type)&&(!isMatch||p.levels.includes(profile.level))&&(scope==='all'||scope===p.scope)).map(relevant);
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
   return '<article data-id="'+p.id+'"><div class="split"><div><span class="cap">'+category[p.category]+' · '+(p.scope==='pk'?'Pakistan':tr('Global','Duniya bhar'))+'</span><h3>'+name+'</h3><small>'+esc(p.org)+'</small></div><button class="iconbtn keep" data-keep="'+p.id+'" aria-pressed="'+keep+'" aria-label="'+tr('Save ','Mehfooz karein ')+name+'">'+ico('bookmark')+'</button></div>'+para(esc(tr(p.en,p.ur)))+(isMatch?'<p class="muted summary">'+tr('Matched on ','Wajah · ')+why+'</p>':'')+'<div class="split"><a class="link" target="_blank" rel="noopener noreferrer" href="'+esc(p.url)+'">'+tr('Official site','Official website')+ico('ext')+'</a><button class="thin" data-remind="'+p.id+'">'+ico('cal')+tr('Remind me','Yaad dilayein')+'</button></div>'+(isSaved?tracker(p)+checklist(p):'')+'</article>';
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
     const terms=[p.name,p.org,p.tags,p.en,p.ur,p.category].join(' ').toLowerCase();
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
 const local=new Date();local.setMinutes(local.getMinutes()-local.getTimezoneOffset());
 const now=local.toISOString().slice(0,16);
 panel(tr('Set a reminder','Reminder lagayein'),para(tr('Choose a time in your local time zone. Check the deadline on the official site first.','Pehle official website par deadline check karein. Apne shehar ke waqt ke mutabiq reminder lagayein.'))+
 '<form id="reminder"><label>'+tr('Programme','Programme')+'<select name="program">'+[...programs].sort((a,b)=>Number(saved.has(b.id))-Number(saved.has(a.id))).map(p=>'<option value="'+p.id+'" '+(p.id===chosen?.id?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label><label>'+tr('Remind me on','Din aur waqt')+'<input type="datetime-local" required name="when" min="'+now+'"></label><button class="pill full">'+ico('cal')+tr('Download calendar reminder','Calendar reminder download karein')+'</button></form><p class="muted summary">'+tr('Open the .ics file in your calendar, save the event and allow alerts. Your calendar delivers the alert.','Calendar mein .ics file kholein, event save karein aur alerts on rakhein. Alert calendar se aayega.')+'</p>');
 const form=$('#reminder');
 form.onsubmit=e=>{
   e.preventDefault();
   const p=find(form.elements.program.value), date=new Date(form.elements.when.value);
   if(!isFinite(+date)||date<=new Date()){notice.textContent=tr('Choose a future time.','Aanay wala waqt chunein.');return}
   alerts[p.id]=date.toISOString();saved.add(p.id);
   write('saved',[...saved]);write('alerts',alerts);
   const stamp=d=>d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
   const summary=tr('Review ','Check karein ')+p.name;
   const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mauqa//Students//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+p.id+'-'+stamp(date)+'@mauqa.local','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(date),'DTEND:'+stamp(new Date(+date+900000)),'SUMMARY:'+summary,'URL:'+p.url,'DESCRIPTION:'+p.url,'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:'+summary,'END:VALARM','END:VEVENT','END:VCALENDAR',''];
   if(profile.email)lines.splice(lines.indexOf('BEGIN:VALARM'),0,'CONTACT:'+profile.email.replace(/[\r\n,;]/g,''));
   const text=lines.map(x=>x.replace(/(.{65})(?=.)/gu,'$1\r\n ')).join('\r\n');
   const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));link.download=p.id+'-reminder.ics';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),15000);
   notice.textContent=tr('Open the downloaded file to finish adding it to your calendar.','Calendar mein shamil karne ke liye download ki hui file kholein.');
 };
}
const actions={
 lang:()=>{ur=!ur;write('ur',ur);labels()},
 theme:()=>{dark=!dark;write('white-night',dark);labels()},
 guide, about, career, match, close:()=>dialog.close(), saved:()=>results('saved'),explore:()=>results('explore'),reminders:()=>reminder()
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const {do:action,cat,scope:area,catFilter,keep,remind}=b.dataset;
 if(b.dataset.show&&find(b.dataset.show))return results("one-"+b.dataset.show);
 if(keep){
   if(saved.has(keep)){saved.delete(keep);for(let i=0;i<3;i++)delete checkState[keep+'-'+i];write('checklist',checkState);delete progress[keep];delete alerts[keep];write('steps',progress);write('alerts',alerts);}else saved.add(keep);
   const persist=write('saved',[...saved]);
   if(listType==='saved')results('saved',scope,true,catScope);
   else b.setAttribute('aria-pressed',String(saved.has(keep)));
   notice.textContent=!persist?tr('Changes last until this tab closes.','Tab band hone tak tabdeeli rahegi.'):saved.has(keep)?tr('Saved on this device.','Is device par save ho gaya.'):tr('Removed from saved.','Mehfooz fehrist se hata diya.');
   clearTimeout(notice.timer);notice.timer=setTimeout(()=>notice.textContent='',1950);
 }else if(catFilter)results(listType,scope,false,catFilter);
 else if(area)results(listType,area,false,catScope);
 else if(remind)reminder(remind);
 else if(cat||category[action])results(cat||action);
 else if(actions[action])actions[action]();
});
dialog.addEventListener('click',e=>{
 if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
});
})();
