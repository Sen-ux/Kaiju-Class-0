/* Idle terminal ambience (idle-screen.css): the flicker layer, the header session clock and the
   footer "Terminal effects" switch. Decoration only; nothing here changes any content. */
(()=>{
  'use strict';
  const reduced=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  const root=document.documentElement,body=document.body;
  const store={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
  const inside=()=>!body.classList.contains('entry-locked');

  // Terminal effects switch (remembered per visitor): off hides the flicker layer, lamp and cursor.
  const prefKey='kdc.effects';
  const setCalm=calm=>{
    root.classList.toggle('kdc-calm',calm);
    const sw=document.getElementById('kdc-effects');
    if(sw){sw.setAttribute('aria-checked',String(!calm));const s=sw.querySelector('i');if(s)s.textContent=calm?'OFF':'ON';}
  };
  setCalm(store.get(prefKey)==='off');
  document.getElementById('kdc-effects')?.addEventListener('click',()=>{const calm=!root.classList.contains('kdc-calm');setCalm(calm);store.set(prefKey,calm?'off':'on');});

  // Session clock: counts up from sign-in and carries on if the page is refreshed in the same session.
  const clock=document.getElementById('kdc-clock');
  function runClock(){
    if(!clock)return;
    let t0=Date.now();
    try{const saved=Number(sessionStorage.getItem('kdc.session.start'));if(saved>0&&saved<=t0)t0=saved;else sessionStorage.setItem('kdc.session.start',String(t0));}catch{}
    const pad=n=>String(n).padStart(2,'0');
    const tick=()=>{const s=Math.min(359999,Math.floor((Date.now()-t0)/1000)),text=pad(Math.floor(s/3600))+':'+pad(Math.floor(s%3600/60))+':'+pad(s%60);if(clock.textContent!==text)clock.textContent=text;};
    tick();setInterval(tick,1000);
  }

  // Flicker layer (not built at all for reduced motion).
  function buildScreen(){
    if(reduced)return;
    const screen=document.createElement('div');
    screen.className='kdc-screen';
    screen.setAttribute('aria-hidden','true');
    screen.innerHTML='<i class="kdc-screen-lines"></i><i class="kdc-screen-flicker"></i><i class="kdc-screen-dim"></i><i class="kdc-screen-roll"></i>';
    body.appendChild(screen);
    // A manual popover lives in the top layer, so it can sit above the dossier, search and
    // 3D site view dialogs too. Browsers without the Popover API keep a plain fixed layer.
    const topLayer=typeof screen.showPopover==='function';
    if(topLayer)screen.setAttribute('popover','manual');
    const raise=()=>{try{if(screen.matches(':popover-open'))screen.hidePopover();screen.showPopover();}catch{}};
    screen.classList.add('is-on');
    if(!topLayer)return;
    raise();
    // a dialog that opens later is placed above the layer, so lift the layer back over it
    new MutationObserver(list=>{if(list.some(r=>r.target.nodeName==='DIALOG'&&r.target.open))raise();})
      .observe(body,{subtree:true,attributes:true,attributeFilter:['open']});
  }

  // Everything starts once the visitor is inside, so the login terminal and its blackout stay untouched.
  function start(){runClock();buildScreen();}
  if(inside())start();else document.addEventListener('kdc:archive-ready',start,{once:true});
})();
