// Fictional architectural visualisation; not a real installation survey or security layout.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const random=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
export function buildFacility(T,facility,base){
 const training=facility.type==='training',style=facility.landscape,id=facility.division_id,R=random(hash(facility.id+'|campus-v1'));
 const half=training?370:260,coastal=style==='coastal',coast=coastal?half*.69:Infinity,hilly=['hills','mountain'].includes(style),forested=style==='mountain'||style==='hills';
 const scene=new T.Scene(),sky=0x9fb2bf;scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,.0008);
 const ambient=new T.HemisphereLight(0xe8f2ff,0x6d7768,1.7),sun=new T.DirectionalLight(0xffe9cc,2.65);
 sun.position.set(-220,340,160);sun.castShadow=true;sun.shadow.camera.left=-half*1.25;sun.shadow.camera.right=half*1.25;sun.shadow.camera.top=half*1.25;sun.shadow.camera.bottom=-half*1.25;sun.shadow.camera.far=half*5;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0003;sun.shadow.normalBias=.08;scene.add(ambient,sun,sun.target);
 const objects=new T.Group(),damageLayer=new T.Group(),routeLayer=new T.Group(),markerLayer=new T.Group(),personnelLayer=new T.Group(),vehicleLayer=new T.Group(),recoveryLayer=new T.Group();scene.add(objects,damageLayer,routeLayer,markerLayer,personnelLayer,vehicleLayer,recoveryLayer);
 const colours={ground:0x747e71,road:0x454c52,walk:0x939b9b,wall:0x60696f,wallTop:0x879098,concrete:0x65717a,clad:0x46535d,shadow:0x29343c,glass:0x54707e,glassDark:0x273f4d,roof:0x434d55,steel:0x9aa6ab,white:0xd1d6d3,yellow:0xe8bc50,grass:0x738765,tree:0x4c7053,tree2:0x5d7c5b,trunk:0x6c6050,water:0x487d90,sand:0xb5ad93,old:0x8a8f89,brick:0x9a8070,oldroof:0x586166,board:0x65594a,rubble:0x777a74};
 const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(.5,.5,1,20),tree:new T.IcosahedronGeometry(.5,1),cone:new T.ConeGeometry(.5,1,12),rubble:new T.DodecahedronGeometry(.5,0)};
 const mats={},batches=new Map(),dummy=new T.Object3D(),footprints=[],markers=[],framePoints=[],counts={ok:0,hit:0,ruin:0};
 const mat=k=>mats[k]||(mats[k]=new T.MeshStandardMaterial({color:colours[k],roughness:k==='glass'?.3:.89,metalness:k==='steel'?.25:0}));
 function part(g,k,x,y,z,w,h,d,ry=0,rz=0,rx=0){if(!(w>0&&h>0&&d>0))return;const key=g+'|'+k;let a=batches.get(key);if(!a){a={g,k,items:[]};batches.set(key,a);}a.items.push([x,y,z,w,h,d,ry,rz,rx]);}
 const box=(k,x,y,z,w,h,d,ry=0,rz=0,rx=0)=>part('box',k,x,y,z,w,h,d,ry,rz,rx),flat=(k,x,z,w,d,y=.04,ry=0)=>box(k,x,y-.03,z,w,.06,d,ry);
 const cyl=(k,x,y,z,w,h,d=w)=>part('cyl',k,x,y,z,w,h,d);
 function heightAt(x,z){
  if(coastal&&x>coast)return 0;
  const edge=clamp((Math.max(Math.abs(x),Math.abs(z))-half*.74)/(half*.85),0,1);
  const rolling=.55+.22*Math.sin(x*.012+Number(id))+.23*Math.cos(z*.014-Number(id));
  if(hilly)return Math.max(0,rolling*(style==='mountain'?100:50)*edge+Math.max(0,Math.sin(x*.008-z*.012))*edge*20);
  return 0;
 }
 function tree(x,z,s=1){const y=heightAt(x,z);cyl('trunk',x,y+s*1.45,z,.35*s,2.9*s);if(forested){for(let j=0;j<3;j++)part('cone',j===1?'tree2':'tree',x,y+s*(3+j*1.25),z,s*(4.2-j),s*3.2,s*(4.2-j),R()*6);}else part('tree',R()<.5?'tree':'tree2',x,y+s*3.6,z,4.2*s,5*s,4.2*s,R()*6);}
 function label(name,x,z,source,y=4){const group=new T.Group();markerLayer.add(group);const pin=new T.Mesh(new T.OctahedronGeometry(1.1),new T.MeshBasicMaterial({color:training?0xefab69:0xffd166}));pin.position.set(x,y+heightAt(x,z),z);group.add(pin);markers.push({id:'facility-'+markers.length,kind:'facility',name,source,x,z,object:group,anchor:new T.Vector3(x,y+heightAt(x,z)+2,z)});}
 function extent(x,z,w,d,h=0){for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2]){framePoints.push([x+dx,0,z+dz]);if(h)framePoints.push([x+dx,h,z+dz]);}}
 function roofMark(x,y,z,r){ // Generic public-facing rooftop landing symbol; not an operational specification.
  const ring=new T.Mesh(new T.RingGeometry(r*.84,r,48),new T.MeshBasicMaterial({color:0xeacb75,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(x,y+.07,z);objects.add(ring);
  flat('yellow',x-r*.31,z,r*.12,r*.92,y+.10);flat('yellow',x+r*.31,z,r*.12,r*.92,y+.10);flat('yellow',x,z,r*.62,r*.13,y+.10);
 }
 function insignia(x,y,z,r){ // Five-petal emblem motif inspired by the supplied concept art.
  const g=new T.Group(),material=new T.MeshBasicMaterial({color:0xe7ba4e,side:T.DoubleSide});for(let i=0;i<5;i++){const a=i*Math.PI*2/5,s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(-r*.33,r*.62,0,r);s.quadraticCurveTo(r*.33,r*.62,0,0);const mesh=new T.Mesh(new T.ShapeGeometry(s),material);mesh.rotation.z=a;mesh.position.set(Math.sin(-a)*r*.16,Math.cos(a)*r*.16,0);g.add(mesh);}g.position.set(x,y,z);objects.add(g);
 }
 function building(x,z,w,d,h,variant='campus',old=false){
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
  if(!old){for(const side of [-1,1]){box('steel',x+side*w*.44,y+h*.51,z+d/2+.19,.45,h*.90,.32);box('yellow',x+side*w*.40,y+h*.27,z+d/2+.2,.15,h*.30,.25);}}
  if(variant==='tower'||variant==='stepped'){box('clad',x-w*.15,y+h+2.2,z-d*.12,w*.60,3.8,d*.61);box('roof',x-w*.15,y+h+4.2,z-d*.12,w*.62,.35,d*.63);}
  if(variant==='hall'){for(let j=0;j<Math.max(2,Math.floor(w/11));j++)box('glass',x-w*.36+j*w*.72/Math.max(1,Math.floor(w/11)-1),y+h+.48,z,w*.08,.18,d*.70);}
  if(variant==='traditional'){const shape=new T.Shape();shape.moveTo(-w*.56,0);shape.lineTo(w*.56,0);shape.lineTo(0,Math.min(4,w*.28));shape.closePath();const roof=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:d*1.12,bevelEnabled:false}),mat('oldroof'));roof.position.set(x,y+h+.35,z-d*.56);objects.add(roof);}
  if(!old&&variant!=='hall'&&w>30&&d>30){if(R()<.66)roofMark(x+w*.12,y+h+.38,z+d*.13,Math.min(w,d)*.17);else for(let k=0;k<3;k++)box('steel',x-w*.3+k*w*.2,y+h+1,z-d*.28,w*.12,1.2,d*.15);}
  if(old&&R()<.35){for(let j=0;j<5;j++)part('rubble','rubble',x+(R()-.5)*w,y+.45,z+d*.53+R()*1.5,1+R()*1.3,.6+R(),1+R()*1.6,R()*6);}
  return {x,z,w,d,h};
 }
 // Ground and landscape extend beyond the schematic campus.
 const meshGeo=new T.PlaneGeometry(half*5,half*5,100,100);meshGeo.rotateX(-Math.PI/2);const a=meshGeo.attributes.position,colors=[],color=new T.Color();
 for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);a.setY(i,heightAt(x,z)-.08);color.setHex(hilly?(Math.sin(x*.028+z*.019)>.1?0x758b68:0x5e7557):0x7c8878);colors.push(color.r,color.g,color.b);}
 meshGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));meshGeo.computeVertexNormals();const ground=new T.Mesh(meshGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.receiveShadow=true;objects.add(ground);
 if(coastal){flat('water',(coast+half*2.5)/2,0,half*2.5-coast,half*5,.04);flat('sand',coast-3,0,6,half*3,.08);}
 const edge=training?half*.80:half*.66,w=coastal?edge*.83:edge,mid=coastal?-edge*.12:0;
 flat('walk',mid,0,w*2,edge*2,.03);
 // Stylised high-walled boundary for fictional exercise districts, not an engineering drawing.
 const wallH=training?12:5.4;
 for(const side of [-1,1]){
  box('wall',mid+side*w,wallH/2,0,1.3,wallH,edge*2+1);
  box('wall',mid,wallH/2,side*edge,w*2+1,wallH,1.3);
  box('wallTop',mid+side*w,wallH+.22,0,1.65,.44,edge*2+1);
  box('wallTop',mid,wallH+.22,side*edge,w*2+1,.44,1.65);
 }
 const xLines=[mid],zLines=[0];
 flat('road',mid,0,12,edge*2,.10);flat('road',mid,0,w*2,12,.11);
 if(training){
  const rows=style==='metro'?6:style==='industrial'?4:5,cols=style==='mountain'?4:6,dx=w*2/(cols+1),dz=edge*2/(rows+1);
  for(let i=1;i<=cols;i++){const x=mid-w+i*dx;flat('road',x,0,8,edge*2-12,.13);xLines.push(x);}
  for(let j=1;j<=rows;j++){const z=-edge+j*dz;flat('road',mid,z,w*2-12,8,.14);zLines.push(z);}
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const x=mid-w+(i+.6)*dx,z=-edge+(j+.6)*dz;
   if(Math.abs(x-mid)<13||Math.abs(z)<13)continue;
   if(R()<(style==='mountain'?.37:.16)){flat('grass',x,z,dx*.73,dz*.73,.16);for(let k=0;k<5;k++)tree(x+(R()-.5)*dx*.5,z+(R()-.5)*dz*.5,.8+R()*.5);continue;}
   const hall=style==='industrial',trad=style==='mountain'||style==='hills',height=style==='metro'?10+R()*35:hall?5+R()*7:trad?3.5+R()*3.5:5+R()*12;
   building(x,z,dx*(.44+R()*.22),dz*(.43+R()*.22),height,hall?'hall':trad?'traditional':'block',true);
   if(R()<.45){flat('grass',x+dx*.31,z,dx*.11,dz*.66,.18);tree(x+dx*.30,z+dz*.23,.65);}
  }
  label('Restricted live-training district',mid,0,'Fictional abandoned urban exercise area. Captured kaiju ceiling F5.0; no live exercise, holding arrangement or capacity disclosed.',6);
 }else{
  // Architectural silhouettes are varied by division identity, not exact installation plans.
  const layouts={
   '01':[[0,-88,88,66,62,'tower','Command architecture'],[-100,-70,64,54,38,'stepped','Operations buildings'],[100,-58,65,54,43,'tower','Command annex'],[-85,64,92,48,25,'block','Support buildings'],[82,76,75,62,32,'block','Administration']],
   '02':[[0,-102,94,55,32,'stepped','Administration'],[-95,-16,82,76,17,'hall','Industrial architecture'],[96,-14,80,80,19,'hall','Workshop buildings'],[-66,104,93,49,18,'hall','Support halls'],[74,94,68,48,24,'block','Support buildings']],
   '03':[[0,-94,86,53,32,'stepped','Academy administration'],[-98,-45,62,65,24,'block','Instruction buildings'],[98,-42,62,65,25,'block','Academic buildings'],[-85,82,82,53,27,'block','Accommodation'],[80,80,76,53,22,'block','Training support']],
   '04':[[0,-82,72,65,44,'stepped','Reconnaissance architecture'],[-89,-65,62,52,29,'stepped','Research buildings'],[91,-45,69,57,24,'block','Operations buildings'],[-75,82,62,55,22,'block','Support buildings'],[82,76,65,48,19,'block','Support annex']],
   '05':[[-32,-92,89,52,37,'tower','Maritime administration'],[-110,-15,68,60,26,'block','Waterfront operations'],[55,-18,62,67,23,'hall','Maritime support'],[-82,85,82,52,23,'block','Support buildings'],[45,93,68,50,17,'hall','Waterfront halls']],
   '06':[[0,-88,77,53,30,'stepped','Research administration'],[-96,-35,62,54,22,'block','Research pavilion'],[96,-35,62,54,21,'block','Research pavilion'],[-72,88,69,51,17,'hall','Support architecture'],[72,86,69,52,22,'block','Support buildings']]
  };
  const plan=layouts[id]||layouts['03'];for(const [x,z,bw,bd,bh,type,name] of plan){const p=building(x+mid,z,bw,bd,bh,type);label(name,p.x,p.z,'Illustrative '+facility.theme.toLowerCase()+' architecture.',bh+5);}
  for(let i=0;i<5;i++){const b=plan[i];if(i%2===0)insignia(b[0]+mid+b[2]*.25,b[4]*.57,b[1]+b[3]/2+.3,Math.min(5,b[4]*.13));}
  flat('grass',mid-30,35,34,26,.14);flat('grass',mid+30,35,34,26,.14);
  for(let i=0;i<8;i++){const x=mid+(i<4?-30:30)+(i%4-1.5)*7;tree(x,35,.78);}
  label(base.name,mid,0,facility.description,5);
 }
 // Civilian surroundings, kept at low detail; never mapped to actual streets.
 for(let i=0;i<(forested?240:110);i++){const x=(R()-.5)*half*4,z=(R()-.5)*half*4;if(Math.abs(x-mid)<w+14&&Math.abs(z)<edge+14||x>coast-6)continue;
  if(forested||R()<.55||training){tree(x,z,.7+R()*1.4);}else if(!coastal||x<coast-35){const bw=8+R()*14,bd=8+R()*16,bh=style==='metro'?10+R()*48:4+R()*14,y=heightAt(x,z);box('concrete',x,y+bh/2,z,bw,bh,bd);box('roof',x,y+bh+.22,z,bw*1.03,.44,bd*1.03);}
 }
 if(!training&&coastal){for(let j=0;j<3;j++)box('concrete',coast-12,.25,-100+j*88,24,.5,12);}
 for(const {g,k,items} of batches.values()){const mesh=new T.InstancedMesh(G[g],mat(k),items.length);mesh.name='facility / '+g+' / '+k;mesh.castShadow=!['road','walk','grass','water','sand','shadow'].includes(k);mesh.receiveShadow=true;items.forEach((a,i)=>{dummy.position.set(a[0],a[1],a[2]);dummy.scale.set(a[3],a[4],a[5]);dummy.rotation.set(a[8],a[6],a[7]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();objects.add(mesh);}
 extent(mid,0,w*2+12,edge*2+12,wallH+1);
 return {facility,base,scene,damageLayer,routeLayer,markerLayer,personnelLayer,vehicleLayer,recoveryLayer,markers,members:[],positions:[],vehicles:[],hitMeshes:[],recoveryHitMeshes:[],formations:[],recovery:{available:false,authority:null,members:[],vehicles:[]},historical:true,sea:false,kind:'facility',context:{},landscape:style,northOffset:0,half,coast,xLines,zLines,heightAt,framePoints,frameCenter:[mid,0],epi:[mid,0],counts,maxD:training?850:620,footprints,sun,ambient,sky,drawBatches:batches.size,streetStart:[mid,training?45:38],waterFeatures:coastal?['Coastal waterfront']:[]};
}
