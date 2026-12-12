// Fictional architectural visualisation; not a real installation survey or security layout.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const random=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
export function buildFacility(T,facility,base){
 const training=facility.type==='training',style=facility.landscape,id=facility.division_id,R=random(hash(facility.id+'|campus-v2'));
 const half=training?370:({'01':425,'02':440,'03':405,'04':390,'05':455,'06':400}[id]||405),coastal=style==='coastal',coast=coastal?half*.79:Infinity,hilly=['hills','mountain'].includes(style),forested=style==='mountain'||style==='hills';
 const scene=new T.Scene(),sky=0x9fb2bf;scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,.0008);
 const ambient=new T.HemisphereLight(0xe8f2ff,0x6d7768,1.7),sun=new T.DirectionalLight(0xffe9cc,2.65);
 sun.position.set(-220,340,160);sun.castShadow=true;sun.shadow.camera.left=-half*1.25;sun.shadow.camera.right=half*1.25;sun.shadow.camera.top=half*1.25;sun.shadow.camera.bottom=-half*1.25;sun.shadow.camera.far=half*5;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0003;sun.shadow.normalBias=.08;scene.add(ambient,sun,sun.target);
 const objects=new T.Group(),damageLayer=new T.Group(),routeLayer=new T.Group(),markerLayer=new T.Group(),personnelLayer=new T.Group(),vehicleLayer=new T.Group(),recoveryLayer=new T.Group();scene.add(objects,damageLayer,routeLayer,markerLayer,personnelLayer,vehicleLayer,recoveryLayer);
 const colours={paving:0xa4a7a0,curb:0xb3b3a5,grass2:0x657f55,hedge:0x3f6345,gravel:0x8b8c80,darkmetal:0x38464d,antenna:0xb9c4c6,radome:0xe0e2db,rangeGround:0x938878,plate:0xd8d5c5,door:0x263640,light:0xffe0a0,ground:0x747e71,road:0x454c52,walk:0x939b9b,wall:0x60696f,wallTop:0x879098,concrete:0x65717a,clad:0x46535d,shadow:0x29343c,glass:0x54707e,glassDark:0x273f4d,roof:0x434d55,steel:0x9aa6ab,white:0xd1d6d3,yellow:0xe8bc50,grass:0x738765,tree:0x4c7053,tree2:0x5d7c5b,trunk:0x6c6050,water:0x487d90,sand:0xb5ad93,old:0x8a8f89,brick:0x9a8070,oldroof:0x586166,board:0x65594a,rubble:0x777a74,gold:0xc9a24a,cRed:0xa5503f,cBlue:0x3f6a8f,cGreen:0x4f7a5a,cOrange:0xc58a3a,field:0x8a9a58,shrine:0xa33d2f,log:0x8a6a45,baffle:0x2c3338,acoustic:0x4a5057,berm:0x5f7550,signRed:0xe04a3a,signGreen:0x4cd28a};
 // Campus palette follows the supplied concept art: dark charcoal concrete, warm lighting, gold accents.
 if(!training)Object.assign(colours,{concrete:0x3d454c,clad:0x2c343a,roof:0x2e363c,wall:0x474f55,wallTop:0x6c757b,paving:0x8d8f89,glassDark:0x1d2d37});
 const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(.5,.5,1,20),tree:new T.IcosahedronGeometry(.5,1),cone:new T.ConeGeometry(.5,1,12),rubble:new T.DodecahedronGeometry(.5,0),sphere:new T.SphereGeometry(.5,20,12)};
 const mats={},batches=new Map(),dummy=new T.Object3D(),footprints=[],markers=[],framePoints=[],counts={ok:0,hit:0,ruin:0};
 const mat=k=>mats[k]||(mats[k]=new T.MeshStandardMaterial({color:colours[k],roughness:k==='glass'?.3:.89,metalness:k==='steel'?.25:0}));
 function part(g,k,x,y,z,w,h,d,ry=0,rz=0,rx=0){if(!(w>0&&h>0&&d>0))return;const key=g+'|'+k;let a=batches.get(key);if(!a){a={g,k,items:[]};batches.set(key,a);}a.items.push([x,y,z,w,h,d,ry,rz,rx]);}
 const box=(k,x,y,z,w,h,d,ry=0,rz=0,rx=0)=>part('box',k,x,y,z,w,h,d,ry,rz,rx),flat=(k,x,z,w,d,y=.04,ry=0)=>box(k,x,y-.03,z,w,.06,d,ry);
 const cyl=(k,x,y,z,w,h,d=w)=>part('cyl',k,x,y,z,w,h,d);
 function heightAt(x,z){
  if(coastal&&x>coast)return 0;
  const edge=clamp((Math.max(Math.abs(x),Math.abs(z))-half*(training?.84:.84))/(half*.85),0,1);
  const rolling=.55+.22*Math.sin(x*.012+Number(id))+.23*Math.cos(z*.014-Number(id));
  if(hilly)return Math.max(0,rolling*(style==='mountain'?100:50)*edge+Math.max(0,Math.sin(x*.008-z*.012))*edge*20);
  return 0;
 }
 const treeSpots=[],avoid=[],deco=[];
 function treeBlocked(x,z,s){for(const a of avoid)if(Math.abs(x-a.x)<a.w/2+1.4&&Math.abs(z-a.z)<a.d/2+1.4)return true;for(const t of treeSpots)if((x-t[0])**2+(z-t[1])**2<(3.2*Math.max(s,t[2]))**2)return true;treeSpots.push([x,z,s]);return false;}
 function tree(x,z,s=1){if(treeBlocked(x,z,s))return;const y=heightAt(x,z);cyl('trunk',x,y+s*1.45,z,.35*s,2.9*s);if(forested){for(let j=0;j<3;j++)part('cone',j===1?'tree2':'tree',x,y+s*(3+j*1.25),z,s*(4.2-j),s*3.2,s*(4.2-j),R()*6);}else part('tree',R()<.5?'tree':'tree2',x,y+s*3.6,z,4.2*s,5*s,4.2*s,R()*6);}
 function label(name,x,z,source,y=4){const group=new T.Group();markerLayer.add(group);const pin=new T.Mesh(new T.OctahedronGeometry(1.1),new T.MeshBasicMaterial({color:training?0xefab69:0xffd166}));pin.position.set(x,y+heightAt(x,z),z);group.add(pin);markers.push({id:'facility-'+markers.length,kind:'facility',name,source,x,z,object:group,anchor:new T.Vector3(x,y+heightAt(x,z)+2,z)});}
 function extent(x,z,w,d,h=0){for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2]){framePoints.push([x+dx,0,z+dz]);if(h)framePoints.push([x+dx,h,z+dz]);}}
 function roofMark(x,y,z,r){ // Generic public-facing rooftop landing symbol; not an operational specification.
  const ring=new T.Mesh(new T.RingGeometry(r*.84,r,48),new T.MeshBasicMaterial({color:0xeacb75,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(x,y+.07,z);objects.add(ring);
  flat('yellow',x-r*.31,z,r*.12,r*.92,y+.10);flat('yellow',x+r*.31,z,r*.12,r*.92,y+.10);flat('yellow',x,z,r*.62,r*.13,y+.10);
 }
 function insignia(x,y,z,r){ // Five-petal emblem motif inspired by the supplied concept art.
  const g=new T.Group(),material=new T.MeshBasicMaterial({color:0xe7ba4e,side:T.DoubleSide});for(let i=0;i<5;i++){const a=i*Math.PI*2/5,s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(-r*.33,r*.62,0,r);s.quadraticCurveTo(r*.33,r*.62,0,0);const mesh=new T.Mesh(new T.ShapeGeometry(s),material);mesh.rotation.z=a;mesh.position.set(Math.sin(-a)*r*.16,Math.cos(a)*r*.16,0);g.add(mesh);}g.position.set(x,y,z);objects.add(g);
 }
 let helipads=0;const tune=({'01':{pads:5,garden:.85},'02':{pads:3,garden:.25},'03':{pads:4,garden:.65},'04':{pads:4,garden:.5},'05':{pads:3,garden:.4},'06':{pads:3,garden:.9}})[id]||{pads:3,garden:.5};
 function building(x,z,w,d,h,variant='campus',old=false){avoid.push({x,z,w,d});
  const y=heightAt(x,z),base=old?['old','brick','concrete'][Math.floor(R()*3)]:R()<.45?'clad':'concrete';
  footprints.push({x,z,w,d,h,baseY:y,type:variant});counts.ok++;extent(x,z,w,d,h+y+4);
  box('shadow',x+.8,y+.05,z+.6,w+1.5,.11,d+1.5);box(base,x,y+h/2,z,w,h,d);
  box(old?'oldroof':'roof',x,y+h+.30,z,w*1.035,.6,d*1.035);
  if(!old){box('clad',x,y+.6,z,w*1.035,1.2,d*1.035);box('wallTop',x,y+h+.65,z,w*1.04,.15,d*1.04);}
  const floors=Math.max(1,Math.floor(h/(old?3.6:4.25))),fwidth=Math.max(2,Math.floor(w/5.1)),fdepth=Math.max(2,Math.floor(d/5.1));
  for(let f=0;f<floors;f++){
   const yy=y+1.7+f*(h-2.5)/floors;if(yy>y+h-1)break;
   for(const side of [-1,1]){
    for(let j=0;j<fwidth;j++){const xx=x-w*.42+j*w*.84/(fwidth-1),material=old&&R()<.32?'board':'glassDark';box(material,xx,yy,z+side*(d/2+.08),w/fwidth*.65,old?1.15:1.65,.16);}
    for(let j=0;j<fdepth;j++){const zz=z-d*.42+j*d*.84/(fdepth-1);box(old&&R()<.25?'board':'glass',x+side*(w/2+.08),yy,zz,.16,old?1.15:1.65,d/fdepth*.65);}
   }
  }
  if(!old){for(const side of [-1,1]){box('steel',x+side*w*.44,y+h*.51,z+d/2+.19,.45,h*.90,.32);box('gold',x+side*w*.40,y+h*.27,z+d/2+.2,.15,h*.30,.25);}}
  if(variant==='tower'||variant==='stepped'){box('clad',x-w*.15,y+h+2.2,z-d*.12,w*.60,3.8,d*.61);box('roof',x-w*.15,y+h+4.2,z-d*.12,w*.62,.35,d*.63);}
  if(variant==='hall'){for(let j=0;j<Math.max(2,Math.floor(w/11));j++)box('glass',x-w*.36+j*w*.72/Math.max(1,Math.floor(w/11)-1),y+h+.48,z,w*.08,.18,d*.70);}
  if(variant==='traditional'){const shape=new T.Shape();shape.moveTo(-w*.56,0);shape.lineTo(w*.56,0);shape.lineTo(0,Math.min(4,w*.28));shape.closePath();const roof=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:d*1.12,bevelEnabled:false}),mat('oldroof'));roof.position.set(x,y+h+.35,z-d*.56);objects.add(roof);}
  if(!old&&variant!=='hall'&&w>24&&d>24){
   if(w>30&&d>30){if(training?R()<.66:helipads<tune.pads){roofMark(x+w*.12,y+h+.38,z+d*.13,Math.min(w,d)*.17);helipads++;}else for(let k=0;k<3;k++)box('steel',x-w*.3+k*w*.2,y+h+1,z-d*.28,w*.12,1.2,d*.15);}
   if(!training&&R()<tune.garden){const gx=x-w*.27,gz=z+d*.33;flat('grass',gx,gz,w*.36,d*.2,y+h+.66);for(let k=0;k<3;k++)part('tree','tree2',gx+(k-1)*w*.08,y+h+1.7,gz+(R()-.5)*d*.1,1.7,2,1.7,R()*6);}
  }
  if(!old&&!training){
   // Detailed exterior massing, recessed-looking facade bands, entrances, rooftop machinery and parapets.
   const ytop=y+h+.6;
   // Campus facade accents and entrance canopies use existing instanced materials.
   for(const side of [-1,1]){box('darkmetal',x+side*w*.475,y+h*.51,z-d*.501,.12,h*.94,.19);box('steel',x,y+3.35,z+side*(d*.5+1.15),Math.min(9,w*.27),.18,2.3);}
   if(variant!=='hall'){const bandY=y+h*.73;box('gold',x-w*.25,bandY,z+d*.5+.12,w*.18,.10,.17);box('steel',x+w*.31,bandY,z+d*.5+.12,w*.18,.10,.17);}
   for(const side of [-1,1]){box('steel',x,y+1.1,z+side*(d/2+.08),w*.92,.22,.28);box('clad',x,y+h*.55,z+side*(d/2+.10),w*.94,.38,.22);box('darkmetal',x,y+2,z+side*(d/2+.20),Math.min(7,w*.25),3.2,.28);}
   box('glassDark',x,y+1.6,z+d/2+.3,Math.min(w*.23,6),2.9,.34);box('steel',x,y+3.5,z+d/2+1.5,Math.min(w*.34,9),.28,3.1);box('walk',x,y+.13,z+d/2+1.4,Math.min(w*.42,11),.26,3);
   if(variant==='hall'){for(let j=-1;j<=1;j++){box('door',x+j*w*.26,y+2.7,z+d/2+.18,Math.min(7,w*.17),5,.26);for(let k=0;k<5;k++)box('steel',x+j*w*.26,y+1+k*.85,z+d/2+.35,Math.min(7,w*.17),.11,.13);}}
   else{for(let j=0;j<Math.max(2,Math.floor(w/15));j++){const xx=x-w*.42+j*w*.84/Math.max(1,Math.floor(w/15)-1);box('clad',xx,y+h*.52,z+d/2+.26,.72,h*.94,.44);}}
   for(const side of [-1,1]){box('clad',x,ytop+.36,z+side*d*.50,w*1.01,.72,.65);box('clad',x+side*w*.50,ytop+.36,z,.65,.72,d*1.01);}
   const units=variant==='hall'?4:2;for(let j=0;j<units;j++){const xx=x-w*.35+j*w*.70/Math.max(1,units-1),zz=z-d*.37;box('steel',xx,ytop+.65,zz,Math.min(3.8,w*.10),1.3,Math.min(3.2,d*.12));box('darkmetal',xx,ytop+1.35,zz,Math.min(3.5,w*.09),.14,Math.min(2.9,d*.11));}
   if(variant==='tower'||variant==='stepped'){box('glassDark',x-w*.15,y+h+2.4,z-d*.12+d*.31,w*.48,1.8,.14);box('steel',x-w*.15,y+h+4.8,z-d*.12,Math.min(4,w*.12),1.2,Math.min(5,d*.14));}
  }
  if(old&&R()<.35){for(let j=0;j<5;j++)part('rubble','rubble',x+(R()-.5)*w,y+.45,z+d*.53+R()*1.5,1+R()*1.3,.6+R(),1+R()*1.6,R()*6);}
  return {x,z,w,d,h};
 }
 // Ground and landscape extend beyond the schematic campus.
 const meshGeo=new T.PlaneGeometry(half*5,half*5,100,100);meshGeo.rotateX(-Math.PI/2);const a=meshGeo.attributes.position,colors=[],color=new T.Color();
 for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);a.setY(i,heightAt(x,z)-.08);color.setHex(hilly?(Math.sin(x*.028+z*.019)>.1?0x758b68:0x5e7557):0x7c8878);colors.push(color.r,color.g,color.b);}
 meshGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));meshGeo.computeVertexNormals();const ground=new T.Mesh(meshGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.receiveShadow=true;objects.add(ground);
 if(coastal){flat('water',(coast+half*2.5)/2,0,half*2.5-coast,half*5,.04);flat('sand',coast-3,0,6,half*3,.08);}
 const edge=training?half*.80:half*.76,w=coastal?edge*.83:edge,mid=coastal?-edge*.12:0;
 flat(training?'walk':'ground',mid,0,w*2,edge*2,.03);
 // Stylised high-walled boundary for fictional exercise districts, not an engineering drawing.
 const wallH=training?12:7.5;
 for(const side of [-1,1]){
  box('wall',mid+side*w,wallH/2,0,1.3,wallH,edge*2-1.3);
  box('wall',mid,wallH/2,side*edge,w*2+1,wallH,1.3);
  box('wallTop',mid+side*w,wallH+.22,0,1.65,.44,edge*2+1);
  box('wallTop',mid,wallH+.22,side*edge,w*2+1,.44,1.65);
 }
 const xLines=[mid],zLines=[0];let SchematicCampus=null;
 if(training){flat('road',mid,0,12,edge*2,.10);flat('road',mid,0,w*2,12,.11);}
 if(training){
  const rows=style==='metro'?6:style==='industrial'?4:5,cols=style==='mountain'?4:6,dx=w*2/(cols+1),dz=edge*2/(rows+1);
  for(let i=1;i<=cols;i++){const x=mid-w+i*dx;flat('road',x,0,8,edge*2-12,.13);xLines.push(x);}
  for(let j=1;j<=rows;j++){const z=-edge+j*dz;flat('road',mid,z,w*2-12,8,.14);zLines.push(z);}
  const reservedCells=new Set(({metro:[[3,2],[4,2]],industrial:[[1,1],[2,1],[4,2]],suburban:[[3,2],[4,2],[1,3]],hills:[[3,2],[1,3],[2,3]],coastal:[[4,1],[4,3]],mountain:[[2,2],[1,3]]}[style]||[]).map(c=>c.join(',')));
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const x=mid-w+(i+.6)*dx,z=-edge+(j+.6)*dz;
   if(Math.abs(x-mid)<13||Math.abs(z)<13||reservedCells.has(i+','+j))continue;
   if(R()<(style==='mountain'?.37:.16)){flat('grass',x,z,dx*.73,dz*.73,.10);for(let k=0;k<5;k++)tree(x+(R()-.5)*dx*.5,z+(R()-.5)*dz*.5,.8+R()*.5);continue;}
   const hall=style==='industrial',trad=style==='mountain'||style==='hills'||(style==='suburban'&&R()<.6),height=style==='metro'?10+R()*35:hall?5+R()*7:trad?3.5+R()*3.5:5+R()*12;
   building(x,z,dx*(.44+R()*.22),dz*(.43+R()*.22),height,hall?'hall':trad?'traditional':'block',true);
   if(R()<.45){flat('grass',x+dx*.31,z,dx*.11,dz*.66,.18);tree(x+dx*.30,z+dz*.23,.65);}
  }
  // One authored set piece per district, so no two exercise areas share a skyline.
  const cell=(i,j)=>({x:mid-w+(i+.6)*dx,z:-edge+(j+.6)*dz}),keep=(x,z,a,b)=>avoid.push({x,z,w:a,d:b}),stack=['cRed','cBlue','cGreen','cOrange','steel'];
  const rubbleAt=(x,z,spread,n)=>{for(let k=0;k<n;k++)part('rubble',['rubble','old','board'][k%3],x+(R()-.5)*spread,.7+R()*1.5,z+(R()-.5)*spread*.3,1.6+R()*2.4,1.2+R()*1.6,1.6+R()*2.2,R()*6,R()*.4);};
  if(style==='metro'){ // civic plaza with a fountain, and an elevated expressway that has partly collapsed
   const a=cell(3,2),b=cell(4,2),px=(a.x+b.x)/2,pz=a.z;keep(px,pz,dx*1.7,dz*.74);
   flat('paving',px,pz,dx*1.7,dz*.74,.16);cyl('curb',px,.45,pz,15,.9);cyl('water',px,.8,pz,13,.2);cyl('steel',px,2.6,pz,1.4,4.4);
   for(const sx of [-1,1])for(const sz of [-1,1]){cyl('steel',px+sx*dx*.7,3.4,pz+sz*dz*.3,.45,6.8);box('light',px+sx*dx*.7,7,pz+sz*dz*.3,1.1,.5,1.1);}
   const zr=zLines[2],y0=9,x0=mid-w*.7,x1=mid+w*.3;
   for(let x=x0+6;x<x1;x+=44)box('concrete',x,y0/2,zr,3.4,y0,3.4);
   box('concrete',(x0+x1)/2,y0+.8,zr,x1-x0,1.6,7.4);for(const sd of [-1,1])box('wallTop',(x0+x1)/2,y0+1.9,zr+sd*3.5,x1-x0,.6,.4);
   box('concrete',x1+22,y0-1.2,zr,34,1.5,7.4,0,.42);rubbleAt(x1+36,zr,34,10);
  }
  if(style==='industrial'){ // container yard with a gantry, a tank farm and stack, and a rail siding
   const a=cell(1,1),b=cell(2,1),yx=(a.x+b.x)/2,yz=a.z;keep(yx,yz,dx*1.8,dz*.8);flat('gravel',yx,yz,dx*1.8,dz*.78,.16);
   for(let u=0;u<7;u++)for(let v=0;v<5;v++){const n=1+Math.floor(R()*3);for(let k=0;k<n;k++)box(stack[(u*3+v*2+k)%5],yx-dx*.76+u*dx*.255,1.3+k*2.65,yz-dz*.3+v*dz*.15,12,2.6,2.5);}
   const gz=yz+dz*.38;for(const sx of [-1,1])box('yellow',yx+sx*dx*.55,7,gz,1.2,14,1.2);box('yellow',yx,14.5,gz,dx*1.2,1.4,1.8);box('steel',yx+dx*.2,12.9,gz,1.2,2.4,1.2);
   const t=cell(4,2);keep(t.x,t.z,dx*.82,dz*.8);flat('gravel',t.x,t.z,dx*.82,dz*.78,.16);
   for(let k=0;k<4;k++)cyl('white',t.x+(k%2-.5)*dx*.32,6,t.z+(Math.floor(k/2)-.5)*dz*.3,15,12);cyl('old',t.x+dx*.3,22,t.z,3.4,44);box('steel',t.x,3,t.z,dx*.5,.8,.8);
   const zr=zLines[3];for(const sd of [-1.2,1.2])flat('steel',mid,zr+sd,w*1.9,.25,.2);
   for(let k=0;k<8;k++)box(stack[k%4],mid-w*.7+k*17.5,2.4,zr,15,3.2,3);
  }
  if(style==='suburban'){ // school with a running track and pitch, a water tower and gabled houses elsewhere
   const a=cell(3,2),b=cell(4,2),fx=(a.x+b.x)/2,fz=a.z;keep(fx,fz,dx*1.8,dz*.8);
   flat('walk',fx,fz,dx*1.7,dz*.74,.15);flat('road',fx,fz,dx*1.2,dz*.5,.17);flat('grass2',fx,fz,dx*1.1,dz*.42,.19);flat('white',fx,fz,.35,dz*.42,.21);
   for(const sx of [-1,1])box('white',fx+sx*dx*.5,1.4,fz,.3,2.8,3.2);
   const s=cell(1,3);keep(s.x,s.z,dx*.7,dz*.7);flat('walk',s.x,s.z,dx*.7,dz*.7,.15);
   for(const sx of [-1,1])for(const sz of [-1,1])box('steel',s.x+sx*3.5,8,s.z+sz*3.5,.7,16,.7);cyl('white',s.x,19,s.z,11,7);part('cone','steel',s.x,23.8,s.z,11.6,3,11.6);
  }
  if(style==='hills'){ // hillside shrine compound with a torii gate, stepped approach, and terraced paddies
   const s=cell(3,2);keep(s.x,s.z,dx*.85,dz*.85);flat('gravel',s.x,s.z,dx*.8,dz*.8,.16);
   for(const sx of [-1,1])box('shrine',s.x+sx*3.2,3.5,s.z-dz*.34,.9,7,.9);box('shrine',s.x,7.3,s.z-dz*.34,9,.8,1.2);box('shrine',s.x,6,s.z-dz*.34,7.4,.5,.8);
   for(let k=0;k<5;k++)box('old',s.x,.25+k*.5,s.z-dz*.28+k*2.6,8-k*.4,.5,2.4);
   building(s.x,s.z+dz*.14,dx*.38,dz*.24,6,'traditional',true);for(const sx of [-1,1])cyl('old',s.x+sx*5,1.2,s.z-dz*.18,1.1,2.4);
   for(const [i,j] of [[1,3],[2,3]]){const t=cell(i,j);keep(t.x,t.z,dx*.8,dz*.8);for(let k=0;k<4;k++){flat('field',t.x,t.z-dz*.3+k*dz*.2,dx*.74,dz*.16,.2+k*.28);box('old',t.x,.1+k*.14,t.z-dz*.4+k*dz*.2,dx*.76,.5+k*.28,.6);}}
  }
  if(style==='coastal'){ // working quay: pier, moored coaster, quay crane, lighthouse and container stacks
   const pz=40,px=coast+28;box('board',px,1.3,pz,60,.6,8);
   for(let k=0;k<8;k++)for(const sd of [-3.4,3.4])cyl('steel',coast+4+k*7.5,.5,pz+sd,.7,2.6);
   box('darkmetal',coast+30,1.4,pz+24,52,5,11);box('white',coast+22,5.9,pz+24,16,5,9);box('signRed',coast+40,4,pz+24,18,.5,10.4);cyl('steel',coast+19,10,pz+24,1.8,5);
   cyl('white',coast+54,11,pz,5,22);cyl('signRed',coast+54,23.5,pz,5.2,3);part('cone','roof',coast+54,26.5,pz,5.8,3,5.8);
   const qz=-60;for(const sd of [-6,6]){box('yellow',coast-10,9,qz+sd,1.4,18,1.4);box('yellow',coast-22,9,qz+sd,1.4,18,1.4);}box('yellow',coast-8,19,qz,40,1.6,13);box('steel',coast+8,17,qz,1.2,3,1.2);
   const q=cell(4,1);keep(q.x,q.z,dx*.8,dz*.8);for(let u=0;u<3;u++)for(let v=0;v<4;v++){const n=1+((u+v)%3);for(let k=0;k<n;k++)box(stack[(u+v+k)%4],q.x-dx*.28+u*dx*.28,1.3+k*2.65,q.z-dz*.3+v*dz*.2,12,2.6,2.5);}
   const m=cell(4,3);keep(m.x,m.z,dx*.8,dz*.8);flat('gravel',m.x,m.z,dx*.75,dz*.75,.16);for(let k=0;k<5;k++)box(['white','steel','cBlue'][k%3],m.x-dx*.26+k*dx*.13,1.2,m.z,8,2.2,16);
  }
  if(style==='mountain'){ // reservoir and dam, a cable-way line, a radio mast and a log yard
   const p=cell(2,2);keep(p.x,p.z,dx*.85,dz*.85);flat('sand',p.x,p.z,dx*.8,dz*.72,.12);flat('water',p.x,p.z,dx*.68,dz*.6,.18);box('concrete',p.x+dx*.38,1.6,p.z,2.2,3.2,dz*.66);
   const rx=xLines[2],z0=zLines[1],z1=zLines[zLines.length-1];for(let k=1;k<zLines.length;k++){box('steel',rx,10,zLines[k],1.1,20,1.1);box('steel',rx,19.6,zLines[k],6,.6,.8);}
   box('darkmetal',rx,19.2,(z0+z1)/2,.18,.18,z1-z0);box('white',rx,17.4,(z0+z1)/2,2.4,1.8,2.2);
   cyl('steel',xLines[3],22,zLines[1],1.1,44);for(let k=0;k<3;k++)box('white',xLines[3],14+k*8,zLines[1],4.5-k,.35,.35);
   const l=cell(1,3);keep(l.x,l.z,dx*.85,dz*.8);flat('gravel',l.x,l.z,dx*.8,dz*.76,.16);for(let k=0;k<5;k++)for(let m=0;m<3-(k%2);m++)box('log',l.x-dx*.3+k*dx*.15,.9+m*1.5,l.z,2.2,1.4,dz*.5);
  }
  label('Restricted live-training district',mid,0,'Fictional abandoned urban exercise area. Captured kaiju ceiling F5.0; no live exercise, holding arrangement or capacity disclosed.',6);
 }else{
  // Six deliberately authored fictional exterior compositions. Coordinates use
  // arbitrary scene units and are not real installation plans.
  // Building rectangle: left, top, width, depth, height, form, visual name.
  const designs={
   '01':{name:'Terraced metropolitan complex',buildings:[
    [5,5,18,13,25,'stepped','North administration'],[26,5,14,13,29,'block','Briefing annex'],
    [44,5,13,16,44,'stepped','Command annex'],[62,5,15,16,53,'tower','Operations tower'],[81,5,14,20,34,'block','Operations annex'],
    [5,23,14,16,19,'hall','North support hall'],[23,23,16,16,33,'block','Administration block'],
    [43,26,14,16,37,'stepped','Central services'],[62,27,15,15,31,'block','Liaison building'],[81,30,14,15,57,'tower','Eastern tower'],
    [5,44,18,14,23,'stepped','West terrace'],[27,44,12,14,21,'block','Medical annex'],
    [44,46,13,11,17,'block','Central pavilion'],[62,47,15,12,27,'stepped','Operations pavilion'],[81,50,14,24,78,'tower','Shinonome headquarters'],
    [6,64,17,13,18,'hall','Support hall'],[27,64,14,14,25,'block','Services block'],
    [45,63,12,15,23,'block','South pavilion'],[62,64,15,14,31,'stepped','Southern annex'],
    [6,83,19,12,18,'hall','Rooftop platform building'],[30,83,15,12,22,'block','Arrival pavilion']
   ],range:[50,83,24,12],sensor:[80,81,15,14],gardens:[[6,40,17,2],[27,59,13,3],[43,22,35,2],[60,80,15,2],[46,60,12,2]]},
   '02':{name:'Linear heavy-response works',buildings:[
    [5,5,24,15,18,'hall','Industrial assembly hall'],[34,5,29,15,22,'hall','Heavy support building'],[68,5,26,15,19,'hall','Maintenance hall'],
    [5,25,15,13,28,'stepped','Administration'],[25,25,16,13,19,'block','Technical services'],[47,25,17,13,20,'block','Workshop office'],[69,25,25,13,18,'hall','Equipment hall'],
    [5,44,33,17,21,'hall','South assembly hall'],[44,44,22,17,19,'hall','Fabrication hall'],[73,44,21,17,16,'hall','Support depot'],
    [5,67,13,12,17,'block','Medical services'],[23,67,16,12,23,'stepped','Personnel building'],[44,67,15,12,15,'block','Technical annex'],
    [5,85,17,10,15,'block','Arrival building'],[28,85,12,10,12,'block','Support office'],[46,85,13,10,16,'block','Briefing office']
   ],range:[65,67,29,18],sensor:[72,88,22,7],gardens:[[5,40,89,2],[6,81,52,2],[40,45,2,15],[62,69,1.8,10]]},
   '03':{name:'Courtyard academy',buildings:[
    [5,5,17,16,24,'block','North accommodation'],[27,5,16,16,26,'block','Student residence'],[48,5,16,16,27,'stepped','Academy administration'],[69,5,25,16,21,'block','Instruction wing'],
    [5,27,15,20,22,'block','Training classrooms'],[25,27,13,12,18,'block','Lecture pavilion'],[63,27,13,12,18,'block','Study pavilion'],[81,27,13,20,23,'block','Rescue instruction'],
    [5,53,15,18,19,'block','Medical teaching'],[25,59,13,12,20,'block','Student services'],[63,59,13,12,20,'block','Mess and recreation'],[81,53,13,18,21,'block','Fitness centre'],
    [5,77,18,18,18,'hall','Indoor practice hall'],[28,77,14,18,24,'block','Accommodation wing'],[47,77,15,18,23,'stepped','Academy annex'],[67,79,12,16,15,'block','Briefing pavilion']
   ],range:[25,43,27,12],sensor:[84,78,10,17],gardens:[[42,26,17,13],[55,42,21,13],[42,59,17,12],[5,23,89,2],[43,73,35,2]]},
   '04':{name:'Staggered reconnaissance terraces',buildings:[
    [7,7,18,13,23,'stepped','North research pavilion'],[31,5,15,15,30,'stepped','Survey centre'],[52,10,15,13,23,'block','Analysis wing'],
    [8,27,13,16,21,'block','Technical pavilion'],[26,25,21,14,43,'tower','Hayate operations'],[54,28,13,16,28,'stepped','Mapping centre'],[75,26,18,13,18,'block','Science annex'],
    [5,49,18,13,20,'block','Field services'],[29,47,15,12,23,'stepped','Liaison pavilion'],[50,49,19,15,32,'stepped','Research terraces'],[76,46,18,15,18,'hall','Survey support'],
    [8,68,14,12,17,'block','Personnel pavilion'],[28,65,18,15,21,'block','Medical and welfare'],[53,70,13,12,15,'block','Briefing annex'],
    [8,86,18,9,16,'block','South arrival'],[32,86,19,9,15,'block','Support pavilion']
   ],range:[58,87,35,8],sensor:[73,5,21,16],gardens:[[25,42,22,3],[49,25,3,18],[7,82,43,2],[72,66,21,16],[6,22,38,2]]},
   '05':{name:'Asymmetric maritime waterfront',buildings:[
    [5,5,16,23,24,'block','Landward administration'],[26,5,19,13,22,'hall','Maritime workshop'],[51,5,19,13,29,'stepped','Navigation office'],
    [76,5,18,12,27,'block','Waterfront command annex'],[26,24,20,16,20,'hall','Marine services hall'],[52,23,18,18,39,'tower','Minato headquarters'],[76,23,18,18,21,'hall','Waterfront support'],
    [5,34,15,15,24,'block','Personnel wing'],[5,55,15,14,20,'block','Medical building'],[26,46,18,15,23,'block','Maritime coordination'],[50,47,22,16,18,'hall','Marine workshop'],
    [77,47,17,18,17,'hall','Waterfront hall'],[5,76,19,18,24,'stepped','Accommodation'],[29,70,17,12,17,'block','Briefing pavilion'],
    [29,87,17,8,12,'block','Arrival annex'],[52,69,20,13,21,'block','South support'],[77,72,17,10,14,'hall','Coastal pavilion']
   ],range:[52,87,25,8],sensor:[82,87,12,8],gardens:[[22,5,2,59],[48,21,2,45],[5,71,18,3],[73,69,3,14]]},
   '06':{name:'Woodland research village',buildings:[
    [9,7,18,13,22,'stepped','North research pavilion'],[34,5,15,14,25,'block','Laboratory wing'],[56,8,19,14,25,'stepped','Biology pavilion'],
    [5,27,15,17,18,'block','Research support'],[26,27,18,13,27,'block','Laboratory annex'],[51,29,19,17,38,'tower','Hakurei research centre'],[78,25,16,17,21,'block','Observation pavilion'],
    [8,51,14,14,19,'block','Medical research'],[28,46,16,15,23,'stepped','Science annex'],[51,52,16,12,20,'block','Research library'],[75,48,18,13,18,'hall','Support hall'],
    [5,72,18,15,18,'block','Personnel lodge'],[30,69,14,14,21,'block','Accommodation'],[51,72,14,12,17,'block','Administration annex'],
    [72,67,20,14,17,'hall','Field services'],[6,90,20,5,12,'block','Arrival pavilion'],[34,89,15,6,12,'block','Support annex']
   ],range:[56,89,22,6],sensor:[81,6,13,14],gardens:[[22,23,28,2],[46,25,3,42],[9,67,13,3],[70,84,24,3],[76,16,3,7],[29,85,35,2]]}
  };
  const plan=designs[id]||designs['03'],ux=w*2/100,uz=edge*2/100,X=u=>mid-w+u*ux,Z=v=>-edge+v*uz;
  const rect=(r)=>({x:X(r[0]+r[2]/2),z:Z(r[1]+r[3]/2),w:r[2]*ux,d:r[3]*uz});
  const allocated=[],campusBuildings=[],campusStats={layout:plan.name,buildings:0,trees:0,gardens:0,pathSegments:0,bridges:0,range:true,sensors:true};
  // A reserved plot is visual scenery, not a security or operational specification.
  function reserve(r,type){const p=rect(r);allocated.push({...p,type});return p;}
  function overlap(a,b,pad=0){return Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;}
  for(const row of plan.buildings){
   const p=reserve(row,'building'),h=row[4],variant=row[5],name=row[6];const model=building(p.x,p.z,p.w,p.d,h,variant);
   campusBuildings.push({...model,name,variant});campusStats.buildings++;
   // Every building has a concrete apron, windows, entrance and distinct roof detailing.
   flat('paving',p.x,p.z,p.w+4,p.d+4,.075);
   if(!training)deco.push(p);
   if(variant==='tower'||variant==='stepped'&&h>=30)insignia(p.x+p.w*.23,h*.65,p.z+p.d/2+.52,h>=40?Math.min(13,h*.17):Math.min(7,h*.13));
  }
  // Label the largest buildings and major areas, rather than obscuring the whole campus with pins.
  const ranked=campusBuildings.slice().sort((a,b)=>b.h-a.h);
  for(const p of deco){const hz=p.z-p.d/2-2.5;if(!avoid.some(a=>a.x!==p.x&&Math.abs(p.x-a.x)<a.w/2+p.w*.42&&Math.abs(hz-a.z)<a.d/2+1))box('hedge',p.x,.5,hz,p.w*.84,1,.9);tree(p.x-p.w*.38,p.z+p.d/2+3.6,.5+R()*.2);tree(p.x+p.w*.38,p.z+p.d/2+3.6,.5+R()*.2);}
  for(const p of ranked.slice(0,4))label(p.name,p.x,p.z,'Fictional exterior architecture · '+plan.name,p.h+7);
  const practice=reserve(plan.range,'practice'),sensor=reserve(plan.sensor,'sensor');
  // Fictional illustration of a fully enclosed, sound-attenuated indoor range. Not a design or safety specification.
  {const alongX=practice.w>=practice.d,lng=Math.max(practice.w,practice.d),sht=Math.min(practice.w,practice.d),L=clamp(Math.min(lng*.72,lng-30),36,110),Wd=clamp(Math.min(sht*.55,sht-30),22,40),H=7.5,px=practice.x,pz=practice.z;
   const bx=(k,u,y,v,du,h,dv)=>{const x=alongX?px+u:px+v,z=alongX?pz+v:pz+u;box(k,x,y,z,alongX?du:dv,h,alongX?dv:du);},cy=(k,u,y,v,dia,h)=>cyl(k,alongX?px+u:px+v,y,alongX?pz+v:pz+u,dia,h);
   flat('grass2',px,pz,practice.w,practice.d,.10);
   for(const sd of [-1,1])bx('berm',0,1.8,sd*(Wd/2+5.5),L+12,3.6,7);bx('berm',L/2+5.5,1.8,0,7,3.6,Wd+4);                        // earth berms on three sides; the entrance end stays open
   bx('concrete',0,H/2,0,L,H,Wd);bx('roof',0,H+.3,0,L*1.03,.6,Wd*1.03);                                                       // sealed, roofed shell
   for(let i=0;i<Math.floor(L/3.4);i++){const u=-L/2+2+i*3.4;
    if(Math.abs(u-L*.1)>2.8)for(const sd of [-1,1])bx('acoustic',u,H*.48,sd*(Wd/2+.4),1.2,H*.88,.7);                          // ribbed sound-absorbing cladding
    if(!(u>-L/2+3.2&&u<-L/2+14.8)&&!(u>L*.08&&u<L*.36))bx('acoustic',u,H+1.1,0,1,1.2,Wd*.94);}                               // roof louvres
   bx('baffle',-L/2-3.2,2.7,0,6.4,5.4,Wd*.36);bx('roof',-L/2-3.3,5.6,0,6.6,.4,Wd*.38);                                         // sound-lock vestibule
   bx('door',-L/2-6.5,2.4,-1.6,.3,4.4,2.6);bx('door',-L/2-3.2,2.4,Wd*.18+.15,2.8,4.4,.3);                                      // double-door airlock
   bx('signRed',-L/2-6.7,5.9,-.7,.3,.55,.55);bx('signGreen',-L/2-6.7,5.9,.7,.3,.55,.55);bx('yellow',-L/2-6.7,4.7,2.4,.15,1.1,1.1);
   bx('clad',-L/2+9,H+3,Wd*.2,10,4.4,5);bx('glass',-L/2+9,H+3.5,Wd*.2+2.6,8.4,1.9,.2);                                         // range-control cabin with viewing window
   bx('darkmetal',L/2+1,H*.46,0,2,H*.92,Wd*.92);                                                                               // armoured backstop and bullet trap
   for(let i=0;i<2;i++){cy('darkmetal',L*.12+i*L*.2,H+4.8,-Wd*.2,1.5,8.4);bx('acoustic',L*.12+i*L*.2,H+2.6,-Wd*.2+3,5,2.8,3.2);}
   bx('steel',L*.3,H+1.6,Wd*.26,6,2,3.4);cy('steel',-L/2-4,3,-Wd*.18-4.5,3.8,6);                                               // filtration plant and fire-suppression water tank
   for(const sd of [-1,1]){bx('door',L*.1,2,sd*(Wd/2+.25),2.2,4,.3);bx('signGreen',L*.1,4.5,sd*(Wd/2+.3),1.3,.4,.2);}
   cy('signRed',-L/2+3.4,H+1.4,0,.9,1.6);
   const fu=L/2+11,fv=Wd/2+11;bx('darkmetal',0,1.6,-fv,L+22,3.2,.2);bx('darkmetal',0,1.6,fv,L+22,3.2,.2);bx('darkmetal',fu,1.6,0,.2,3.2,fv*2);bx('darkmetal',-fu,1.6,-fv/2-3,.2,3.2,fv-6);bx('darkmetal',-fu,1.6,fv/2+3,.2,3.2,fv-6);
   for(const [u,v] of [[-fu+.5,-fv+.5],[-fu+.5,fv-.5],[fu-.5,-fv+.5],[fu-.5,fv-.5]])bx('yellow',u,1.4,v,.5,1.2,.5);
   for(let i=0;i<26;i++){const u=-fu-6+i*(fu*2+12)/25;for(const sd of [-1,1]){const o=sd*(fv+4+R()*3),x=alongX?px+u:px+o,z=alongX?pz+o:pz+u;if(Math.abs(u)>lng/2+1||Math.abs(o)>sht/2+1)continue;tree(x,z,.65+R()*.4);}}
   campusStats.range='enclosed';campusStats.rangeFeatures=['roofed baffled lanes','acoustic cladding','sound-lock airlock','armoured backstop','silenced ventilation','earth berms','fenced perimeter'];}
  label('Enclosed indoor firing range',practice.x,practice.z,'Fictional illustration only: a fully roofed, walled range with sound-absorbing cladding, airlock entry, armoured backstop, silenced ventilation, earth berms and a fenced, planted buffer. Not a design or safety specification.',16.5);
  // Stylised antenna and radome silhouettes for the existing fictional NKDN network.
  flat('paving',sensor.x,sensor.z,sensor.w,sensor.d,.09);
  const domeR=Math.min(4.6,sensor.d*.18,sensor.w*.12),domeX=sensor.x-sensor.w*.24;
  cyl('concrete',domeX,1.4,sensor.z,domeR*1.9,2.8);
  part('sphere','radome',domeX,3.5+domeR*.60,sensor.z,domeR*2,domeR*1.5,domeR*2);
  const antennaX=sensor.x+sensor.w*.23,antennaZ=sensor.z,antennaH=Math.min(10,sensor.d*.33);
  cyl('darkmetal',antennaX,antennaH/2,antennaZ,.46,antennaH);
  const dish=new T.Mesh(new T.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI*.46),new T.MeshStandardMaterial({color:0xb9c4c6,roughness:.65,side:T.DoubleSide}));dish.scale.set(3.3,1.1,3.3);dish.rotation.set(.62,.4,1.1);dish.position.set(antennaX,antennaH,antennaZ);objects.add(dish);
  box('concrete',sensor.x,1.4,sensor.z+sensor.d*.24,Math.min(7,sensor.w*.16),2.8,Math.min(4,sensor.d*.20));
  label('NKDN sensor pavilion',sensor.x,sensor.z,'Illustrative radar and sensor equipment associated with the fictional regional monitoring network; no actual coverage or operating specifications.',Math.max(6,antennaH+3));
  // Individually authored gardens. Grass is part of the actual 3D ground, with curbs, benches and trees.
  for(const r of plan.gardens){
   const p=rect(r);if(allocated.some(q=>overlap(p,q,.35)))continue;
   allocated.push({...p,type:'garden'});campusStats.gardens++;
   flat('curb',p.x,p.z,p.w,p.d,.09);flat('grass',p.x,p.z,p.w-.5,p.d-.5,.13);
   const n=Math.max(1,Math.min(12,Math.floor(Math.max(p.w,p.d)/7)));
   for(let j=0;j<n;j++){const t=(j+.5)/n,xx=p.w>=p.d?p.x+(t-.5)*p.w*.86:p.x,zz=p.w>=p.d?p.z:p.z+(t-.5)*p.d*.86;if(Math.min(p.w,p.d)>3.7){tree(xx,zz,.64+R()*.30);campusStats.trees++;}}
   if(p.w>12&&p.d>12){flat('walk',p.x,p.z,2.4,p.d,.18);for(const a of [-1,1]){box('darkmetal',p.x+a*4,.38,p.z,2.5,.74,.65);box('steel',p.x+a*4,.81,p.z,2.5,.13,.6);}}
  }
  // Walkway segments in the public visual scene: a common path material but a different
  // network for each composition, with building footprints and planted plots respected.
  const step=1,cols=97,rows=97,grid=(i,j)=>({x:X(2+i*step),z:Z(2+j*step)}),key=(i,j)=>j*cols+i,pass=new Uint8Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const p=grid(i,j);pass[key(i,j)]=allocated.some(q=>Math.abs(p.x-q.x)<q.w/2+1.65&&Math.abs(p.z-q.z)<q.d/2+1.65)?0:1;}
  function nearest(x,z){let best=-1,d=Infinity;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=key(i,j);if(!pass[k])continue;const p=grid(i,j),d2=(p.x-x)**2+(p.z-z)**2;if(d2<d){best=k;d=d2;}}return best;}
  const hub=nearest(X(id==='02'?41:50),Z(id==='02'?42:50)),prev=new Int32Array(cols*rows).fill(-2),queue=[hub];prev[hub]=-1;
  const point=k=>grid(k%cols,Math.floor(k/cols));
  const steps=id==='02'||id==='05'?[[0,1],[0,-1],[1,0],[-1,0]]:[[1,0],[-1,0],[0,1],[0,-1]];
  for(let qi=0;qi<queue.length;qi++){const k=queue[qi],i=k%cols,j=Math.floor(k/cols);for(const [di,dj] of steps){const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=cols||jj>=rows)continue;const nk=key(ii,jj);if(!pass[nk]||prev[nk]!==-2)continue;const a=point(k),b=point(nk),m={x:(a.x+b.x)/2,z:(a.z+b.z)/2};if(allocated.some(q=>Math.abs(m.x-q.x)<q.w/2+1.45&&Math.abs(m.z-q.z)<q.d/2+1.45))continue;prev[nk]=k;queue.push(nk);}}
  const used=new Set();
  function path(a,b,width=2.6,k='paving'){const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L<.1)return;flat(k,(a.x+b.x)/2,(a.z+b.z)/2,width,L+width*.45,.20,Math.atan2(dx,dz));campusStats.pathSegments++;}
  for(const p of [...campusBuildings,practice,sensor]){
   let k=nearest(p.x,p.z+p.d/2+3);if(k>=0&&prev[k]===-2){let best=-1,d=Infinity;for(const q of queue){const pt=point(q),dd=(pt.x-p.x)**2+(pt.z-p.z-p.d/2-3)**2;if(dd<d){d=dd;best=q;}}k=best;}
   if(k<0||prev[k]===-2)continue;
   // Connect the visible front apron to the nearest walkable network cell if unobstructed.
   const a={x:p.x,z:p.z+p.d/2+.8},b=point(k);
   if(Math.hypot(a.x-b.x,a.z-b.z)<12&&Array.from({length:9},(_,i)=>i/8).every(t=>!allocated.some(q=>Math.abs(a.x+(b.x-a.x)*t-q.x)<q.w/2+.1&&Math.abs(a.z+(b.z-a.z)*t-q.z)<q.d/2+.1)))path(a,b,2.5);
   while(prev[k]>=0){const n=prev[k],edgeId=Math.min(k,n)+':'+Math.max(k,n);if(used.has(edgeId))break;used.add(edgeId);path(point(k),point(n));k=n;}
  }
  // Decorative campus roads around the composition, with lane markings and landscaped edges.
  for(const side of [-1,1]){
   flat('road',mid+side*w*.968,0,Math.min(7,w*.045),edge*1.93,.14);flat('road',mid,side*edge*.968,w*1.93,Math.min(7,edge*.045),.14);
   for(let j=-8;j<=8;j++){flat('white',mid+side*w*.968,j*edge*.104,.12,3,.17);flat('white',mid+j*w*.104,side*edge*.968,3,.12,.17);}
  }
  // Street furniture and additional lawns placed in unoccupied gaps; deterministic per campus.
  for(let i=0;i<100;i++){
   const xx=X(4+R()*92),zz=Z(4+R()*92);
   if(allocated.some(p=>Math.abs(xx-p.x)<p.w/2+3.8&&Math.abs(zz-p.z)<p.d/2+3.8))continue;
   if([...used].some(e=>{const [a,b]=e.split(':').map(Number),u=point(a),v=point(b);return Math.abs(xx-(u.x+v.x)/2)<6&&Math.abs(zz-(u.z+v.z)/2)<6;}))continue;
   if(i%4!==0){flat('grass2',xx,zz,5+R()*3,5+R()*3,.12);tree(xx,zz,.7+R()*.55);campusStats.trees++;}
   else{cyl('darkmetal',xx,2.4,zz,.16,4.8);box('light',xx+.5,4.85,zz,1,.18,.42);}
  }
  // Per-base signature details so no two campuses share silhouettes, plus extra lawn patches, shrubs and hedges.
  {const tall=ranked[0],halls=campusBuildings.filter(q=>q.variant==='hall');
   if(id==='01')for(const q of ranked.slice(1,4))cyl('antenna',q.x,q.h+7,q.z,.35,12);
   if(id==='02')for(const q of halls.slice(0,3))for(let k=0;k<2;k++)cyl('steel',q.x+(k?1:-1)*q.w*.22,q.h+4.6,q.z,6,8);
   if(id==='03'){cyl('steel',X(50),13,Z(98),.3,26);box('gold',X(50)+1.4,24,Z(98),2.6,1.4,.1);}
   if(id==='04')cyl('antenna',tall.x,tall.h+17,tall.z,.7,32);
   if(id==='05'&&coastal){box('concrete',coast+16,.6,-60,44,1.2,16);box('steel',coast+24,12,-60,2,24,2);box('steel',coast+14,24,-60,22,1.6,1.6);}
   if(id==='06')for(const q of ranked.slice(1,3))box('glass',q.x,q.h+3,q.z,q.w*.4,3.6,q.d*.4);}
  for(let i=0;i<170;i++){const xx=X(3+R()*94),zz=Z(3+R()*94);if(allocated.some(p=>Math.abs(xx-p.x)<p.w/2+2.4&&Math.abs(zz-p.z)<p.d/2+2.4))continue;
   flat('grass',xx,zz,2+R()*4,2+R()*4,.116,R()*3);if(R()<.6){tree(xx+R(),zz+R(),.32+R()*.28);campusStats.trees++;}else box('hedge',xx,.45,zz,1.4+R()*2.6,.9,.9,R()*3);}
  // Architectural skybridges across short gaps between adjoining building masses.
  // Select by visual adjacency, not by real-world operations.
  const connected=new Set();
  for(let i=0;i<campusBuildings.length&&campusStats.bridges<(id==='01'?5:id==='03'?4:2);i++)for(let j=i+1;j<campusBuildings.length&&campusStats.bridges<(id==='01'?5:id==='03'?4:2);j++){
   const a=campusBuildings[i],b=campusBuildings[j];if(connected.has(i)||connected.has(j)||a.h<19||b.h<19||a.variant==='hall'||b.variant==='hall')continue;
   const left=a.x<b.x?a:b,right=a.x<b.x?b:a,gap=right.x-right.w/2-(left.x+left.w/2);
   const lo=Math.max(left.z-left.d/2,right.z-right.d/2),hi=Math.min(left.z+left.d/2,right.z+right.d/2);
   if(gap<5||gap>ux*5.2||hi-lo<8)continue;
   const x=(left.x+left.w/2+right.x-right.w/2)/2,z=(lo+hi)/2,y=Math.min(a.h,b.h)*.48,bridge={x,z,w:gap,d:4};
   if(allocated.some(q=>q.type==='building'&&overlap(bridge,q,-.3)))continue;
   box('steel',x,y,z,gap+.25,.55,4.2);box('glass',x,y+1.45,z,gap+.25,2.35,3.8);box('clad',x,y+2.8,z,gap+.30,.4,4.2);connected.add(i);connected.add(j);campusStats.bridges++;
  }
  const first=point(hub);
  label(base.name,first.x,first.z,facility.description+' · '+plan.name,5);
  SchematicCampus={...campusStats,helipads,trees:treeSpots.length,streetStart:[first.x,first.z],layoutSignature:plan.buildings.map(b=>b.slice(0,6).join(',')).join(';'),allocated};

 }
 // Civilian surroundings, kept at low detail; never mapped to actual streets.
 for(let i=0;i<(forested?240:110);i++){const x=(R()-.5)*half*4,z=(R()-.5)*half*4;if(Math.abs(x-mid)<w+14&&Math.abs(z)<edge+14||x>coast-6)continue;
  if(forested||R()<.55||training){tree(x,z,.7+R()*1.4);}else if(!coastal||x<coast-35){const bw=8+R()*14,bd=8+R()*16,bh=style==='metro'?10+R()*48:4+R()*14,y=heightAt(x,z);if(!avoid.some(a=>Math.abs(x-a.x)<a.w/2+bw/2+1&&Math.abs(z-a.z)<a.d/2+bd/2+1)){avoid.push({x,z,w:bw,d:bd});const ck=['old','plate','brick','old','white'][Math.abs(Math.floor(x*3+z*5))%5];box(ck,x,y+bh/2,z,bw,bh,bd);box('oldroof',x,y+bh+.22,z,bw*1.03,.44,bd*1.03);}}
 }
 if(!training&&coastal){for(let j=0;j<3;j++)box('concrete',coast-12,.25,-100+j*88,24,.5,12);}
 for(const {g,k,items} of batches.values()){const mesh=new T.InstancedMesh(G[g],mat(k),items.length);mesh.name='facility / '+g+' / '+k;mesh.castShadow=!['road','walk','grass','water','sand','shadow'].includes(k);mesh.receiveShadow=true;items.forEach((a,i)=>{dummy.position.set(a[0],a[1],a[2]);dummy.scale.set(a[3],a[4],a[5]);dummy.rotation.set(a[8],a[6],a[7]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();objects.add(mesh);}
 extent(mid,0,w*2+12,edge*2+12,wallH+1);
 return {facility,base,scene,damageLayer,routeLayer,markerLayer,personnelLayer,vehicleLayer,recoveryLayer,markers,members:[],positions:[],vehicles:[],hitMeshes:[],recoveryHitMeshes:[],formations:[],recovery:{available:false,authority:null,members:[],vehicles:[]},historical:true,sea:false,kind:'facility',context:{},landscape:style,northOffset:0,half,coast,xLines,zLines,heightAt,framePoints,frameCenter:[mid,0],epi:[mid,0],counts,maxD:training?850:half*4.6,footprints,sun,ambient,sky,drawBatches:batches.size,streetStart:SchematicCampus?.streetStart||[mid,45],campusStats:SchematicCampus,waterFeatures:coastal?['Coastal waterfront']:[]};
}
