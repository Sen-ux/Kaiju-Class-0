'use strict';
// Expanded from the supplied Claude NKIR preview; local data and SVG/Canvas only.
(function nkirMain(H){
 const root=document.getElementById('nkir');if(!root)return;
 const $=id=>document.getElementById(id),h=v=>String(v??'Not recorded').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const map=$('nk-map'),wrap=$('nk-map-wrap'),report=$('nk-report'),recordList=$('nk-records');
 const cls=H.cls,number=H.integer,yen=H.yen,duration=H.duration;
 const xy=([lon,lat])=>[(lon-120)*31.15,(46-lat)*38.46];
 const colours={Minor:'#9db1bb',Standard:'#ffc400',Greater:'#eea45f',Disaster:'#eb7839',Catastrophe:'#e36368',Calamity:'#c3a6f5',Unknown:'#a9a9a9'};
 const palette=[[0,[30,60,118]],[.18,[55,119,189]],[.37,[58,176,151]],[.60,[242,213,75]],[.80,[243,130,43]],[1,[234,60,49]]];
 let records=[],bases=[],geo=null,paths='',shown=[],mode='density',view=null,fit=null,heatURL='',heatExtent=null,clusters=new Map(),loaded=false,loading=false,selected=null,raf=0,drag=null,skipClick=false,dimensions={w:760,h:600};
 const load=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json();};
 function mapSize(){
  const w=Math.max(280,Math.round(wrap.clientWidth||760)),height=wrap.classList.contains('nk-expanded')?Math.max(380,Math.min(830,window.innerHeight-170)):Math.max(460,Math.min(650,Math.round(w*.83)));
  map.style.height=height+'px';dimensions={w,h:height};map.setAttribute('viewBox','0 0 '+w+' '+height);
  if(!fit){const bounds=geoBounds();fit={cx:(bounds[0]+bounds[2])/2,cy:(bounds[1]+bounds[3])/2,scale:Math.min((w-44)/(bounds[2]-bounds[0]),(height-44)/(bounds[3]-bounds[1]))};}
 }
 function geoBounds(){
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const f of geo?.features||[])for(const polygon of f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)for(const ring of polygon)for(const point of ring){
   const [x,y]=xy(point);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  for(const r of records){if(r.coordinates){const [x,y]=xy(r.coordinates);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}
  return Number.isFinite(minX)?[minX-16,minY-16,maxX+16,maxY+16]:[0,0,1000,1000];
 }
 function screen(p){return [(p[0]-view.cx)*view.scale+dimensions.w/2,(p[1]-view.cy)*view.scale+dimensions.h/2];}
 function visible(p,margin=15){return p[0]>-margin&&p[1]>-margin&&p[0]<dimensions.w+margin&&p[1]<dimensions.h+margin;}
 function resetView(){fit=null;mapSize();view={...fit};draw();}
 function makeHeat(){
  heatURL='';heatExtent=null;
  const pts=shown.filter(r=>r.record_type==='incident'&&r.coordinates).map(r=>xy(r.coordinates));if(!pts.length)return;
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
  return (geo?.features||[]).map(f=>{const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;const d=polys.flat().map(r=>'M'+r.map(c=>xy(c).map(n=>n.toFixed(2)).join(',')).join('L')+'Z').join('');return '<path d="'+d+'" fill="#33423f" stroke="#80938e" stroke-opacity=".7" stroke-width=".7" vector-effect="non-scaling-stroke" fill-rule="evenodd"><title>'+h(f.properties.shapeName)+'</title></path>';}).join('');
 }
 const overlap=(a,b)=>a.x<b.x+b.w+5&&a.x+a.w+5>b.x&&a.y<b.y+b.h+5&&a.y+a.h+5>b.y;
 function draw(){
  if(!loaded||!view||!wrap.clientWidth)return;
  const {w,h:height}=dimensions,scale=view.scale,dx=w/2-view.cx*scale,dy=height/2-view.cy*scale;
  let out='<defs><pattern id="nk-grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#64808a" stroke-opacity=".16" stroke-width=".6"/></pattern></defs><rect width="'+w+'" height="'+height+'" fill="#101b24"/><rect width="'+w+'" height="'+height+'" fill="url(#nk-grid)"/>';
  out+='<g transform="translate('+dx+' '+dy+') scale('+scale+')">'+paths;
  if($('nk-coverage').checked)for(const b of bases){const p=xy(b.coordinates),radius=b.division_id==='01'?112:b.division_id==='06'?94:66;out+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+radius+'" fill="#70b5e4" fill-opacity=".045" stroke="#70b5e4" stroke-opacity=".45" stroke-width="1" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>';}
  if(mode==='density'&&heatURL)out+='<image href="'+heatURL+'" x="'+heatExtent[0]+'" y="'+heatExtent[1]+'" width="'+heatExtent[2]+'" height="'+heatExtent[3]+'" preserveAspectRatio="none" pointer-events="none"/>';
  out+='</g>';
  // General geographic labels use real sea locations; hide at close zoom to avoid label noise.
  if(scale<fit.scale*2.5){for(const [name,loc] of [['SEA OF JAPAN',[134.9,38.5]],['PACIFIC OCEAN',[143.6,31.9]],['EAST CHINA SEA',[125.6,29.2]]]){const p=screen(xy(loc));if(visible(p,0)&&p[0]>55&&p[0]<w-55&&p[1]>30&&p[1]<height-15)out+='<text x="'+p[0]+'" y="'+p[1]+'" text-anchor="middle" fill="#90aab9" font-family="Arial,sans-serif" font-size="10" letter-spacing="1.2" opacity=".74" pointer-events="none">'+name+'</text>';}}
  const markers=mode!=='density'||$('nk-dots').checked,points=shown.filter(r=>r.coordinates&&r.record_type==='incident').map(r=>({r,p:screen(xy(r.coordinates))})).filter(o=>visible(o.p,25));
  clusters.clear();
  if(markers){
   const grid=new Map(),cell=mode==='incidents'||mode==='density'?29:38;
   for(const o of points){const k=Math.floor(o.p[0]/cell)+','+Math.floor(o.p[1]/cell);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(o);}
   for(const group of grid.values()){
    const x=group.reduce((s,o)=>s+o.p[0],0)/group.length,y=group.reduce((s,o)=>s+o.p[1],0)/group.length;
    if(group.length>1){
     const id='c'+clusters.size;clusters.set(id,group);
     const rr=Math.min(19,10+Math.log2(group.length)*2.0),max=Math.max(...group.map(o=>o.r.fortitude??0)),colour=mode==='fortitude'?colours[cls(max)]:'#ffc400';
     out+='<g class="nk-map-action nk-cluster" role="button" tabindex="0" data-cluster="'+id+'" aria-label="'+group.length+' incidents; expand cluster"><circle cx="'+x+'" cy="'+y+'" r="'+rr+'" fill="#172329" stroke="'+colour+'" stroke-width="2"/><text x="'+x+'" y="'+(y+4)+'" fill="#fff" text-anchor="middle" font-size="12" font-weight="700">'+group.length+'</text><title>'+group.length+' incidents</title></g>';
    }else{
     const r=group[0].r,metric=mode==='cost'?r.direct_destruction_jpy_2038:mode==='displaced'?r.displaced:null,isMetric=mode==='cost'||mode==='displaced';
     const rr=isMetric?(metric==null?5:Math.min(15,3+Math.log10(metric+1)*(mode==='cost'?.9:2.5))):mode==='fortitude'?3+(r.fortitude??0)*.65:4.5;
     const fill=isMetric?(metric==null?'none':mode==='cost'?'#ffc400':'#70b5e4'):mode==='fortitude'?colours[cls(r.fortitude)]:'#e9eeee';
     const stroke=selected===r.id?'#fff':'#101b24';
     out+='<g class="nk-map-action" role="button" tabindex="0" data-nkir-id="'+h(r.id)+'" aria-label="'+h(r.id+' '+r.location)+'"><circle cx="'+x+'" cy="'+y+'" r="'+Math.max(12,rr)+'" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="'+rr+'" fill="'+fill+'" fill-opacity=".9" stroke="'+(isMetric&&metric==null?'#8eb2cf':stroke)+'" stroke-width="'+(selected===r.id?3:1.2)+'"/><title>'+h(r.location+' • '+r.id+' • F'+r.fortitude)+'</title></g>';
    }
   }
  }
  if($('nk-bases').checked){
   const kanto=bases.filter(b=>['01','03','05'].includes(b.division_id)),kp=kanto.map(b=>screen(xy(b.coordinates))),spread=Math.max(...kp.map(p=>Math.hypot(p[0]-kp[0][0],p[1]-kp[0][1])));
   const grouped=spread<55;let pins=bases.filter(b=>!grouped||!['01','03','05'].includes(b.division_id)).map(b=>({p:screen(xy(b.coordinates)),key:b.division_id,lines:[b.division_id+'  '+b.name],base:b}));
   if(grouped)pins.push({p:[kp.reduce((a,p)=>a+p[0],0)/3,kp.reduce((a,p)=>a+p[1],0)/3],key:'kanto',lines:kanto.map(b=>b.division_id+'  '+b.name)});
   pins=pins.filter(b=>visible(b.p,3));
   const occupied=pins.map(b=>({x:b.p[0]-11,y:b.p[1]-11,w:22,h:22})),font=w<450?11.5:13;
   for(const b of pins){
    const [x,y]=b.p,isGroup=b.key==='kanto',label=b.lines.join(', '),bw=Math.max(...b.lines.map(s=>s.length))*font*.61+20,bh=b.lines.length*(font+6)+12;
    const candidates=[
     [x+20,y-bh/2],[x-bw-20,y-bh/2],[x+20,y-bh-16],[x-bw-20,y-bh-16],[x+20,y+16],[x-bw-20,y+16],[x-bw/2,y-bh-22],[x-bw/2,y+22]
    ];
    const placed=candidates.map(([a,c])=>({x:Math.max(6,Math.min(w-bw-6,a)),y:Math.max(6,Math.min(height-bh-6,c)),w:bw,h:bh})).find(a=>!occupied.some(o=>overlap(a,o)));
    const action=isGroup?'data-view="kanto"':'data-base="'+b.key+'"';
    out+='<g class="nk-map-action nk-base-pin" tabindex="0" role="button" '+action+' aria-label="'+h(label+(isGroup?' — zoom to Kantō':' — open installation'))+'"><rect x="'+(x-10)+'" y="'+(y-10)+'" width="20" height="20" rx="2" fill="#12191c" stroke="#ffc400" stroke-width="2"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffc400">'+(isGroup?'3':b.key)+'</text>';
    if(placed){occupied.push(placed);const a=placed,tx=a.x+a.w/2,ty=a.y+a.h/2;out+='<path d="M'+x+' '+y+'L'+tx+' '+ty+'" fill="none" stroke="#ffc400" stroke-opacity=".75" stroke-width="1" pointer-events="none"/><rect x="'+a.x+'" y="'+a.y+'" width="'+a.w+'" height="'+a.h+'" rx="2" fill="#152027" stroke="#a98d36" stroke-width="1"/>'+b.lines.map((line,i)=>'<text x="'+(a.x+10)+'" y="'+(a.y+font+7+i*(font+6))+'" fill="#fff4ce" font-family="Arial, sans-serif" font-weight="600" font-size="'+font+'" letter-spacing="0.25">'+h(line)+'</text>').join('');}
    out+='<title>'+h(label)+'</title></g>';
   }
  }
  out+='<g pointer-events="none" font-family="Arial,sans-serif" font-size="10" fill="#aabdc7"><text x="12" y="17">HISTORICAL DATA // JPN</text><text x="'+(w-13)+'" y="17" text-anchor="end">N ↑</text></g>';
  map.innerHTML=out;
  const no=shown.filter(r=>r.record_type==='incident'&&!r.coordinates).length;
  $('nk-note').textContent=(geo?'47 prefectures · simplified coastlines · approximate fictional locations. ':'Geographic boundaries unavailable; the register and filters still work. ')+(no?no+' matched incident(s) have no established map position. ':'')+($('nk-coverage').checked?'Coverage circles are illustrative regional responsibility guides, not official borders. ':'');
  const legend=$('nk-legend');
  if(mode==='density')legend.innerHTML='<div class="nk-heat-key"></div><div class="nk-key-labels"><span>Low recorded frequency</span><span>High recorded frequency</span></div><small>Equal-weight density of mapped, filtered incidents. Relative scale, not severity or live risk.</small>';
  else if(mode==='fortitude')legend.innerHTML='<div class="nk-class-legend">'+Object.entries(colours).map(([c,col])=>'<span><i style="--nk-col:'+col+'"></i>'+c+'</span>').join('')+'</div><small>Marker size and colour represent peak fortitude. Cluster colour reflects the highest contained fortitude.</small>';
  else if(mode==='cost'||mode==='displaced')legend.innerHTML='<small><i class="nk-legend-circle" style="--nk-col:'+(mode==='cost'?'#ffc400':'#70b5e4')+'"></i> Larger circles represent higher '+(mode==='cost'?'direct destruction cost (2038 JPY)':'civilian displacement')+'; logarithmic size. Hollow = not recorded. Numbered circles are incident clusters.</small>';
  else legend.innerHTML='<small><i class="nk-legend-circle" style="--nk-col:#e9eeee"></i> Individual incidents · numbered circles group nearby records; select to expand.</small>';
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
  $('nk-list-count').textContent=cluster?rows.length+' records in selected cluster':rows.length+' / '+records.length+' published records';
  $('nk-clear-cluster').hidden=!cluster;
  recordList.innerHTML=rows.length?rows.map(r=>'<button type="button" data-nkir-id="'+h(r.id)+'" class="nk-list-item'+(selected===r.id?' selected':'')+'"><span class="nk-list-meta"><span>'+h(r.id)+'</span><span style="color:'+colours[cls(r.fortitude)]+'">'+h(r.fortitude==null?'EVIDENCE / ?':'F'+r.fortitude.toFixed(1))+'</span></span><strong>'+h(r.location)+'</strong><small>'+h(r.record_type==='historical_evidence'?'Historical evidence — no incursion':r.year+' · '+cls(r.fortitude)+(r.coordinates?'':' · position unknown'))+'</small></button>').join(''):'<p class="nk-empty">No records match the selected filters.</p>';
 }
 function syncYearSliders(){const from=+$('nk-from').value,to=+$('nk-to').value;$('nk-from-slider').value=from;$('nk-to-slider').value=to;$('nk-year-label').textContent=from+'–'+to;}
 function update(){
  syncYearSliders();const f=filters();if(f.from<1908||f.to>2038||f.from>f.to){$('nk-filter-message').textContent='Choose a valid year range between 1908 and 2038.';shown=[];}else{$('nk-filter-message').textContent='';shown=H.select(records,f);}
  selected=null;report.innerHTML='<p>Select an incident marker, installation or listed record to view its public report.</p>';
  stats(shown);list();makeHeat();requestDraw();
  $('nk-record-summary').textContent=shown.length+' published entries · '+shown.filter(r=>r.record_type==='incident'&&r.coordinates).length+' mapped incidents';
 }
 const textArray=v=>v==null?'Not recorded':v.length?v.join(' · '):'None disclosed';
 function rows(title,items){return '<section class="nk-report-section"><h4>'+h(title)+'</h4><dl>'+items.map(([k,v])=>'<div><dt>'+h(k)+'</dt><dd>'+h(v)+'</dd></div>').join('')+'</dl></section>';}
 function leaveExpanded(){if($('nk-map-panel').classList.contains('nk-fullscreen'))clickAction($('nk-expand'));}
 function showRecord(id){
  const r=records.find(r=>r.id===id);if(!r)return;leaveExpanded();selected=id;for(const b of recordList.querySelectorAll('[data-nkir-id]'))b.classList.toggle('selected',b.dataset.nkirId===id);
  const evidence=r.record_type==='historical_evidence';
  const metric=(k,fn=number)=>fn(r[k]),status=evidence?'HISTORICAL EVIDENCE':'INCIDENT CLOSED';
  let markup='<div class="nk-report-heading"><div><span class="nk-eyebrow">'+h(r.id+' // '+status)+'</span><h3>'+h(r.location)+'</h3><p>'+h(r.date??r.year)+' · '+h(cls(r.fortitude))+(r.fortitude==null?'':' / F'+r.fortitude.toFixed(1))+'</p></div><span class="nk-record-status">'+h(status)+'</span></div><p class="nk-summary">'+h(r.summary)+'</p>';
  markup+='<div class="nk-report-grid">';
  markup+=rows('01 / Incident & response',[['Report status',r.report_status],['Date precision',r.date_precision],['Prefecture / maritime region',r.prefecture??(r.domain==='offshore'?'Offshore waters':'Not recorded')],['Spatial precision',r.spatial_precision],['Environment',textArray(r.environment)],['Morphology',r.morphology],['Peak fortitude',r.fortitude==null?'Unmeasured':r.fortitude.toFixed(1)],['Primary specimens',metric('primary_specimens')],['Secondary organisms',metric('secondary_organisms')],['Neutralised specimens',metric('neutralised_count')],['Detection source',r.detection_source],['Historic maximum public alert',r.alert_level],['Responding divisions',textArray(r.responding_divisions.map(d=>{const b=bases.find(b=>b.division_id===d);return b?d+' / '+b.name:d;}))],['Responding organisations',textArray(r.responding_organisations)],['Initial arrival',duration(r.response_seconds)],['Suppression duration',duration(r.suppression_seconds)],['Outcome',r.outcome],['Neutralised before landfall',r.before_landfall==null?'Not recorded / not applicable':r.before_landfall?'Yes':'No'],['Disclosed armament categories',textArray(r.deployed_armaments)],['Numbered Series deployed',textArray(r.numbered_series_deployed)],['Later core-derived series (not deployed by implication)',r.core_derived_series??'None recorded']]);
  markup+=rows('02 / Civilian & economic impact',[['Civilian fatalities',metric('civilian_fatalities')],['Civilian nonfatal injuries',metric('civilian_injuries')],['Responder fatalities',metric('responder_fatalities')],['Responder nonfatal injuries',metric('responder_injuries')],['Evacuated',metric('evacuated')],['Displaced from homes',metric('displaced')],['Remaining displaced',metric('remaining_displaced')],['Displacement reporting date',r.displacement_as_of],['Repairable residential damage',metric('residential_damaged')],['Residential properties destroyed',metric('residential_destroyed')],['Direct destruction cost',metric('direct_destruction_jpy_2038',yen)],['Suppression damage (included above)',metric('suppression_damage_subset_jpy_2038',yen)],['Recovery expenditure',metric('recovery_jpy_2038',yen)],['Indirect losses',metric('indirect_losses_jpy_2038',yen)],['Total economic impact',metric('total_economic_impact_jpy_2038',yen)],['Original nominal damage',metric('nominal_damage_jpy',yen)],['Original price year',r.nominal_price_year],['Price basis',r.price_basis]]);
  markup+='</div>'+rows('03 / Recovery & publication',[['Infrastructure damage',r.infrastructure_summary],['Recovery authority',r.recovery_authority],['Reopening date',r.reopening_date],['Verification notes',r.verification_notes],['Disclosure basis',evidence?'Historical evidence / no confirmed incursion':r.year<2007?'Retrospective public record, disclosure programme':'Kaiju Incident Disclosure Act, 2007 — fictional public release']]);
  markup+='<div class="nk-report-links">'+(r.archive_id?'<button type="button" class="open-record" data-kind="archive" data-id="'+h(r.archive_id)+'">Open linked R&amp;D specimen dossier · '+h(r.archive_id)+' ↗</button>':'')+(r.recovery_authority?.includes('Kaidō')?'<a href="#recovery">Visit civilian recovery services ↗</a>':'')+'<button type="button" data-view="locate" data-location-id="'+h(r.id)+'" '+(!r.coordinates?'disabled':'')+'>Locate on map</button></div>';
  report.innerHTML=markup;report.scrollIntoView({block:'nearest',behavior:'instant'});draw();
 }
 function showBase(id){
  const b=bases.find(b=>b.division_id===id);if(!b)return;leaveExpanded();selected=null;for(const a of recordList.querySelectorAll('[data-nkir-id]'))a.classList.remove('selected');
  const rr=shown.filter(r=>r.record_type==='incident'&&r.responding_divisions.includes(id)),s=H.statistics(rr);
  report.innerHTML='<div class="nk-report-heading"><div><span class="nk-eyebrow">KDC // DIVISION '+h(b.division_id)+'</span><h3>'+h(b.name)+'</h3><p>'+h(b.area)+'</p></div></div><p class="nk-summary">'+h(b.role)+'</p>'+rows('Installation record',[['Location status','Approximate fictional locator; not an exact installation address'],['Operational responsibility',b.area],['Recorded responses in current selection',number(rr.length)],['Direct destruction across these incidents',yen(s.get('direct_destruction_jpy_2038').value)],['Civilian displacement across these incidents',number(s.get('displaced').value)],['Average response duration',duration(s.average.value)],['Note','Cross-division responses appear in each responding base view; national totals count each incident only once.']])+'<div class="nk-report-links"><button type="button" data-filter-base="'+h(id)+'">Filter to responding division</button><button type="button" data-view="base-locate" data-base-id="'+h(id)+'">Locate installation</button></div>';
  report.scrollIntoView({block:'nearest',behavior:'instant'});
 }
 function zoom(f,at=null){const next=Math.max(fit.scale*.75,Math.min(45,view.scale*f));if(at){const wx=(at[0]-dimensions.w/2)/view.scale+view.cx,wy=(at[1]-dimensions.h/2)/view.scale+view.cy;view.cx=wx-(at[0]-dimensions.w/2)/next;view.cy=wy-(at[1]-dimensions.h/2)/next;}view.scale=next;draw();}
 function locate(p,scale=5){const a=xy(p);view={cx:a[0],cy:a[1],scale:Math.max(fit.scale,scale)};draw();map.focus({preventScroll:true});}
 function kanto(){locate([139.59,35.60],Math.min(20,Math.max(9,dimensions.w/45)));}
 function clickAction(t){
  const d=t.dataset;
  if(d.mode){mode=d.mode;root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));draw();}
  else if(d.cluster){const group=clusters.get(d.cluster);if(!group)return;const clusterRecords=group.map(o=>o.r);list(clusterRecords,true);if(view.scale<35){const a=group.map(o=>xy(o.r.coordinates));view.cx=a.reduce((s,p)=>s+p[0],0)/a.length;view.cy=a.reduce((s,p)=>s+p[1],0)/a.length;view.scale=Math.min(45,view.scale*2);draw();}map.focus({preventScroll:true});}
  else if(d.view){if(d.view==='japan')resetView();else if(d.view==='kanto')kanto();else if(d.view==='in')zoom(1.6);else if(d.view==='out')zoom(1/1.6);else if(d.view==='locate'){const r=records.find(r=>r.id===d.locationId);if(r?.coordinates){locate(r.coordinates,7);wrap.scrollIntoView({block:'nearest',behavior:'instant'});}}else if(d.view==='base-locate'){const b=bases.find(b=>b.division_id===d.baseId);if(b){locate(b.coordinates,10);wrap.scrollIntoView({block:'nearest',behavior:'instant'});}}else if(d.view==='expand'){const panel=$('nk-map-panel'),expanded=panel.classList.toggle('nk-fullscreen');wrap.classList.toggle('nk-expanded',expanded);t.textContent=expanded?'Exit expanded view':'Expand map';t.setAttribute('aria-pressed',String(expanded));document.body.classList.toggle('nk-map-open',expanded);fit=null;mapSize();view={...fit};draw();if(expanded)t.focus();}}
  else if(d.filterBase){$('nk-division').value=d.filterBase;update();}
  else if(d.base){showBase(d.base);}
  else if(d.nkirId){showRecord(d.nkirId);}
 }
 function setDates(){const p=$('nk-period').value;if(p==='all'){$('nk-from').value=1908;$('nk-to').value=2038;}else if(p!=='custom'){$('nk-from').value=2038-Number(p);$('nk-to').value=2038;}update();}
 async function start(){
  if(loading||loaded)return;loading=true;$('nk-loading').textContent='Loading public incident records…';
  try{const [d,b,g]=await Promise.all([load('data/incidents.json?v=20261208-nkir1'),load('data/kdc-bases.json?v=20261208-nkir1'),load('data/japan.geojson?v=20261208-nkir1').catch(()=>null)]);
   if(!Array.isArray(d.records)||!Array.isArray(b.bases))throw Error('Invalid register data');records=d.records;bases=b.bases;geo=g;paths=mapPath();
   const option=(v,label=v)=>'<option value="'+h(v)+'">'+h(label)+'</option>';
   $('nk-prefecture').insertAdjacentHTML('beforeend',[...new Set((geo?.features||[]).map(f=>f.properties.shapeName).concat(records.map(r=>r.prefecture).filter(Boolean)))].sort().map(v=>option(v)).join(''));
   $('nk-division').insertAdjacentHTML('beforeend',bases.map(b=>option(b.division_id,b.division_id+' / '+b.name)).join(''));
   $('nk-base-list').innerHTML=bases.map(b=>'<button type="button" data-base="'+h(b.division_id)+'"><span class="nk-base-num">'+h(b.division_id)+'</span><span><strong>'+h(b.name)+'</strong><small>'+h(b.area)+'</small></span><span aria-hidden="true">↗</span></button>').join('');
   loaded=true;loading=false;$('nk-loading').hidden=true;$('nk-content').hidden=false;mapSize();view={...fit};update();
   if(typeof ResizeObserver==='function'){new ResizeObserver(()=>{if(!wrap.clientWidth)return;const old=fit?.scale;fit=null;mapSize();if(!view)view={...fit};else if(old&&view.scale<=old*1.02)view={...fit};requestDraw();}).observe(wrap);}
   else window.addEventListener('resize',()=>{fit=null;mapSize();requestDraw();});
  }catch(e){loading=false;$('nk-loading').textContent='Incident register unavailable. Other world records remain accessible. ';const retry=document.createElement('button');retry.type='button';retry.textContent='Retry';retry.addEventListener('click',start);$('nk-loading').append(retry);console.error('NKIR',e);}
 }
 root.addEventListener('click',e=>{const t=e.target.closest('[data-nkir-id],[data-base],[data-mode],[data-view],[data-cluster],[data-filter-base]');if(!t||!root.contains(t))return;if(skipClick&&map.contains(t)){skipClick=false;return;}clickAction(t);});
 $('nk-clear-cluster').addEventListener('click',()=>list());
 $('nk-period').addEventListener('change',setDates);
 // Keep numeric year fields, presets and the two accessible native range sliders in sync.
 let yearFrame=0;
 function sliderInput(which){const a=$('nk-from-slider'),b=$('nk-to-slider');let from=+a.value,to=+b.value;if(from>to){if(which==='from')to=from;else from=to;}a.value=from;b.value=to;$('nk-from').value=from;$('nk-to').value=to;$('nk-period').value='custom';$('nk-year-label').textContent=from+'–'+to;if(!yearFrame)yearFrame=requestAnimationFrame(()=>{yearFrame=0;update();});}
 $('nk-from-slider').addEventListener('input',()=>sliderInput('from'));
 $('nk-to-slider').addEventListener('input',()=>sliderInput('to'));
 ['nk-search','nk-from','nk-to','nk-class','nk-environment','nk-prefecture','nk-division','nk-impact','nk-cost','nk-type'].forEach(id=>$(id).addEventListener(id==='nk-search'?'input':'change',()=>{if(id==='nk-from'||id==='nk-to')$('nk-period').value='custom';update();}));
 ['nk-dots','nk-bases','nk-coverage'].forEach(id=>$(id).addEventListener('change',draw));
 $('nk-reset').addEventListener('click',()=>{$('nk-filter-form').reset();mode='density';root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));update();resetView();});
 map.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:view.cx,cy:view.cy,moved:false};skipClick=false;});
 map.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)>5){drag.moved=true;map.setPointerCapture(e.pointerId);map.classList.add('nk-dragging');}if(drag.moved){view.cx=drag.cx-dx/view.scale;view.cy=drag.cy-dy/view.scale;requestDraw();}});
 function endDrag(e){if(!drag||drag.id!==e.pointerId)return;skipClick=drag.moved;drag=null;map.classList.remove('nk-dragging');if(map.hasPointerCapture(e.pointerId))map.releasePointerCapture(e.pointerId);setTimeout(()=>{skipClick=false;},50);}
 map.addEventListener('pointerup',endDrag);map.addEventListener('pointercancel',endDrag);
 map.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();const r=map.getBoundingClientRect();zoom(e.deltaY<0?1.22:1/1.22,[e.clientX-r.left,e.clientY-r.top]);},{passive:false});
 map.addEventListener('keydown',e=>{const t=e.target.closest('[data-nkir-id],[data-base],[data-cluster],[data-view]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();clickAction(t);return;}if(e.target!==map)return;if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.5);}else if(e.key==='-'){e.preventDefault();zoom(1/1.5);}else if(e.key.startsWith('Arrow')){e.preventDefault();view.cx+=(e.key==='ArrowRight'?45:e.key==='ArrowLeft'?-45:0)/view.scale;view.cy+=(e.key==='ArrowDown'?45:e.key==='ArrowUp'?-45:0)/view.scale;draw();}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nk-map-panel').classList.contains('nk-fullscreen')&&!document.getElementById('detail').open){e.preventDefault();clickAction($('nk-expand'));}});
 const world=document.getElementById('world');
 function maybeStart(){if(!world.hidden){if(!loaded)start();else if(wrap.clientWidth){fit=null;mapSize();requestDraw();}}else if($('nk-map-panel').classList.contains('nk-fullscreen'))clickAction($('nk-expand'));}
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
