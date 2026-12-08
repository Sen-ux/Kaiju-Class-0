'use strict';
(() => {
  const terminal=document.getElementById('entry-terminal');
  const shell=document.getElementById('site-shell');
  const form=document.getElementById('entry-form');
  const password=document.getElementById('entry-password');
  const submit=document.getElementById('entry-submit');
  const result=document.getElementById('entry-result');
  const session=document.getElementById('entry-session');
  const sessionKey='kdc.archive.guest-session.v1';
  let granting=false;
  const hasSession=()=>{try{return sessionStorage.getItem(sessionKey)==='open';}catch{return false;}};
  const markSession=()=>{try{sessionStorage.setItem(sessionKey,'open');}catch{}};
  function notifyAudio(){
    // No form values are read, retained or included in this event.
    document.dispatchEvent(new Event('kdc:entry-granted'));
  }
  function reveal(focus){
    password.value='';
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
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(granting||!password.validity.valid)return;
    granting=true;
    // Native required validation accepts any non-empty input. The value
    // is never inspected, logged, sent, compared or persisted.
    password.value='';
    submit.disabled=true;
    form.hidden=true;
    session.textContent='AUTHORISED';
    result.hidden=false;
    terminal.classList.add('entry-authorised');
    markSession();
    notifyAudio(); // Synchronous with the visitor's click / Enter key.
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(()=>reveal(true),reduced?120:1100);
  });
  submit.disabled=false;
  if(hasSession()){
    reveal(false);
    notifyAudio();
  }else{
    if(window.matchMedia('(pointer: fine)').matches)password.focus({preventScroll:true});
  }
})();