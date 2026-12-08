'use strict';
(() => {
// Fictional national staffing figures; not the 32 featured registry profiles.
// Baseline: 502 explicitly counted neutralisations across 194/239 closed incidents,
// including 308 secondary organisms. 45 unknown counts and deceased evidence excluded.
const staffing={kdc:28800,suppression:9600,support:19200,kes:7200};
const baseline=502,simulatedDaySeconds=600,personnelPerDailyNeutralisation=1200;
const rate=staffing.suppression/personnelPerDailyNeutralisation/simulatedDaySeconds;
const count=document.getElementById('ops-kills'),progress=document.getElementById('ops-progress'),increment=document.getElementById('ops-increment');
if(!count||!progress||!increment)return;
const key='kdc.operations.simulation-start.v1',format=new Intl.NumberFormat('en-GB');
let started=null,last=baseline,timer=null;
function tick(){
 if(started===null)return;
 const elapsed=Math.max(0,(Date.now()-started)/1000)*rate,whole=Math.floor(elapsed),value=baseline+whole;
 count.textContent=format.format(value);
 progress.style.width=((elapsed-whole)*100).toFixed(2)+'%';
 if(value>last&&!document.hidden){increment.textContent='+'+format.format(value-last);increment.classList.remove('is-ticking');void increment.offsetWidth;increment.classList.add('is-ticking');}
 last=value;
}
function start(){
 if(started!==null)return;
 started=Date.now();
 try{const stored=Number(sessionStorage.getItem(key));if(stored>0&&stored<=started)started=stored;else sessionStorage.setItem(key,String(started));}catch{}
 tick();timer=window.setInterval(tick,1000);
}
document.addEventListener('kdc:entry-granted',start);
if(!document.body.classList.contains('entry-locked'))start();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
window.addEventListener('pagehide',()=>{if(timer!==null){window.clearInterval(timer);timer=null;}});
window.addEventListener('pageshow',()=>{if(started!==null&&timer===null){tick();timer=window.setInterval(tick,1000);}});
})();
