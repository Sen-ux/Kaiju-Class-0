/* Optical centring for the single-glyph "0" badges (login header and site header).
   Fonts differ from system to system, and an italic "0" has uneven side bearings, so a plain
   padding or grid centre leaves the digit a pixel or two off the middle of its yellow badge.
   This measures the digit's real ink in the visitor's own font and nudges it, through two CSS
   variables, so its centre sits on the centre of the badge. Decoration only; falls back to the
   plain CSS centre if canvas text metrics are unavailable. */
(()=>{
  'use strict';
  const marks=[
    {sel:'.brandmark',poly:[[0,0],[1,0],[1,.76],[.76,1],[0,1]]},          // matches terminal.css clip-path
    {sel:'.entry-mast-mark',poly:[[0,0],[1,0],[1,.75],[.75,1],[0,1]]}      // matches entry-terminal.css clip-path
  ];
  const scale=4,canvas=document.createElement('canvas'),ctx=canvas.getContext&&canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)return;
  canvas.width=canvas.height=scale*200;
  // centre of mass of a polygon given in 0..1 box coordinates
  function polygonCentre(poly,w,h){
    let a=0,cx=0,cy=0;
    for(let i=0;i<poly.length;i++){
      const [x0,y0]=poly[i],[x1,y1]=poly[(i+1)%poly.length],f=x0*y1-x1*y0;
      a+=f;cx+=(x0+x1)*f;cy+=(y0+y1)*f;
    }
    a/=2;return [cx/(6*a)*w,cy/(6*a)*h];
  }
  // ink centre of one glyph relative to its text origin and baseline, in CSS pixels
  function inkOf(text,cs){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
    ctx.textBaseline='alphabetic';ctx.fillStyle='#000';
    const ox=60,oy=130,m=ctx.measureText(text);
    if(!(m.fontBoundingBoxAscent>0))return null;
    ctx.fillText(text,ox,oy);
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let n=0,sx=0,sy=0;
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
      const al=data[(y*canvas.width+x)*4+3];
      if(al>127){n++;sx+=x;sy+=y;}
    }
    if(!n)return null;
    return {x:sx/n/scale-ox,y:sy/n/scale-oy,ascent:m.fontBoundingBoxAscent};
  }
  function centre(el,poly){
    if(!el||!el.firstChild||el.getClientRects().length===0)return;
    const text=el.textContent.trim();if(!text)return;
    el.style.setProperty('--mx','0px');el.style.setProperty('--my','0px');
    const keep=el.style.transform;el.style.transform='none';
    const box=el.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(el);
    const run=range.getBoundingClientRect(),ink=inkOf(text,getComputedStyle(el));
    el.style.transform=keep;
    if(!ink||!box.width||!run.width)return;
    const [px,py]=polygonCentre(poly,box.width,box.height);
    const ix=run.left-box.left+ink.x,iy=run.top-box.top+ink.ascent+ink.y;
    const dx=Math.max(-6,Math.min(6,px-ix)),dy=Math.max(-6,Math.min(6,py-iy));
    el.style.setProperty('--mx',(Math.round(dx*4)/4)+'px');el.style.setProperty('--my',(Math.round(dy*4)/4)+'px');
  }
  let timer=0;
  const run=()=>{for(const m of marks)document.querySelectorAll(m.sel).forEach(el=>centre(el,m.poly));};
  const later=()=>{clearTimeout(timer);timer=setTimeout(run,120);};
  run();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(run);
  window.addEventListener('resize',later);
  document.addEventListener('kdc:archive-ready',run);   // the site header is hidden until the visitor is inside
})();
