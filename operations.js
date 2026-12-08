'use strict';
(() => {
// Fictional feed only. Historical source records remain unchanged.
// 502 is the explicitly counted subtotal of 194 of 239 closed incidents.
const staffing={kdc:28800,suppression:9600,support:19200,kes:7200};
const baseline=502,day=86400000,referenceSuppression=9600;
// All visitors share the same deterministic calendar. No server or live intelligence.
const epoch=Date.UTC(2026,11,8);
const intervals=[3,6,2,5,4,2,6,3,5,2,4,6];
const cycleDays=intervals.reduce((a,b)=>a+b,0);
function valueAt(now){
 const elapsed=Math.max(0,now-epoch)/day*staffing.suppression/referenceSuppression;
 const cycles=Math.floor(elapsed/cycleDays);
 let remaining=elapsed-cycles*cycleDays,total=baseline+cycles*intervals.length;
 for(const interval of intervals){if(remaining<interval)break;remaining-=interval;total++;}
 return total;
}
const $=id=>document.getElementById(id);
const count=$('ops-kills'),increment=$('ops-increment'),monitor=$('ops-monitor'),status=$('ops-monitor-state'),home=$('home');
if(!count||!increment||!monitor||!status||!home)return;
const key='kdc.operations.last-viewed.v2',format=new Intl.NumberFormat('en-GB'),motion=window.matchMedia('(prefers-reduced-motion: reduce)');
let started=false,last=null,timer=null,noticeTimer=null;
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
 const value=valueAt(Date.now()),previous=last===null?previousSeen(value):last;
 if(last===value)return;
 const changed=value>previous;
 render(previous,value,changed&&!motion.matches);
 if(changed){
  increment.textContent='+'+format.format(value-previous);
  increment.classList.remove('is-ticking');void increment.offsetWidth;increment.classList.add('is-ticking');
  monitor.classList.add('is-confirmed');status.textContent='REPORT CONFIRMED / +'+format.format(value-previous);
  if(noticeTimer!==null)window.clearTimeout(noticeTimer);
  noticeTimer=window.setTimeout(()=>{monitor.classList.remove('is-confirmed');status.textContent='MONITORING / AWAITING CONFIRMED REPORTS';noticeTimer=null;},3500);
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
