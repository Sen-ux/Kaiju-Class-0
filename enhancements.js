'use strict';
(()=>{
  const dialog=document.getElementById('detail');
  let current=null;
  const scan=()=>{dialog.classList.remove('scan');void dialog.offsetWidth;dialog.classList.add('scan');};
  // app.js opens the record first (its listener was added earlier).
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-kind][data-id]');
    if(b&&dialog.open){current={kind:b.dataset.kind,id:b.dataset.id};scan();}
  });
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||document.body.classList.contains('entry-locked'))return;
    // Left / right: previous or next record in the visible list
    if(dialog.open&&current&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
      const list=[...document.querySelectorAll('.page:not([hidden]) .open-record')]
        .filter(b=>b.dataset.kind===current.kind&&(!b.checkVisibility||b.checkVisibility()));
      const i=list.findIndex(b=>b.dataset.id===current.id);
      if(i<0)return;
      e.preventDefault();
      const next=list[(i+(e.key==='ArrowRight'?1:-1)+list.length)%list.length];
      const origin=lastFocus;
      current={kind:next.dataset.kind,id:next.dataset.id};
      detail(current.kind,current.id);
      lastFocus=origin;
      document.getElementById('close-detail').focus();
      scan();
      return;
    }
    // "/" jumps to the search box
    if(e.key==='/'&&!dialog.open&&!e.target.closest('input,textarea,select,[contenteditable]')){
      const box=document.querySelector('.page:not([hidden]) [id$="-search"]');
      if(box){e.preventDefault();box.focus();}
    }
  });
})();
