'use strict';
// Expanded from the supplied Claude NKIR preview; local data and SVG/Canvas only.
(function nkirMain(H){
 const root=document.getElementById('nkir');if(!root)return;
 const $=id=>document.getElementById(id),h=v=>String(v??'Not recorded').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const map=$('nk-map'),wrap=$('nk-map-wrap'),report=$('nk-report'),recordList=$('nk-records');
 const cls=H.cls,number=H.integer,yen=H.yen,duration=H.duration;

 // Selected reports open in a side sheet so the map stays in view.
 const drawer=$('nk-drawer');let reportOpener=null;
 function openReport(){
  const chrome=document.getElementById('site-chrome');
  drawer.style.setProperty('--nk-sheet-top',Math.ceil(chrome?chrome.getBoundingClientRect().bottom:0)+'px');
  if(drawer.hidden)reportOpener=document.activeElement;
  drawer.hidden=false;drawer.scrollTop=0;report.scrollTop=0;
  requestAnimationFrame(()=>drawer.classList.add('is-open'));
  report.focus({preventScroll:true});
 }
 function sheetWidth(){return window.innerWidth>760?Math.min(520,window.innerWidth-24)+12:0;}
 function keepClear(p){
  if(!p||!view||!sheetWidth())return;
  const a=xy(p),sx=dimensions.w/2+(a[0]-view.cx)*view.scale,clear=window.innerWidth-sheetWidth()-wrap.getBoundingClientRect().left-24;
  if(sx>clear){view.cx+=(sx-clear*.55)/view.scale;clampView();requestDraw();}
 }
 function showMap(){
  const chrome=document.getElementById('site-chrome'),bar=root.querySelector('.nk-toolbar');
  if(bar)window.scrollTo({top:Math.max(0,bar.getBoundingClientRect().top+scrollY-(chrome?chrome.getBoundingClientRect().bottom:0)-12),behavior:'instant'});
 }
 function closeReport(restoreFocus=false){
  if(drawer.hidden)return;
  drawer.classList.remove('is-open');drawer.hidden=true;
  const back=reportOpener;reportOpener=null;
  if(restoreFocus)(back&&back.isConnected&&typeof back.focus==='function'?back:map).focus({preventScroll:true});
 }
 $('nk-drawer-close').addEventListener('click',()=>closeReport(true));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!drawer.hidden&&!e.defaultPrevented&&!document.querySelector('dialog[open]')){e.preventDefault();closeReport(true);}});
 // Toolbar panels: one open at a time; Escape or the same button closes it.
 const toolButtons=[...root.querySelectorAll('.nk-tool[data-panel]')];
 function showPanel(button){
  const open=!!button&&button.getAttribute('aria-expanded')!=='true';
  for(const b of toolButtons){const on=open&&b===button;b.setAttribute('aria-expanded',String(on));$(b.dataset.panel).hidden=!on;}
 }
 for(const b of toolButtons)b.addEventListener('click',()=>showPanel(b));
 document.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented)return;const open=toolButtons.find(b=>b.getAttribute('aria-expanded')==='true');if(!open||document.querySelector('dialog[open]'))return;const at=document.activeElement;if(at&&at!==document.body&&at.id!=='main'&&!root.contains(at))return;e.preventDefault();showPanel(open);open.focus();});
 const filterIDs=['nk-search','nk-period','nk-class','nk-environment','nk-prefecture','nk-division','nk-impact','nk-cost','nk-type'];
 function syncFilterState(){
  let n=filterIDs.filter(id=>{const v=$(id).value;return v!==''&&v!=='all';}).length;
  if(+$('nk-from').value!==1908||+$('nk-to').value!==2038)n++;
  if($('nk-recruits').checked)n++;
  const badge=$('nk-filter-count');badge.hidden=!n;badge.textContent=n;
  $('nk-filter-result').textContent=shown.filter(r=>!r.preview).length+' of '+records.filter(r=>!r.preview).length+' records shown';
 }
 // "Start here": a few notable records, worked out from the data so nothing needs hand upkeep.
 function initialiseStartRow(){
  const box=$('nk-start'),list=$('nk-start-list');if(!box||!list)return;
  const real=records.filter(r=>!r.preview&&r.coordinates),inc=real.filter(r=>r.record_type==='incident');
  const yr=r=>Number(r.year??String(r.date||'').slice(0,4))||0,when=r=>String(r.date||(yr(r)+'-01-01'));
  const taken=new Set(),pick=(pool,order)=>{const r=pool.filter(x=>!taken.has(x.id)).sort(order)[0];if(r)taken.add(r.id);return r;};
  const picks=[
   ['Strongest on record',pick(inc.filter(r=>Number.isFinite(r.fortitude)),(a,b)=>b.fortitude-a.fortitude)],
   ['Most recent',pick(inc,(a,b)=>when(b).localeCompare(when(a)))],
   ['Earliest record',pick(real.filter(r=>yr(r)>0),(a,b)=>yr(a)-yr(b)||when(a).localeCompare(when(b)))],
   ['Linked specimen',pick(inc.filter(r=>r.archive_id),(a,b)=>(b.fortitude||0)-(a.fortitude||0))]
  ].filter(p=>p[1]);
  list.innerHTML=picks.map(([label,r])=>'<button type="button" class="nk-start-chip" data-start="'+h(r.id)+'"><span>'+h(label)+'</span><small>'+h((r.fortitude==null?'F ?':'F'+r.fortitude.toFixed(1))+' · '+r.location)+'</small></button>').join('')
   +'<button type="button" class="nk-start-chip" data-start="random"><span>Random record</span><small>Open any report</small></button>';
  box.addEventListener('click',e=>{
   const b=e.target.closest('[data-start]');if(!b)return;
   let id=b.dataset.start;
   if(id==='random'){const pool=shown.filter(r=>!r.preview&&r.coordinates&&r.id!==selected),src=pool.length?pool:real;id=src[Math.floor(Math.random()*src.length)].id;}
   const r=records.find(x=>x.id===id);if(!r)return;
   if(!shown.includes(r))$('nk-reset').click();
   closePop();locate(r.coordinates,7);showRecord(id);
  });
  box.hidden=false;
 }
 const xy=([lon,lat])=>[(lon-120)*31.15,(46-lat)*38.46];
 // Same geographic projection for imagery and every vector overlay. Longitudes beyond 180
 // continue east across the dateline. The crop is 65 E to 195 E, 5 S to 75 N.
 const terrainBounds=[...xy([65,75]),...xy([195,-5])];
 const terrainImage=(src,west,south,east,north)=>{const [x,y]=xy([west,north]),[right,bottom]=xy([east,south]);return '<image href="'+src+'" x="'+x+'" y="'+y+'" width="'+(right-x)+'" height="'+(bottom-y)+'" preserveAspectRatio="none" pointer-events="none"/>';};
 function minTerrainScale(){return Math.max(dimensions.w/(terrainBounds[2]-terrainBounds[0]),dimensions.h/(terrainBounds[3]-terrainBounds[1]));}
 function clampView(){
  if(!view||!fit)return;
  view.scale=Math.max(fit.scale,minTerrainScale(),Math.min(45,view.scale));
  const hw=dimensions.w/(2*view.scale),hh=dimensions.h/(2*view.scale);
  const bounded=(v,lo,hi,half)=>lo+half>=hi-half?(lo+hi)/2:Math.max(lo+half,Math.min(hi-half,v));
  view.cx=bounded(view.cx,terrainBounds[0],terrainBounds[2],hw);
  view.cy=bounded(view.cy,terrainBounds[1],terrainBounds[3],hh);
 }
 const colours={Minor:'#9db1bb',Standard:'#ffc400',Greater:'#eea45f',Disaster:'#eb7839',Catastrophe:'#e36368',Calamity:'#c3a6f5',Unknown:'#a9a9a9'};
 for(const [key,value] of Object.entries(colours))root.style.setProperty('--nk-f-'+key.toLowerCase(),value);
 const palette=[[0,[30,60,118]],[.18,[55,119,189]],[.37,[58,176,151]],[.60,[242,213,75]],[.80,[243,130,43]],[1,[234,60,49]]];
 let records=[],fieldReports=[],bases=[],facilities=[],facilityPolicy={},network={nodes:[]},geo=null,paths='',shown=[],mode='density',view=null,fit=null,heatURL='',heatExtent=null,clusters=new Map(),loaded=false,loading=false,selected=null,raf=0,drag=null,skipClick=false,dimensions={w:760,h:600};
 let group=[],spider=null,rev=0,drawn='',lastScale=0;
 const pop=document.createElement('div');pop.id='nk-map-pop';pop.className='nk-pop';pop.hidden=true;wrap.append(pop);
 let basePreview=null;
 function syncBasePreview(){for(const pin of map.querySelectorAll('.nk-base-pin[data-base]'))pin.setAttribute('aria-expanded',String(!pop.hidden&&pin.dataset.base===basePreview));}
 function closePop(restore=false){const id=basePreview;pop.hidden=true;basePreview=null;pop.classList.remove('nk-base-preview');pop.removeAttribute('role');pop.removeAttribute('aria-labelledby');syncBasePreview();if(restore)(id?map.querySelector('.nk-base-pin[data-base="'+id+'"]')||map:map).focus({preventScroll:true});}
 const bars=document.createElement('details');bars.className='nk-hud';bars.open=false;bars.innerHTML='<summary>Map data</summary><div></div>';wrap.append(bars);
 const load=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json();};
 function mapSize(){
  const w=Math.max(120,Math.round(wrap.clientWidth||760)),height=wrap.classList.contains('nk-expanded')?Math.max(380,Math.min(830,window.innerHeight-170)):Math.max(440,Math.min(780,Math.round(window.innerHeight*.74)));
  map.style.height=height+'px';dimensions={w,h:height};map.setAttribute('viewBox','0 0 '+w+' '+height);
  if(!fit){const bounds=geoBounds();fit={cx:(bounds[0]+bounds[2])/2,cy:(bounds[1]+bounds[3])/2,scale:Math.max(minTerrainScale(),Math.min((w-44)/(bounds[2]-bounds[0]),(height-44)/(bounds[3]-bounds[1])))};}
 }
 function geoBounds(){
  if(geoBounds.c)return geoBounds.c;
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const f of geo?.features||[])for(const polygon of f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)for(const ring of polygon)for(const point of ring){
   const [x,y]=xy(point);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  for(const r of records){if(r.coordinates){const [x,y]=xy(r.coordinates);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}
  return geoBounds.c=Number.isFinite(minX)?[minX-16,minY-16,maxX+16,maxY+16]:[0,0,1000,1000];
 }
 function screen(p){return [(p[0]-view.cx)*view.scale+dimensions.w/2,(p[1]-view.cy)*view.scale+dimensions.h/2];}
 function visible(p,margin=15){return p[0]>-margin&&p[1]>-margin&&p[0]<dimensions.w+margin&&p[1]<dimensions.h+margin;}
 function syncFortitudeScale(){
  const rail=$('nk-fortitude-scale'),hidden=mode==='density'&&!$('nk-dots').checked&&!$('nk-recruits').checked;
  if(rail.hidden===hidden)return;
  const atNational=!view||!fit||view.scale<=fit.scale*1.02;
  rail.hidden=hidden;
  if(!loaded||!wrap.clientWidth)return;
  fit=null;mapSize();
  if(atNational)view={...fit};
  else view.scale=Math.max(fit.scale,view.scale);
 }
 function resetView(){fit=null;mapSize();view={...fit};draw();}
 function makeHeat(){
  heatURL='';heatExtent=null;
  const pts=shown.filter(r=>!r.preview&&r.record_type==='incident'&&r.coordinates).map(r=>xy(r.coordinates));if(!pts.length)return;
  const [minX,minY,maxX,maxY]=geoBounds(),step=4,sigma=20,rad=Math.ceil(3*sigma/step),w=Math.ceil((maxX-minX)/step)+1,hg=Math.ceil((maxY-minY)/step)+1,arr=new Float32Array(w*hg);
  for(const [px,py] of pts){
   const x=(px-minX)/step,y=(py-minY)/step;
   for(let j=Math.max(0,Math.floor(y-rad));j<=Math.min(hg-1,Math.ceil(y+rad));j++)for(let i=Math.max(0,Math.floor(x-rad));i<=Math.min(w-1,Math.ceil(x+rad));i++){
    const d=((i-x)**2+(j-y)**2)*step**2/(2*sigma**2);if(d<4.6)arr[j*w+i]+=Math.exp(-d);
   }
  }
  let max=0;for(const v of arr)max=Math.max(max,v);if(!max)return;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=hg;const ctx=canvas.getContext('2d');if(!ctx)return;
  const img=ctx.createImageData(w,hg);
  for(let i=0;i<arr.length;i++){
   const t=arr[i]/max;if(t<.018)continue;let j=1;while(j<palette.length-1&&t>palette[j][0])j++;
   const [a,ca]=palette[j-1],[b,cb]=palette[j],q=(t-a)/(b-a);for(let c=0;c<3;c++)img.data[i*4+c]=Math.round(ca[c]+(cb[c]-ca[c])*q);
   img.data[i*4+3]=Math.round(Math.min(.88,.20+t*.85)*255);
  }
  ctx.putImageData(img,0,0);heatURL=canvas.toDataURL('image/png');heatExtent=[minX-step/2,minY-step/2,w*step,hg*step];
 }
 function mapPath(){
  return (geo?.features||[]).map(f=>{const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;const d=polys.flat().map(r=>'M'+r.map(c=>xy(c).map(n=>n.toFixed(2)).join(',')).join('L')+'Z').join('');return '<path class="nk-land" data-prefecture="'+h(f.properties.shapeName)+'" d="'+d+'" fill="#24382b" stroke="#7fa892" stroke-opacity=".7" stroke-width=".7" vector-effect="non-scaling-stroke" fill-rule="evenodd"><title>'+h(f.properties.shapeName)+'</title></path>';}).join('');
 }
 const overlap=(a,b)=>a.x<b.x+b.w+5&&a.x+a.w+5>b.x&&a.y<b.y+b.h+5&&a.y+a.h+5>b.y;
 function draw(){
  if(!loaded||!view||!wrap.clientWidth)return;
  clampView();
  const {w,h:height}=dimensions,scale=view.scale,dx=w/2-view.cx*scale,dy=height/2-view.cy*scale,at=c=>xy(c).map(v=>v*scale);
  if(lastScale!==scale){spider=null;closePop();lastScale=scale;}else if(basePreview&&!$('nk-bases').checked)closePop();
  const size=w+'x'+height;
  if(map.dataset.size!==size){map.dataset.size=size;drawn='';map.innerHTML='<rect width="'+w+'" height="'+height+'" fill="#06121f"/><g id="nk-geo">'+paths+'<g id="nk-under"></g></g><g id="nk-marks"></g><text x="12" y="'+(height-10)+'" font-size="10" fill="#aabdc7" pointer-events="none">Zoom incident dots for 3D · select bases for quick access</text>';}
  $('nk-geo').setAttribute('transform','translate('+dx+' '+dy+') scale('+scale+')');
  $('nk-marks').setAttribute('transform','translate('+dx+' '+dy+')');
  hud();
  for(const path of map.querySelectorAll('.nk-land'))path.classList.toggle('nk-region-selected',Boolean($('nk-prefecture').value)&&path.dataset.prefecture===$('nk-prefecture').value);
  const key=[scale,mode,selected,spider,rev,size,$('nk-dots').checked,$('nk-bases').checked,$('nk-training-areas').checked,$('nk-network').checked,$('nk-coverage').checked].join();
  if(key===drawn)return;drawn=key;
  let under='',out='',top='';
  if($('nk-coverage').checked)for(const b of bases){const p=xy(b.coordinates),radius=b.division_id==='01'?112:b.division_id==='06'?94:66;under+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+radius+'" fill="#70b5e4" fill-opacity=".045" stroke="#70b5e4" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>';}
  if(mode==='density'&&heatURL)under+='<image href="'+heatURL+'" x="'+heatExtent[0]+'" y="'+heatExtent[1]+'" width="'+heatExtent[2]+'" height="'+heatExtent[3]+'" preserveAspectRatio="none" pointer-events="none"/>';
  $('nk-under').innerHTML=under;
  // General geographic labels use real sea locations; hide at close zoom to avoid label noise.
  if(scale<fit.scale*2.5){for(const [name,loc] of [['SEA OF JAPAN',[134.9,38.5]],['PACIFIC OCEAN',[143.6,31.9]],['EAST CHINA SEA',[125.6,29.2]]]){const p=at(loc);out+='<text x="'+p[0]+'" y="'+p[1]+'" text-anchor="middle" fill="#90aab9" font-family="Arial,sans-serif" font-size="10" letter-spacing="1.2" opacity=".74" pointer-events="none">'+name+'</text>';}}
  const markers=mode!=='density'||$('nk-dots').checked,marks=[];
  // Shared fortitude colours in every mode. Other metric modes change size, not the threat colour.
  const dot=(r,x,y)=>{
    const money=mode==='cost',metric=money?r.direct_destruction_jpy_2038:r.displaced,isMetric=money||mode==='displaced';
    const colour=colours[cls(r.fortitude)],known=Number.isFinite(r.fortitude),unknownMetric=isMetric&&metric==null;
    const rr=isMetric?(unknownMetric?6:Math.min(11,4.2+Math.log10(metric+1)*(money?.60:1.6))):5.2+(known?r.fortitude*.32:0);
    const outer=rr+3.7,sel=selected===r.id,tag=(r.preview?'Optional field preview · ':r.archive_id?'Linked specimen record · ':'');
    return '<g class="nk-map-action nk-incident-pin'+(sel?' nk-pin-selected':'')+'" role="button" tabindex="0" data-nkir-id="'+h(r.id)+'" aria-label="'+h(r.location+' · '+tag+cls(r.fortitude)+(known?' F'+r.fortitude.toFixed(1):' · unknown fortitude'))+'" style="--pin:'+colour+'"><circle cx="'+x+'" cy="'+y+'" r="'+Math.max(18,outer+7)+'" fill="transparent"/>'+
     '<circle cx="'+x+'" cy="'+y+'" r="'+(outer+3)+'" fill="'+colour+'" fill-opacity=".12" pointer-events="none"/>'+
     '<circle class="nk-pin-ring" cx="'+x+'" cy="'+y+'" r="'+outer+'" fill="#0c1821" fill-opacity=".94" stroke="'+colour+'" stroke-width="1.4"/>'+
     '<circle class="nk-core" cx="'+x+'" cy="'+y+'" r="'+rr+'" fill="'+(known&&!unknownMetric?colour:'#0c1821')+'" stroke="'+colour+'" stroke-width="'+(known&&!unknownMetric?'.7':'1.7')+'"/>'+
     (known&&!unknownMetric?'<circle cx="'+(x-rr*.25)+'" cy="'+(y-rr*.27)+'" r="'+Math.max(.8,rr*.18)+'" fill="#fff" fill-opacity=".6" pointer-events="none"/>':'<path d="M'+(x-2.5)+' '+y+'h5" stroke="'+colour+'" stroke-width="1.3" pointer-events="none"/>')+
     (r.preview||r.archive_id?'<circle cx="'+x+'" cy="'+y+'" r="'+(outer+5.2)+'" fill="none" stroke="'+(r.preview?'#b7e5ad':'#ff5fd2')+'" stroke-width="1.5" stroke-dasharray="'+(r.preview?'3 3':'7 3')+'" pointer-events="none"/>':'')+
     (sel?'<circle class="nk-pin-focus" cx="'+x+'" cy="'+y+'" r="'+(outer+8)+'" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 3" pointer-events="none"/>':'')+
     '<title>'+h(tag+r.location+' · '+cls(r.fortitude)+(known?' F'+r.fortitude.toFixed(1):'')+(isMetric?(unknownMetric?' · metric unrecorded':' · '+(money?'Damage '+yen(metric):'Displaced '+number(metric))):''))+'</title></g>';
  };
  clusters.clear();lastMarks=marks;
  if(markers||$('nk-recruits').checked){
   for(const r of shown){if(!r.coordinates||r.record_type!=='incident'||!markers&&!r.preview)continue;const p=at(r.coordinates);
    const near=marks.find(m=>Math.hypot(m.p[0]-p[0],m.p[1]-p[1])<40);
    if(near)near.g.push({r});else marks.push({p,g:[{r}]});}
   for(const {p:[x,y],g} of marks){
    if(g.length===1){out+=dot(g[0].r,x,y);continue;}
    const id=g[0].r.id;clusters.set(id,g);
    const known=g.map(o=>o.r.fortitude).filter(Number.isFinite),peak=known.length?Math.max(...known):null,colour=colours[cls(peak)],rad=Math.min(20,10.5+Math.log2(g.length)*1.9),preview=g.some(o=>o.r.preview);
    out+='<g class="nk-map-action nk-cluster nk-incident-pin" role="button" tabindex="0" data-cluster="'+h(id)+'" aria-label="'+h(g.length+' incidents; highest '+cls(peak)+(peak==null?'':' F'+peak.toFixed(1))+'; open group')+'" style="--pin:'+colour+'"><circle cx="'+x+'" cy="'+y+'" r="'+(rad+8)+'" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="'+(rad+5)+'" fill="'+colour+'" fill-opacity=".14"/><circle class="nk-pin-ring" cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="#101c27" stroke="'+colour+'" stroke-width="1.7"/><circle cx="'+x+'" cy="'+y+'" r="'+(rad-3.4)+'" fill="'+colour+'" fill-opacity=".15"/>'+(preview?'<circle cx="'+x+'" cy="'+y+'" r="'+(rad+3)+'" fill="none" stroke="#b7e5ad" stroke-width="1.4" stroke-dasharray="3 3"/>':'')+'<text x="'+x+'" y="'+(y+4)+'" fill="#f5f7f8" text-anchor="middle" font-size="12" font-weight="700" pointer-events="none">'+g.length+'</text><title>'+h(g.length+' incidents · highest '+cls(peak)+(peak==null?'':' F'+peak.toFixed(1)))+'</title></g>';
    if(spider===id){
     let ring=34,i=0,left=g.length,legs='',dots='';
     while(left){const n=Math.min(left,Math.floor(2*Math.PI*ring/28));
      for(let k=0;k<n;k++,i++){const a=2*Math.PI*k/n,px=x+ring*Math.cos(a),py=y+ring*Math.sin(a);legs+='<path d="M'+x+' '+y+'L'+px+' '+py+'" stroke="#8eb2cf"/>';dots+=dot(g[i].r,px,py);}
      left-=n;if(left)ring+=30;}
     top='<circle cx="'+x+'" cy="'+y+'" r="'+(ring+18)+'" fill="#101b24" fill-opacity=".94" stroke="#ffc400"/>'+legs+dots;
    }
   }
  }
  if($('nk-bases').checked){
   const kanto=bases.filter(b=>['01','03','05'].includes(b.division_id)),kp=kanto.map(b=>at(b.coordinates)),spread=Math.max(...kp.map(p=>Math.hypot(p[0]-kp[0][0],p[1]-kp[0][1])));
   const grouped=spread<55;let pins=bases.filter(b=>!grouped||!['01','03','05'].includes(b.division_id)).map(b=>({p:at(b.coordinates),key:b.division_id,lines:[b.division_id+'  '+b.name],base:b}));
   if(grouped)pins.push({p:[kp.reduce((a,p)=>a+p[0],0)/3,kp.reduce((a,p)=>a+p[1],0)/3],key:'kanto',lines:kanto.map(b=>b.division_id+'  '+b.name)});
   for(const b of pins){let n=0;const [x,y]=b.p;while(n<4&&marks.some(m=>Math.hypot(m.p[0]-b.p[0],m.p[1]-b.p[1])<30))b.p=[x,y-30*++n];if(n)out+='<path d="M'+x+' '+y+'L'+b.p+'" stroke="#ffc400"/>';}
   const compact=view.scale<fit.scale*1.7,occupied=pins.concat(marks).map(b=>({x:b.p[0]-14,y:b.p[1]-14,w:28,h:28})),font=w<450?11.5:13;
   for(const b of pins){
    const [x,y]=b.p,isGroup=b.key==='kanto',label=b.lines.join(', '),bw=Math.max(...b.lines.map(s=>s.length))*font*.61+20,bh=b.lines.length*(font+6)+12;
    const candidates=[
     [x+20,y-bh/2],[x-bw-20,y-bh/2],[x+20,y-bh-16],[x-bw-20,y-bh-16],[x+20,y+16],[x-bw-20,y+16],[x-bw/2,y-bh-22],[x-bw/2,y+22]
    ];
    const placed=candidates.map(([a,c])=>({x:a,y:c,w:bw,h:bh})).find(a=>!occupied.some(o=>overlap(a,o)));
    const action=isGroup?'data-view="kanto"':'data-base="'+b.key+'" aria-controls="nk-map-pop" aria-expanded="'+String(!pop.hidden&&basePreview===b.key)+'"';
    out+='<g class="nk-map-action nk-base-pin'+(compact?' nk-compact':'')+(basePreview===b.key?' is-active':'')+'" tabindex="0" role="button" '+action+' aria-label="'+h(label+(isGroup?' — zoom to Kantō':' — show base options'))+'"><path d="M'+(x-13)+' '+(y-13)+'h26v16q0 8-13 13q-13-5-13-13z" fill="#ffc400" stroke="#02070c" stroke-width="5" paint-order="stroke"/><path d="M'+(x-10)+' '+(y-10)+'h20v13q0 6-10 10q-10-4-10-10z" fill="none" stroke="#02070c"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" font-size="12" font-weight="800" fill="#02070c">'+(isGroup?'3':b.key)+'</text>';
    if(placed){occupied.push(placed);const a=placed,tx=a.x+a.w/2,ty=a.y+a.h/2;out+='<g class="nk-base-label"><path d="M'+x+' '+y+'L'+tx+' '+ty+'" fill="none" stroke="#ffc400" stroke-opacity=".75" stroke-width="1" pointer-events="none"/><rect x="'+a.x+'" y="'+a.y+'" width="'+a.w+'" height="'+a.h+'" rx="2" fill="#152027" stroke="#a98d36" stroke-width="1"/>'+b.lines.map((line,i)=>'<text x="'+(a.x+10)+'" y="'+(a.y+font+7+i*(font+6))+'" fill="#fff4ce" font-family="Arial, sans-serif" font-weight="600" font-size="'+font+'" letter-spacing="0.25">'+h(line)+'</text>').join('')+'</g>';}
    out+='<title>'+h(label)+'</title></g>';
   }
  }
  // Public schematic overlays; offsets are screen-space symbols, not locations.
  const regionalGroup=scale<fit.scale*4;
  function regionalPins(items,type){
   for(const f of items){
    const base=bases.find(b=>b.division_id===f.division_id);if(!base)continue;
    const kanto=['01','03','05'].includes(f.division_id),grouped=kanto&&regionalGroup;
    if(grouped&&f.division_id!=='03')continue;
    const [bx,by]=at(base.coordinates),training=type==='training';
    const shifts=training?{'01':[35,-38],'03':[-45,-37],'05':[-43,40]}:{'01':[38,39],'03':[-43,40],'05':[44,-40]};
    const shift=shifts[f.division_id]||(training?[37,-34]:[38,34]),x=bx+shift[0],y=by+shift[1],colour=training?'#f3b478':'#83d9ed';
    const action=grouped?'data-view="kanto"':training?'data-training="'+h(f.division_id)+'"':'data-network="'+h(f.division_id)+'"';
    const name=grouped?(training?'Kantō training districts':'Kantō NKDN regional relays'):training?base.name+' · '+f.theme:f.name+' · Central Command';
    const symbol=training?'<rect x="'+(x-12)+'" y="'+(y-12)+'" width="24" height="24" rx="4" fill="#25303a" stroke="'+colour+'" stroke-width="1.5"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" fill="'+colour+'" font-size="11" font-weight="800">'+(grouped?'3':'T')+'</text>':'<circle cx="'+x+'" cy="'+y+'" r="12" fill="#142a36" stroke="'+colour+'" stroke-width="1.5"/><circle cx="'+x+'" cy="'+y+'" r="7" fill="none" stroke="'+colour+'" stroke-width="1"/><path d="M'+x+' '+y+'l5 -5" stroke="'+colour+'" stroke-width="1.5"/><circle cx="'+x+'" cy="'+y+'" r="2" fill="'+colour+'"/>'+(grouped?'<text x="'+(x+15)+'" y="'+(y-9)+'" fill="'+colour+'" font-size="10" font-weight="800">3</text>':'');
    out+='<g class="nk-map-action '+(training?'nk-training-pin':'nk-network-pin')+'" tabindex="0" role="button" '+action+' aria-label="'+h(name+(grouped?' — zoom to Kantō':' — open public overview'))+'"><path d="M'+bx+' '+by+'L'+x+' '+y+'" stroke="'+colour+'" stroke-opacity=".6" stroke-dasharray="3 3" pointer-events="none"/>'+(training?'<rect x="'+(x-19)+'" y="'+(y-19)+'" width="38" height="38" rx="7" fill="'+colour+'" fill-opacity=".12" stroke="'+colour+'" stroke-width="1.2" stroke-dasharray="4 3"/>':'<circle cx="'+x+'" cy="'+y+'" r="18" fill="'+colour+'" fill-opacity=".12" stroke="'+colour+'" stroke-opacity=".7" stroke-dasharray="3 4"/>')+symbol+'<title>'+h(name+' · schematic locator')+'</title></g>';
   }
  }
  if($('nk-training-areas').checked)regionalPins(facilities.filter(a=>a.type==='training'),'training');
  if($('nk-network').checked)regionalPins(network.nodes||[],'network');
  $('nk-marks').innerHTML=out+top;
  const no=shown.filter(r=>r.record_type==='incident'&&!r.coordinates).length;
  $('nk-note').textContent=(geo?'47 prefectures · simplified coastlines · approximate fictional locations. ':'Geographic boundaries unavailable; the register and filters still work. ')+(no?no+' matched incident(s) have no established map position. ':'')+($('nk-coverage').checked?'Coverage circles are illustrative regional responsibility guides, not official borders. ':'')+($('nk-training-areas').checked?'Amber dashed squares: schematic training districts. ':'')+($('nk-network').checked?'Cyan radar symbols: regional NKDN / Central Command relays; not live coverage.':'');
  const legend=$('nk-legend');
  if(mode==='density')legend.innerHTML='<div class="nk-heat-key"></div><div class="nk-key-labels"><span>Low recorded frequency</span><span>High recorded frequency</span></div><small>Equal-weight density of mapped, filtered incidents. Relative scale, not severity or live risk.</small>';
  else if(mode==='fortitude')legend.innerHTML='<div class="nk-class-legend">'+Object.entries(colours).map(([c,col])=>'<span><i style="--nk-col:'+col+'"></i>'+c+'</span>').join('')+'</div><small>Marker size and colour represent peak fortitude. Cluster colour reflects the highest contained fortitude.</small>';
  else if(mode==='cost'||mode==='displaced')legend.innerHTML='<small><i class="nk-legend-circle" style="--nk-col:'+(mode==='cost'?'#ffc400':'#70b5e4')+'"></i> Larger circles represent higher '+(mode==='cost'?'direct destruction cost (2038 JPY)':'civilian displacement')+'; logarithmic size. Hollow = not recorded. Numbered circles are incident clusters.</small>';
  else legend.innerHTML='<small><i class="nk-legend-circle" style="--nk-col:#2ff3ff"></i> Individual incidents · numbered circles group nearby records; select to expand.</small>';
 }
 function requestDraw(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw();});}
 function stats(rows){
  const s=H.statistics(rows),total=s.inc.length;
  const stat=(label,v,sub='')=>'<div class="nk-stat"><span>'+h(label)+'</span><strong>'+h(v)+'</strong><small>'+h(sub)+'</small></div>';
  const coverage=r=>r.known+' / '+r.total+' known';
  const item=(label,k,formatter=number)=>{const r=s.get(k);return stat(label,formatter(r.value),coverage(r));};
  $('nk-stats').innerHTML=stat('Confirmed incidents',number(total),rows.length+' published entries · '+s.observations+' evidence')+item('Direct destruction','direct_destruction_jpy_2038',H.compactYen)+item('Civilian displacement','displaced')+item('Civilian evacuations','evacuated')+item('Civilian fatalities','civilian_fatalities')+item('Responder fatalities','responder_fatalities')+item('Total economic impact','total_economic_impact_jpy_2038',H.compactYen)+stat('Average response',duration(s.average.value),coverage(s.average));
  $('nk-more-stats').innerHTML=item('Specimens neutralised','neutralised_count')+item('Civilian nonfatal injuries','civilian_injuries')+item('Responder nonfatal injuries','responder_injuries')+item('Residential properties damaged','residential_damaged')+item('Residential properties destroyed','residential_destroyed')+item('Remaining displaced (latest reports)','remaining_displaced')+item('Direct suppression damage (subset)','suppression_damage_subset_jpy_2038',H.compactYen)+item('Recovery expenditure','recovery_jpy_2038',H.compactYen)+item('Indirect economic losses','indirect_losses_jpy_2038',H.compactYen)+stat('Offshore incursions',number(s.offshore))+stat('Inland incursions',number(s.inland))+stat('Coastal incursions',number(s.coastal))+stat('Unspecified environment',number(s.unknownDomain))+stat('Neutralised before landfall',number(s.landfall),'Confirmed flags only')+stat('Multi-division deployments',number(s.multi),'Disclosed allocations only')+stat('Most active prefecture',s.top,'Mapped or reported prefecture; excludes offshore');
 }
 function filters(){return {q:$('nk-search').value,from:+$('nk-from').value,to:+$('nk-to').value,class:$('nk-class').value,environment:$('nk-environment').value,division:$('nk-division').value,prefecture:$('nk-prefecture').value,impact:$('nk-impact').value,cost:$('nk-cost').value,type:$('nk-type').value};}
 function list(rows=shown,cluster=false){
  $('nk-list-count').textContent=cluster?rows.length+' records in selected cluster':rows.length+' results · '+rows.filter(r=>!r.preview).length+' historical · '+rows.filter(r=>r.preview).length+' field previews';
  $('nk-clear-cluster').hidden=!cluster;
  recordList.innerHTML=rows.length?rows.map(r=>'<button type="button" data-nkir-id="'+h(r.id)+'" class="nk-list-item'+(selected===r.id?' selected':'')+'"><span class="nk-list-meta"><span>'+h(r.id)+'</span><span style="color:'+colours[cls(r.fortitude)]+'">'+h(r.fortitude==null?'EVIDENCE / ?':'F'+r.fortitude.toFixed(1))+'</span></span><strong>'+h(r.location)+'</strong><small>'+h(r.record_type==='historical_evidence'?'Historical evidence — no incursion':r.year+' · '+cls(r.fortitude)+(r.preview?' · POST-ENLISTMENT PREVIEW':'')+(r.coordinates?'':' · position unknown'))+'</small></button>').join(''):'<p class="nk-empty">No records match the selected filters.</p>';
 }
 function syncYearSliders(){const from=+$('nk-from').value,to=+$('nk-to').value;$('nk-from-slider').value=from;$('nk-to-slider').value=to;$('nk-year-label').textContent=from+'–'+to;}
 function update(){
  syncYearSliders();const f=filters();if(f.from<1908||f.to>2038||f.from>f.to){$('nk-filter-message').textContent='Choose a valid year range between 1908 and 2038.';shown=[];}else{$('nk-filter-message').textContent='';shown=H.select(records.filter(r=>!r.preview||$('nk-recruits').checked),f);}
  selected=null;spider=null;closePop();rev++;closeReport();report.innerHTML='<p>Select an incident marker, installation or listed record to view its public report.</p>';syncFilterState();
  stats(shown.filter(r=>!r.preview));list();makeHeat();requestDraw();
  $('nk-history-year').textContent=f.from+'–'+f.to;
  $('nk-record-summary').textContent=shown.filter(r=>!r.preview).length+' historical entries · '+shown.filter(r=>r.preview).length+' optional field previews (excluded from statistics)';
 }
 const textArray=v=>v==null?'Not recorded':v.length?v.join(' · '):'None disclosed';
 function rows(title,items){return '<section class="nk-report-section"><h4>'+h(title)+'</h4><dl>'+items.map(([k,v])=>'<div><dt>'+h(k)+'</dt><dd>'+h(v)+'</dd></div>').join('')+'</dl></section>';}
 function leaveExpanded(){if($('nk-map-panel').classList.contains('nk-fullscreen'))clickAction($('nk-expand'));}
 function showRecord(id){
  const r=records.find(r=>r.id===id);if(!r)return;leaveExpanded();selected=id;for(const b of recordList.querySelectorAll('[data-nkir-id]'))b.classList.toggle('selected',b.dataset.nkirId===id);
  const evidence=r.record_type==='historical_evidence';
  const metric=(k,fn=number)=>fn(r[k]),status=r.preview?(r.training.conditional?'CONDITIONAL FIELD PREVIEW':'POST-ENLISTMENT PREVIEW'):evidence?'HISTORICAL EVIDENCE':'INCIDENT CLOSED';
  let markup='<div class="nk-report-heading"><div><span class="nk-eyebrow">'+h(r.id+' // '+status)+'</span><h3>'+h(r.location)+'</h3><p>'+h(r.date??r.year)+' · '+h(cls(r.fortitude))+(r.fortitude==null?'':' / F'+r.fortitude.toFixed(1))+'</p></div><span class="nk-record-status">'+h(status)+'</span></div>'+picture(r)+'<button type="button" data-site="'+h(r.id)+'">Enter site view</button><p class="nk-summary">'+h(r.summary)+'</p>';
  if(r.training)markup+=rows('2038 / Supervised probationary assignment',[['Squad',r.training.squad],['Named NPC roster',r.training.members.map(p=>p.name).join(' · ')],['Supervising instructor',r.training.trainer],['Readiness',r.training.stage],['Command',r.training.supervision],['Numbered Series clearance',r.training.numberedNote],['Continuity','Optional scenario preview only; not a predetermined story event.']]);
  markup+='<div class="nk-report-grid">';
  markup+=rows('01 / Incident & response',[['Report status',r.report_status],['Date precision',r.date_precision],['Prefecture / maritime region',r.prefecture??(r.domain==='offshore'?'Offshore waters':'Not recorded')],['Spatial precision',r.spatial_precision],['Environment',textArray(r.environment)],['Morphology',r.morphology],['Peak fortitude',r.fortitude==null?'Unmeasured':r.fortitude.toFixed(1)],['Primary specimens',metric('primary_specimens')],['Secondary organisms',metric('secondary_organisms')],['Neutralised specimens',metric('neutralised_count')],['Detection source',r.detection_source],['Historic maximum public alert',r.alert_level],['Responding divisions',textArray(r.responding_divisions.map(d=>{const b=bases.find(b=>b.division_id===d);return b?d+' / '+b.name:d;}))],['Responding organisations',textArray(r.responding_organisations)],['Initial arrival',duration(r.response_seconds)],['Suppression duration',duration(r.suppression_seconds)],['Outcome',r.outcome],['Neutralised before landfall',r.before_landfall==null?'Not recorded / not applicable':r.before_landfall?'Yes':'No'],['Disclosed armament categories',textArray(r.deployed_armaments)],['Numbered Series deployed',textArray(r.numbered_series_deployed)],['Later core-derived series (not deployed by implication)',r.core_derived_series??'None recorded']]);
  markup+=rows('02 / Civilian & economic impact',[['Civilian fatalities',metric('civilian_fatalities')],['Civilian nonfatal injuries',metric('civilian_injuries')],['Responder fatalities',metric('responder_fatalities')],['Responder nonfatal injuries',metric('responder_injuries')],['Evacuated',metric('evacuated')],['Displaced from homes',metric('displaced')],['Remaining displaced',metric('remaining_displaced')],['Displacement reporting date',r.displacement_as_of],['Repairable residential damage',metric('residential_damaged')],['Residential properties destroyed',metric('residential_destroyed')],['Direct destruction cost',metric('direct_destruction_jpy_2038',yen)],['Suppression damage (included above)',metric('suppression_damage_subset_jpy_2038',yen)],['Recovery expenditure',metric('recovery_jpy_2038',yen)],['Indirect losses',metric('indirect_losses_jpy_2038',yen)],['Total economic impact',metric('total_economic_impact_jpy_2038',yen)],['Original nominal damage',metric('nominal_damage_jpy',yen)],['Original price year',r.nominal_price_year],['Price basis',r.price_basis]]);
  markup+='</div>'+rows('03 / Recovery & publication',[['Infrastructure damage',r.infrastructure_summary],['Recovery authority',r.recovery_authority],['Reopening date',r.reopening_date],['Verification notes',r.verification_notes],['Disclosure basis',r.preview?'Optional 2038 scenario preview, not confirmed history':evidence?'Historical evidence / no confirmed incursion':r.year<2007?'Retrospective public record, disclosure programme':'Kaiju Incident Disclosure Act, 2007 — fictional public release']]);
  markup+='<div class="nk-report-links">'+(r.archive_id?'<button type="button" class="open-record" data-kind="archive" data-id="'+h(r.archive_id)+'">Open linked R&amp;D specimen dossier · '+h(r.archive_id)+' ↗</button>':'')+(r.recovery_authority?.includes('Kaidō')?'<a href="#recovery">Visit civilian recovery services ↗</a>':'')+'<button type="button" data-view="locate" data-location-id="'+h(r.id)+'" '+(!r.coordinates?'disabled':'')+'>Locate on map</button></div>';
  report.innerHTML=markup;openReport();keepClear(r.coordinates);draw();
 }
 function baseCard(id){
  const b=bases.find(b=>b.division_id===id);if(!b)return;
  if(!pop.hidden&&basePreview===id){closePop(true);return;}
  closeReport();closePop();selected=null;spider=null;draw();
  const f=facilities.find(a=>a.id==='BASE-'+id);
  basePreview=id;pop.classList.add('nk-base-preview');pop.setAttribute('role','region');pop.setAttribute('aria-labelledby','nk-base-preview-title');
  pop.innerHTML='<div class="nk-base-preview-head"><span class="nk-eyebrow">KDC // DIVISION '+h(id)+'</span><button type="button" data-close aria-label="Collapse base preview" title="Collapse base preview">×</button></div><strong id="nk-base-preview-title">'+h(b.name)+'</strong><span class="nk-base-preview-area">'+h(b.area)+'</span><p>'+h(b.role)+'</p>'+(f?'<button type="button" class="nk-base-open" data-site="'+h(f.id)+'">View base in 3D <span aria-hidden="true">↗</span></button>':'<small>3D reconstruction unavailable.</small>')+'<div class="nk-base-preview-actions"><button type="button" data-base-zoom="'+h(id)+'">Zoom to base</button><button type="button" data-base-report="'+h(id)+'">Full record</button></div>';
  pop.hidden=false;syncBasePreview();(pop.querySelector('[data-site]')||pop.querySelector('[data-base-zoom]')).focus({preventScroll:true});
 }
 function showBase(id){
  const b=bases.find(b=>b.division_id===id);if(!b)return;closePop();leaveExpanded();selected=null;for(const a of recordList.querySelectorAll('[data-nkir-id]'))a.classList.remove('selected');
  const rr=shown.filter(r=>!r.preview&&r.record_type==='incident'&&r.responding_divisions.includes(id)),s=H.statistics(rr);
  report.innerHTML='<div class="nk-report-heading"><div><span class="nk-eyebrow">KDC // DIVISION '+h(b.division_id)+'</span><h3>'+h(b.name)+'</h3><p>'+h(b.area)+'</p></div></div><p class="nk-summary">'+h(b.role)+'</p>'+rows('Installation record',[['Location status','Approximate fictional locator; not an exact installation address'],['Operational responsibility',b.area],['Recorded responses in current selection',number(rr.length)],['Direct destruction across these incidents',yen(s.get('direct_destruction_jpy_2038').value)],['Civilian displacement across these incidents',number(s.get('displaced').value)],['Average response duration',duration(s.average.value)],['Note','Cross-division responses appear in each responding base view; national totals count each incident only once.']])+'<div class="nk-report-links"><button type="button" data-filter-base="'+h(id)+'">Filter to responding division</button><button type="button" data-view="base-locate" data-base-id="'+h(id)+'">Locate installation</button></div>';
  const f=facilities.find(a=>a.id==='BASE-'+id),t=facilities.find(a=>a.id==='TRAIN-'+id),node=(network.nodes||[]).find(a=>a.division_id===id);
  if(f){report.insertAdjacentHTML('beforeend','<div class="nk-facility-report"><span class="nk-eyebrow">FICTIONAL INSTALLATION RECONSTRUCTION</span><h4>'+h(f.theme)+'</h4><p>'+h(f.description)+'</p><div class="nk-report-links"><button type="button" data-site="'+h(f.id)+'">Explore base in 3D</button>'+(t?'<button type="button" data-training="'+h(id)+'">Restricted live-training district</button>':'')+(node?'<button type="button" data-network="'+h(id)+'">NKDN / Command outpost</button>':'')+'</div></div>');}
  openReport();keepClear(b.coordinates);
 }
 function showTraining(id){
  const b=bases.find(b=>b.division_id===id),f=facilities.find(a=>a.id==='TRAIN-'+id);if(!b||!f)return;
  leaveExpanded();selected=null;closePop();
  report.innerHTML='<div class="nk-report-heading"><div><span class="nk-eyebrow">KDC // RESTRICTED TRAINING AREA '+h(id)+'</span><h3>'+h(f.theme)+'</h3><p>'+h(b.name)+' · schematic regional locator</p></div></div><p class="nk-summary">'+h(f.description)+'</p>'+rows('Public training overview',[['Status','Restricted · instructor-supervised training only'],['Captured kaiju ceiling','Fortitude 5.0'],['Routine exercises','Minor specimens; higher-fortitude exercises require separate approval'],['Training authority',b.name],['Disclosure','Fictional architectural reconstruction; exact boundaries, holding arrangements and capacities not shown']])+ '<p>'+h(facilityPolicy.description||'')+'</p><div class="nk-report-links"><button type="button" data-site="'+h(f.id)+'">Explore training district in 3D</button><button type="button" data-base="'+h(id)+'">Associated base</button><button type="button" data-view="base-locate" data-base-id="'+h(id)+'">Locate region</button></div>';
  openReport();keepClear(b.coordinates);
 }
 function showNetwork(id){
  const b=bases.find(b=>b.division_id===id),node=(network.nodes||[]).find(a=>a.division_id===id);if(!b||!node)return;
  leaveExpanded();selected=null;closePop();
  report.innerHTML='<div class="nk-report-heading"><div><span class="nk-eyebrow">NKDN // CENTRAL COMMAND</span><h3>'+h(node.name)+'</h3><p>'+h(b.area)+' · fictional regional overview</p></div></div><p class="nk-summary">National Kaiju Detection Network · '+h(node.command)+'</p>'+rows('Regional monitoring',[['Monitoring sources',node.sensorTypes],['Function','Aggregates detection reports and shares assessed information with Central Command'],['Display status',node.status],['Detection','Fallible; reports require assessment and verification']])+ '<div class="nk-network-flow"><span>Radar / sensor reports</span><i aria-hidden="true">→</i><span>Regional command relay</span><i aria-hidden="true">→</i><span>Central Command</span></div>'+rows('Central Command liaison',(network.officers||[]).map(o=>[o.role,o.name]))+'<p class="nk-note">'+h(network.note)+'</p><div class="nk-report-links"><button type="button" data-base="'+h(id)+'">Associated regional base</button></div>';
  openReport();keepClear(b.coordinates);
 }
 let lastMarks=[],dive={p:0,id:null,t:0};
 const meter=document.createElement('div');meter.className='nk-dive';meter.setAttribute('role','status');meter.hidden=true;meter.innerHTML='<span></span><i><em></em></i>';wrap.append(meter);
 function diveCheck(f,at){
  if(f<=1||view.scale<44.9||!window.nkSiteDive||!lastMarks.length)return;
  const c=at||[dimensions.w/2,dimensions.h/2],dx=dimensions.w/2-view.cx*view.scale,dy=dimensions.h/2-view.cy*view.scale;
  const hit=lastMarks.map(m=>({m,d:Math.hypot(m.p[0]+dx-c[0],m.p[1]+dy-c[1])})).filter(o=>o.d<70).sort((a,b)=>a.d-b.d)[0];
  if(!hit)return;
  const say=t=>{if(meter.firstChild.textContent!==t)meter.firstChild.textContent=t;meter.hidden=false;};
  clearTimeout(dive.t);dive.t=setTimeout(()=>{dive.p=0;meter.hidden=true;},900);
  if(hit.m.g.length>1){say('Several incidents here: choose one from the group first');meter.querySelector('em').style.width='0';return;}
  const r=hit.m.g[0].r;if(dive.id!==r.id)dive={p:0,id:r.id,t:dive.t};
  window.nkSitePreload?.();dive.p+=Math.log(f);say('Keep zooming to enter site view · '+r.id);
  meter.querySelector('em').style.width=Math.min(100,dive.p/1.2*100)+'%';
  if(dive.p>=1.2){clearTimeout(dive.t);meter.hidden=true;dive={p:0,id:null,t:0};window.nkSiteDive(r.id,map,[hit.m.p[0]+dx,hit.m.p[1]+dy]);}
 }
 function zoom(f,at=null){diveCheck(f,at);const next=Math.max(fit.scale,Math.min(45,view.scale*f));if(at){const wx=(at[0]-dimensions.w/2)/view.scale+view.cx,wy=(at[1]-dimensions.h/2)/view.scale+view.cy;view.cx=wx-(at[0]-dimensions.w/2)/next;view.cy=wy-(at[1]-dimensions.h/2)/next;}view.scale=next;clampView();requestDraw();}
 function locate(p,scale=5){const a=xy(p);view={cx:a[0],cy:a[1],scale:Math.max(fit.scale,scale)};draw();map.focus({preventScroll:true});}
 function kanto(){locate([139.59,35.60],Math.min(20,Math.max(9,dimensions.w/45)));}
 function clickAction(t){
  const d=t.dataset;
  if(d.mode){mode=d.mode;root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));syncFortitudeScale();draw();}
  else if(d.cluster){const g=clusters.get(d.cluster);if(!g)return;group=g.map(o=>o.r);list(group,true);chooser();}
  else if(d.view){if(d.view==='japan')resetView();else if(d.view==='kanto')kanto();else if(d.view==='in')zoom(1.6);else if(d.view==='out')zoom(1/1.6);else if(d.view==='locate'){const r=records.find(r=>r.id===d.locationId);if(r?.coordinates){locate(r.coordinates,7);wrap.scrollIntoView({block:'nearest',behavior:'instant'});}}else if(d.view==='base-locate'){const b=bases.find(b=>b.division_id===d.baseId);if(b){locate(b.coordinates,10);wrap.scrollIntoView({block:'nearest',behavior:'instant'});}}else if(d.view==='expand'){const panel=$('nk-map-panel'),expanded=panel.classList.toggle('nk-fullscreen');wrap.classList.toggle('nk-expanded',expanded);t.textContent=expanded?'Exit expanded view':'Expand map';t.setAttribute('aria-pressed',String(expanded));document.body.classList.toggle('nk-map-open',expanded);fit=null;mapSize();view={...fit};draw();if(expanded)t.focus();}}
  else if(d.filterBase){$('nk-division').value=d.filterBase;update();}
  else if(d.training){showTraining(d.training);}
  else if(d.network){showNetwork(d.network);}
  else if(d.base){if(map.contains(t))baseCard(d.base);else showBase(d.base);}
  else if(d.nkirId){if(map.contains(t))card(d.nkirId);else{closePop();showRecord(d.nkirId);}}
 }
 function chooser(){closeReport();closePop();pop.innerHTML='<button type="button" data-close aria-label="Close">×</button><strong>'+group.length+' incidents here</strong><button type="button" data-zoom>Zoom to this group</button><div class="nk-choose">'+group.map(r=>'<button type="button" data-pick="'+h(r.id)+'"><b>'+h(r.fortitude==null?'F ?':'F'+r.fortitude.toFixed(1))+'</b> '+h(r.location)+' · '+h(r.year)+'</button>').join('')+'</div>';pop.hidden=false;pop.querySelector('[data-pick]').focus({preventScroll:true});}
 const picture=r=>{const a=r.archive_id&&typeof archive!=='undefined'&&archive?.find(a=>a.id===r.archive_id);return a?'<div class="nk-art">'+art(a,'ARCHIVE / '+a.id)+'</div>':'';};
 function hud(){const {w,h:ht}=dimensions,seen=shown.filter(r=>{if(!r.coordinates||r.record_type!=='incident')return false;const [x,y]=screen(xy(r.coordinates));return x>=0&&y>=0&&x<=w&&y<=ht;});
  const bar=(label,n,col)=>'<div class="nk-row"><span>'+label+'</span><i><em style="width:'+(seen.length?100*n/seen.length:0)+'%;background:'+col+'"></em></i><b>'+n+'</b></div>';
  const out='<p>'+seen.length+' incidents in view'+(seen.some(r=>r.preview)?' · '+seen.filter(r=>r.preview).length+' field previews':'')+'</p>'+Object.keys(colours).map(c=>bar(c,seen.filter(r=>cls(r.fortitude)===c).length,colours[c])).join('')+'<p>Setting</p>'+['inland','coastal','offshore'].map(d=>bar(d,seen.filter(r=>r.domain===d).length,'#70b5e4')).join('')+'<p>Impact in view</p>'+bar('Displaced',seen.filter(r=>r.displaced>0).length,'#70b5e4')+bar('Civilian deaths',seen.filter(r=>r.civilian_fatalities>0).length,'#e36368');
  if(out!==hud.last)bars.lastElementChild.innerHTML=hud.last=out;}
 function card(id){const r=records.find(r=>r.id===id);if(!r)return;closeReport();closePop();selected=id;pop.innerHTML='<button type="button" data-close aria-label="Close">×</button>'+(group.some(g=>g.id===id)?'<button type="button" data-back>← Back to group</button>':'')+picture(r)+'<strong>'+h(r.location)+'</strong><span>'+h(r.id+' · '+r.year+' · '+cls(r.fortitude)+(r.preview?' · FIELD PREVIEW':''))+'</span><span>Destruction: '+h(H.compactYen(r.direct_destruction_jpy_2038))+' · Displaced: '+h(number(r.displaced))+'</span><button type="button" data-nkir-id="'+h(r.id)+'">Full report</button><button type=\"button\" data-site=\"'+h(r.id)+'\">Enter site view</button>';pop.hidden=false;draw();}

 // Local map analysis: real register years, user-controlled saved views and comparisons.
 let historyTimer=0,regionMode=false,linkedIncident=null;
 const historicalYears=()=>[...new Set(records.filter(r=>!r.preview).map(r=>r.year).filter(y=>Number.isFinite(y)&&y>=1908&&y<=2038))].sort((a,b)=>a-b);
 const setToolStatus=t=>{$('nk-analysis-status').textContent=t;};
 function stopHistory(){clearInterval(historyTimer);historyTimer=0;$('nk-history-play').textContent='Play history';$('nk-history-play').setAttribute('aria-pressed','false');}
 function historyStep(year){$('nk-period').value='custom';$('nk-from').value=1908;$('nk-to').value=year;$('nk-history-year').textContent='1908–'+year;update();}
 function playHistory(){
  if(!loaded)return;if(historyTimer){stopHistory();return}
  const years=historicalYears();if(!years.length)return;let i=years.findIndex(y=>y>Number($('nk-to').value));if(i<0)i=0;
  $('nk-recruits').checked=false;$('nk-dots').checked=true;syncFortitudeScale();
  $('nk-history-play').textContent='Pause history';$('nk-history-play').setAttribute('aria-pressed','true');
  const step=()=>{if(i>=years.length||$('world').hidden||document.hidden){stopHistory();return;}historyStep(years[i++]);};step();historyTimer=setInterval(step,850);
 }
 $('nk-history-play').addEventListener('click',playHistory);
 $('nk-history-reset').addEventListener('click',()=>{stopHistory();$('nk-period').value='all';$('nk-from').value=1908;$('nk-to').value=2038;update();});
 $('nk-region-pick').addEventListener('click',()=>{regionMode=!regionMode;$('nk-region-pick').setAttribute('aria-pressed',String(regionMode));map.classList.toggle('nk-region-mode',regionMode);setToolStatus(regionMode?'Select a prefecture on the map.':'Region selection off.');});
 $('nk-region-clear').addEventListener('click',()=>{$('nk-prefecture').value='';update();setToolStatus('Showing all prefectures and waters.');});
 function chooseRegion(name){stopHistory();const option=[...$('nk-prefecture').options].find(o=>o.value===name);if(!option)return;$('nk-prefecture').value=option.value;regionMode=false;map.classList.remove('nk-region-mode');$('nk-region-pick').setAttribute('aria-pressed','false');update();setToolStatus('Regional filter applied: '+name+'. Statistics reflect the active filters.');}
 map.addEventListener('click',e=>{if(!regionMode||skipClick)return;const path=e.target.closest('[data-prefecture]');if(path){e.stopPropagation();chooseRegion(path.dataset.prefecture);}});
 function comparison(){
  const a=records.find(r=>r.id===$('nk-compare-a').value),b=records.find(r=>r.id===$('nk-compare-b').value),target=$('nk-compare-result');
  if(!a||!b||a===b){target.textContent='Choose two different incident records.';return;}
  const fields=[['Year',r=>r.year],['Fortitude',r=>r.fortitude==null?'Unknown':r.fortitude.toFixed(1)],['Initial response',r=>duration(r.response_seconds)],['Direct destruction',r=>yen(r.direct_destruction_jpy_2038)],['Displaced civilians',r=>number(r.displaced)],['Neutralisations',r=>number(r.neutralised_count)],['Responding divisions',r=>textArray(r.responding_divisions)]];
  target.innerHTML='<div class="nk-comparison-grid"><b>Metric</b><b>'+h(a.location)+'</b><b>'+h(b.location)+'</b>'+fields.map(([label,fn])=>'<span>'+h(label)+'</span><span>'+h(fn(a))+'</span><span>'+h(fn(b))+'</span>').join('')+'</div><small>Historical register values only; unknowns are not treated as zero.</small>';
 }
 for(const id of ['nk-compare-a','nk-compare-b'])$(id).addEventListener('change',comparison);
 function initialiseAnalysis(){const opt='<option value="">Select incident</option>'+records.filter(r=>!r.preview&&r.record_type==='incident').map(r=>'<option value="'+h(r.id)+'">'+h(r.year+' · '+r.location+' · '+r.id)+'</option>').join('');$('nk-compare-a').innerHTML=opt;$('nk-compare-b').innerHTML=opt;}
 function openIncidentLink(force=false){if(!loaded||$('world').hidden||document.body.classList.contains('entry-locked')||$('main')?.getAttribute('aria-busy')==='true')return;const m=location.hash.match(/^#world\/(incident|facility)\/([^/]+)$/);if(!m){linkedIncident=null;return}let id;try{id=decodeURIComponent(m[2])}catch{return}if(!force&&linkedIncident===location.hash)return;if(m[1]==='facility'){const f=facilities.find(f=>f.id===id),b=f&&bases.find(b=>b.division_id===f.division_id);if(!f||!b)return;linkedIncident=location.hash;showMap();locate(b.coordinates,10);if(f.type==='base')baseCard(b.division_id);else showTraining(b.division_id);return;}const r=records.find(r=>r.id===id);if(!r)return;linkedIncident=location.hash;showMap();if(r.coordinates)locate(r.coordinates,7);showRecord(id);}
 for(const ev of ['kdc:module-ready','kdc:archive-ready'])document.addEventListener(ev,()=>openIncidentLink());document.addEventListener('kdc:open-deep-link',()=>openIncidentLink(true));window.addEventListener('hashchange',()=>openIncidentLink());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHistory()});

 function setDates(){const p=$('nk-period').value;if(p==='all'){$('nk-from').value=1908;$('nk-to').value=2038;}else if(p!=='custom'){$('nk-from').value=2038-Number(p);$('nk-to').value=2038;}update();}
 async function start(){
  if(loading||loaded)return;loading=true;$('nk-loading').textContent='Loading public incident records…';
  try{const [d,b,g,p,f]=await Promise.all([load('data/incidents.json?v=20261208-nkir4'),load('data/kdc-bases.json?v=20261208-nkir1'),load('data/japan.geojson?v=20261208-nkir1').catch(()=>null),load('data/recruit-field-reports.json?v=1').catch(()=>({records:[]})),load('data/kdc-facilities.json?v=2').catch(()=>({facilities:[],network:{nodes:[]}}))]);
   if(!Array.isArray(d.records)||!Array.isArray(b.bases))throw Error('Invalid register data');fieldReports=Array.isArray(p.records)?p.records:[];records=d.records.concat(fieldReports);$('nk-recruits').disabled=!fieldReports.length;bases=b.bases;facilities=f.facilities||[];facilityPolicy=f.policy||{};network=f.network||{nodes:[]};$('nk-training-areas').disabled=!facilities.length;$('nk-network').disabled=!(network.nodes||[]).length;geo=g;paths='<g class="nk-terrain" pointer-events="none">'+terrainImage('data/japan-terrain-region.webp?v=1',65,-5,195,75)+terrainImage('data/japan-terrain-detail.webp?v=1',116,17,160,50)+'</g>'+mapPath();
   load('data/japan-urban.json?v=1').then(u=>{const d=u.rings.map(r=>'M'+r.map(c=>xy(c).map(n=>n.toFixed(2))).join('L')+'Z').join('');paths+='<path class="nk-urban" d="'+d+'" fill="#ffd98a" fill-opacity=".5" stroke="#ffb84d" stroke-opacity=".35" stroke-width="3" vector-effect="non-scaling-stroke" pointer-events="none"/>';map.dataset.size='';requestDraw();}).catch(()=>{});
   const option=(v,label=v)=>'<option value="'+h(v)+'">'+h(label)+'</option>';
   $('nk-prefecture').insertAdjacentHTML('beforeend',[...new Set((geo?.features||[]).map(f=>f.properties.shapeName).concat(records.map(r=>r.prefecture).filter(Boolean)))].sort().map(v=>option(v)).join(''));
   $('nk-division').insertAdjacentHTML('beforeend',bases.map(b=>option(b.division_id,b.division_id+' / '+b.name)).join(''));
   $('nk-base-list').innerHTML=bases.map(b=>'<button type="button" data-base="'+h(b.division_id)+'"><span class="nk-base-num">'+h(b.division_id)+'</span><span><strong>'+h(b.name)+'</strong><small>'+h(b.area)+'</small></span><span aria-hidden="true">↗</span></button>').join('');
   loaded=true;loading=false;$('nk-loading').hidden=true;$('nk-content').hidden=false;syncFortitudeScale();mapSize();view={...fit};update();initialiseAnalysis();initialiseStartRow();openIncidentLink();
   if(typeof ResizeObserver==='function'){new ResizeObserver(()=>{if(!wrap.clientWidth)return;const old=fit?.scale;fit=null;mapSize();if(!view)view={...fit};else if(old&&view.scale<=old*1.02)view={...fit};requestDraw();}).observe(wrap);}
   else window.addEventListener('resize',()=>{fit=null;mapSize();requestDraw();});
  }catch(e){loading=false;$('nk-loading').textContent='Incident register unavailable. Other world records remain accessible. ';const retry=document.createElement('button');retry.type='button';retry.textContent='Retry';retry.addEventListener('click',start);$('nk-loading').append(retry);console.error('NKIR',e);}
 }
 root.addEventListener('click',e=>{const t=e.target.closest('[data-nkir-id],[data-base],[data-training],[data-network],[data-mode],[data-view],[data-cluster],[data-filter-base]');if(!t||!root.contains(t)){if(basePreview&&map.contains(e.target)&&!skipClick)closePop();return;}if(skipClick&&map.contains(t)){skipClick=false;return;}clickAction(t);});
 const terrainLevel=$('nk-terrain-level'),terrainToggle=$('nk-terrain-on'),terrainValue=$('nk-terrain-value');
 function syncTerrainBrightness(){
  const value=Number(terrainLevel.value),min=Number(terrainLevel.min),max=Number(terrainLevel.max);
  root.style.setProperty('--terrain',String(value/100));
  terrainLevel.style.setProperty('--nk-bright-progress',((value-min)/(max-min)*100)+'%');
  terrainValue.value=value+'%';
  terrainLevel.setAttribute('aria-valuetext',value+' percent');
  terrainLevel.disabled=!terrainToggle.checked;
 }
 terrainLevel.addEventListener('input',syncTerrainBrightness);
 terrainToggle.addEventListener('change',syncTerrainBrightness);
 syncTerrainBrightness();
 $('nk-clear-cluster').addEventListener('click',()=>list());
 $('nk-period').addEventListener('change',()=>{stopHistory();setDates();});
 // Keep numeric year fields, presets and the two accessible native range sliders in sync.
 let yearFrame=0;
 function sliderInput(which){stopHistory();const a=$('nk-from-slider'),b=$('nk-to-slider');let from=+a.value,to=+b.value;if(from>to){if(which==='from')to=from;else from=to;}a.value=from;b.value=to;$('nk-from').value=from;$('nk-to').value=to;$('nk-period').value='custom';$('nk-year-label').textContent=from+'–'+to;if(!yearFrame)yearFrame=requestAnimationFrame(()=>{yearFrame=0;update();});}
 $('nk-from-slider').addEventListener('input',()=>sliderInput('from'));
 $('nk-to-slider').addEventListener('input',()=>sliderInput('to'));
 ['nk-search','nk-from','nk-to','nk-class','nk-environment','nk-prefecture','nk-division','nk-impact','nk-cost','nk-type'].forEach(id=>$(id).addEventListener(id==='nk-search'?'input':'change',()=>{stopHistory();if(id==='nk-search'){clearTimeout(update.t);update.t=setTimeout(update,160);return;}if(id==='nk-from'||id==='nk-to')$('nk-period').value='custom';update();}));
 ['nk-dots','nk-bases','nk-training-areas','nk-network','nk-coverage'].forEach(id=>$(id).addEventListener('change',draw));
 $('nk-recruits').addEventListener('change',()=>{syncFortitudeScale();update();});
 $('nk-dots').addEventListener('change',()=>{syncFortitudeScale();draw();});
 $('nk-reset').addEventListener('click',()=>{stopHistory();$('nk-filter-form').reset();mode='density';root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));syncFortitudeScale();update();resetView();});
 map.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:view.cx,cy:view.cy,moved:false};skipClick=false;});
 map.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)>5){drag.moved=true;map.setPointerCapture(e.pointerId);map.classList.add('nk-dragging');}if(drag.moved){view.cx=drag.cx-dx/view.scale;view.cy=drag.cy-dy/view.scale;clampView();drag.cx=view.cx;drag.cy=view.cy;drag.x=e.clientX;drag.y=e.clientY;requestDraw();}});
 function endDrag(e){if(!drag||drag.id!==e.pointerId)return;skipClick=drag.moved;drag=null;map.classList.remove('nk-dragging');if(map.hasPointerCapture(e.pointerId))map.releasePointerCapture(e.pointerId);setTimeout(()=>{skipClick=false;},50);}
 map.addEventListener('pointerup',endDrag);map.addEventListener('pointercancel',endDrag);
 map.addEventListener('wheel',e=>{if(!view)return;const step=e.deltaY*(e.deltaMode===1?33:1);
  if(step>0&&view.scale<=fit.scale*1.001&&!e.ctrlKey)return; // fully zoomed out: let the page scroll
  e.preventDefault();const r=map.getBoundingClientRect();zoom(Math.exp(-Math.max(-120,Math.min(120,step))*.0022),[e.clientX-r.left,e.clientY-r.top]);},{passive:false});
 map.addEventListener('dblclick',e=>{if(e.target.closest('.nk-map-action'))return;const r=map.getBoundingClientRect();zoom(1.8,[e.clientX-r.left,e.clientY-r.top]);});
 const touches=new Map();let gap=0;
 map.addEventListener('pointerdown',e=>{touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){drag=null;gap=0;}});
 map.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size!==2)return;const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),r=map.getBoundingClientRect();if(gap)zoom(d/gap,[(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top]);gap=d;});
 for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>touches.delete(e.pointerId));
 pop.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;e.stopPropagation();if('close' in t.dataset){closePop(true);}else if(t.dataset.baseZoom){const id=t.dataset.baseZoom,b=bases.find(b=>b.division_id===id);if(b){closePop();locate(b.coordinates,Math.min(45,Math.max(10,view.scale)));baseCard(id);}}else if(t.dataset.baseReport){closePop();showBase(t.dataset.baseReport);}else if(t.dataset.pick){card(t.dataset.pick);pop.querySelector('button').focus({preventScroll:true});}else if('back' in t.dataset)chooser();else if('zoom' in t.dataset){const p=group.map(r=>xy(r.coordinates));view.cx=p.reduce((a,q)=>a+q[0],0)/p.length;view.cy=p.reduce((a,q)=>a+q[1],0)/p.length;zoom(2.5);}else if(t.dataset.nkirId){closePop();showRecord(t.dataset.nkirId);}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('nk-site')?.open&&!$('detail')?.open&&(spider||!pop.hidden)){const wasBase=!!basePreview;spider=null;closePop(wasBase);if(wasBase)e.preventDefault();draw();}});
 map.addEventListener('keydown',e=>{const t=e.target.closest('[data-nkir-id],[data-base],[data-training],[data-network],[data-cluster],[data-view]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();clickAction(t);return;}if(e.target!==map)return;if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.5);}else if(e.key==='-'){e.preventDefault();zoom(1/1.5);}else if(e.key.startsWith('Arrow')){e.preventDefault();view.cx+=(e.key==='ArrowRight'?45:e.key==='ArrowLeft'?-45:0)/view.scale;view.cy+=(e.key==='ArrowDown'?45:e.key==='ArrowUp'?-45:0)/view.scale;draw();}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!$('nk-site')?.open&&$('nk-map-panel').classList.contains('nk-fullscreen')&&!document.getElementById('detail').open){e.preventDefault();clickAction($('nk-expand'));}});
 const world=document.getElementById('world');
 function maybeStart(){if(!world.hidden){if(!loaded)start();else if(wrap.clientWidth){fit=null;mapSize();requestDraw();openIncidentLink();}}else{stopHistory();linkedIncident=null;if($('nk-map-panel').classList.contains('nk-fullscreen'))clickAction($('nk-expand'));}}
 new MutationObserver(maybeStart).observe(world,{attributes:true,attributeFilter:['hidden']});
 maybeStart();
})((function nkirHelpers(){
 const cls=f=>f==null?'Unknown':f<3?'Minor':f<5?'Standard':f<7?'Greater':f<8?'Disaster':f<9?'Catastrophe':'Calamity';
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const sum=(rows,k)=>{const v=rows.map(r=>r[k]).filter(Number.isFinite);return {value:v.length?v.reduce((a,b)=>a+b,0):null,known:v.length,total:rows.length};};
 const select=(records,f)=>records.filter(r=>{
  const i=r.record_type==='incident',cost=r.direct_destruction_jpy_2038;
  const matchImpact=!f.impact||(f.impact==='deaths'&&r.civilian_fatalities>0)||(f.impact==='displaced'&&r.displaced>0)||(f.impact==='evacuated'&&r.evacuated>0)||(f.impact==='none'&&r.civilian_fatalities===0&&r.civilian_injuries===0);
  const matchCost=!f.cost||(f.cost==='unknown'&&cost==null)||(f.cost==='zero'&&cost===0)||(f.cost==='millions'&&cost>0&&cost<1e9)||(f.cost==='billions'&&cost>=1e9&&cost<1e12)||(f.cost==='trillions'&&cost>=1e12);
  return r.year>=f.from&&r.year<=f.to&&(!f.class||cls(r.fortitude)===f.class)&&(!f.environment||r.domain===f.environment||r.environment?.includes(f.environment))&&(!f.division||r.responding_divisions?.includes(f.division))&&(!f.prefecture||r.prefecture===f.prefecture)&&(!f.type||(f.type==='incident'?i:f.type==='evidence'?!i:r.before_landfall===true))&&matchImpact&&matchCost&&norm([r.id,r.archive_id,r.location,r.prefecture,r.morphology,r.responding_organisations,r.summary].join(' ')).includes(norm(f.q).trim());
 });
 const integer=v=>v==null?'Not recorded':Number(v).toLocaleString('en-GB');
 const yen=v=>v==null?'Not recorded':'¥'+integer(v);
 const compactYen=v=>{if(v==null)return 'Not recorded';if(v>=1e12)return '¥'+(v/1e12).toFixed(2).replace(/0$/,'').replace(/\.$/,'')+'T';if(v>=1e9)return '¥'+(v/1e9).toFixed(2).replace(/0$/,'').replace(/\.$/,'')+'bn';if(v>=1e6)return '¥'+(v/1e6).toFixed(2).replace(/0$/,'').replace(/\.$/,'')+'m';return yen(v);};
 const duration=v=>v==null?'Not recorded':Math.floor(v/60)+'m '+Math.round(v%60)+'s';
 const statistics=rows=>{const inc=rows.filter(r=>r.record_type==='incident'),p={};for(const r of inc){if(r.prefecture&&r.domain!=='offshore')p[r.prefecture]=(p[r.prefecture]||0)+1;}
  const order=Object.entries(p).sort((a,b)=>b[1]-a[1]),top=order.length?order.filter(e=>e[1]===order[0][1]).map(e=>e[0]).join(' / '):'Not recorded';
  const resp=sum(inc,'response_seconds');
  return {inc,observations:rows.length-inc.length,top,average:{...resp,value:resp.value==null?null:Math.round(resp.value/resp.known)},offshore:inc.filter(r=>r.domain==='offshore').length,inland:inc.filter(r=>r.domain==='inland').length,coastal:inc.filter(r=>r.domain==='coastal').length,unknownDomain:inc.filter(r=>!r.domain).length,landfall:inc.filter(r=>r.before_landfall===true).length,multi:inc.filter(r=>r.responding_divisions.length>1).length,get:k=>sum(inc,k)};
 };
 return {cls,norm,sum,select,integer,yen,compactYen,duration,statistics};
})());
