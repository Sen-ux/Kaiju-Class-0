'use strict';
(() => {
  const terminal=document.getElementById('entry-terminal');
  const shell=document.getElementById('site-shell');
  const controls=document.getElementById('entry-controls');
  const code=document.getElementById('entry-code');
  const submit=document.getElementById('entry-submit');
  const result=document.getElementById('entry-result');
  const session=document.getElementById('entry-session');
  const sessionKey='kdc.archive.guest-session.v1';
  let granting=false,composing=false;
  const hasSession=()=>{try{return sessionStorage.getItem(sessionKey)==='open';}catch{return false;}};
  const markSession=()=>{try{sessionStorage.setItem(sessionKey,'open');}catch{}};
  function notifyAudio(){document.dispatchEvent(new Event('kdc:entry-granted'));}
  function reveal(focus){
    code.value='';
    shell.hidden=false;
    shell.removeAttribute('inert');
    terminal.hidden=true;
    document.body.classList.remove('entry-locked');
    if(focus){
      const main=document.getElementById('main');
      main.setAttribute('tabindex','-1');
      main.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  // This is not a real login. The guest ID is static text and there is
  // no password field, credential form, or network submission. Replace
  // entered characters with bullets immediately, preserving selection.
  function maskCode(){
    const masked='•'.repeat(code.value.length);
    if(code.value===masked)return;
    const start=code.selectionStart,end=code.selectionEnd,direction=code.selectionDirection;
    code.value=masked;
    if(start!==null&&end!==null)code.setSelectionRange(start,end,direction||'none');
  }
  code.addEventListener('compositionstart',()=>{composing=true;});
  code.addEventListener('compositionend',()=>{composing=false;maskCode();});
  code.addEventListener('input',e=>{if(!composing&&!e.isComposing)maskCode();});
  function grant(){
    if(granting||composing)return;
    if(!code.validity.valid){code.reportValidity();code.focus();return;}
    granting=true;
    code.value='';
    submit.disabled=true;
    controls.hidden=true;
    session.textContent='AUTHORISED';
    result.hidden=false;
    terminal.classList.add('entry-authorised');
    markSession();
    notifyAudio(); // Keep this synchronous with the visitor's gesture.
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(()=>reveal(true),reduced?120:1100);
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