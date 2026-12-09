'use strict';
(() => {
// Fictional feed only. Historical source records remain unchanged.
// 502 is the explicitly counted subtotal of 194 of 239 closed incidents.
const staffing={kdc:28800,suppression:9600,support:19200,kes:7200};
const baseline=502,hour=3600000,referenceSuppression=9600;
// One shared calendar and six independent, seeded regional reporting clocks.
// These are fictional simulation settings, not observed historical frequencies.
// A short follow-up can occur after a report, followed by a longer quiet period.
// A report counts newly confirmed neutralisations, including associated organisms,
// assigned to one reporting base only; no double counting of joint responses.
const epoch=Date.UTC(2026,11,8);
const profiles=[
 {"id":"01","name":"Shinonome","firstHours":72,"seed":396957121,"normal":[25,45],"quiet":[48,75],"single":0.76,"max":4},
 {"id":"02","name":"Kurogane","firstHours":367,"seed":1288847625,"normal":[22,40],"quiet":[45,65],"single":0.64,"max":6},
 {"id":"03","name":"Kisaragi","firstHours":278,"seed":2467215201,"normal":[25,46],"quiet":[48,75],"single":0.72,"max":4},
 {"id":"04","name":"Hayate","firstHours":653,"seed":1643727651,"normal":[25,44],"quiet":[48,72],"single":0.66,"max":5},
 {"id":"05","name":"Minato","firstHours":499,"seed":2390081973,"normal":[22,41],"quiet":[45,65],"single":0.58,"max":6},
 {"id":"06","name":"Hakurei","firstHours":899,"seed":3157282425,"normal":[30,52],"quiet":[55,82],"single":0.74,"max":5}
];
function random(seed){
 let state=seed>>>0;
 return ()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
}
function snapshotAt(now){
 const elapsed=Math.max(0,now-epoch)/hour*staffing.suppression/referenceSuppression;
 let value=baseline,latestHour=-1,latest=[],nextHour=Infinity;
 for(const p of profiles){
  const rng=random(p.seed),integer=(min,max)=>min+Math.floor(rng()*(max-min+1));
  let due=p.firstHours,clustered=false;
  while(due<=elapsed){
   const u=rng(),multi=1-p.single;
   const amount=u<p.single?1:u<p.single+multi*.45?2:u<p.single+multi*.70?3:u<p.single+multi*.92?4:integer(4,p.max);
   value+=amount;
   if(due>latestHour){latestHour=due;latest=[];}
   if(due===latestHour)latest.push({id:p.id,name:p.name,amount});
   const chance=rng();
   let gap;
   if(!clustered&&chance<.15){gap=integer(1,3);clustered=true;}
   else{gap=chance>=.90?integer(...p.quiet):integer(...p.normal);clustered=false;}
   due+=gap*24+integer(-6,6);
  }
  nextHour=Math.min(nextHour,due);
 }
 return {value,latest,nextAt:epoch+nextHour*hour*referenceSuppression/staffing.suppression};
}
const $=id=>document.getElementById(id);
const count=$('ops-kills'),increment=$('ops-increment'),monitor=$('ops-monitor'),status=$('ops-monitor-state'),detail=$('ops-report-detail'),home=$('home');
if(!count||!increment||!monitor||!status||!detail||!home)return;
const key='kdc.operations.last-viewed.v2',format=new Intl.NumberFormat('en-GB'),motion=window.matchMedia('(prefers-reduced-motion: reduce)');
let started=false,last=null,timer=null,noticeTimer=null,cached=null;
const quietStatus='MONITORING / SIX REGIONAL CHANNELS';
function previousSeen(value){try{const n=Number(localStorage.getItem(key));return Number.isSafeInteger(n)&&n>=baseline&&n<=value?n:value;}catch{return value;}}
function remember(value){try{localStorage.setItem(key,String(value));}catch{}}
function span(className,text){const el=document.createElement('span');el.className=className;if(text!==undefined)el.textContent=text;return el;}
function render(previous,value,animate){
 const next=format.format(value),before=format.format(previous).padStart(next.length,' ');
 const readable=span('ops-sr-only',next),visual=span('ops-digits');visual.setAttribute('aria-hidden','true');
 for(let i=0;i<next.length;i++){
  const ch=next[i],old=before[i];
  if(ch===','){visual.append(span('ops-digit-separator',ch));continue;}
  const digit=span('ops-digit'),strip=span('ops-digit-strip');
  if(animate&&old!==ch){
   strip.classList.add('is-rolling');strip.style.setProperty('--ops-delay',Math.min(150,(next.length-1-i)*45)+'ms');
   strip.append(span('',/[0-9]/.test(old)?old:'\u00a0'),span('',ch));
  }else strip.append(span('',ch));
  digit.append(strip);visual.append(digit);
 }
 count.replaceChildren(readable,visual);
}
function tick(){
 if(!started||document.hidden||home.hidden||document.body.classList.contains('entry-locked'))return;
 const now=Date.now();
 if(!cached||now>=cached.nextAt||now<cached.checkedAt)cached={...snapshotAt(now),checkedAt:now};
 const {value,latest}=cached,previous=last===null?previousSeen(value):last;
 if(last===value)return;
 const latestTotal=latest.reduce((sum,r)=>sum+r.amount,0);
 detail.textContent=latest.length?'LATEST REPORT / '+latest.map(r=>'DIV.'+r.id+' '+r.name.toUpperCase()+' +'+format.format(r.amount)).join(' / '):'ALL SIX BASES / NO NEW REPORTS';
 const changed=value>previous;
 render(previous,value,changed&&!motion.matches);
 if(changed){
  increment.textContent='+'+format.format(value-previous);
  increment.classList.remove('is-ticking');void increment.offsetWidth;increment.classList.add('is-ticking');
  monitor.classList.add('is-confirmed');status.textContent=(value-previous===latestTotal?(latest.length===1?'REPORT CONFIRMED / DIV.'+latest[0].id:'REGIONAL REPORTS CONFIRMED'):'REPORTS SYNCHRONISED')+' / +'+format.format(value-previous);
  if(noticeTimer!==null)window.clearTimeout(noticeTimer);
  noticeTimer=window.setTimeout(()=>{monitor.classList.remove('is-confirmed');status.textContent=quietStatus;noticeTimer=null;},3500);
 }
 last=value;remember(value);
}
function start(){if(started)return;started=true;tick();timer=window.setInterval(tick,15000);}
document.addEventListener('kdc:entry-granted',start);
if(!document.body.classList.contains('entry-locked'))start();
if(typeof MutationObserver==='function'){const observer=new MutationObserver(tick);observer.observe(home,{attributes:true,attributeFilter:['hidden']});observer.observe(document.body,{attributes:true,attributeFilter:['class']});}
document.addEventListener('visibilitychange',tick);
window.addEventListener('pagehide',()=>{if(timer!==null){window.clearInterval(timer);timer=null;}});
window.addEventListener('pageshow',()=>{if(started&&timer===null){tick();timer=window.setInterval(tick,15000);}});
})();
