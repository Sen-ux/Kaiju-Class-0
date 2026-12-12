'use strict';
(()=>{
 const $=s=>document.querySelector(s), normal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const types={person:'personnel',arm:'armaments',standard:'armaments',archive:'archive'};
 const labels={person:'Personnel',arm:'Numbered Series',standard:'Standard armaments',archive:'Kaiju archive',incident:'Incident register',facility:'Installations'};
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const recordHash=(kind,id)=>'#'+types[kind]+'/record/'+kind+'/'+encodeURIComponent(id);
 let supplementary=null,results=[],active=0,returnFocus=null,deepOpened=null;
 const dlg=document.createElement('dialog');dlg.id='kdc-search';dlg.className='kdc-command';dlg.setAttribute('aria-labelledby','kdc-search-title');
 dlg.innerHTML='<header><div><small>KDC // CROSS-REGISTRY QUERY</small><h2 id="kdc-search-title">Archive search.</h2></div><button type="button" data-search-close aria-label="Close search">×</button></header><label class="kdc-search-input"><span aria-hidden="true">⌕</span><input id="kdc-search-input" type="search" placeholder="Name, record ID, squad, weapon, location…" autocomplete="off" aria-label="Search all archives"></label><div class="kdc-search-scope"><label>Registry <select id="kdc-search-scope"><option value="">All records</option>'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><span id="kdc-search-count" role="status"></span></div><div id="kdc-search-results" class="kdc-search-results"></div><footer>↑ ↓ Select · Enter Open · Esc Close</footer>';
 document.body.append(dlg);
 const input=$('#kdc-search-input'),scope=$('#kdc-search-scope'),list=$('#kdc-search-results');
 function coreRecords(){
  if(typeof data==='undefined'||!data)return [];
  return [
   ...data.characters.map(r=>({kind:'person',id:r.id,title:r.name,sub:r.group+' · '+r.role,keywords:[r.affiliation,r.numberedSeries?.id,r.numberedSeries?.name]})),
   ...data.arsenal.map(r=>({kind:'arm',id:r.id,title:r.name,sub:r.id+' · '+r.status,keywords:[r.type,r.source,r.operator==='CLASSIFIED'?'':r.operator]})),
   ...data.standardArmaments.map(r=>({kind:'standard',id:r.id,title:r.name,sub:r.category+' · '+r.type,keywords:[r.issue]})),
   ...(archive||[]).map(r=>({kind:'archive',id:r.id,title:r.name,sub:r.year+' · '+r.location,keywords:[r.morphology,r.series]}))
  ];
 }
 async function loadExtra(){
  if(supplementary)return supplementary;
  supplementary=Promise.allSettled(['data/incidents.json?v=20261211-r3','data/kdc-bases.json?v=20261211-r3','data/kdc-facilities.json?v=20261211-r3'].map(async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return r.json()})).then(([inc,b,f])=>{
   const incidents=inc.status==='fulfilled'?inc.value.records||[]:[],bases=b.status==='fulfilled'?b.value.bases||[]:[],facilities=f.status==='fulfilled'?f.value.facilities||[]:[];
   return [...incidents.map(r=>({kind:'incident',id:r.id,title:r.location||r.id,sub:r.id+' · '+r.year,keywords:[r.prefecture,r.morphology]})),...facilities.map(r=>{const base=bases.find(b=>b.division_id===r.division_id);return {kind:'facility',id:r.id,title:r.type==='base'?(base?.name||r.theme):r.theme,sub:'Division '+r.division_id+' · '+r.theme,keywords:[base?.name,base?.area]}})];
  });return supplementary;
 }
 let extras=[];
 function render(){
  const q=normal(input.value).trim(),terms=q.split(/\s+/).filter(Boolean);
  const rows=coreRecords().concat(extras).filter(r=>!scope.value||r.kind===scope.value).map(r=>({...r,hay:normal([r.title,r.id,r.sub,...r.keywords].join(' '))})).filter(r=>terms.every(t=>r.hay.includes(t))).sort((a,b)=>q?Number(normal(b.title).startsWith(q))-Number(normal(a.title).startsWith(q)):0);
  results=rows.slice(0,80);active=Math.max(0,Math.min(active,results.length-1));
  $('#kdc-search-count').textContent=rows.length+' result'+(rows.length===1?'':'s');
  list.innerHTML=results.length?results.map((r,i)=>'<button type="button" data-result="'+i+'" class="'+(i===active?'is-active':'')+'"><small>'+safe(labels[r.kind])+' / '+safe(r.id)+'</small><strong>'+safe(r.title)+'</strong><span>'+safe(r.sub)+'</span></button>').join(''):'<p>No matching records.</p>';
 }
 function openSearch(){if(document.body.classList.contains('entry-locked')||dlg.open||$('#detail')?.open||$('#nk-site')?.open)return;returnFocus=document.activeElement;active=0;dlg.showModal();render();input.focus();loadExtra().then(v=>{extras=v;if(dlg.open)render()});}
 function choose(i){const r=results[i];if(!r)return;dlg.close();const hash=r.kind==='facility'?'#world/facility/'+encodeURIComponent(r.id):r.kind==='incident'?'#world/incident/'+encodeURIComponent(r.id):recordHash(r.kind,r.id);if(location.hash===hash){document.dispatchEvent(new Event('kdc:open-deep-link'));}else location.hash=hash;}
 input.addEventListener('input',()=>{active=0;render()});scope.addEventListener('change',()=>{active=0;render()});
 list.addEventListener('click',e=>{const b=e.target.closest('[data-result]');if(b)choose(+b.dataset.result)});
 dlg.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!results.length)return;e.preventDefault();active=Math.max(0,Math.min(results.length-1,active+(e.key==='ArrowDown'?1:-1)));list.querySelectorAll('[data-result]').forEach((b,i)=>b.classList.toggle('is-active',i===active));list.querySelector('[data-result="'+active+'"]')?.scrollIntoView({block:'nearest'});}else if(e.key==='Enter'&&e.target===input){e.preventDefault();choose(active)}});
 dlg.querySelector('[data-search-close]').addEventListener('click',()=>dlg.close());dlg.addEventListener('close',()=>returnFocus?.focus?.({preventScroll:true}));
 $('#kdc-search-open')?.addEventListener('click',openSearch);document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.body.classList.contains('entry-locked')){e.preventDefault();openSearch()}});
 function openDeep(force=false){
  if(typeof data==='undefined'||!data||document.body.classList.contains('entry-locked')||$('#main')?.getAttribute('aria-busy')==='true')return;
  const m=location.hash.match(/^#(personnel|armaments|archive)\/record\/(person|arm|standard|archive)\/([^/]+)$/);
  if(!m||types[m[2]]!==m[1]){if(deepOpened&&$('#detail')?.open)$('#detail').close();deepOpened=null;return}
  if(document.getElementById(m[1])?.hidden)return;
  let id;try{id=decodeURIComponent(m[3])}catch{return}
  if(!force&&deepOpened===location.hash&&$('#detail')?.open)return;
  deepOpened=location.hash;detail(m[2],id);
 }
 for(const event of ['kdc:records-ready','kdc:archive-ready','kdc:module-ready'])document.addEventListener(event,()=>openDeep());
 window.addEventListener('hashchange',()=>openDeep());document.addEventListener('kdc:open-deep-link',()=>openDeep(true));
 function crossLinks(kind,id){
  const collection=kind==='person'?data.characters:kind==='arm'?data.arsenal:kind==='standard'?data.standardArmaments:archive;
  const r=collection.find(x=>x.id===id);if(!r)return [];
  const links=[],seen=new Set();function add(k,item,label){if(!item||k===kind&&item.id===id)return;const key=k+':'+item.id;if(seen.has(key))return;seen.add(key);links.push({kind:k,id:item.id,title:item.name,sub:label});}
  if(kind==='person'){
   for(const p of data.characters.filter(p=>p.group===r.group&&p.id!==r.id))add('person',p,'Same squad / department');
   if(r.numberedSeries){const a=data.arsenal.find(a=>a.id===r.numberedSeries.id);if(a?.operator!=='CLASSIFIED')add('arm',a,'Recorded Numbered Series assignment')}
  }else if(kind==='arm'){
   for(const a of archive.filter(a=>a.series?.startsWith(r.id+' ')||r.source?.startsWith(a.id+' ')))add('archive',a,'Associated source specimen');
   if(r.operator!=='CLASSIFIED')for(const p of data.characters.filter(p=>p.numberedSeries?.id===r.id||p.name===r.operator||p.name===r.formerOperator))add('person',p,p.numberedSeries?.status||'Recorded operator');
  }else if(kind==='archive'){
   for(const a of data.arsenal.filter(a=>r.series?.startsWith(a.id+' ')||a.source?.startsWith(r.id+' ')))add('arm',a,'Associated Numbered Series');
  }
  return links;
 }
 document.addEventListener('kdc:record-open',e=>{
  const {kind,id}=e.detail,body=$('#detail-content .detail-body');if(!body)return;
  const links=crossLinks(kind,id);const panel=document.createElement('section');panel.className='kdc-linked-records';panel.innerHTML='<h3>Cross-registry references.</h3><div class="kdc-linked-grid">'+links.map(r=>'<button type="button" data-kind="'+r.kind+'" data-id="'+safe(r.id)+'"><small>'+safe(r.sub)+'</small><strong>'+safe(r.title)+' ↗</strong></button>').join('')+'</div>'+(kind==='archive'?'<div data-incident-links></div>':'')+'<button type="button" class="kdc-copy-link">Copy direct record link</button><span role="status" class="kdc-copy-status"></span>';
  body.append(panel);panel.querySelector('.kdc-copy-link').addEventListener('click',async()=>{const url=new URL(recordHash(kind,id),location.href).href;try{await navigator.clipboard.writeText(url);panel.querySelector('.kdc-copy-status').textContent=' Link copied.'}catch{const el=document.createElement('input');el.value=url;el.readOnly=true;panel.append(el);el.select();panel.querySelector('.kdc-copy-status').textContent=' Copy the selected address.'}});
  if(kind==='archive')fetch('data/incidents.json?v=20261211-r3').then(r=>r.ok?r.json():null).then(j=>{if(!panel.isConnected)return;const target=panel.querySelector('[data-incident-links]');for(const r of (j?.records||[]).filter(r=>r.archive_id===id)){const a=document.createElement('a');a.className='kdc-linked-incident';a.href='#world/incident/'+encodeURIComponent(r.id);a.textContent='Incident register / '+r.id+' · '+r.location;a.addEventListener('click',()=>$('#detail').close());target.append(a)}}).catch(()=>{});
 });
 function departments(){
  const holder=$('#kdc-department-briefs');if(!holder||!data)return;
  const groups=[['Central Command','Regional coordination, communications and logistics.','COMMAND'],['Training','Recruit assessment and instructor-supervised exercise records.','TRAINING'],['Research & Development','Biological analysis, compatibility and experimental armaments.','RESEARCH'],['KES Crew 07','Civilian recovery and post-clearance records.','RECOVERY']];
  holder.innerHTML=groups.map(([g,desc,tag])=>'<details class="kdc-department"><summary><small>'+tag+'</small><strong>'+safe(g)+'</strong></summary><p>'+safe(desc)+'</p><div class="kdc-linked-grid">'+data.characters.filter(r=>r.group===g).map(r=>'<button type="button" data-kind="person" data-id="'+safe(r.id)+'"><small>'+safe(r.role)+'</small><strong>'+safe(r.name)+' ↗</strong></button>').join('')+'</div>'+(g==='Training'?'<div class="kdc-linked-grid">'+data.divisions.map(([id,name])=>'<button type="button" data-site="TRAIN-'+safe(id)+'">Training district / '+safe(name)+' ↗</button>').join('')+'</div>':g==='Research & Development'?'<p><a href="#archive">Historical specimen archive ↗</a> · <a href="#armaments">Armaments registry ↗</a></p>':g==='KES Crew 07'?'<p><a href="#recovery">Civilian recovery module ↗</a></p>':'<p>See the NKDN and command-outpost map layer for regional monitoring reports.</p>')+'</details>').join('');
 }
 document.addEventListener('kdc:records-ready',departments);if(typeof data!=='undefined'&&data)departments();
})();
