'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const cls=f=>f==null?'Unknown':f<3?'Minor':f<5?'Standard':f<7?'Greater':f<8?'Disaster':f<9?'Catastrophe':'Calamity';
let data, archive, lastFocus;
const art=(r,type)=>'<div class="art"><div class="placeholder"><strong>'+esc(r.id)+'</strong>ARTWORK PENDING</div><img loading="lazy" src="'+esc(r.image)+'" alt="'+esc(r.name)+'" onerror="this.hidden=true"><span class="art-id">'+esc(type)+'</span></div>';
const spec=rows=>'<dl class="spec">'+rows.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>';
const btn=(kind,id)=>'<button class="open-record" data-kind="'+kind+'" data-id="'+esc(id)+'">OPEN FILE <span>↗</span></button>';
const empty='<div class="empty">No matching records. Try a different search or filter.</div>';
const terminalModules={home:['00','WORLD OVERVIEW'],world:['01','WORLD FILE'],personnel:['02','PERSONNEL REGISTRY'],armaments:['03','ARMAMENTS REGISTRY'],archive:['04','HISTORICAL KAIJU ARCHIVE'],recovery:['05','CIVILIAN RECOVERY SERVICES']};
const moduleClearance={
  armaments:{
    origin:'KDC // CENTRAL COMMAND',
    id:'MOD.03 / ARM',
    kicker:'ARMAMENTS REGISTRY // CLEARANCE DESK',
    channelLabel:'REGISTRY CHANNEL',
    channel:'STANDARD ISSUE / NUMBERED SERIES / PERSONAL ARMS',
    scopeLabel:'SESSION STATUS',
    scope:'REFERENCE CLEARANCE CONFIRMED',
    message:'Retrieving armament specifications and operational restrictions.',
    footer:'RECORD ACCESS ONLY / NO ACTIVATION CLEARANCE'
  },
  archive:{
    origin:'KDC // RESEARCH & DEVELOPMENT',
    id:'MOD.04 / R&D',
    kicker:'BIOLOGICAL RESEARCH // SPECIMEN ARCHIVE',
    channelLabel:'ARCHIVE NODE',
    channel:'R&D / HISTORICAL SPECIMEN RECORDS',
    scopeLabel:'RECORD SCOPE',
    scope:'HISTORICAL / CLOSED INCIDENTS',
    message:'Retrieving specimen dossiers and recorded fortitude assessments.',
    footer:'HISTORICAL RECORDS / NO LIVE TELEMETRY'
  }
};
const routeTiming=Object.freeze({out:140,enter:260,gateIn:150,gateHold:1100,gateOut:240});
for(const [key,ms] of Object.entries(routeTiming))document.documentElement.style.setProperty('--kdc-route-'+key,ms+'ms');
let activeRoute=null,routeTimer=null,routeGeneration=0;
const main=$('#main'),moduleGate=$('#module-access');
// Remember each completed clearance independently for this tab session.
const moduleClearanceKey='kdc.module-clearance.v1';
const completedClearances=new Set();
try{
  const saved=JSON.parse(sessionStorage.getItem(moduleClearanceKey)||'[]');
  if(Array.isArray(saved))for(const target of saved){
    if(Object.prototype.hasOwnProperty.call(moduleClearance,target))completedClearances.add(target);
  }
}catch{}
function rememberClearance(target){
  completedClearances.add(target);
  try{sessionStorage.setItem(moduleClearanceKey,JSON.stringify([...completedClearances]));}catch{}
}
function clearRouteEffects(){
  if(routeTimer!==null){window.clearTimeout(routeTimer);routeTimer=null;}
  document.querySelectorAll('.page').forEach(p=>{
    p.classList.remove('module-page-out','module-page-in');
    p.removeAttribute('inert');
  });
  moduleGate.hidden=true;
  moduleGate.classList.remove('module-access-in','module-access-out');
  moduleGate.removeAttribute('data-department');
  document.body.classList.remove('module-accessing');
  main.removeAttribute('aria-busy');
}
function later(ms,generation,callback){
  routeTimer=window.setTimeout(()=>{
    routeTimer=null;
    if(generation===routeGeneration)callback();
  },ms);
}
function showRoute(target){
  activeRoute=target;
  document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==target);
  document.querySelectorAll('#nav a').forEach(a=>{
    if(a.hash==='#'+target)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  const [code,label]=terminalModules[target];
  $('#terminal-context').textContent='MOD.'+code+' / '+label;
  $('.terminal-network').innerHTML=target==='recovery'?'<i aria-hidden="true"></i>KES // CIVILIAN SERVICES':'<i aria-hidden="true"></i>KDC // ARCHIVE TERMINAL';
  document.title='Kaiju Class-0 | '+label.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
  document.body.dataset.module=code;
  window.scrollTo({top:0,left:0,behavior:'instant'});
}
function closeNav(){ $('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');}
function finishRoute(generation,focus){
  if(generation!==routeGeneration)return;
  clearRouteEffects();
  if(focus){
    main.setAttribute('tabindex','-1');
    main.focus({preventScroll:true});
  }
  document.dispatchEvent(new Event('kdc:module-ready'));
}
function prepareClearance(target){
  const info=moduleClearance[target];
  moduleGate.setAttribute('data-department',target==='archive'?'rd':'command');
  for(const [id,value] of [
    ['origin',info.origin],['id',info.id],['kicker',info.kicker],
    ['channel-label',info.channelLabel],['channel',info.channel],
    ['scope-label',info.scopeLabel],['scope',info.scope],
    ['message',info.message],['footer',info.footer]
  ])$('#module-access-'+id).textContent=value;
  moduleGate.hidden=false;
  moduleGate.classList.add('module-access-in');
}
function route(initial=false){
  const key=(location.hash.slice(1)||'home').split('/')[0];
  if(key==='main'){
    // Preserve the current module when using the accessible skip link.
    if(activeRoute!==null)return;
  }
  const target=Object.prototype.hasOwnProperty.call(terminalModules,key)?key:'home';
  const generation=++routeGeneration;
  clearRouteEffects();
  closeNav();
  if(target===activeRoute)return;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Initial/deep-linked pages and entry-terminal loading must not run a
  // second clearance sequence underneath the main login animation.
  if(initial||activeRoute===null||reduce||document.body.classList.contains('entry-locked')){
    showRoute(target);
    if(!initial&&!document.body.classList.contains('entry-locked'))finishRoute(generation,true);
    return;
  }
  const outgoing=document.getElementById(activeRoute);
  main.setAttribute('aria-busy','true');
  outgoing.setAttribute('inert','');
  if(Object.prototype.hasOwnProperty.call(moduleClearance,target)&&!completedClearances.has(target)){
    // The gate fully covers the old page before swapping module content.
    // It is cosmetic only and does not confer operational authorisation.
    document.body.classList.add('module-accessing');
    prepareClearance(target);
    later(routeTiming.gateIn,generation,()=>{
      showRoute(target);
      outgoing.removeAttribute('inert');
      document.getElementById(target).setAttribute('inert','');
      later(routeTiming.gateHold,generation,()=>{
        // A fully displayed clearance does not replay, even if the exit is interrupted.
        rememberClearance(target);
        moduleGate.classList.remove('module-access-in');
        moduleGate.classList.add('module-access-out');
        later(routeTiming.gateOut,generation,()=>finishRoute(generation,true));
      });
    });
  }else{
    outgoing.classList.add('module-page-out');
    later(routeTiming.out,generation,()=>{
      outgoing.classList.remove('module-page-out');
      outgoing.removeAttribute('inert');
      showRoute(target);
      const incoming=document.getElementById(target);
      incoming.setAttribute('inert','');
      incoming.classList.add('module-page-in');
      later(routeTiming.enter,generation,()=>finishRoute(generation,true));
    });
  }
}
window.addEventListener('hashchange',()=>route(false));
$('#menu').addEventListener('click',()=>{const open=$('#nav').classList.toggle('open');$('#menu').setAttribute('aria-expanded',String(open))});
route(true);
const personnelGroups=[
['National Command','KDC LEADERSHIP','National Command','CMD','Command'],
['First Division','ELITE OFFICERS','First Division','1DIV','First Division officers'],
['Central Command','OPERATIONS SUPPORT','Central Command','OPS','Command support and specialist departments'],
['Training','TRAINING OFFICERS','Training','TRG','Command support and specialist departments'],
['Research & Development','SCIENTIFIC PERSONNEL','Research & Development','R&D','Command support and specialist departments'],
['Vanguard','SQUAD 01','Vanguard','01','Recruit squads'],
['Bastion','SQUAD 02','Bastion','02','Recruit squads'],
['Reconnaissance','SQUAD 03','Reconnaissance','03','Recruit squads'],
['Wildcards','SQUAD 04','Wildcards','04','Recruit squads'],
['Irregulars','SQUAD 05','Irregulars','05','Recruit squads'],
['KES Crew 07','CIVILIAN RECOVERY','KES Crew 07','KES','Independent civilian recovery']
];
function unitIndex(list){let nav=$('#unit-index');if(!nav){$('#person-list').insertAdjacentHTML('beforebegin','<nav id="unit-index" aria-label="Jump to unit"></nav>');nav=$('#unit-index');
nav.addEventListener('click',e=>{const j=e.target.closest('[data-jump]');if(!j)return;const t=[...$('#person-list').querySelectorAll('.personnel-toggle')].find(b=>b.dataset.group===j.dataset.jump);if(!t)return;applyGroupExpansion(t,true);updateGroupControls();t.scrollIntoView({block:'start'});});}
nav.innerHTML=orderedPersonnelGroups().map(([group,,title,short])=>{const n=list.filter(r=>r.group===group).length;return n?'<button type="button" data-jump="'+esc(group)+'"><strong>'+esc(short||'--')+'</strong><span>'+esc(title)+' · '+n+'</span></button>':'';}).join('');}
function orderedPersonnelGroups(){const known=new Set(personnelGroups.map(([g])=>g));return [...personnelGroups,...[...new Set(data.characters.map(r=>r.group))].filter(g=>!known.has(g)).map(g=>[g,'PERSONNEL',g])];}
function personnelTags(r){
const series=r.numberedSeries;
return '<div class="personnel-tags"><span class="personnel-tag affiliation-tag">'+esc(r.affiliation||r.group)+'</span>'+(series?'<span class="personnel-tag series-tag'+(series.status==='Former operator'?' series-former':'')+'">'+esc(series.id+' · '+series.name)+(series.status==='Former operator'?' <small>FORMER</small>':'')+'</span>':'')+'</div>';
}
function personQuote(r,extra=''){return r.quote?'<blockquote class="personnel-quote'+extra+'"><span aria-hidden="true">“</span>'+esc(r.quote)+'<span aria-hidden="true">”</span></blockquote>':'';}
function personCard(r){return '<article class="record personnel-record">'+art(r,'PERSONNEL / '+r.id)+'<div class="record-body"><div class="personnel-identity"><h3>'+esc(r.name)+'</h3>'+personnelTags(r)+'</div><p class="personnel-card-role">'+esc(r.role)+' · '+r.age+' years</p>'+personQuote(r)+(r.max!=null?'<div class="measure"><strong>'+r.max+'%</strong><span>'+(r.id==='16'?'CURRENT MAX RCP':'MAX RCP')+'</span></div><div class="meter"><i style="width:'+r.max+'%"></i></div>':'<span class="pill">NON-COMBAT PERSONNEL</span>')+'</div>'+btn('person',r.id)+'</article>';}
function dossierSection(number,title,content){return '<section class="dossier-section"><h3><span>'+number+'</span> '+esc(title)+'</h3><p>'+esc(content||'Not recorded.')+'</p></section>';}
function personnelDossier(r){
const d=r.dossier||{},series=r.numberedSeries,arms=series?data.arsenal.find(a=>a.id===series.id):null;
const rcp=r.max!=null?'<section class="dossier-rcp"><h3>Resonance combat power</h3><div class="dossier-rcp-grid">'+[['MAXIMUM RELEASE',r.max],['SUSTAINED RELEASE',r.sustained]].map(([label,value])=>'<div class="dossier-stat"><span class="eyebrow">'+label+'</span><strong>'+esc(value==null?'—':value+'%')+'</strong>'+(value!=null?'<div class="meter"><i style="width:'+value+'%"></i></div>':'<span class="mono">NOT RECORDED</span>')+'</div>').join('')+'</div>'+(r.id==='16'?'<p class="dossier-annotation">Historical maximum: 96%. The figures above represent current recorded capability, not clearance for Recoil.</p>':'<p class="dossier-annotation">Recorded capability at the start of the story. Release, endurance and combat effectiveness are not interchangeable.</p>')+'</section>':'<section class="dossier-rcp"><h3>Resonance combat power</h3><p>Not applicable to this recorded professional assignment.</p></section>';
return '<div class="dossier-meta"><span class="eyebrow">KDC PERSONNEL REGISTRY // '+esc(r.id)+'</span><span class="mono">2038 · INITIAL RECORD</span></div><div class="dossier-overview"><div class="dossier-portrait">'+art(r,'PERSONNEL / '+r.id)+'</div><div class="dossier-identity"><h2 id="record-title">'+esc(r.name)+'</h2>'+personnelTags(r)+'<p class="dossier-role">'+esc(r.role)+'</p>'+personQuote(r,' dossier-quote')+spec([['Age',r.age+' years'],['Gender',r.gender],['Affiliation',r.affiliation||r.group],['Position',r.role],['Personnel category',r.category==='Recruits'?'KDC recruit':r.category],['Numbered Series',series?series.id+' '+series.name+' — '+series.status:'No recorded assignment']])+'</div></div>'+rcp+dossierSection('01','Physical appearance',r.appearance)+dossierSection('02','Background & career history',d.background)+dossierSection('03','Personality & off-duty behaviour',d.temperament)+dossierSection('04',r.max!=null?'Combat profile & duties':'Professional duties',d.duties)+
'<section class="dossier-section"><h3><span>05</span> Equipment & armament</h3>'+spec([['Recorded equipment',r.equipment],...(r.personalArmament?[['Personalised armament',r.personalArmament]]:[]),['Numbered Series',series?series.id+' '+series.name:'No recorded assignment'],...(series?[['Operator status',series.status]]:[])])+(arms?'<div class="dossier-series"><span class="eyebrow">'+esc(arms.id+' / '+arms.name)+'</span><p>'+esc(arms.type+' — '+arms.ability)+'</p><p><strong>Biological backlash:</strong> '+esc(arms.strain)+'</p><p><strong>Restrictions:</strong> '+esc(arms.restriction)+'</p>'+(series.status==='Former operator'?'<p class="dossier-annotation">Historical assignment only; no current operator authorisation is implied.</p>':'')+'</div>':'')+'</section>'+dossierSection('06','Strengths & aptitude',d.strengths)+dossierSection('07','Limitations & operational considerations',d.limitations)+dossierSection('08','Relationships & team dynamics',d.relationships)+dossierSection('09','Additional recorded notes',r.notes)+'<div class="dossier-footer mono">END OF PERSONNEL FILE // '+esc(r.id)+'</div>';
}
// Saved expansion choices apply to the unfiltered directory only.
const groupStorageKey='kdc.personnel.expanded.v1';
function readGroupState(){try{const value=JSON.parse(localStorage.getItem(groupStorageKey)||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).filter(([,v])=>typeof v==='boolean')):{};}catch{return {};}}
const groupState=readGroupState();
let filterGroupState={},lastFilterKey='';
function saveGroupState(){try{localStorage.setItem(groupStorageKey,JSON.stringify(groupState));}catch{}}
function isFiltering(){return Boolean($('#person-search').value.trim()||$('#person-group').value);}
function isGroupExpanded(group){const states=isFiltering()?filterGroupState:groupState;return Object.prototype.hasOwnProperty.call(states,group)?states[group]:isFiltering()||group==='National Command';}
function setGroupExpanded(group,open){if(isFiltering())filterGroupState[group]=open;else{groupState[group]=open;saveGroupState();}}
function updateGroupControls(){const toggles=[...$('#person-list').querySelectorAll('.personnel-toggle')];$('#person-expand').disabled=!toggles.some(b=>b.getAttribute('aria-expanded')==='false');$('#person-collapse').disabled=!toggles.some(b=>b.getAttribute('aria-expanded')==='true');}
// Animate the outer panel, keeping card padding, borders and natural height intact.
const groupAnimations=new WeakMap();
const accordionTiming=Object.freeze({open:280,close:220,easing:'cubic-bezier(.22,.61,.36,1)'});
let personnelMotionReference=null;
// Measure the existing three-member squad layout at the current responsive width.
// The hidden, inert probe is removed synchronously before the browser paints.
function personnelReferenceHeight(){
 const page=$('#personnel'),width=$('#armaments').getBoundingClientRect().width;
 if(!page||!(width>0)||!data?.characters)return 0;
 if(personnelMotionReference?.width===width&&personnelMotionReference.viewport===window.innerWidth)return personnelMotionReference.height;
 const members=data.characters.filter(r=>r.group==='Vanguard');
 if(!members.length)return 0;
 const probe=document.createElement('section'),oldStyle=page.getAttribute('style');
 probe.className='personnel-group';
 probe.setAttribute('aria-hidden','true');probe.inert=true;
 probe.innerHTML='<div class="personnel-group-panel"><div class="personnel-group-content"><div class="cards">'+members.map(personCard).join('')+'</div></div></div>';
 let height=0;
 try{
  if(page.hidden){
   page.style.setProperty('display','block','important');
   page.style.setProperty('position','fixed','important');
   page.style.setProperty('inset','0 auto auto 0','important');
   page.style.setProperty('width',width+'px','important');
   page.style.setProperty('visibility','hidden','important');
   page.style.setProperty('pointer-events','none','important');
   page.style.setProperty('animation','none','important');
   page.style.setProperty('transform','none','important');
  }
  probe.style.cssText='position:absolute;left:0;top:0;width:100%;visibility:hidden;pointer-events:none;box-sizing:border-box';
  page.appendChild(probe);
  height=probe.querySelector('.personnel-group-panel').getBoundingClientRect().height;
 }finally{
  probe.remove();
  if(oldStyle===null)page.removeAttribute('style');else page.setAttribute('style',oldStyle);
 }
 if(height>0)personnelMotionReference={width,viewport:window.innerWidth,height};
 return height;
}
// Equal duration is not equal movement speed when the panels have different heights.
// Preserve Personnel's original timing; match Armaments to its normal squad travel rate.
function accordionDuration(standard,open,start,end,reference){
 const base=open?accordionTiming.open:accordionTiming.close;
 return standard&&reference>0?Math.max(1,base*Math.abs(end-start)/reference):base;
}
function applyGroupExpansion(button,open){
const group=button.dataset.group,target=document.getElementById(button.getAttribute('aria-controls')),standard=button.classList.contains('standard-family-header');if(!target||button.getAttribute('aria-expanded')===String(open))return;
const start=target.hidden?0:target.getBoundingClientRect().height,opacity=target.hidden?.78:Number(getComputedStyle(target).opacity);
const previous=groupAnimations.get(target);if(previous){groupAnimations.delete(target);previous.cancel();}
if(!standard)setGroupExpanded(group,open);button.setAttribute('aria-expanded',String(open));button.closest(standard?'.standard-family':'.personnel-group').classList.toggle('is-expanded',open);if(!standard){button.querySelector('.group-toggle-symbol').textContent=open?'−':'+';button.querySelector('.group-toggle-state').textContent=open?'COLLAPSE':'EXPAND';}
if(!open&&target.contains(document.activeElement))button.focus({preventScroll:true});
target.inert=!open;
const finish=()=>{target.hidden=!open;target.classList.remove('is-sliding');};
if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||typeof target.animate!=='function'){finish();return;}
target.hidden=false;target.classList.add('is-sliding');const end=open?target.getBoundingClientRect().height:0;
if(Math.abs(start-end)<1){finish();return;}
const duration=accordionDuration(standard,open,start,end,standard?personnelReferenceHeight():0);
const animation=target.animate([{height:start+'px',opacity},{height:end+'px',opacity:open?1:.78}],{duration,easing:accordionTiming.easing,fill:'both'});
groupAnimations.set(target,animation);
animation.onfinish=()=>{if(groupAnimations.get(target)!==animation)return;groupAnimations.delete(target);finish();animation.cancel();};
}
function persons(){
const q=norm($('#person-search').value.trim()),g=$('#person-group').value;
const key=q+'|'+g;if(key!==lastFilterKey){filterGroupState={};lastFilterKey=key;}
const list=data.characters.filter(r=>(!g||r.group===g||r.category===g)&&norm([r.name,r.role,r.group,r.affiliation,r.equipment,r.personalArmament,r.numberedSeries?.id,r.numberedSeries?.name,r.numberedSeries?.status].join(' ')).includes(q));
$('#person-count').textContent=String(list.length).padStart(2,'0')+' / '+data.characters.length+' PERSONNEL FILES';
let tierShown='';unitIndex(list);
$('#person-list').innerHTML=orderedPersonnelGroups().map(([group,label,title,short,tier='Other personnel'],i)=>{
const members=list.filter(r=>r.group===group).sort((a,b)=>String(a.id).localeCompare(String(b.id),undefined,{numeric:true}));
if(!members.length)return '';
const open=isGroupExpanded(group),id='person-group-content-'+i,code=short||'--';
const head=tier===tierShown?'':'<div class="tier-head" role="heading" aria-level="2">'+esc(tierShown=tier)+'</div>';
return head+'<section class="personnel-group'+(group==='National Command'||group==='First Division'?' command-unit':'')+(group==='Research & Development'?' rd-personnel-group':group==='KES Crew 07'?' kes-personnel-group':'')+(open?' is-expanded':'')+'" aria-labelledby="person-group-heading-'+i+'"><h2 class="personnel-group-title" id="person-group-heading-'+i+'"><button class="personnel-toggle" type="button" data-group="'+esc(group)+'" aria-expanded="'+open+'" aria-controls="'+id+'"><span class="group-code" aria-hidden="true">'+esc(code)+'</span><span class="group-label"><span class="eyebrow">'+esc(label)+'</span><span class="group-name">'+esc(title)+'</span></span><span class="group-count"><span>'+String(members.length).padStart(2,'0')+'</span><small>'+(members.length===1?'FILE':'FILES')+'</small></span><span class="group-toggle-indicator"><span class="group-toggle-state">'+(open?'COLLAPSE':'EXPAND')+'</span><span class="group-toggle-symbol" aria-hidden="true">'+(open?'−':'+')+'</span></span></button></h2><div class="personnel-group-panel" id="'+id+'"'+(open?'':' hidden inert')+'><div class="personnel-group-content"><div class="cards">'+members.map(personCard).join('')+'</div></div></div></section>';
}).join('')||empty;
updateGroupControls();
}
$('#person-list').addEventListener('click',e=>{const b=e.target.closest('.personnel-toggle');if(!b)return;applyGroupExpansion(b,b.getAttribute('aria-expanded')!=='true');updateGroupControls();});
function setAllGroups(open){$('#person-list').querySelectorAll('.personnel-toggle').forEach(b=>applyGroupExpansion(b,open));updateGroupControls();}
$('#person-expand').addEventListener('click',()=>setAllGroups(true));
$('#person-collapse').addEventListener('click',()=>setAllGroups(false));
function archives(){const q=norm($('#archive-search').value),e=$('#archive-era').value,c=$('#archive-class').value,s=$('#archive-series').value,sort=$('#archive-sort').value;let list=archive.filter(r=>{const years=e.split('–').map(Number);return (!e||r.year>=years[0]&&r.year<=years[1])&&(!c||cls(r.fortitude)===c)&&(!s||(s==='yes')===Boolean(r.series))&&norm([r.name,r.id,r.location,r.morphology,r.series].join(' ')).includes(q)});list.sort((a,b)=>sort==='new'?b.year-a.year:sort==='fortitude'?(b.fortitude??-1)-(a.fortitude??-1):a.year-b.year);$('#archive-count').textContent=list.length+' / '+archive.length+' archived specimens';$('#archive-list').innerHTML=list.map(r=>'<article class="record">'+art(r,r.year+' / '+r.id)+'<div class="record-body"><span class="mono">'+esc(r.id)+' · '+r.year+'</span><h3>'+esc(r.name)+'</h3><span class="pill">'+esc(cls(r.fortitude))+'</span><div class="measure"><strong>'+esc(r.fortitude==null?'?':r.fortitude.toFixed(1))+'</strong><span>FORTITUDE</span></div><div class="threat'+(r.fortitude==null?' unknown':'')+'" style="--level:'+Math.min(r.fortitude??0,10)+';--full:'+(1000/Math.max(r.fortitude??10,1))+'%" aria-hidden="true">'+(r.fortitude==null?'':'<i></i>')+'</div><p>'+esc(r.morphology)+'<br>'+esc(r.location)+'</p>'+(r.series?'<span class="pill">'+esc(r.series)+'</span>':'')+'</div>'+btn('archive',r.id)+'</article>').join('')||empty;}
function armamentOperators(r){
 const label=r.operator==='CLASSIFIED'?'Operator':r.status==='Operational'?'Current operator':'Operator';
 return [[label,r.operator],...(r.formerOperator?[['Former operator',r.formerOperator+(r.formerOperatorStatus?' — '+r.formerOperatorStatus:'')]]:[])];
}
function armamentOperatorBlock(r){
 return '<dl class="armament-operators'+(r.operator==='CLASSIFIED'?' is-classified':'')+'">'+armamentOperators(r).map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
}
const standardFamilies=[
 ['Ranged','01','Ranged suppression','Rifles and compact firearms'],
 ['Close quarters','02','Close-quarters armaments','Biological blades and reinforced melee equipment'],
 ['Protection & support','03','Protection & containment','Defensive and specialist support equipment']
];
function standardExamples(r){
 return r.examples.map(id=>data.characters.find(c=>c.id===id)?.name).filter(Boolean).join(' / ');
}
function standardCard(r){
 return '<article class="record standard-armament-record">'+art(r,r.id)+'<div class="record-body"><span class="mono">'+esc(r.id+' / '+r.type)+'</span><h3>'+esc(r.name)+'</h3><span class="pill">'+esc(r.issue)+'</span><p>'+esc(r.overview)+'</p><div class="standard-examples"><span>RECORDED PERSONNEL EXAMPLES</span><strong>'+esc(standardExamples(r))+'</strong></div></div>'+btn('standard',r.id)+'</article>';
}
function standardArmaments(){
 $('#standard-armament-list').innerHTML=standardFamilies.map(([category,code,label,sub])=>{
  const records=data.standardArmaments.filter(r=>r.category===category);
  const panelId='standard-family-panel-'+code;
  return '<section class="standard-family"><h3 class="standard-family-heading"><button type="button" class="standard-family-header" aria-expanded="false" aria-controls="'+panelId+'"><span class="standard-family-code">'+esc(code)+'</span><span class="standard-family-copy"><strong>'+esc(label)+'</strong><small>'+esc(sub)+'</small></span><span class="standard-family-count">'+String(records.length).padStart(2,'0')+' <small>FILES</small></span><span class="standard-family-toggle" aria-hidden="true"></span></button></h3><div class="standard-family-panel" id="'+panelId+'" hidden inert><div class="standard-family-content"><div class="cards">'+records.map(standardCard).join('')+'</div></div></div></section>';
 }).join('');
}
$('#standard-armament-list').addEventListener('click',e=>{const b=e.target.closest('.standard-family-header');if(b)applyGroupExpansion(b,b.getAttribute('aria-expanded')!=='true');});
function standardDossier(r){
 return spec([['Equipment family',r.category],['Type',r.type],['Issue classification',r.issue],['Configuration',r.variants],['Biological classification','Standard kaiju-derived equipment / non-Numbered Series']])+'<h3>Service overview</h3><p>'+esc(r.overview)+'</p><h3>Limitations &amp; authorisation</h3><p>'+esc(r.limitations)+'</p><h3>Recorded personnel examples</h3><p>'+esc(standardExamples(r))+'</p><p class="notice">Examples reference established personnel equipment descriptions. Catalogue families are not exclusive personal assignments. No fixed fortitude threshold or exceptional-core power is implied.</p>';
}
function numberedResearchSummary(r){
 return r.compatibility?'<div class="numbered-compatibility'+(r.outlier?' numbered-outlier-compatibility':'')+'"><span>COMPATIBILITY RECORD</span><strong>'+esc(r.compatibility)+'</strong></div>':'';
}
function arms(){$('#armament-list').innerHTML=data.arsenal.map(r=>'<article class="record'+(r.outlier?' numbered-outlier':'')+'">'+art(r,r.id)+'<div class="record-body"><span class="mono">'+esc(r.id+' / '+r.type)+'</span><h3>'+esc(r.name)+'</h3><span class="pill">'+esc(r.status)+'</span>'+armamentOperatorBlock(r)+numberedResearchSummary(r)+'<p>'+esc(r.ability)+'</p></div>'+btn('arm',r.id)+'</article>').join('');}
function recoveryPeople(){const crew=data.characters.filter(r=>r.group==='KES Crew 07');$('#kes-crew').innerHTML=crew.map(r=>'<button type="button" class="kes-person-link open-record" data-kind="person" data-id="'+esc(r.id)+'"><span><strong>'+esc(r.name)+'</strong><small>'+esc(r.role)+'</small></span><span aria-hidden="true">↗</span></button>').join('');}
function detail(kind,id){const r=(kind==='person'?data.characters:kind==='arm'?data.arsenal:kind==='standard'?data.standardArmaments:archive).find(x=>x.id===id);if(!r)return;let body=kind==='person'?'<div class="detail-body personnel-dossier">':'<div class="detail-body"><span class="mono">'+esc(r.id)+'</span><h2 id="record-title">'+esc(r.name)+'</h2>'+art(r,r.id);
if(kind==='person'){body+=personnelDossier(r);}
else if(kind==='standard'){body+=standardDossier(r);}
else if(kind==='arm'){body+=spec([['Source specimen',r.source],['Source fortitude',r.fortitude.toFixed(1)],['Type',r.type],['Status',r.status],...(r.sourceMorphology?[['Source morphology',r.sourceMorphology]]:[]),...(r.configuration?[['Configuration',r.configuration]]:[]),['Restrictions',r.restriction]])+armamentOperatorBlock(r)+numberedResearchSummary(r)+'<h3>'+(r.outlier?'Proposed biological capability':'Biological ability')+'</h3><p>'+esc(r.ability)+'</p><h3>Resonance backlash</h3><p>'+esc(r.strain)+'</p>'+(r.researchNote?'<h3>Research assessment</h3><p>'+esc(r.researchNote)+'</p>':'');}
else{const [cf,ci,rf,ri]=r.casualties;const sum=(a,b)=>a==null||b==null?'Unknown':a+b;body+=spec([['Recorded year',r.year],['Fortitude',r.fortitude==null?'Unknown':r.fortitude.toFixed(1)],['Classification',cls(r.fortitude)],['Reading basis',r.fortitude==null?'Unmeasured':r.basis],['Morphology',r.morphology],['Location',r.location],['Status',r.year===1908?'Recovered deceased':'Neutralised / local incident closed'],['Core recovery',r.core],['Numbered Series',r.series??'None']])+'<h3>Incident & elimination</h3><p>'+esc(r.summary)+'</p><h3>Recorded casualties</h3>'+spec([['Civilian fatalities',cf??'Unknown'],['Civilian nonfatal injuries',ci??'Unknown'],['Responder fatalities',rf??'Unknown'],['Responder nonfatal injuries',ri??'Unknown'],['Total fatalities',sum(cf,rf)],['Total nonfatal injuries',sum(ci,ri)]])+'<p class="notice">Fictional historical data. Earlier records may be incomplete; unknown values are not zero. This specimen is not an active story encounter.</p>';}
$('#detail-content').innerHTML=body+'</div>';$('#record-context').textContent=(kind==='archive'||(kind==='person'&&r.group==='Research & Development')?'KDC / R&D / ':kind==='person'&&r.group==='KES Crew 07'?'KES / CIVILIAN / ':'KDC / ')+({person:'PERSONNEL FILE',arm:'ARMAMENT FILE',standard:'STANDARD ARMAMENT FILE',archive:'HISTORICAL SPECIMEN'}[kind]||'RECORD VIEW')+' // '+r.id;$('#detail').classList.toggle('personnel-detail',kind==='person');$('#detail').classList.toggle('rd-detail',kind==='archive'||(kind==='person'&&r.group==='Research & Development'));$('#detail').classList.toggle('kes-detail',kind==='person'&&r.group==='KES Crew 07');$('#detail').scrollTop=0;if(!$('#detail').open)lastFocus=document.activeElement;$('#detail').setAttribute('aria-labelledby','record-title');if(!$('#detail').open)$('#detail').showModal();document.dispatchEvent(new CustomEvent('kdc:record-open',{detail:{kind,id}}));}
document.addEventListener('click',e=>{const b=e.target.closest('[data-kind][data-id]');if(b)detail(b.dataset.kind,b.dataset.id);});$('#close-detail').addEventListener('click',()=>$('#detail').close());$('#detail').addEventListener('click',e=>{if(e.target===$('#detail')){const r=$('#detail').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('#detail').close()}});$('#detail').addEventListener('close',()=>lastFocus?.focus());
async function init(){try{[data,archive]=await Promise.all(['data/world.json?v=20261209-r14','data/archive.json?v=20261208-r1'].map(async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r.json()}));const groups=orderedPersonnelGroups();$('#person-group').insertAdjacentHTML('beforeend','<option value="Recruits">All recruit squads</option>'+groups.map(([g,label,title])=>'<option value="'+esc(g)+'">'+esc(label.startsWith('SQUAD')?label+' — '+title:title)+'</option>').join(''));$('#divisions').innerHTML=data.divisions.map(([n,base,region,role])=>'<article class="record"><div class="record-body"><span class="mono">DIVISION '+n+'</span><h3>'+esc(base)+' Base</h3><p>'+esc(region)+'</p><strong>'+esc(role)+'</strong></div></article>').join('');$('#timeline').innerHTML=data.timeline.map(([year,title,desc])=>'<article><strong>'+esc(year)+'</strong><div><h3>'+esc(title)+'</h3><p>'+esc(desc)+'</p></div></article>').join('');persons();archives();arms();standardArmaments();recoveryPeople();
const figures=[data.divisions.length,data.characters.length,data.arsenal.length,archive.length];document.querySelectorAll('#home .stats strong').forEach((el,i)=>{if(i<figures.length)el.textContent=String(figures[i]).padStart(2,'0');});document.dispatchEvent(new Event('kdc:records-ready'));['person-search','person-group'].forEach(id=>$('#'+id).addEventListener(id.includes('search')?'input':'change',persons));['archive-search','archive-era','archive-class','archive-series','archive-sort'].forEach(id=>$('#'+id).addEventListener(id.includes('search')?'input':'change',archives));}catch(e){console.error(e);$('#load-error').hidden=false;}}
init();