'use strict';
(()=>{
const $=id=>document.getElementById(id),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),esc=v=>String(v??'Not recorded').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const n=v=>v==null?'Not recorded':Number(v).toLocaleString('en-GB'),RM=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const icon=(paths)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
const I={
 back:icon('<path d="m12 19-7-7 7-7M5 12h14"/>'),over:icon('<path d="m12 3 9 5v8l-9 5-9-5V8l9-5Zm0 9v9M3 8l9 5 9-5"/>'),
 street:icon('<path d="M3 20 8 4h8l5 16M12 4v4m0 4v3m0 4v1"/>'),top:icon('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 4v16M4 9h16M15 9v11"/>'),
 gear:icon('<path d="M5 4v16M12 4v16M19 4v16"/><circle cx="5" cy="8" r="2" fill="currentColor"/><circle cx="12" cy="16" r="2" fill="currentColor"/><circle cx="19" cy="10" r="2" fill="currentColor"/>'),
 reset:icon('<path d="M3 12a9 9 0 1 1 2.7 6.4M3 6v6h6"/>'),minus:icon('<path d="M5 12h14"/>'),plus:icon('<path d="M5 12h14M12 5v14"/>'),close:icon('<path d="m6 6 12 12M18 6 6 18"/>'),
 person:icon('<circle cx="12" cy="7" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/>'),pin:icon('<circle cx="12" cy="12" r="7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>')
};
const KEYS={KeyW:'f',KeyS:'b',KeyA:'l',KeyD:'r',ArrowUp:'au',ArrowDown:'ad',ArrowLeft:'al',ArrowRight:'ar',KeyQ:'tl',KeyE:'tr',KeyR:'u',KeyF:'dn',ShiftLeft:'run',ShiftRight:'run'};
const HELP={over:'Drag to orbit · scroll / pinch to zoom · WASD to pan',top:'Drag to rotate · scroll / pinch to zoom · WASD to pan',street:'WASD / arrows move · drag to look · scroll / pinch for optical zoom · Q/E turn · R/F altitude'};
const DEFAULT={damage:true,route:true,personnel:true,vehicles:true,recovery:false,fall:true,labels:true,ambient:true,quality:'auto',speed:1,performanceMonitor:false};
let settings={...DEFAULT};try{const s=JSON.parse(localStorage.getItem('kdc.site-view.v3')||'{}');for(const k of ['damage','route','personnel','vehicles','recovery','fall','labels','ambient','performanceMonitor'])if(typeof s[k]==='boolean')settings[k]=s[k];if(['auto','performance','balanced','high','ultra'].includes(s.quality))settings.quality=s.quality;if(Number.isFinite(s.speed))settings.speed=clamp(s.speed,.5,2);}catch{}
let dlg,run=null,opener=null,busy=false,serial=0,library,records,previousOverflow='',lastDive=false;
const button=(value,label,graphic,cls='')=>'<button type="button" class="'+cls+'" data-v="'+value+'" title="'+label+'" aria-label="'+label+'">'+graphic+'<span>'+label+'</span></button>';
function shell(){
 if(dlg)return;dlg=document.createElement('dialog');dlg.id='nk-site';dlg.className='site-v3';dlg.setAttribute('aria-label','Incident reconstruction');
 dlg.innerHTML='<canvas id="nk-site-canvas" tabindex="0" aria-label="Interactive incident reconstruction. Camera controls available on screen."></canvas><div class="sv-vignette"></div><div id="sv-markers" aria-label="Reconstruction markers"></div>'+
 '<header class="sv-top"><div class="sv-identity sv-glass"><span class="sv-kicker"><i></i> NKIR / SITE RECONSTRUCTION</span><strong id="nk-site-title">Incident site</strong><small id="sv-site-meta">Illustrative geometry · not surveyed</small></div>'+
 '<nav class="sv-views sv-glass" aria-label="Camera mode">'+button('over','Overview',I.over)+button('street','Street',I.street)+button('top','Top-down',I.top)+'</nav>'+
 '<div class="sv-top-actions">'+button('settings','Settings',I.gear,'sv-icon sv-glass')+button('close','Map',I.back,'sv-return sv-glass')+'</div></header>'+
 '<section id="sv-settings" class="sv-settings sv-glass" hidden aria-label="Viewer settings"><div class="sv-panel-title"><strong>View settings</strong>'+button('settings','Close settings',I.close,'sv-icon')+'</div><span class="sv-kicker">ANALYSIS LAYERS</span>'+
 [['damage','Damage zone'],['route','Kaiju route'],['personnel','Individual KDC personnel'],['vehicles','KDC response vehicles'],['recovery','KES / civilian recovery phase'],['fall','Neutralisation / recovery point'],['labels','Screen-space labels'],['ambient','Ambient environment motion'],['performanceMonitor','Performance monitor']].map(([key,label])=>'<label class="sv-switch"><span>'+label+'</span><input type="checkbox" data-setting="'+key+'"><i></i></label>').join('')+
 '<span class="sv-kicker">CAMERA & RENDERING</span><label class="sv-option">Render resolution<select data-setting="quality"><option value="auto">Automatic (adaptive)</option><option value="performance">Performance</option><option value="balanced">Balanced</option><option value="high">High</option><option value="ultra">Ultra</option></select></label><label class="sv-option">Movement speed <output id="sv-speed"></output><input type="range" min=".5" max="2" step=".25" data-setting="speed"></label><button type="button" class="sv-text-btn" data-v="defaults">Restore defaults</button></section>'+
 '<section class="sv-hud sv-glass" aria-label="Incident information"><div class="sv-panel-title"><span class="sv-kicker">INCIDENT OVERVIEW</span><button type="button" class="sv-minimize" data-v="info" aria-expanded="true" aria-label="Collapse incident information">−</button></div><div id="sv-info-body"><div id="nk-site-info" aria-live="polite"></div><div id="sv-selection" hidden></div><div class="sv-source-note">Regional geography informs this illustrative reconstruction; exact buildings, elevations, personnel, formations, vehicles, damage and routes are not archived. Recovery is a separate post-clearance phase.</div></div></section>'+
 '<div class="sv-nav sv-glass">'+button('minus','Zoom out',I.minus,'sv-icon')+button('reset','Reset camera',I.reset,'sv-icon')+button('plus','Zoom in',I.plus,'sv-icon')+'</div>'+
 '<div id="nk-site-pad" class="sv-pad sv-glass" hidden aria-label="Touch movement controls"><button type="button" data-hold="f" aria-label="Move forward">↑</button><button type="button" data-hold="l" aria-label="Move left">←</button><button type="button" data-hold="b" aria-label="Move backward">↓</button><button type="button" data-hold="r" aria-label="Move right">→</button></div>'+
 '<div class="sv-sim" aria-hidden="true"><span>SIMULATION · ILLUSTRATIVE RECONSTRUCTION</span><b id="sv-sim-clock">T+00:00:00</b><span id="sv-sim-seed"></span><span id="sv-render-monitor" hidden></span></div><div class="sv-help"><span id="sv-compass">N</span><small id="nk-site-help">Loading view…</small></div><div class="nk-site-exit sv-exit-meter sv-glass" role="status" hidden><span>Continue zooming out to return to the map</span><i><em></em></i></div>';
 document.body.append(dlg);
 const selectSettings=()=>{dlg.querySelectorAll('[data-setting]').forEach(el=>{const key=el.dataset.setting;if(el.type==='checkbox')el.checked=settings[key];else el.value=settings[key]});$('sv-speed').textContent=Number(settings.speed).toFixed(2)+'×';};
 const save=()=>{try{localStorage.setItem('kdc.site-view.v3',JSON.stringify(settings));}catch{}};
 dlg.addEventListener('input',e=>{const el=e.target,key=el.dataset.setting;if(!key||!(key in DEFAULT))return;run?.stopPlayback?.();settings[key]=el.type==='checkbox'?el.checked:key==='speed'?Number(el.value):el.value;selectSettings();save();run?.applySettings();});
 dlg.addEventListener('click',e=>{
  const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;
  if(v==='close'){if(run)run.leave();else dlg.close();return;}
  if(v==='settings'){const panel=$('sv-settings');panel.hidden=!panel.hidden;dlg.querySelector('.sv-top-actions [data-v=settings]').setAttribute('aria-expanded',String(!panel.hidden));return;}
  if(v==='info'){const panel=$('sv-info-body');panel.hidden=!panel.hidden;b.textContent=panel.hidden?'+':'−';b.setAttribute('aria-expanded',String(!panel.hidden));b.setAttribute('aria-label',panel.hidden?'Expand incident information':'Collapse incident information');return;}
  if(v==='defaults'){run?.stopPlayback?.();settings={...DEFAULT};selectSettings();save();run?.applySettings();return;}
  if(v==='recovery'&&run?.recoveryAvailable){run.stopPlayback?.();settings.recovery=!settings.recovery;selectSettings();save();run.applySettings();return;}
  if(!run)return;
  if(v==='minus')run.zoom(1.18);else if(v==='plus')run.zoom(.85);else if(v==='reset')run.view(run.mode());else if(v==='over'||v==='top'||v==='street')run.view(v);
 });
 const padOn=e=>{const b=e.target.closest('[data-hold]'),k=b?.dataset.hold;if(k&&run){run.pad.add(k);b.setPointerCapture?.(e.pointerId);e.preventDefault();}};
 const padOff=e=>{const k=e.target.closest?.('[data-hold]')?.dataset.hold;if(k&&run)run.pad.delete(k);};
 dlg.addEventListener('pointerdown',padOn);for(const t of ['pointerup','pointercancel','lostpointercapture'])dlg.addEventListener(t,padOff);
 dlg.addEventListener('cancel',e=>{if(!$('sv-settings').hidden){e.preventDefault();$('sv-settings').hidden=true;dlg.querySelector('.sv-top-actions [data-v=settings]').setAttribute('aria-expanded','false');}});
 dlg.addEventListener('close',()=>{
  serial++;busy=false;stop();$('sv-markers').replaceChildren();$('sv-settings').hidden=true;
  dlg.getAnimations().forEach(a=>a.cancel());const map=$('nk-map');map?.getAnimations().forEach(a=>a.cancel());document.documentElement.style.overflow=previousOverflow;
  if(lastDive&&!RM()&&map?.animate){const a=map.animate([{transform:'scale(1.45)',opacity:.3},{transform:'scale(1)',opacity:1}],{duration:480,easing:'cubic-bezier(.2,.75,.3,1)'});a.onfinish=()=>{map.style.transformOrigin='';};}else if(map)map.style.transformOrigin='';
  (opener?.isConnected?opener:map)?.focus?.({preventScroll:true});
 });
 selectSettings();dlg.querySelector('.sv-top-actions [data-v=settings]').setAttribute('aria-expanded','false');
}
function load(){return library||(library=Promise.all([import('./vendor/three.module.min.js'),import('./site-scape.js?v=20261211-r4'),fetch('data/site-geography.json?v=1').then(r=>{if(!r.ok)throw Error('Regional context unavailable');return r.json();}).catch(()=>({profiles:{},unavailable:true})),fetch('data/recruit-field-reports.json?v=1').then(r=>{if(!r.ok)throw Error('Field previews unavailable');return r.json();}).catch(()=>({records:[],profiles:{}})),fetch('data/kdc-facilities.json?v=2').then(r=>{if(!r.ok)throw Error('Facility directory unavailable');return r.json();}).catch(()=>({facilities:[]})),fetch('data/kdc-bases.json?v=20261208-nkir1').then(r=>{if(!r.ok)throw Error('Base directory unavailable');return r.json();}).catch(()=>({bases:[]})),fetch('data/site-designs.json?v=1').then(r=>{if(!r.ok)throw Error('Scene design profiles unavailable');return r.json();}).catch(()=>({profiles:{}}))]).catch(e=>{library=null;throw e;}));}
function stop(){
 if(!run)return;const v=run;run=null;cancelAnimationFrame(v.raf);v.off.forEach(f=>f());const geometry=new Set(),materials=new Set();
 v.scene.traverse(o=>{if(o.geometry)geometry.add(o.geometry);for(const m of [].concat(o.material||[]))materials.add(m);if(o.isInstancedMesh)o.dispose?.();});
 geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());v.scene.traverse(o=>{if(o.isLight&&o.shadow)o.shadow.dispose?.();});v.renderer.dispose();v.renderer.forceContextLoss();
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function open(id,from,opt={}){
 shell();if(busy||dlg.open)return;busy=true;const token=++serial;opener=from;lastDive=Boolean(opt.dive);previousOverflow=document.documentElement.style.overflow;
 const map=$('nk-map'),fx=lastDive&&!RM()&&map?.animate;
 try{
  $('nk-site-title').textContent='Incident '+id;$('sv-site-meta').textContent='Loading reconstruction';$('nk-site-info').textContent='Preparing site geometry…';$('sv-selection').hidden=true;$('sv-info-body').hidden=false;dlg.querySelector('[data-v=info]').textContent='−';dlg.querySelector('[data-v=info]').setAttribute('aria-expanded','true');$('nk-site-pad').hidden=true;$('nk-site-help').textContent='Loading view…';$('sv-markers').replaceChildren();dlg.querySelector('.sv-exit-meter').hidden=true;
  if(fx){map.style.transformOrigin=(opt.origin||[0,0]).join('px ')+'px';map.animate([{transform:'scale(1)',opacity:1},{transform:'scale(2)',opacity:.12}],{duration:500,easing:'ease-in',fill:'forwards'});await sleep(300);}
  if(token!==serial)return;dlg.showModal();document.documentElement.style.overflow='hidden';if(fx)dlg.animate([{opacity:0},{opacity:1}],{duration:350,fill:'backwards'});
  const [T,M,GEO,FIELD,FACILITIES,BASES,DESIGNS]=await load();
  const facility=(FACILITIES.facilities||[]).find(x=>x.id===id),base=facility?(BASES.bases||[]).find(b=>b.division_id===facility.division_id):null;
  let r,S;
  if(facility&&base){
   const F=await import('./facility-scape.js?v=20261211-r3');if(token!==serial||!dlg.open)return;
   r={id,location:facility.type==='training'?base.name+' / '+facility.theme:base.name,year:2038};
   S=F.buildFacility(T,facility,base);
  }else{
   if(!records){const response=await fetch('data/incidents.json?v=20261208-nkir4');if(!response.ok)throw Error('Incident records unavailable');records=(await response.json()).records.concat(FIELD.records||[]);}
   if(token!==serial||!dlg.open)return;r=records.find(x=>x.id===id);if(!r)throw Error('Reconstruction record not found');
   S=M.buildSite(T,r,{...(FIELD.profiles?.[r.id]||GEO.profiles?.[r.id]||{}),design:DESIGNS.profiles?.[r.id]});
  }
  if(token!==serial||!dlg.open)return;
  const old=$('nk-site-canvas'),cv=old.cloneNode(false);old.replaceWith(cv);stop();let renderer;
  for(const antialias of [true,false]){try{renderer=new T.WebGLRenderer({canvas:cv,antialias,alpha:false,powerPreference:'high-performance'});break;}catch{}}
  if(!renderer){const g=new Set(),m=new Set();S.scene.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)m.add(o.material);});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());throw Error('This device could not initialise WebGL. Try closing other graphics-heavy tabs or enabling hardware acceleration.');}
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const walkingSurface=S.walkHeightAt||S.heightAt;
  const cam=new T.PerspectiveCamera(54,Math.max(.3,cv.clientWidth/Math.max(1,cv.clientHeight)),.15,S.half*16),half=S.half,[cx,cz]=S.epi;
  let maxD=M.zoomLimit(S,cam.aspect,.72,.94,cam.fov);
  const o={theta:.72,phi:.94,dist:maxD,tx:cx,tz:cz},w={x:0,y:2.1,z:0,yaw:0,pitch:0};
  const fit=()=>M.zoomLimit(S,cam.aspect,o.theta,o.phi,cam.fov);
  function refit(force=false){const old=maxD,atEdge=o.dist>=old-.05;maxD=fit();o.dist=force||atEdge?maxD:clamp(o.dist,9,maxD);if(force){o.tx=cx;o.tz=cz;}}
  let mode='over',fly=null,leaving=false,out=0,outTimer=0,selected=null,streetZoom=1;
  const tempCamera=new T.PerspectiveCamera();
  const pose=(p,up,t)=>{const c=tempCamera;c.up.set(...up);c.position.set(...p);c.lookAt(...t);c.updateMatrixWorld();return{p:c.position.clone(),q:c.quaternion.clone()};};
  const topPose=()=>{const y=S.heightAt(cx,cz)+2;return pose([cx,y+M.zoomLimit(S,cam.aspect,0,.035,cam.fov),cz+.001],[0,0,-1],[cx,y,cz]);};
  const streetPose=()=>pose([w.x,w.y,w.z],[0,1,0],[w.x+Math.sin(w.yaw)*Math.cos(w.pitch),w.y+Math.sin(w.pitch),w.z+Math.cos(w.yaw)*Math.cos(w.pitch)]);
  const orbitPose=()=>{const a=M.terrainOrbit(S,o.tx,o.tz,o.theta,o.phi,o.dist);return pose(a.position,[0,1,0],a.target);};
  const currentPose=()=>mode==='street'?streetPose():orbitPose();
  const applyCurrent=()=>{cam.up.set(0,1,0);if(mode==='street'){cam.position.set(w.x,w.y,w.z);cam.lookAt(w.x+Math.sin(w.yaw)*Math.cos(w.pitch),w.y+Math.sin(w.pitch),w.z+Math.cos(w.yaw)*Math.cos(w.pitch));}else{const a=M.terrainOrbit(S,o.tx,o.tz,o.theta,o.phi,o.dist);cam.position.set(...a.position);cam.lookAt(...a.target);}cam.updateMatrixWorld();};
  const applyPose=p=>{cam.position.copy(p.p);cam.quaternion.copy(p.q);cam.updateMatrixWorld();};
  const go=(p,duration=420,fromPose={p:cam.position.clone(),q:cam.quaternion.clone()})=>{if(RM()){applyPose(p);fly=null;}else fly={a:fromPose,b:p,start:performance.now(),duration};};
  const updateZoomHelp=()=>{$('nk-site-help').textContent=HELP[mode]+(mode==='street'?' · '+streetZoom.toFixed(1)+'×':'')+' · Esc: exit';};
  const refreshUI=()=>{dlg.querySelectorAll('.sv-views [data-v]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===mode)));updateZoomHelp();$('nk-site-pad').hidden=mode!=='street';};
  function view(v,animate=true){
   if(leaving)return;mode=v;fly=null;session.held.clear();session.pad.clear();streetZoom=1;cam.zoom=1;cam.updateProjectionMatrix();out=0;meter.hidden=true;clearTimeout(outTimer);
   if(v==='street'){
    const fx=S.epi[0],fz=S.epi[1],lanes=S.xLines.filter(a=>a<S.coast-8);let x=lanes.length?lanes.reduce((a,b)=>Math.abs(a-fx)<Math.abs(b-fx)?a:b):0,z=clamp(fz+30,-half+12,half-12);
    if(S.streetStart){[x,z]=S.streetStart;}else if(S.sea){x=fx-24;z=fz+34;}else if(S.kind==='coastal'&&fx>S.coast){x=S.coast-8;z=fz+28;}
    else if(['agricultural','woodland','rural'].includes(S.kind)){x=0;z=clamp(fz+28,-half+12,half-12);}
    Object.assign(w,{x,y:S.sea?7:walkingSurface(x,z)+2.1,z,yaw:Math.atan2(fx-x,fz-z),pitch:S.sea?-.12:0});
   }else {Object.assign(o,{theta:v==='top'?0:.72,phi:v==='top'?.035:.94,tx:cx,tz:cz});refit(true);}
   refreshUI();if(animate)go(currentPose());else applyPose(currentPose());
  }
  function resize(){const width=cv.clientWidth,height=cv.clientHeight;if(!width||!height)return;renderer.setSize(width,height,false);const aspect=width/height;if(Math.abs(cam.aspect-aspect)>.0001){cam.aspect=aspect;cam.updateProjectionMatrix();refit();}}
  let activeQuality='',qualityTier=2,phaseStep=-1,phaseT=0,phaseGlide=null,phasePlaying=false,phaseLast=0,frameSum=0,frameCount=0,qualitySamples=0,lastFps=0,contextLost=false;
  const tierNames=['Performance','Balanced','High','Ultra'];
  const phaseNames=['Emergence','Response','Suppression','Recovery'];
  const phaseMax=S.recovery.available?3:2;
  function setTier(tier){qualityTier=Math.max(0,Math.min(3,tier));const dpr=Math.min(window.devicePixelRatio||1,[.8,1,1.5,2][qualityTier]);renderer.setPixelRatio(dpr);renderer.shadowMap.enabled=qualityTier>=2;const res=qualityTier===3?2048:1024;if(S.sun.shadow.mapSize.x!==res){S.sun.shadow.map?.dispose();S.sun.shadow.map=null;S.sun.shadow.mapSize.set(res,res);}renderer.shadowMap.needsUpdate=true;resize();}
  function recoveryActive(){return S.recovery.available&&(phaseStep>=0?phaseStep===3:settings.recovery);}
  function layerVisible(key){if(facility||phaseStep<0)return settings[key];if(key==='route')return phaseStep<=2;if(key==='damage')return phaseStep>=2;if(key==='fall')return phaseStep>=2;if(key==='personnel'||key==='vehicles')return phaseStep===1||phaseStep===2;return settings[key];}
  function memberVisible(p){return p.kind==='recovery-member'?recoveryActive():layerVisible('personnel')&&!recoveryActive();}
  // ---- Continuous phase timeline ---------------------------------------------------------------
  // phaseT runs from 0 to phaseMax; Emergence, Response, Suppression and Recovery sit on the whole numbers and
  // everything between is interpolated: the route is drawn and the damage swept along it, personnel and vehicles
  // fade in, then the recovery crews fade in. phaseStep is the nearest whole phase (labels, panels, selection).
  const PHASE_RES=30,PHASE_SECONDS=3.2;
  const ease=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x);};
  const matBase=new Map(),rootMats=new WeakMap(),rootK=new WeakMap();
  let tlActive=false,tlLine=null,tlLineCount=0,tlRouteItems=null,tlDamage=null;
  const put=(el,prop,v)=>{if(el&&el[prop]!==v)el[prop]=v;};
  function matsOf(root){let list=rootMats.get(root);if(list)return list;const set=new Set();root.traverse(o=>{const m=o.material;if(!m)return;for(const x of Array.isArray(m)?m:[m])set.add(x);});list=[...set];for(const m of list)if(!matBase.has(m))matBase.set(m,{o:m.opacity,t:m.transparent});rootMats.set(root,list);return list;}
  function fadeMats(root,k){for(const m of matsOf(root)){const b=matBase.get(m);m.opacity=b.o*k;if(k<1&&!m.transparent){m.transparent=true;m.needsUpdate=true;}}}
  function fadeRoot(root,k){if(!root||rootK.get(root)===k)return false;rootK.set(root,k);const was=root.visible;root.visible=k>.004;root.userData.tl=k;if(root.visible)fadeMats(root,k);return was!==root.visible;}
  function timelineParts(){
   if(tlRouteItems)return;
   tlLine=S.routeLayer.children.find(o=>o.isLine)||null;tlLineCount=tlLine?tlLine.geometry.attributes.position.count:0;
   tlRouteItems=S.routeLayer.children.filter(o=>!o.isLine&&o.userData&&o.userData.frac!==undefined);
   tlDamage=[];S.damageLayer.traverse(o=>{if(o.userData&&o.userData.frac!==undefined)tlDamage.push(o);});
   for(const o of tlDamage)if(o.userData.fade&&o.material&&!matBase.has(o.material))matBase.set(o.material,{o:o.material.opacity,t:o.material.transparent});
  }
  function applyTimeline(){
   if(facility||phaseStep<0)return;
   tlActive=true;timelineParts();
   const t=phaseT,rec=S.recovery.available;let flip=false;
   const routeK=rec?1-ease(2.1,3,t):1,progress=ease(0,1.9,t),edge=ease(1.25,2.35,t)*1.12;
   const persK=ease(.5,1.15,t)*(rec?1-ease(2.25,3,t):1),recK=rec?ease(2.45,3,t):0,fallK=ease(1.6,2.2,t);
   // route: drawn from the emergence point toward the neutralisation point, then fading as recovery begins
   if(tlLine)tlLine.geometry.setDrawRange(0,Math.max(2,Math.ceil(tlLineCount*progress)));
   for(const a of tlRouteItems)a.visible=routeK>.004&&a.userData.frac<=progress;
   const routeWas=S.routeLayer.visible;S.routeLayer.visible=routeK>.004;if(S.routeLayer.visible){fadeMats(S.routeLayer,routeK);for(const a of tlRouteItems)a.visible=a.userData.frac<=progress;}flip=flip||routeWas!==S.routeLayer.visible;
   // damage: swept along the route behind the advancing kaiju
   const dmgWas=S.damageLayer.visible;S.damageLayer.visible=edge>.004;flip=flip||dmgWas!==S.damageLayer.visible;
   for(const o of tlDamage){const k=clamp((edge-o.userData.frac)/.1,0,1),u=o.userData;
    if(u.pop)o.visible=k>=.5;
    else if(u.fade){o.visible=k>.004;if(o.visible&&o.material)o.material.opacity=matBase.get(o.material).o*k;}
    else{o.visible=k>.004;o.scale.setScalar(Math.max(k,.001));}}
   flip=fadeRoot(S.personnelLayer,persK)||flip;flip=fadeRoot(S.vehicleLayer,persK)||flip;flip=fadeRoot(S.recoveryLayer,recK)||flip;
   for(const p of S.markers){const o=p.object;if(!o||p.kind==='facility')continue;
    if(p.kind==='emergence'){o.visible=routeK>.004;o.userData.tl=routeK;}
    else if(p.kind==='wreck'){o.visible=edge>=1.02;o.userData.tl=1;}
    else if(p.kind==='fall')fadeRoot(o,fallK);
    else if(p.kind==='recovery')fadeRoot(o,recK);
    else fadeRoot(o,persK);}
   if(flip)renderer.shadowMap.needsUpdate=true;
  }
  function releaseTimeline(){
   if(!tlActive)return;tlActive=false;
   for(const [m,b] of matBase){m.opacity=b.o;if(m.transparent!==b.t){m.transparent=b.t;m.needsUpdate=true;}}
   if(tlLine)tlLine.geometry.setDrawRange(0,Infinity);
   for(const a of tlRouteItems||[])a.visible=true;
   for(const o of tlDamage||[]){o.visible=true;if(!o.userData.pop&&!o.userData.fade)o.scale.set(1,1,1);}
   for(const root of [S.personnelLayer,S.vehicleLayer,S.recoveryLayer,...S.markers.map(p=>p.object)])if(root){root.userData.tl=undefined;rootK.delete(root);}
   renderer.shadowMap.needsUpdate=true;
  }
  const phaseText=()=>phaseStep<0?'Manual layers':phaseNames[phaseStep]+' · '+Math.round(phaseT/phaseMax*100)+'%';
  function syncPlayback(){
   const panel=$('sv-playback');if(!panel)return;const range=$('sv-phase-range'),text=phaseText();
   put(range,'max',String(phaseMax*PHASE_RES));put(range,'value',String(Math.round(phaseT*PHASE_RES)));put(range,'disabled',false);range.setAttribute('aria-valuetext',text);
   put($('sv-phase-label'),'textContent',text);
   put($('sv-phase-play'),'textContent',phasePlaying?'Pause':phaseStep<0?'Play phases':phaseT>=phaseMax-.001?'Replay':'Play');$('sv-phase-play').setAttribute('aria-pressed',String(phasePlaying));
   put($('sv-phase-exit'),'disabled',phaseStep<0);
   panel.querySelectorAll('[data-phase]').forEach(b=>b.setAttribute('aria-pressed',String(phaseStep===+b.dataset.phase)));
  }
  function setPhaseT(t){const before=phaseStep;phaseT=clamp(t,0,phaseMax);phaseStep=Math.round(phaseT);syncPlayback();if(before!==phaseStep)applySettings();else applyTimeline();}
  function setPhase(step){phaseGlide=null;setPhaseT(step);}
  function glideTo(step){phasePlaying=false;if(reducedMotion.matches||Math.abs(step-phaseT)<.01){setPhase(step);return;}if(phaseStep<0)setPhaseT(phaseT);phaseGlide={from:phaseT,to:step,start:performance.now(),dur:Math.max(380,Math.min(1200,Math.abs(step-phaseT)*480))};syncPlayback();}
  function stopPlayback(){phasePlaying=false;phaseGlide=null;phaseStep=-1;syncPlayback();}
  function updatePlayback(now){
   if(phaseGlide){const g=phaseGlide,x=clamp((now-g.start)/g.dur,0,1);setPhaseT(g.from+(g.to-g.from)*x*x*(3-2*x));if(x>=1)phaseGlide=null;return;}
   if(!phasePlaying){phaseLast=now;return;}
   if(reducedMotion.matches){if(now-phaseLast<2800)return;phaseLast=now;if(phaseT>=phaseMax-.001){phasePlaying=false;syncPlayback();return;}setPhaseT(Math.min(phaseMax,Math.floor(phaseT+.001)+1));return;}
   const dt=clamp((now-phaseLast)/1000,0,.1);phaseLast=now;
   const next=phaseT+dt/PHASE_SECONDS;
   if(next>=phaseMax){setPhaseT(phaseMax);phasePlaying=false;syncPlayback();return;}
   setPhaseT(next);
  }
  function sampleQuality(ms){if(ms<3||ms>250)return;frameSum+=ms;frameCount++;if(frameSum<1500)return;lastFps=Math.round(1000*frameCount/frameSum);frameSum=0;frameCount=0;const monitor=$('sv-render-monitor');if(monitor){monitor.hidden=!settings.performanceMonitor;monitor.textContent=lastFps+' FPS · '+tierNames[qualityTier].toUpperCase()+' · '+renderer.getPixelRatio().toFixed(2)+'×';}if(settings.quality!=='auto')return;if(lastFps<40&&qualityTier>0){qualitySamples=0;setTier(qualityTier-1);}else if(lastFps>57&&qualityTier<2){if(++qualitySamples>=3){qualitySamples=0;setTier(qualityTier+1);}}else qualitySamples=0;}
  function applySettings(){
   const recovering=recoveryActive();
   S.damageLayer.visible=layerVisible('damage');S.routeLayer.visible=layerVisible('route');
   S.personnelLayer.visible=layerVisible('personnel')&&!recovering;S.vehicleLayer.visible=layerVisible('vehicles')&&!recovering;S.recoveryLayer.visible=recovering;
   for(const p of S.markers)p.object.visible=p.kind==='facility'?true:p.kind==='fall'?layerVisible('fall'):p.kind==='emergence'?layerVisible('route'):p.kind==='wreck'?layerVisible('damage'):p.kind==='recovery'?recovering:layerVisible('personnel')&&!recovering;
   const phase=$('nk-site-info').querySelector('.sv-phase-btn'),kdc=$('nk-site-info').querySelector('.sv-kdc-phase'),recovery=$('nk-site-info').querySelector('.sv-recovery-phase');
   if(phase){phase.disabled=!S.recovery.available;phase.setAttribute('aria-pressed',String(recovering));phase.textContent=recovering?'Return to suppression view':S.recovery.available?(S.recovery.isKES?'Show KES recovery':'Show civilian recovery'):'Recovery authority not recorded';}
   if(kdc)kdc.hidden=recovering;if(recovery)recovery.hidden=!recovering;
   const control=dlg.querySelector('[data-setting=recovery]');if(control){control.disabled=!S.recovery.available;control.checked=recovering;}
   for(const key of ['damage','route','personnel','vehicles','fall']){const el=dlg.querySelector('[data-setting='+key+']');if(el)el.disabled=!!facility;}
   if(activeQuality!==settings.quality){activeQuality=settings.quality;qualitySamples=0;frameSum=0;frameCount=0;setTier(({performance:0,balanced:1,high:2,ultra:3,auto:2})[activeQuality]??2);}
   $('sv-render-monitor').hidden=!settings.performanceMonitor;
   if(!facility){if(phaseStep>=0)applyTimeline();else releaseTimeline();}
   renderer.shadowMap.needsUpdate=true;
   if(selected&&!((selected.kind==='member'||selected.kind==='recovery-member')?memberVisible(selected):selected.object.visible)){selected=null;$('sv-selection').hidden=true;highlight.visible=false;labelButtons.forEach(({b})=>b.setAttribute('aria-pressed','false'));}
  }
  const session={off:[],raf:0,renderer,scene:S.scene,held:new Set(),pad:new Set(),view,mode:()=>mode,zoom,leave,applySettings,stopPlayback,recoveryAvailable:S.recovery.available};run=session;
  const labels=$('sv-markers'),labelButtons=[];
  const highlight=new T.Mesh(new T.RingGeometry(.64,.86,32),new T.MeshBasicMaterial({color:0xffd166,side:T.DoubleSide,depthTest:false,depthWrite:false}));highlight.rotation.x=-Math.PI/2;highlight.renderOrder=10;highlight.visible=false;S.scene.add(highlight);
  function selectMarker(p){
   if(leaving)return;selected=p;highlight.visible=false;$('sv-selection').hidden=false;
   $('sv-selection').innerHTML='<div class="sv-selected-tag">'+(p.kind==='facility'?'FICTIONAL FACILITY MARKER':['fall','emergence','wreck'].includes(p.kind)?'ILLUSTRATIVE SITE MARKER':p.kind==='recovery'?'POST-CLEARANCE RECOVERY':'RECORDED RESPONSE UNIT')+'</div><strong>'+esc(p.name)+'</strong><small>'+esc(p.source)+'</small><span>'+(p.kind==='fall'?'Recorded neutralisations: '+n(p.count):['emergence','wreck','facility'].includes(p.kind)?'Reconstructed position only':n(p.count)+' modelled personnel'+(p.squadCount?' · '+n(p.squadCount)+' modelled squads':'')+' · representative detachment only')+'</span>';
   labelButtons.forEach(({p:q,b})=>b.setAttribute('aria-pressed',String(q===p)));
   if(mode!=='street'){o.tx=p.x;o.tz=p.z;o.dist=clamp(o.dist,9,Math.max(9,maxD*.43));go(currentPose());}
  }
  function selectMember(p){
   if(leaving||!memberVisible(p))return;selected=p;highlight.position.set(p.x,p.y+.13,p.z);highlight.visible=true;
   $('sv-selection').hidden=false;$('sv-selection').innerHTML='<div class="sv-selected-tag">MODELLED INDIVIDUAL</div><strong>'+esc(p.name)+'</strong><small>'+esc(p.unit)+'</small><span>'+esc(p.source)+'</span>';
   labelButtons.forEach(({b})=>b.setAttribute('aria-pressed','false'));
   if(mode!=='street'){o.tx=p.x;o.tz=p.z;o.dist=clamp(o.dist,Math.min(16,maxD),Math.min(33,maxD));go(currentPose());}
  }
  for(const p of S.markers){
   const b=document.createElement('button');b.type='button';b.className='sv-marker '+(p.kind==='facility'?'sv-marker-facility':p.kind==='fall'?'sv-marker-fall':p.kind==='emergence'?'sv-marker-emergence':p.kind==='wreck'?'sv-marker-wreck':p.kind==='recovery'?'sv-marker-recovery':'sv-marker-unit');b.hidden=true;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',p.name+(['personnel','recovery'].includes(p.kind)?', '+p.count+' illustrative personnel':', illustrative location'));
   b.innerHTML=(['fall','emergence','wreck','facility'].includes(p.kind)?I.pin:I.person)+'<span><strong>'+esc(p.kind==='fall'?(S.historical?'Recovery point':'Kaiju fall area'):p.name)+'</strong><small>'+(['fall','emergence','wreck','facility'].includes(p.kind)?'Illustrative position':p.kind==='recovery'?n(p.count)+' recovery personnel':n(p.count)+' modelled personnel')+'</small></span>';
   b.addEventListener('click',()=>selectMarker(p));labels.append(b);labelButtons.push({p,b});
  }
  const projected=new T.Vector3(),heading=new T.Vector3(),occupied=[];
  function projectLabels(){
   occupied.length=0;const width=cv.clientWidth,height=cv.clientHeight;
   for(const {p,b} of labelButtons){
    projected.copy(p.anchor).project(cam);const x=(projected.x*.5+.5)*width,y=(.5-projected.y*.5)*height;
    const valid=settings.labels&&p.object.visible&&projected.z>=-1&&projected.z<=1&&x>=24&&x<=width-24&&y>=30&&y<=height-24;
    const overlap=occupied.some(q=>Math.abs(q.x-x)<112&&Math.abs(q.y-y)<42);
    b.hidden=!valid||(overlap&&p!==selected);if(!b.hidden){b.style.left=x+'px';b.style.top=y+'px';b.style.opacity=p.object.userData.tl===undefined?'':String(p.object.userData.tl);occupied.push({x,y});}
   }
   cam.getWorldDirection(heading);const angle=(Math.atan2(heading.x,-heading.z)*180/Math.PI+S.northOffset+720)%360;$('sv-compass').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(angle/45)%8]+' '+Math.round(angle)%360+'°';
  }
  const c=S.counts,total=S.members.length,groups=S.formations.filter(f=>!f.maritime&&f.slots.some(a=>a.kind==='member')).length;
  const environment=({'metro':'Metropolitan district','metro-coast':'Metropolitan waterfront','city':'City district','city-coast':'Urban waterfront','harbour':'Port / industrial waterfront','coastal-town':'Coastal settlement','marine':'Offshore waters','industrial':'Industrial district','suburban':'Suburban neighbourhood','town':'Regional town','rural':'Rural settlement','mountainous':'Mountainous uplands','hills':'Rolling hills / wooded slopes','woodland':'Woodland','agricultural':'Agricultural countryside'})[S.landscape]||S.kind.replace(/^./,c=>c.toUpperCase());
  const assetCounts=Object.entries(S.vehicles.reduce((a,v)=>(a[v.kind]=(a[v.kind]||0)+1,a),{}));
  const recoveryAssets=Object.entries(S.recovery.vehicles.reduce((a,v)=>(a[v.kind]=(a[v.kind]||0)+1,a),{}));
  $('nk-site-title').textContent=r.location;$('sv-site-meta').textContent=r.id+' · '+(r.date||r.year)+' · '+environment+(r.preview?' · FIELD PREVIEW':'')+' · '+(r.fortitude==null?'Fortitude unknown':'F '+r.fortitude.toFixed(1));
  dlg.querySelector('.sv-identity .sv-kicker').innerHTML='<i></i> '+(facility?'KDC / FACILITY RECONSTRUCTION':'NKIR / SITE RECONSTRUCTION');
  dlg.querySelector('.sv-hud .sv-panel-title .sv-kicker').textContent=facility?'FACILITY OVERVIEW':'INCIDENT OVERVIEW';
  dlg.querySelector('.sv-source-note').textContent=facility?'Fictional concept architecture and regional landscape. Not a surveyed installation, security plan or active exercise.':'Regional geography informs this illustrative reconstruction; exact buildings, elevations, personnel, formations, vehicles, damage and routes are not archived. Recovery is a separate post-clearance phase.';
  if(facility){
   $('sv-site-meta').textContent=facility.id+' · '+base.area+' · '+(facility.type==='training'?'RESTRICTED EXERCISE AREA':'DIVISION '+base.division_id);
   $('nk-site-info').innerHTML='<div class="sv-geo-context"><small>PUBLIC ARCHITECTURAL OVERVIEW</small><b>'+esc(facility.theme)+'</b><span>'+esc(facility.description)+'</span></div>'+
   (facility.type==='training'?'<div class="sv-training"><small>RESTRICTED LIVE TRAINING</small><b>Maximum Fortitude 5.0</b><span>Ordinary exercises use minor captured specimens. Higher-fortitude exercises require separate approval and instructor supervision.</span><small>Empty exercise scene; no live specimen or containment details displayed.</small></div>':'<div class="sv-geo-context"><small>DIVISION RESPONSIBILITY</small><b>'+esc(base.role)+'</b><span>Unique stylised campus inspired by KDC concept architecture.</span></div>')+
   (S.campusStats?'<div class="sv-geo-context"><small>CAMPUS ARCHITECTURE</small><b>'+esc(S.campusStats.layout)+'</b><span>'+n(S.campusStats.buildings)+' principal buildings · '+n(S.campusStats.gardens)+' landscaped gardens · '+n(S.campusStats.trees)+' modelled campus trees</span><span>Pedestrian pathways, practice-range scenery and NKDN sensor pavilion.</span></div>':'')+
   '<div class="sv-geo-context"><small>EXPLORE THE RECONSTRUCTION</small><span>Overview fits the larger campus. Street and top-down controls are available.</span></div>'+S.markers.map(p=>'<button type="button" class="sv-unit-link" data-facility-focus="'+esc(p.id)+'"><span>'+esc(p.name)+'</span><b>↗</b></button>').join('');
  }else $('nk-site-info').innerHTML='<div class="sv-stats"><div><small>FORTITUDE</small><b>'+esc(r.fortitude==null?'—':r.fortitude.toFixed(1))+'</b></div><div><small>NEUTRALISED</small><b>'+esc(r.neutralised_count??'—')+'</b></div><div><small>RESPONSE UNITS</small><b>'+S.positions.length+'</b></div></div>'+
   '<div class="sv-legend"><span><i class="sv-ok"></i>'+c.ok+' intact</span><span><i class="sv-hit"></i>'+c.hit+' damaged</span><span><i class="sv-ruin"></i>'+c.ruin+' collapsed</span></div><small class="sv-muted">Generated structures, not archived building totals.</small>'+
   '<div class="sv-geo-context"><small>LOCAL RECONSTRUCTION</small><b>'+esc(environment)+'</b><span>'+esc(S.context.source==='regional map polygons'?'Regional urban areas and coastline inform the reconstruction.':'Archived environment only; regional coordinate context unavailable.')+'</span>'+(r.domain==='coastal'&&S.shoreType==='inland'?'<span>Coastal-region record · inland scene. The shoreline is outside the reconstructed district.</span>':'')+(S.coastMetres!=null?'<span>Approximate regional shoreline distance: '+(S.coastMetres/1000).toFixed(1)+' km (coarse map data).</span>':'')+(S.reliefRange>8?'<span>Generated local relief: '+n(Math.round(S.reliefRange))+' m · procedural 3D elevation, not a surveyed altitude.</span>':'')+'</div>'+
   (S.design?'<div class="sv-geo-context sv-local-design"><small>INDIVIDUAL SITE MODEL '+esc(String(S.design.recordIndex||'').padStart(3,'0'))+'</small><b>'+esc(S.design.title)+'</b><span>'+esc(S.design.locationBasis||'Regional setting only')+'</span><span>Visual setting: '+esc(S.design.atmosphere)+' · '+esc(S.design.era||'period-informed')+' architecture</span>'+(S.siteFeatures.length?'<div class="sv-scene-features">'+S.siteFeatures.map(f=>'<span>'+esc(f)+'</span>').join('')+'</div>':'')+'<small>Persistent modelled environment; lighting and scenery are illustrative.</small></div>':'')+
   (r.training?'<div class="sv-training"><small>'+(r.training.conditional?'CONDITIONAL LATER-STORY PREVIEW':'2038 POST-ENLISTMENT PREVIEW')+'</small><b>'+esc(r.training.squad)+'</b><span>Supervisor: '+esc(r.training.trainer)+'</span><span>'+r.training.members.map(p=>esc(p.name)).join(' · ')+'</span><span>'+esc(r.training.numberedNote)+'</span><small>Not a fixed story event. Select individual figures to view names.</small></div>':'')+
   '<div class="sv-phase"><small>RECONSTRUCTION PHASE</small><button type="button" class="sv-phase-btn" data-v="recovery" aria-pressed="false">'+(S.recovery.available?(S.recovery.isKES?'Show KES recovery':'Show civilian recovery'):'Recovery authority not recorded')+'</button></div>'+
   '<div class="sv-kdc-phase"><div class="sv-responders">'+(S.positions.length?'<b>'+n(total)+' modelled personnel</b><small>'+(groups?n(groups)+' modelled squads · ':'')+'Each cyan figure represents one individual. Select a unit or individual marker.</small>'+S.positions.map(p=>'<button type="button" class="sv-unit-link" data-unit="'+esc(p.id)+'"><span>'+esc(p.name)+'</span><b>'+n(p.count)+'</b></button>').join(''):'<b>Response headcount unavailable</b><small>No recorded division / response unit to reconstruct.</small>')+'</div>'+
   (assetCounts.length?'<div class="sv-assets"><small>MODELLED RESPONSE ASSETS</small>'+assetCounts.map(([name,count])=>'<span>'+esc(name)+' <b>'+n(count)+'</b></span>').join('')+'</div>':'')+
   '</div><div class="sv-recovery-phase" hidden><div class="sv-responders sv-civilian"><b>'+n(S.recovery.members.length)+' modelled recovery personnel</b><small>'+esc(S.recovery.authority||'Not recorded')+' · post-clearance work</small>'+(S.recovery.point?'<button type="button" class="sv-unit-link" data-unit="recovery"><span>Recovery team</span><b>'+n(S.recovery.members.length)+'</b></button>':'')+'</div>'+
   (recoveryAssets.length?'<div class="sv-assets"><small>MODELLED RECOVERY ASSETS</small>'+recoveryAssets.map(([name,count])=>'<span>'+esc(name)+' <b>'+n(count)+'</b></span>').join('')+'</div>':'')+'</div>'+
   (!S.historical?'<div class="sv-route-key"><i></i><small>Amber arrows · modelled emergence to neutralisation</small></div><div class="sv-route-summary"><small>ILLUSTRATIVE MOVEMENT</small><b>'+n(Math.round(S.routeDistance))+' m along route</b><span>'+n(Math.round(S.endpointDistance))+' m between emergence and neutralisation</span><span>Recorded initial response: '+(S.observedTime?Math.floor(r.response_seconds/60)+'m '+Math.round(r.response_seconds%60)+'s':'Not recorded')+'</span><div class="sv-route-actions"><button type="button" data-route-focus="emergence">Emergence</button><button type="button" data-route-focus="midpoint">Along route</button><button type="button" data-route-focus="fall">Neutralisation</button></div><small>Scene distances are illustrative, not measured archival tracks.</small></div>':'')+
   (S.waterFeatures?.length?'<div class="sv-geo-context"><small>NATURAL FEATURES</small><b>'+esc(S.waterFeatures.map(w=>w.name||w).join(' · '))+'</b>'+(S.bridges?.length?'<span>'+n(S.bridges.length)+' modelled bridge'+(S.bridges.length===1?'':'s')+' · terrain-following roads and graded approaches.</span>':'')+'<span>Illustrative regional waterways and relief; not surveyed lake or river boundaries.</span></div>':'')+
   (S.wreckCount?'<div class="sv-geo-context"><b>'+n(S.wreckCount)+' illustrative submerged vessel'+(S.wreckCount===1?'':'s')+'</b><span>Maritime damage prop only; sinking not confirmed by the archive.</span></div>':'')+
   '<div class="sv-recorded"><span>Recorded displaced <b>'+esc(n(r.displaced))+'</b></span><span>Recorded responder casualties <b>'+esc(r.responder_fatalities==null||r.responder_injuries==null?'Not recorded':n(r.responder_fatalities+r.responder_injuries))+'</b></span></div>';
  if(!facility){
   const playback=document.createElement('section');playback.id='sv-playback';playback.className='sv-playback';playback.innerHTML='<small>ILLUSTRATIVE PHASE PLAYBACK</small><strong id="sv-phase-label">Manual layers</strong><div class="sv-phase-track"><input type="range" id="sv-phase-range" min="0" max="'+phaseMax*PHASE_RES+'" value="0" step="1" aria-label="Reconstruction phase timeline"><div class="sv-phase-ticks">'+phaseNames.slice(0,phaseMax+1).map((name,i)=>'<button type="button" data-phase="'+i+'" aria-pressed="false" style="left:'+(i/phaseMax*100)+'%">'+name+'</button>').join('')+'</div></div><div><button type="button" id="sv-phase-play" aria-pressed="false">Play phases</button><button type="button" id="sv-phase-exit" disabled>Manual view</button></div><p>Drag the timeline or press play: the route, damage, personnel and recovery layers appear gradually. This is not an exact recording. Existing structural damage remains illustrative.</p>';
   $('nk-site-info').prepend(playback);
   $('sv-phase-play').addEventListener('click',()=>{phaseGlide=null;if(phasePlaying){phasePlaying=false;syncPlayback();return;}if(phaseStep<0||phaseT>=phaseMax-.001)setPhase(0);phasePlaying=true;phaseLast=performance.now();syncPlayback();});
   $('sv-phase-range').addEventListener('input',e=>{phasePlaying=false;setPhase(+e.target.value/PHASE_RES);});
   playback.querySelector('.sv-phase-ticks').addEventListener('click',e=>{const b=e.target.closest('[data-phase]');if(b)glideTo(+b.dataset.phase);});
   $('sv-phase-exit').addEventListener('click',()=>{stopPlayback();applySettings();});
  }
  const hold=k=>session.held.has(k)||session.pad.has(k);
  function move(dt){
   const f=(hold('f')||mode==='street'&&hold('au')?1:0)-(hold('b')||mode==='street'&&hold('ad')?1:0),s=(hold('r')||mode==='street'&&hold('ar')?1:0)-(hold('l')||mode==='street'&&hold('al')?1:0),speed=(hold('run')?2.4:1)*settings.speed*dt;
   if(mode==='street'){
    w.yaw+=((hold('tl')?1:0)-(hold('tr')?1:0))*1.5*dt;
    const groundBefore=walkingSurface(w.x,w.z);
    w.x=clamp(w.x+(Math.sin(w.yaw)*f-Math.cos(w.yaw)*s)*13*speed,-half-20,half+20);
    w.z=clamp(w.z+(Math.cos(w.yaw)*f+Math.sin(w.yaw)*s)*13*speed,-half-20,half+20);
    const groundAfter=walkingSurface(w.x,w.z);w.y=clamp(w.y+groundAfter-groundBefore+((hold('u')?1:0)-(hold('dn')?1:0))*13*speed,groundAfter+1.8,groundAfter+100);
   }else{
    const yaw=((hold('ar')?1:0)-(hold('al')?1:0))*1.2*dt,tilt=((hold('au')?1:0)-(hold('ad')?1:0))*.8*dt;if(yaw||tilt){o.theta-=yaw;o.phi=clamp(o.phi-tilt,.035,1.52);refit();}
    o.tx=clamp(o.tx+(-Math.sin(o.theta)*f+Math.cos(o.theta)*s)*28*speed,-half,half);o.tz=clamp(o.tz+(-Math.cos(o.theta)*f-Math.sin(o.theta)*s)*28*speed,-half,half);
   }
  }
  function leave(){
   if(leaving)return;leaving=true;lastDive=true;session.held.clear();session.pad.clear();fly=null;
   if(RM()||!dlg.animate){dlg.close();return;}
   go(topPose(),540);const a=dlg.animate([{opacity:1},{opacity:0}],{duration:540,easing:'ease-in',fill:'forwards'});a.onfinish=()=>{if(dlg.open)dlg.close();};
  }
  const meter=dlg.querySelector('.sv-exit-meter');
  function push(f,edge){if(!edge||f<=1){out=0;meter.hidden=true;clearTimeout(outTimer);return;}out+=Math.log(f);meter.hidden=false;meter.querySelector('em').style.width=Math.min(100,out/1.1*100)+'%';clearTimeout(outTimer);outTimer=setTimeout(()=>{out=0;meter.hidden=true;},1100);if(out>=1.1){meter.hidden=true;leave();}}
  function zoom(f){if(leaving)return;fly=null;if(mode==='street'){const wasAtEdge=streetZoom<=1.001;streetZoom=clamp(streetZoom/f,1,1.8);cam.zoom=streetZoom;cam.updateProjectionMatrix();updateZoomHelp();push(f,wasAtEdge&&streetZoom<=1.001);}else{const wasAtEdge=o.dist>=maxD-.05;o.dist=clamp(o.dist*f,9,maxD);/* Retain the explored position at the close zoom limit. */push(f,wasAtEdge&&o.dist>=maxD-.05);}}
  function look(dx,dy){if(leaving)return;fly=null;if(mode==='street'){w.yaw-=dx*.0048;w.pitch=clamp(w.pitch-dy*.004,-1.25,1.25);}else{o.theta-=dx*.005;o.phi=clamp(o.phi-dy*.005,.035,1.52);refit();}}
  const on=(target,type,fn,options)=>{target.addEventListener(type,fn,options);session.off.push(()=>target.removeEventListener(type,fn,options));};
  const points=new Map();let gap=0,clickStart=null;
  const ray=new T.Raycaster(),mouse=new T.Vector2();
  function pickMember(e){const meshes=recoveryActive()?S.recoveryHitMeshes:layerVisible('personnel')?S.hitMeshes:[];if(leaving||!meshes.length)return;const rect=cv.getBoundingClientRect();if(!rect.width||!rect.height)return;mouse.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(mouse,cam);const hit=ray.intersectObjects(meshes,false)[0];if(hit){const p=hit.object.userData.members[hit.instanceId];if(p)selectMember(p);}}
  on($('nk-site-info'),'click',e=>{const facilityFocus=e.target.closest('[data-facility-focus]')?.dataset.facilityFocus;if(facilityFocus){const p=S.markers.find(m=>m.id===facilityFocus);if(p){if(mode==='street')view('over',false);selectMarker(p);}return;}const focus=e.target.closest('[data-route-focus]')?.dataset.routeFocus;if(focus&&!leaving){
    const target=focus==='emergence'?S.route[0]:focus==='fall'?S.fall:S.route[Math.floor(S.route.length/2)];
    if(mode==='street')view('over',false);
    o.tx=target.x;o.tz=target.z;o.dist=clamp(o.dist,12,maxD);go(currentPose());return;
   }const id=e.target.closest('[data-unit]')?.dataset.unit,p=id==='recovery'?S.recovery.point:S.positions.find(x=>x.id===id);if(p&&p.object.visible)selectMarker(p);});
  on(cv,'pointerdown',e=>{if(leaving)return;points.set(e.pointerId,[e.clientX,e.clientY]);clickStart=points.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;gap=0;cv.setPointerCapture(e.pointerId);cv.classList.add('is-dragging');});
  on(cv,'pointermove',e=>{const p=points.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];if(clickStart&&Math.hypot(e.clientX-clickStart.x,e.clientY-clickStart.y)>5)clickStart=null;points.set(e.pointerId,[e.clientX,e.clientY]);if(points.size===2){const[a,b]=[...points.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap>1&&g>1)zoom(gap/g);gap=g;}else if(points.size===1)look(dx,dy);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(cv,type,e=>{if(type==='pointerup'&&clickStart?.id===e.pointerId&&points.size===1)pickMember(e);clickStart=null;points.delete(e.pointerId);gap=0;if(!points.size)cv.classList.remove('is-dragging');});
  on(cv,'wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-140,140)*.00125));},{passive:false});
  on(document,'keydown',e=>{if(!dlg.open||leaving||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||''))return;if(e.key==='+'||e.key==='='){zoom(.85);e.preventDefault();}else if(e.key==='-'){zoom(1.18);e.preventDefault();}else if(KEYS[e.code]){fly=null;session.held.add(KEYS[e.code]);e.preventDefault();}});
  on(document,'keyup',e=>{if(KEYS[e.code])session.held.delete(KEYS[e.code]);});
  const clear=()=>{session.held.clear();session.pad.clear();points.clear();clickStart=null;};on(window,'blur',clear);on(document,'visibilitychange',()=>{if(document.hidden){clear();cancelAnimationFrame(session.raf);session.raf=0;}else if(run===session&&!contextLost&&!session.raf){last=performance.now();phaseLast=last;session.raf=requestAnimationFrame(frame);}});
  on(cv,'webglcontextlost',e=>{e.preventDefault();if(run===session&&!leaving){contextLost=true;cancelAnimationFrame(session.raf);session.raf=0;$('nk-site-info').textContent='Graphics context lost. Return to the map and reopen the reconstruction.';}});
  const observer=new ResizeObserver(resize);observer.observe(cv);session.off.push(()=>{observer.disconnect();clearTimeout(outTimer);});
  applySettings();view(opt.dive?'street':'over',false);resize();
  if(opt.dive&&!RM()){const target=currentPose();applyPose(topPose());go(target,900);}
  let last=performance.now();
  let environmentTime=0;const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)');
  const simEl=dlg.querySelector('#sv-sim-clock'),simT0=performance.now(),simSeed=dlg.querySelector('#sv-sim-seed');if(simSeed)simSeed.textContent='RUN '+((S.seed>>>0).toString(16).toUpperCase().padStart(8,'0'));
  function frame(now){session.raf=0;if(run!==session||!dlg.open||document.hidden||contextLost)return;sampleQuality(now-last);updatePlayback(now);if(simEl){const s=Math.floor((now-simT0)/1000);if(s!==frame.s){frame.s=s;simEl.textContent='T+'+[s/3600|0,(s/60|0)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':');}}const dt=clamp((now-last)/1000,0,.05);last=now;if(settings.ambient&&!reducedMotion.matches&&S.animateEnvironment){environmentTime+=dt;S.animateEnvironment(environmentTime);}
   if(!fly&&!leaving){move(dt);applyCurrent();}
   else if(fly){const t=clamp((now-fly.start)/fly.duration,0,1),e=t*t*(3-2*t);cam.position.lerpVectors(fly.a.p,fly.b.p,e);cam.quaternion.slerpQuaternions(fly.a.q,fly.b.q,e);cam.updateMatrixWorld();if(t===1)fly=null;}
   renderer.render(S.scene,cam);projectLabels();if(run===session&&!document.hidden&&!contextLost)session.raf=requestAnimationFrame(frame);
  }
  session.raf=requestAnimationFrame(frame);cv.focus({preventScroll:true});
 }catch(err){if(token===serial&&dlg.open){console.error('Site reconstruction',err);stop();$('nk-site-info').textContent=err.message||'Unable to open site reconstruction.';$('nk-site-help').textContent='Return to map to try again.';}}
 finally{if(token===serial)busy=false;}
}
window.nkSitePreload=()=>load().catch(()=>{});
window.nkSiteDive=(id,from,origin)=>open(id,from,{dive:true,origin});
document.addEventListener('click',e=>{const b=e.target.closest('[data-site]');if(b){e.preventDefault();e.stopPropagation();open(b.dataset.site,b);}},true);
})();
