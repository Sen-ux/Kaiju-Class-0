'use strict';
(() => {
const tracks=[
['01','Same Time Tomorrow','MAIN THEME',131.424],
['02','Keep The Line Open','SOUNDTRACK',134.832],
['03','Half a Second','SOUNDTRACK',151.224],
['04','Second Shift','SOUNDTRACK',129.960],
['05','Still Around','SOUNDTRACK',129.720],
['06','In Between','SOUNDTRACK',130.032],
['07','Nothing on the Schedule','SOUNDTRACK',129.600],
['08','Out of Office','SOUNDTRACK',129.720]
].map(([id,title,category,duration])=>({id,title,category,duration,file:'assets/music/'+encodeURIComponent(id+'-'+title+'.mp3')}));
const $=id=>document.getElementById(id);
const a=$('ka-audio'),panel=$('kdc-audio-panel'),toggle=$('ka-toggle'),play=$('ka-play'),power=$('ka-power'),seek=$('ka-seek'),volume=$('ka-volume'),mute=$('ka-mute'),status=$('ka-status');
const iconPlay='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14l11-7Z" fill="currentColor" stroke="none"/></svg>';
const iconPause='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="3"/></svg>';
const iconVolume='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>';
const iconMute='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/></svg>';
const read=(k,f)=>{try{const v=localStorage.getItem('kdc.audio.'+k);return v===null?f:v}catch{return f}};
const save=(k,v)=>{try{localStorage.setItem('kdc.audio.'+k,String(v))}catch{}};
const time=s=>{const n=Math.max(0,Math.round(Number(s)||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
let index=Math.max(0,Math.min(tracks.length-1,Math.trunc(Number(read('track',0)))||0)), loaded=-1, request=0, wantsPlay=false, awaitingGesture=false;
let resumeAt=Math.max(0,Number(read('position',0))||0),resumeTrack=index,lastSave=0;
const savedVol=Number(read('volume',20));
a.volume=(Number.isFinite(savedVol)?Math.max(0,Math.min(100,savedVol)):20)/100;
a.muted=read('muted','false')==='true';
const dock=$('kdc-audio').querySelector('.ka-dock');
// Animate only the absolute overlay; the sticky header and document retain their height.
const root=$('kdc-audio'),shell=$('ka-reveal-shell'),motion=window.matchMedia('(prefers-reduced-motion: reduce)');
let panelOpen=false,reveal=null;
function syncPanelBounds(){const r=dock.getBoundingClientRect();if(r.height)root.style.setProperty('--ka-panel-top',Math.ceil(r.bottom+4)+'px');}
if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(syncPanelBounds);observer.observe($('site-chrome'));observer.observe(dock);}
window.addEventListener('resize',syncPanelBounds);
window.visualViewport?.addEventListener('resize',syncPanelBounds);
document.addEventListener('pointerdown',e=>{if(panelOpen&&!root.contains(e.target))showPanel(false)});
document.addEventListener('keydown',e=>{if(panelOpen&&e.key==='Escape')showPanel(false)});
window.addEventListener('hashchange',()=>{if(panelOpen)showPanel(false)});
function settlePanel(){if(reveal){const previous=reveal;reveal=null;previous.cancel();}shell.hidden=!panelOpen;shell.inert=!panelOpen;shell.classList.remove('ka-transitioning');panel.classList.remove('ka-transitioning');}
function showPanel(open){
 if(open===panelOpen)return;
 const wasHidden=shell.hidden,from=wasHidden?0:shell.getBoundingClientRect().height;
 const fromClip=wasHidden?'inset(0 0 0 86%)':getComputedStyle(shell).clipPath;
 if(reveal){const previous=reveal;reveal=null;previous.cancel();}
 panelOpen=open;
 if(open)syncPanelBounds();
 if(!open&&shell.contains(document.activeElement))toggle.focus({preventScroll:true});
 shell.inert=!open;toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Collapse audio archive':'Expand audio archive');toggle.title=open?'Collapse audio archive':'Expand audio archive';$('ka-toggle-indicator').textContent=open?'−':'+';
 if(motion.matches||typeof shell.animate!=='function'){settlePanel();return;}
 shell.hidden=false;shell.classList.add('ka-transitioning');panel.classList.add('ka-transitioning');
 const full=shell.getBoundingClientRect().height,clip=fromClip==='none'?'inset(0 0 0 0)':fromClip,strip=Math.min(5,full);
 const frames=open?(wasHidden?[{height:'0px',clipPath:'inset(0 0 0 86%)',opacity:.5},{height:strip+'px',clipPath:'inset(0 0 0 0)',opacity:1,offset:.23},{height:full+'px',clipPath:'inset(0 0 0 0)',opacity:1}]:[{height:from+'px',clipPath:clip},{height:full+'px',clipPath:'inset(0 0 0 0)'}]):[{height:from+'px',clipPath:clip,opacity:1},{height:Math.min(strip,from)+'px',clipPath:'inset(0 0 0 0)',opacity:1,offset:.78},{height:'0px',clipPath:'inset(0 0 0 86%)',opacity:.5}];
 const animation=shell.animate(frames,{duration:open?440:314,easing:'cubic-bezier(.22,.61,.36,1)',fill:'both'});reveal=animation;
 animation.onfinish=()=>{if(reveal===animation)settlePanel();};
}
motion.addEventListener('change',()=>{if(motion.matches)settlePanel();});
function setStatus(s=''){status.textContent=s}
function updatePlaying(){const playing=!a.paused&&!a.ended;const on=playing||wantsPlay;play.innerHTML=on?iconPause:iconPlay;play.setAttribute('aria-label',on?'Pause music':'Play music');power.setAttribute('aria-pressed',String(on));power.setAttribute('aria-label',on?'Turn music off':awaitingGesture?'Enable soundtrack — browser requires interaction':'Turn music on');power.title=awaitingGesture?'Click to enable music':'Toggle music';$('ka-power-label').textContent=on?'ON':awaitingGesture?'PLAY':'OFF';$('ka-dock-play-icon').innerHTML=on?iconPause:iconPlay;root.dataset.playing=String(playing);$('ka-signal').textContent=playing?'PLAYING':wantsPlay?'CONNECTING':awaitingGesture?'READY':'STANDBY'}
function updateVolume(){const n=Math.round(a.volume*100);volume.value=String(n);$('ka-volume-label').textContent=a.muted?'MUTED':n+'%';mute.innerHTML=a.muted||n===0?iconMute:iconVolume;mute.setAttribute('aria-label',a.muted?'Unmute music':'Mute music');mute.setAttribute('aria-pressed',String(a.muted));volume.style.setProperty('--ka-fill',(a.muted?0:n)+'%')}
function updateTime(){const duration=loaded===index&&Number.isFinite(a.duration)&&a.duration>0?a.duration:tracks[index].duration;const current=loaded===index&&Number.isFinite(a.currentTime)?a.currentTime:0;seek.max=String(duration);seek.value=String(Math.min(current,duration));seek.disabled=!(loaded===index&&Number.isFinite(a.duration)&&a.duration>0);$('ka-elapsed').textContent=time(current);$('ka-end').textContent=time(duration);$('ka-duration').textContent=time(duration);seek.setAttribute('aria-valuetext',time(current)+' of '+time(duration));seek.style.setProperty('--ka-fill',(Math.min(1,current/duration)*100)+'%')}
const playlist=$('ka-playlist');
for(const [i,t] of tracks.entries()){const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.dataset.track=String(i);b.innerHTML='<span class="ka-number">'+t.id+'</span><span><span class="ka-song-title">'+t.title+'</span><span class="ka-song-category">'+t.category+'</span></span><span class="ka-song-time">'+time(t.duration)+'</span>';b.addEventListener('click',()=>{bag=[];history=[];select(i,true)});li.append(b);playlist.append(li)}
function render(){const t=tracks[index];$('ka-index').textContent='TRACK '+t.id+' / 08';$('ka-cover-index').textContent=t.id;$('ka-dock-track').textContent=t.id+' / '+t.title;$('ka-title').textContent=t.title;$('ka-category').textContent=t.category;playlist.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));updateTime();updatePlaying()}
function rememberPosition(force=false){if(loaded!==index||!Number.isFinite(a.currentTime))return;if(!force&&performance.now()-lastSave<3000)return;lastSave=performance.now();save('position',Math.round(a.currentTime*10)/10);}
function load(){if(loaded===index)return;loaded=index;a.src=tracks[index].file;a.load()}
async function start(){const token=++request;awaitingGesture=false;wantsPlay=true;save('enabled',true);setStatus();updatePlaying();load();try{await a.play();if(token!==request)return;wantsPlay=false;updatePlaying()}catch(e){if(token!==request)return;wantsPlay=false;awaitingGesture=e.name==='NotAllowedError';updatePlaying();setStatus(awaitingGesture?'Your browser requires interaction before playing audio. Click anywhere on the site or press play to begin.':'Audio unavailable. Check that the original MP3 files are in assets/music/.')}}
function stop(){rememberPosition(true);request++;wantsPlay=false;awaitingGesture=false;a.pause();updatePlaying()}
function select(i,autoplay){stop();index=(i+tracks.length)%tracks.length;save('track',index);save('position',0);resumeAt=0;resumeTrack=-1;if(loaded===index){try{a.currentTime=0}catch{}}else{a.removeAttribute('src');a.load();loaded=-1}setStatus();render();if(autoplay)start()}
function toggleMusic(){if(wantsPlay||!a.paused){save('enabled',false);stop();setStatus()}else start()}
function retryAutoplay(e){if(document.body.classList.contains('entry-locked'))return;if(!awaitingGesture||read('enabled','true')==='false'||!e.isTrusted)return;if(e.type==='keydown'&&(['Tab','Escape','Shift','Control','Alt','Meta'].includes(e.key)||e.repeat))return;const target=e.target;if(target instanceof Element&&target.closest('#kdc-audio')&&!target.closest('#ka-toggle'))return;start();}
document.addEventListener('click',retryAutoplay);
document.addEventListener('keydown',retryAutoplay);
toggle.addEventListener('click',()=>showPanel(!panelOpen));$('ka-close').addEventListener('click',()=>showPanel(false));panel.addEventListener('keydown',e=>{if(e.key==='Escape'){showPanel(false);e.stopPropagation()}});
play.addEventListener('click',toggleMusic);power.addEventListener('click',toggleMusic);
let shuffled=read('shuffle','false')==='true',repeatOne=read('repeatOne','false')==='true',bag=[],history=[];
function updateModes(){const shuffle=$('ka-shuffle'),repeat=$('ka-repeat');shuffle.setAttribute('aria-pressed',String(shuffled));shuffle.setAttribute('aria-label',shuffled?'Shuffle on':'Shuffle off');repeat.setAttribute('aria-pressed',String(repeatOne));repeat.setAttribute('aria-label',repeatOne?'Repeat one on':'Repeat one off; repeat all');repeat.title=repeatOne?'Repeat one':'Repeat all';$('ka-order').textContent=(shuffled?'SHUFFLE':'SEQUENTIAL')+' / '+(repeatOne?'LOOP ONE':'LOOP ALL');}
function nextIndex(){if(!shuffled)return index+1;bag=bag.filter(i=>i!==index);if(!bag.length){bag=tracks.map((_,i)=>i).filter(i=>i!==index);for(let i=bag.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[bag[i],bag[k]]=[bag[k],bag[i]];}}history.push(index);if(history.length>64)history.shift();return bag.pop();}
$('ka-shuffle').addEventListener('click',()=>{shuffled=!shuffled;bag=[];history=[];save('shuffle',shuffled);updateModes()});
$('ka-repeat').addEventListener('click',()=>{repeatOne=!repeatOne;save('repeatOne',repeatOne);updateModes()});
$('ka-prev').addEventListener('click',()=>select(shuffled&&history.length?history.pop():index-1,wantsPlay||!a.paused||awaitingGesture));
$('ka-next').addEventListener('click',()=>select(nextIndex(),wantsPlay||!a.paused||awaitingGesture));
updateModes();
seek.addEventListener('input',()=>{if(!seek.disabled&&Number.isFinite(a.duration)){a.currentTime=Math.min(a.duration,Math.max(0,Number(seek.value)));updateTime()}});
volume.addEventListener('input',()=>{a.volume=Number(volume.value)/100;a.muted=false;save('volume',volume.value);save('muted',false);updateVolume()});
mute.addEventListener('click',()=>{a.muted=!a.muted;if(!a.muted&&a.volume===0){a.volume=.2;save('volume',20)}save('muted',a.muted);updateVolume()});
a.addEventListener('loadedmetadata',()=>{if(resumeTrack===index&&resumeAt>0&&Number.isFinite(a.duration)){try{a.currentTime=Math.min(resumeAt,Math.max(0,a.duration-1));}catch{}}resumeAt=0;resumeTrack=-1;});
['loadedmetadata','durationchange','timeupdate','seeked'].forEach(ev=>a.addEventListener(ev,updateTime));a.addEventListener('timeupdate',()=>rememberPosition());a.addEventListener('seeked',()=>rememberPosition(true));window.addEventListener('pagehide',()=>rememberPosition(true));
['play','playing','pause'].forEach(ev=>a.addEventListener(ev,updatePlaying));a.addEventListener('playing',()=>{setStatus();updatePlaying()});a.addEventListener('ended',()=>select(repeatOne?index:nextIndex(),true));a.addEventListener('error',()=>{if(loaded===index&&a.getAttribute('src')){wantsPlay=false;updatePlaying();setStatus('Audio unavailable. Check that the original MP3 files are in assets/music/.')}});
updateVolume();render();
// Start within the fictional terminal's submit gesture, or immediately
// on a refresh of an already-open session. A saved OFF preference wins.
function startEntryAudio(){if(read('enabled','true')!=='false'&&a.paused&&!wantsPlay)start();}
document.addEventListener('kdc:entry-granted',startEntryAudio);
if(!document.body.classList.contains('entry-locked'))startEntryAudio();
})();