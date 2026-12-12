'use strict';
(() => {
  const terminal=document.getElementById('entry-terminal');
  const shell=document.getElementById('site-shell');
  const blackout=document.getElementById('entry-blackout');
  const crt=document.getElementById('entry-crt');
  const controls=document.getElementById('entry-controls');
  const code=document.getElementById('entry-code');
  const message=document.getElementById('entry-code-message');
  const submit=document.getElementById('entry-submit');
  const result=document.getElementById('entry-result');
  const session=document.getElementById('entry-session');
  const sessionKey='kdc.archive.guest-session.visual-r3';
  const maxLength=256;
  const blackoutHoldMs=840;
  const fadeFallbackMs=900;
  const crtOffMs=1000, fadeMs=700; // one CSS timeline for every CRT layer
  document.documentElement.style.setProperty('--kdc-crt-duration',crtOffMs+'ms');
  document.documentElement.style.setProperty('--kdc-boot-duration',fadeMs+'ms');
  let granting=false,composing=false;
  // Only match the public command, never retain arbitrary access-code characters.
  const visualCommand='VISUAL ARCHIVE';let commandMatch=0;
  function trackCommand(text,start,end,length){
    if(typeof text!=='string'||start!==length||end!==length||commandMatch!==length){commandMatch=-1;return;}
    const candidate=text.toUpperCase();
    commandMatch=visualCommand.slice(length,length+candidate.length)===candidate?length+candidate.length:-1;
  }
  const hasSession=()=>{try{return sessionStorage.getItem(sessionKey)==='open';}catch{return false;}};
  const markSession=()=>{try{sessionStorage.setItem(sessionKey,'open');}catch{}};
  function notifyAudio(){document.dispatchEvent(new Event('kdc:entry-granted'));}
  function clearCode(){commandMatch=0;code.textContent='';code.dataset.empty='true';code.setAttribute('aria-invalid','false');message.textContent='';}
  function reveal(focus){
    clearCode();
    shell.hidden=false;
    shell.removeAttribute('inert');
    terminal.hidden=true;
    terminal.classList.remove('entry-handover');
    blackout.hidden=true;
    blackout.classList.remove('entry-blackout-fading');
    if(crt){crt.hidden=true;crt.classList.remove('is-off','is-booting');}
    document.body.classList.remove('entry-locked','entry-unlocking');
    if(focus){
      const main=document.getElementById('main');
      main.setAttribute('tabindex','-1');
      main.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
    document.dispatchEvent(new Event('kdc:archive-ready'));
  }
  // Keep the opaque veil in place for an explicit, independent hold.
  // Do not begin the fade or its fallback timer until the hold ends.
  function holdBlackout(){
    terminal.hidden=true;
    terminal.classList.remove('entry-handover');
    blackout.hidden=false;
    blackout.classList.remove('entry-blackout-fading');
    if(typeof performance!=='undefined'&&typeof performance.mark==='function')performance.mark('kdc-crt-complete');
    window.setTimeout(fadeInArchive,blackoutHoldMs);
  }
  function fadeInArchive(){
    if(typeof performance!=='undefined'&&typeof performance.mark==='function')performance.mark('kdc-archive-fade-start');
    let finished=false,fallback;
    function finish(){
      if(finished)return;
      finished=true;
      blackout.removeEventListener('animationend',onEnd);
      blackout.removeEventListener('animationcancel',onEnd);
      window.clearTimeout(fallback);
      reveal(true);
    }
    function onEnd(e){
      if(e.target===blackout&&e.animationName==='kdc-archive-fade-in')finish();
    }
    blackout.addEventListener('animationend',onEnd);
    blackout.addEventListener('animationcancel',onEnd);
    blackout.classList.add('entry-blackout-fading');
    if(crt){crt.classList.remove('is-off');crt.classList.add('is-booting');}
    document.dispatchEvent(new Event('kdc:archive-boot')); // lets the archive animate in as the veil lifts
    // Safety fallback for unavailable or interrupted CSS animation.
    fallback=window.setTimeout(finish,fadeFallbackMs);
  }
  // Render the archive behind an opaque dark layer, so the CRT's
  // luminous line remains isolated and visible until it vanishes.
  function beginHandover(){
    if(terminal.hidden||terminal.classList.contains('entry-handover'))return;
    blackout.hidden=false;
    shell.hidden=false;
    document.body.classList.add('entry-unlocking');
    let finished=false,fallback;
    function finish(){
      if(finished)return;
      finished=true;
      terminal.removeEventListener('animationend',onEnd);
      terminal.removeEventListener('animationcancel',onCancel);
      window.clearTimeout(fallback);
      holdBlackout();
    }
    function onEnd(e){if(e.target===terminal&&e.animationName==='kdc-terminal-crt-off')finish();}
    function onCancel(e){if(e.target===terminal&&e.animationName==='kdc-terminal-crt-off')finish();}
    terminal.addEventListener('animationend',onEnd);
    terminal.addEventListener('animationcancel',onCancel);
    if(crt){crt.hidden=false;crt.classList.remove('is-booting','is-off');}
    // Freeze the lattice before the compositor starts the screen and phosphor together.
    requestAnimationFrame(()=>{if(crt)crt.classList.add('is-off');terminal.classList.add('entry-handover');});
    // Ensure the archive still opens if CSS animation is unavailable.
    fallback=window.setTimeout(finish,crtOffMs+500);
  }
  // This fictional console has no native input, password field, or form.
  // Only the count of characters matters; actual characters are discarded.
  function selectionOffsets(){
    const selection=window.getSelection();
    const length=code.textContent.length;
    if(!selection||selection.rangeCount===0||!code.contains(selection.anchorNode)||!code.contains(selection.focusNode))return [length,length];
    const offset=(node,n)=>{
      const range=document.createRange();
      range.selectNodeContents(code);
      range.setEnd(node,n);
      return range.toString().length;
    };
    return [offset(selection.anchorNode,selection.anchorOffset),offset(selection.focusNode,selection.focusOffset)];
  }
  function restoreSelection(anchor,focus){
    const selection=window.getSelection();
    if(!selection)return;
    const node=code.firstChild||code;
    const length=node===code?0:node.textContent.length;
    anchor=Math.max(0,Math.min(length,anchor));
    focus=Math.max(0,Math.min(length,focus));
    if(typeof selection.setBaseAndExtent==='function')selection.setBaseAndExtent(node,anchor,node,focus);
    else{
      const range=document.createRange();
      range.setStart(node,Math.min(anchor,focus));
      range.setEnd(node,Math.max(anchor,focus));
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }
  function showMask(length,anchor,focus=anchor){
    length=Math.max(0,Math.min(maxLength,length));
    const masked='•'.repeat(length);
    if(code.textContent!==masked||code.childNodes.length>1||(code.firstChild&&code.firstChild.nodeType!==3)){
      code.textContent=masked;
      restoreSelection(anchor,focus);
    }else if(anchor!==undefined)restoreSelection(anchor,focus);
    code.dataset.empty=length?'false':'true';
    code.setAttribute('aria-invalid','false');
    message.textContent='';
  }
  function insertCount(count,text){
    const [a,b]=selectionOffsets();
    const length=code.textContent.length;
    const start=Math.min(a,b),end=Math.max(a,b);
    const inserted=Math.min(count,Math.max(0,maxLength-(length-(end-start))));
    trackCommand(typeof text==='string'?text.slice(0,inserted):null,start,end,length);
    showMask(length-(end-start)+inserted,start+inserted);
  }
  function maskCode(){
    const [a,b]=selectionOffsets();
    showMask(code.textContent.length,a,b);
  }
  code.addEventListener('compositionstart',()=>{commandMatch=-1;composing=true;code.dataset.empty='false';});
  code.addEventListener('compositionend',()=>{composing=false;maskCode();});
  code.addEventListener('beforeinput',e=>{
    if(granting){if(e.cancelable)e.preventDefault();return;}
    if(composing||e.isComposing)return;
    if(e.inputType==='insertParagraph'||e.inputType==='insertLineBreak'){if(e.cancelable)e.preventDefault();grant();return;}
    if(e.cancelable&&typeof e.data==='string'&&e.inputType.startsWith('insert')){
      e.preventDefault();
      insertCount(e.data.length,e.data);
    }
  });
  code.addEventListener('paste',e=>{
    if(!e.clipboardData)return;
    e.preventDefault();
    const text=e.clipboardData.getData('text/plain');insertCount(text.length,text);
  });
  code.addEventListener('drop',e=>e.preventDefault());
  code.addEventListener('input',e=>{if(!composing&&!e.isComposing){commandMatch=code.textContent.length===0?0:-1;maskCode();}});
  function grant(){
    if(granting||composing)return;
    if(!code.textContent.length){
      code.setAttribute('aria-invalid','true');
      message.textContent='AUTHORISATION PENDING // ACCESS CODE REQUIRED';
      code.focus();
      return;
    }
    if(commandMatch===visualCommand.length&&code.textContent.length===visualCommand.length){clearCode();location.assign('visual-archive.html');return;}
    granting=true;
    clearCode();
    code.setAttribute('contenteditable','false');
    submit.disabled=true;
    controls.hidden=true;
    session.textContent='AUTHORISED';
    result.hidden=false;
    terminal.classList.add('entry-authorised');
    markSession();
    notifyAudio(); // Synchronous with the visitor's trusted gesture.
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduced){
      window.setTimeout(()=>reveal(true),120);
    }else{
      const progress=result.querySelector('.entry-progress span');
      let started=false,fallback;
      function continueAfterProgress(){
        if(started)return;
        started=true;
        if(progress)progress.removeEventListener('animationend',onProgress);
        window.clearTimeout(fallback);
        beginHandover();
      }
      function onProgress(e){
        if(e.target===progress&&e.animationName==='entry-progress')continueAfterProgress();
      }
      if(progress)progress.addEventListener('animationend',onProgress);
      fallback=window.setTimeout(continueAfterProgress,1100);
    }
  }
  code.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing&&!composing&&e.keyCode!==229){e.preventDefault();grant();}
  });
  submit.addEventListener('click',grant);
  submit.disabled=false;
  if(hasSession()){
    reveal(false);
    notifyAudio();
  }else{
    if(window.matchMedia('(pointer: fine)').matches)code.focus({preventScroll:true});
  }
})();