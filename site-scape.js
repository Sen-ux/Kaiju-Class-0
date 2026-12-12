// Kaiju Class-0 | deterministic illustrative incident reconstruction.
// Geometry and deployment estimates are NOT archived positions, surveys or headcounts.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const DIV={'01':'Shinonome','02':'Kurogane','03':'Kisaragi','04':'Hayate','05':'Minato','06':'Hakurei'};
const finite=n=>typeof n==='number'&&Number.isFinite(n);
export function scenarioModel(r,context={}){
 const R=rng(hash(r.id+'|site-v3')),env=r.environment||[],name=(r.location||'').toLowerCase();
 const has=(s)=>env.includes(s);
 const style=context.style||null;
 // The register's coastal classification describes a region, not necessarily a waterfront.
 const coastalRegion=r.domain==='coastal'||!r.domain&&/coastline|coastal settlement/.test(name);
 const terrainClass=has('mountainous')||context.terrain==='mountainous'||/\bmountain(?:ous|s)?\b|\bravine\b|\buplands?\b|\bplateau\b/.test(name)?'mountainous':/\bhills?\b|\bfoothills?\b|\bvalley\b/.test(name)?'hills':has('woodland')||context.terrain==='woodland'||/\bwoodland\b|\bforest(?:ry)?\b/.test(name)?'woodland':has('agricultural')||context.terrain==='agricultural'?'agricultural':'lowland';
 const upland=['mountainous','hills','woodland'].includes(terrainClass);
 const portNamed=/\bharbou?r\b|\bport (?:district|terminal|facilities|sector)\b|\bfreight district\b|\bbay industrial sector\b/.test(name);
 const waterfrontNamed=portNamed||/\bshoreline\b|\bcoastline\b|\bestuary\b|\bcoastal settlement\b|\bcoastal redevelopment\b|\b(?:pacific|sea of japan) coast\b/.test(name);
 const coastMetres=finite(context.coastKm)?Math.max(0,context.coastKm*1000):null;
 const inlandKind=terrainClass==='agricultural'||style==='agricultural'?'agricultural':upland?'woodland':style==='industrial'||has('industrial')||style==='harbour'&&!portNamed||/quarry|freight|industrial|factory|logistics/.test(name)?'industrial':style==='suburban'||has('suburban')||/residential edge|outskirts/.test(name)?'residential':style==='metro'||style==='city'||has('urban')||coastalRegion&&['metropolitan','urban'].includes(context.urbanClass)&&!portNamed?'urban':style==='rural'?'rural':'regional';
 const historical=r.record_type!=='incident';
 const f=finite(r.fortitude)?clamp(r.fortitude/10,0,1):.22;
 const d=finite(r.direct_destruction_jpy_2038)?clamp((Math.log10(Math.max(1,r.direct_destruction_jpy_2038))-5)/8,0,1):f*.55;
 const severity=historical||r.direct_destruction_jpy_2038===0||r.before_landfall===true&&coastalRegion?0:clamp(.38*f+.62*d,0,.98);
 // Larger illustrative reconstruction extents allow meaningful travel before the final response.
 const observedTime=finite(r.response_seconds)&&r.response_seconds>0;
 const durationFactor=observedTime?clamp(.78+Math.log1p(r.response_seconds/300)*.20,.80,1.33):1.05;
 const len=historical?24:(50+f*155+Math.pow(f,1.75)*185+severity*95)*durationFactor;
 const width=(1.4+severity*(9+48*Math.pow(f,2.05)))*(1+1.5*Math.pow(f,2.4));
 const offshore=r.domain==='offshore';
 const half=historical?126:Math.round(Math.max(offshore?108:126,Math.min(offshore?260:310,len*.61+width*1.05+25)));
 // Use the same scale for shoreline distance and the model. Unknown locations fall back only to explicit shore descriptions.
 const localShore=coastalRegion&&!upland&&(r.before_landfall===true||(coastMetres!==null?coastMetres<=half-24:waterfrontNamed));
 const kind=offshore?'offshore':localShore?'coastal':inlandKind;
 const coast=localShore?clamp(coastMetres??half*.35,30,half-24):Infinity;
 const distantShore=!localShore&&coastMetres!==null&&coastMetres<=half*2.45&&(offshore||coastMetres>=half+12);
 const backgroundCoast=distantShore?(offshore?-Math.max(half+20,coastMetres):coastMetres):Infinity;
 const shoreNearby=localShore||distantShore;
 const harbour=localShore&&portNamed;
 const shoreType=offshore?'offshore':harbour?'harbour':localShore?'shoreline':distantShore?'distant':'inland';
 const northOffset=shoreNearby&&context.coastBearing!=null?context.coastBearing-90:0;
 const landscape=offshore?'marine':upland?(terrainClass==='mountainous'?'mountainous':terrainClass==='hills'?'hills':'woodland'):localShore?(harbour?'harbour':context.urbanClass==='metropolitan'?'metro-coast':context.urbanClass==='urban'?'city-coast':'coastal-town'):inlandKind==='urban'?(context.urbanClass==='metropolitan'?'metro':'city'):inlandKind==='regional'?'town':inlandKind==='residential'?'suburban':inlandKind;
 const metro=!['woodland','agricultural','rural','offshore','residential'].includes(kind)&&(context.urbanClass==='metropolitan'||landscape==='metro'||landscape==='metro-coast')&&!['early','postwar'].includes(context.era);
 const sea=kind==='offshore',angle=R()*Math.PI*2;
 const fall={x:sea?(R()-.5)*35:kind==='coastal'?(r.before_landfall===true?Math.min(half-15,coast+27):coast-12-R()*18):(R()-.5)*64,z:(R()-.5)*70};
 const P=rng(hash(r.id+'|route-v8')),morph=(r.morphology||'').toLowerCase(),count=Math.max(7,Math.min(22,Math.ceil(len/24)+3+Math.floor(P()*3)));
 const pattern=sea?'marine':kind==='coastal'?'shore':/burrow|parasite cluster/.test(morph)?'burrow':/agile|sensory|small|parasite/.test(morph)?'irregular':/heavy|colossal/.test(morph)?'broad':'curving';
 const turn=pattern==='irregular'||pattern==='burrow'?.88:pattern==='broad'?.30:.55,side=P()<.5?-1:1;
 const wet=sea||kind==='coastal'&&r.before_landfall===true;
 const minX=wet&&kind==='coastal'?coast+7:-half+10,maxX=kind==='coastal'&&!wet?coast-7:half-10;
 const minZ=-half+10,maxZ=half-10;
 const route=[{...fall,width:width*.96,energy:.94}];
 // Choose a broad illustrative course with room for movement rather than repeatedly clamping nodes at an edge.
 const room=a=>{const dx=Math.cos(a),dz=Math.sin(a);return Math.min(dx>0?(maxX-fall.x)/dx:dx<0?(minX-fall.x)/dx:Infinity,dz>0?(maxZ-fall.z)/dz:dz<0?(minZ-fall.z)/dz:Infinity);};
 let heading=angle,best=-Infinity;
 for(let k=0;k<24;k++){const a=angle+k*Math.PI/12,score=Math.min(room(a),len*.86)*(0.9+P()*.2);if(score>best){heading=a;best=score;}}
 let direction=heading,travel=0;
 for(let j=1;j<=count;j++){
  const last=route[route.length-1],step=Math.min(len-travel,len/count*(.84+P()*.32));if(step<.75)break;
  const bend=((P()-.5)*1.12+side*Math.sin(j*.95)*.45)*turn;
  // Limit cumulative rotation so the long route does not simply loop around its end.
  direction+=bend;let delta=Math.atan2(Math.sin(direction-heading),Math.cos(direction-heading));direction=heading+clamp(delta,-1.05,1.05);
  let next=null;
  for(const offset of [0,.45,-.45,.9,-.9,1.45,-1.45,2.05,-2.05,Math.PI]){
   const a=direction+offset,x=last.x+Math.cos(a)*step,z=last.z+Math.sin(a)*step;
   if(x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ){next={x,z};direction=a;break;}
  }
  if(!next){const x=clamp(last.x+Math.cos(direction)*step,minX,maxX),z=clamp(last.z+Math.sin(direction)*step,minZ,maxZ);if(Math.hypot(x-last.x,z-last.z)<1.5)break;next={x,z};}
  travel+=Math.hypot(next.x-last.x,next.z-last.z);
  route.push({...next,width:width*(.76+P()*.62),energy:(f>=.7?.88:.42)+P()*(f>=.7?.12:.58)});
 }
 if(route.length<2){route.push({x:clamp(fall.x-8,minX,maxX),z:clamp(fall.z+8,minZ,maxZ),width,energy:.6});}
 route.reverse();
 // Water-to-land emergence only where landfall is not ruled out by the archive.
 if(kind==='coastal'&&!wet&&P()<.48){const a=route[0];if(a.x>coast-65){route.unshift({x:Math.min(half-10,coast+22+P()*30),z:clamp(a.z+(P()-.5)*38,minZ,maxZ),width:width*.8,energy:.6},{x:coast,z:a.z,width:width*.9,energy:.7});}}
 const routeDistance=route.slice(1).reduce((n,b,i)=>n+Math.hypot(b.x-route[i].x,b.z-route[i].z),0);
 const endpointDistance=Math.hypot(route[0].x-fall.x,route[0].z-fall.z);
 const emergence={...route[0],id:'emergence',kind:'emergence',name:sea?'Initial detection area':'Kaiju emergence area',source:'Modelled initial detection / emergence position; exact route not recorded'};
 const wrecks=sea&&!historical&&r.direct_destruction_jpy_2038>=1000000&&/vessel|maritime/.test((r.infrastructure_summary||'').toLowerCase())&&r.fortitude>=4?Math.min(2,r.fortitude>=6&&P()>.5?2:1):0;
 const divisions=[...new Set((r.responding_divisions||[]).map(String))].filter(id=>DIV[id]);
 let units=divisions.map(id=>({name:'DIV '+id+' · '+DIV[id],source:'Recorded responding division'}));
 if(!units.length&&!historical){const org=(r.responding_organisations||[]).find(s=>/KDC|military|defen[cs]e|suppression/i.test(s));if(org)units=[{name:org,source:'Recorded response organisation; division unspecified'}];}
 const positions=units.map((u,i)=>{const a=angle+Math.PI*.45+(i/(Math.max(1,units.length)))*Math.PI*1.65;const radius=25+severity*40+R()*14;const x=clamp(fall.x+Math.cos(a)*radius,-half+12,half-12),z=clamp(fall.z+Math.sin(a)*radius,-half+12,half-12);
  const count=Math.round((8+f*34+severity*18+R()*10)/4)*4;
  return {...u,x:kind==='coastal'&&r.before_landfall!==true?Math.min(x,coast-12):x,z,count,id:'unit-'+i,kind:'personnel'};});
 const point={id:'epicentre',kind:'fall',x:fall.x,z:fall.z,name:r.outcome==='neutralised'?'Kaiju neutralisation area':'Evidence recovery location',source:'Illustrative position; exact coordinates not recorded',count:finite(r.neutralised_count)?r.neutralised_count:null};
 return {kind,half,coast,severity,route,width,fall,positions,point,emergence,pattern,wrecks,routeDistance,endpointDistance,observedTime,historical,sea,context,landscape,metro,shoreNearby,northOffset,terrainClass,coastMetres,backgroundCoast,harbour,shoreType,damage:severity>0,structuralDamage:!historical&&severity>=.18&&(r.direct_destruction_jpy_2038==null||r.direct_destruction_jpy_2038>=1000000||r.residential_damaged>0||r.residential_destroyed>0),collapsePossible:!historical&&severity>=.36&&(r.direct_destruction_jpy_2038==null||r.direct_destruction_jpy_2038>=100000000||r.residential_destroyed>0),seed:hash(r.id+'|architecture-v3')};
}
export function buildSite(T,r,context={}){
 const S=scenarioModel(r,context),{kind,half,coast,severity,route,width,fall}=S;
 const FT=clamp((finite(r.fortitude)?r.fortitude:2)/10,0,1),fireFlames=[];
 // Dedicated profiles control the local scene independently of the recorded incident.
 const D={seed:hash(r.id+'|bespoke-scene-v1'),theme:kind==='offshore'?'detection':kind==='industrial'?'factory':kind==='agricultural'?'farm':kind==='woodland'?'woodland':'town',layout:'mixed-blocks',region:'unlocated',title:'Regional reconstruction',description:'Illustrative local environment.',blockX:1,blockZ:1,mainAxis:'x',mainOffset:0,roadFactor:1,openSpace:.14,heightFactor:1,traditionalShare:.45,treeFactor:1,fieldScale:1,reliefScale:1,waterScale:1,atmosphere:'clear daylight',sunAzimuth:2.2,sunHeight:.9,palette:0,detailDensity:.8,...context.design};
 const R=rng(D.seed),A=rng(hash(r.id+'|local-detail-v1')),siteFeatures=[],siteObstacles=[],landUse=[],animatedWater=[],ambientProps=[];
 const addFeature=name=>{if(!siteFeatures.includes(name))siteFeatures.push(name);};
 const atmospheres={'clear daylight':[0x9cb6c6,0xe1efff,0xffebcc,1.6,2.75],'clear cool':[0xa4b9cb,0xddefff,0xfff2df,1.7,2.6],'soft overcast':[0xa9b4be,0xe2e9ef,0xf4f1e8,2.05,1.65],'warm daylight':[0xb7c1bf,0xe5e5d8,0xffd6a6,1.5,2.8],'warm haze':[0xb1bdbd,0xe6edec,0xffe0b2,1.8,2.2],'bright maritime':[0x99b9cd,0xdcefff,0xfff2d5,1.8,2.75],'high haze':[0xb1bbc1,0xe6eef2,0xffe5c9,1.95,2.0]};
 const atmosphere=atmospheres[D.atmosphere]||atmospheres['clear daylight'],scene=new T.Scene(),sky=atmosphere[0];
 scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,.0008);
 const ambient=new T.HemisphereLight(atmosphere[1],0x736b5d,atmosphere[3]),sun=new T.DirectionalLight(atmosphere[2],atmosphere[4]);
 sun.position.set(Math.cos(D.sunAzimuth)*half*1.65,half*(1.1+D.sunHeight*.8),Math.sin(D.sunAzimuth)*half*1.65);sun.castShadow=true;sun.shadow.camera.left=-half*1.6;sun.shadow.camera.right=half*1.6;sun.shadow.camera.top=half*1.6;sun.shadow.camera.bottom=-half*1.6;sun.shadow.camera.near=1;sun.shadow.camera.far=Math.max(550,half*4.2);sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00035;sun.shadow.normalBias=.08;scene.add(ambient,sun,sun.target);
 const objects=new T.Group(),damageLayer=new T.Group(),routeLayer=new T.Group(),markerLayer=new T.Group(),personnelLayer=new T.Group(),vehicleLayer=new T.Group(),recoveryLayer=new T.Group();scene.add(objects,damageLayer,routeLayer,markerLayer,personnelLayer,vehicleLayer,recoveryLayer);recoveryLayer.visible=false;
 const palette={asphalt:0x3e484e,street:0x43494c,concrete:0x879294,walk:0x969b97,curb:0xb4b8af,paint:0xd5dbd7,yellow:0xe1b64a,soil:0x766d57,grass:0x637b5b,grass2:0x829171,field:0x929565,water:0x3d778d,foam:0xa6c8ca,window:0x345362,glass:0x5e8596,frame:0xa4b0b2,steel:0x66777e,roof:0x485158,stone:0xaaa99f,ivory:0xd7d4c7,tan:0xb6a18b,brick:0x926f5d,dark:0x5a6c73,white:0xc4cbd0,rubble:0x79756d,broken:0x4e504e,burnt:0x4b4945,trunk:0x716453,leaf:0x4c6b51,leaf2:0x668260,red:0xba6747,blue:0x3f7287,orange:0xc38d47,shadow:0x666e6c,navy:0x3b5567,olive:0x4b5347,uniform:0x3c453d,vest:0x687263,helmet:0x454b43,boots:0x242a2d,visor:0x222f3a,tyre:0x25282b,light:0xe3dbad,amber:0xc3a144,kdcMarker:0x66def0,rail:0x9ca5a7,seal:0x545d61,gravel:0x7c8179,earth:0x6b705c,wood:0x625247,roofTile:0x454c50,rice:0x8caa6b,sand:0xc4b498,soilDark:0x63604d,conifer:0x3e5e4c,conifer2:0x55775c,wet:0x729f9d,kdcPawn:0x55bfc8,kdcEdge:0x254c55,kesPawn:0xe07532,kesEdge:0x78482d,kesIvory:0xf0e8d9,kesOrange:0xdc5918,kesCharcoal:0x313438,kesMarker:0xf0a052};
 // Regional material variation is subtle; the KDC/KES and fortitude colours remain unchanged.
 const regionalPalettes=[
 {stone:0xb7b2a5,ivory:0xe0d9cb,tan:0xbba78e,roof:0x4b535b,grass:0x74845e,leaf:0x4c704e,leaf2:0x70895b},
 {stone:0xa4aba9,ivory:0xd3d8d1,tan:0xb9afa1,roof:0x424d57,grass:0x607d63,leaf:0x456750,leaf2:0x638b70},
 {stone:0xb0aca4,ivory:0xe1dfce,tan:0xc3aa8d,roof:0x53504e,grass:0x778658,leaf:0x53734b,leaf2:0x829562},
 {stone:0xa5b1b3,ivory:0xd1d8d9,tan:0xaaa79d,roof:0x424a52,grass:0x657d5c,leaf:0x496951,leaf2:0x799067}
 ];
 Object.assign(palette,regionalPalettes[D.palette%regionalPalettes.length]||regionalPalettes[0]);
 const month=Number(D.season);if((D.region==='northern'||D.region==='northern-honshu')&&[11,12,1,2,3].includes(month)){palette.grass=0x7b826d;palette.leaf=0x4f6251;palette.leaf2=0x6b7660;}else if([9,10,11].includes(month)&&D.region!=='subtropical'){palette.leaf2=0x8e8d59;}
 if(S.sea)palette.water=D.region==='subtropical'?0x377f91:D.region==='northern'?0x476d81:0x46798e;
 const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(.5,.5,1,14),cone:new T.ConeGeometry(.707,1,9),tree:new T.IcosahedronGeometry(.5,1),rubble:new T.DodecahedronGeometry(.5,0),sphere:new T.SphereGeometry(.5,12,8)};
 const hullShape=new T.Shape();hullShape.moveTo(-.40,-.50);hullShape.lineTo(.40,-.50);hullShape.lineTo(.50,-.28);hullShape.lineTo(.48,.20);hullShape.lineTo(0,.50);hullShape.lineTo(-.48,.20);hullShape.lineTo(-.50,-.28);hullShape.closePath();G.hull=new T.ExtrudeGeometry(hullShape,{depth:1,bevelEnabled:true,bevelThickness:.045,bevelSize:.035,bevelSegments:1,steps:1,curveSegments:1}).rotateX(-Math.PI/2).translate(0,-.5,0);
 const roofShape=new T.Shape();roofShape.moveTo(-.5,-.5);roofShape.lineTo(.5,-.5);roofShape.lineTo(0,.5);roofShape.closePath();G.gable=new T.ExtrudeGeometry(roofShape,{depth:1,bevelEnabled:false,steps:1}).translate(0,0,-.5);
 const mats={},batches=new Map(),dummy=new T.Object3D(),counts={ok:0,hit:0,ruin:0},footprints=[],trees=[],members=[],vehicles=[],hitMeshes=[],recoveryMembers=[],recoveryVehicles=[],recoveryHitMeshes=[],formations=[];let batchLayer='environment',elevation=0;
 // Smooth, upright map-person silhouette: separate round head and gently tapered torso.
 const silhouette=new T.Shape();silhouette.moveTo(-.18,0);silhouette.bezierCurveTo(-.28,.05,-.34,.48,-.40,.68);silhouette.bezierCurveTo(-.66,.66,-.63,1.08,-.51,1.22);silhouette.bezierCurveTo(-.39,1.38,-.25,1.39,-.18,1.34);silhouette.quadraticCurveTo(0,1.24,.18,1.34);silhouette.bezierCurveTo(.25,1.39,.39,1.38,.51,1.22);silhouette.bezierCurveTo(.63,1.08,.66,.66,.40,.68);silhouette.bezierCurveTo(.34,.48,.28,.05,.18,0);silhouette.quadraticCurveTo(0,-.09,-.18,0);silhouette.closePath();
 G.pawn=new T.ExtrudeGeometry(silhouette,{depth:.28,bevelEnabled:true,bevelSize:.055,bevelThickness:.055,bevelSegments:2,curveSegments:7,steps:1}).translate(0,0,-.14);
 const mat=k=>mats[k]||(mats[k]=['kdcMarker','kesMarker'].includes(k)?new T.MeshBasicMaterial({color:palette[k]}):new T.MeshStandardMaterial({color:palette[k],roughness:k==='glass'?.28:k==='water'?.42:.87,metalness:k==='steel'?.34:k==='glass'?.14:0}));
 function part(g,k,x,y,z,w,h,d,ry=0,rz=0,rx=0){
  y+=elevation;
  if(!(w>0&&h>0&&d>0))return;const key=batchLayer+'|'+g+'|'+k;
  if(!batches.has(key))batches.set(key,{g,k,layer:batchLayer,items:[]});const a=batches.get(key).items;a.push([x,y,z,w,h,d,ry,rz,rx]);return a.length-1;
 }
 const box=(k,x,y,z,w,h,d,ry=0,rz=0,rx=0)=>part('box',k,x,y,z,w,h,d,ry,rz,rx);
 const cyl=(k,x,y,z,w,h,d=w,ry=0,rz=0)=>part('cyl',k,x,y,z,w,h,d,ry,rz);
 const flat=(k,x,z,w,d,y=.02,angle=0)=>{if(natural&&['burnt','soilDark','rice','field','soil','grass','grass2','wet','shadow','walk'].includes(k))return drapePatch(k,x,z,w,d,Math.max(.035,y),angle);return box(k,x,y-.025+(elevation===0?heightAt(x,z):0),z,w,.05,d,angle);};
 // Smooth, coherent procedural landforms. No measured DEM is implied.
 const natural=['woodland','agricultural','rural'].includes(kind),mountain=S.terrainClass==='mountainous',hills=S.terrainClass==='hills',reliefTerrain=mountain||hills||kind==='woodland'||kind==='rural';
 const hillSeed=(S.seed%997)/997*6.283,W=rng(hash(r.id+'|freshwater-v2')),H=rng(hash(r.id+'|landforms-v2')),waterFeatures=[];
 const hint=((r.location||'')+' '+(r.environment||[]).join(' ')).toLowerCase(),lakeHint=/\blake\b|reservoir|lakeside/.test(hint),riverHint=/\briver\b|riverbank|floodplain|waterway/.test(hint);
 const freshwater=natural||(!S.sea&&kind!=='coastal'&&(lakeHint||riverHint));
 const riverOn=freshwater&&(kind==='agricultural'||riverHint||!lakeHint&&W()<(kind==='woodland'?.74:.62));
 const lakeOn=freshwater&&(lakeHint||(!riverOn&&W()<.75)||(kind==='agricultural'&&W()<.22));
 const side=W()<.5?-1:1,rx=side*half*(.27+W()*.11),amp=half*.12*D.waterScale,riverWidth=(kind==='agricultural'?8+W()*5:9+W()*7)*D.waterScale,phase=W()*6.283;
 const riverX=z=>rx+amp*Math.sin(z/(half*.77)+phase)+amp*.16*Math.sin(z/(half*.29)-phase);
 const riverHalf=z=>riverWidth*.5*(1+.13*Math.sin(z/(half*.37)+phase)+.07*Math.cos(z/(half*.17)));
 const riverY=z=>.18+.0015*(z+half*2.6);
 const lake={x:-side*half*.53,z:half*(.27+W()*.23),rx:half*(.14+W()*.06),rz:half*(.12+W()*.07)};
 const lakeY=riverOn?riverY(lake.z):.24;
 const lakeRadius=a=>1+.09*Math.sin(a*3+phase)+.055*Math.cos(a*5-phase);
 function lakeDistance(x,z){const u=(x-lake.x)/lake.rx,v=(z-lake.z)/lake.rz;return (Math.hypot(u,v)/lakeRadius(Math.atan2(v,u))-1)*Math.min(lake.rx,lake.rz);}
 function riverDistance(x,z){return Math.abs(x-riverX(z))-riverHalf(z);}
 function waterDistance(x,z){return Math.min(riverOn?riverDistance(x,z):Infinity,lakeOn?lakeDistance(x,z):Infinity);}
 const waterAt=(x,z,margin=0)=>waterDistance(x,z)<margin;
 const waterLevel=(x,z)=>lakeOn&&lakeDistance(x,z)<(riverOn?riverDistance(x,z):Infinity)?lakeY:riverOn?riverY(z):0;
 const plotDry=(x,z,w,d,margin=1)=>[[-1,-1],[-1,0],[-1,1],[0,-1],[0,0],[0,1],[1,-1],[1,0],[1,1]].every(([i,j])=>!waterAt(x+i*w/2,z+j*d/2,margin));
 if(riverOn)waterFeatures.push({id:'river',name:kind==='agricultural'?'River / irrigation source':'River',x:riverX(0),z:0,description:'Illustrative meandering freshwater course and broad natural valley; not surveyed.'});
 if(lakeOn)waterFeatures.push({id:'lake',name:kind==='agricultural'?'Farm reservoir / pond':'Lake / inland water',x:lake.x,z:lake.z,description:'Illustrative irregular freshwater basin; exact shoreline and depth are not recorded.'});
 const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 const ampLocal=(mountain?Math.min(49,half*.24):hills?Math.min(27,half*.15):kind==='woodland'?Math.min(17,half*.10):kind==='rural'?5.5:kind==='agricultural'?1.0:0)*D.reliefScale;
 const ampOuter=(mountain?Math.min(175,half*.86):hills?Math.min(83,half*.47):kind==='woodland'?Math.min(56,half*.32):kind==='rural'?15:kind==='agricultural'?3:0)*D.reliefScale;
 // Overlapping broad, irregular ellipsoidal peaks with smooth saddles and foothills.
 const peaks=Array.from({length:9},(_,i)=>{
  const a=i*Math.PI*2/9+(H()-.5)*.72,dist=half*(i%3===0?.85+H()*.34:1.25+H()*.85),rot=H()*Math.PI;
  return {x:Math.cos(a)*dist,z:Math.sin(a)*dist,c:Math.cos(rot),s:Math.sin(rot),w:half*(.58+H()*.62),d:half*(.66+H()*.8),h:.55+H()*.55};
 });
 function rawHeight(x,z){
  if(S.shoreType==='distant'&&!S.sea&&x>=S.backgroundCoast)return 0;
  if(!natural&&!freshwater)return 0;
  const radial=Math.hypot(x,z),edge=smooth((radial-half*.94)/(half*1.35));
  const u=x/half,v=z/half;
  const rolls=.45+.15*Math.sin(u*3.4+hillSeed)+.13*Math.cos(v*3.1-hillSeed)+.12*Math.sin(u*2.8+v*2.1)+.06*Math.cos(u*7.1-v*4.2+hillSeed);
  let peak=0;for(const p of peaks){const dx=x-p.x,dz=z-p.z,a=(dx*p.c+dz*p.s)/p.w,b=(-dx*p.s+dz*p.c)/p.d;peak+=p.h*Math.exp(-(a*a+b*b));}
  const ridges=1-Math.exp(-peak*.67);
  let land=Math.max(0,ampLocal*(rolls*.63+ridges*.82)+ampOuter*edge*ridges);
  // Form the entire drainage valley gradually, not a deep slot cut into an unrelated highland.
  if(riverOn){const d=riverDistance(x,z),y=riverY(z);
   if(d<=0)return y-.05-1.08*smooth(-d/Math.max(1,riverHalf(z)));
   const floodplain=kind==='agricultural'?half*.19:half*.23,shoulder=kind==='agricultural'?half*.48:half*1.35;
   const bank=.26*smooth(d/3)+.42*smooth(d/Math.max(5,floodplain));
   const rise=smooth((d-floodplain*.32)/shoulder);
   land=y+bank+Math.max(0,land-y-bank)*rise;
  }
  if(lakeOn){const d=lakeDistance(x,z);if(d<=0)return lakeY-.05-1.18*smooth(-d/Math.min(lake.rx,lake.rz));const bank=lakeY+.25*smooth(d/3);land=bank+Math.max(0,land-bank)*smooth(d/(kind==='agricultural'?half*.32:half*1.15));}
  if(S.shoreType==='distant'&&!S.sea)land*=smooth((S.backgroundCoast-x)/Math.max(35,half*.4));
  return land;
 }
 // Cache the actual triangulated surface and interpolate the same triangles for every object.
 const terrainAxis=[],terrainExtent=half*2.6,terrainInner=half*1.12,innerN=Math.ceil(terrainInner/2.5),outerN=Math.max(18,Math.ceil((terrainExtent-terrainInner)/9));
 for(let i=outerN;i>0;i--)terrainAxis.push(-terrainInner-(terrainExtent-terrainInner)*i/outerN);
 for(let i=-innerN;i<=innerN;i++)terrainAxis.push(terrainInner*i/innerN);
 for(let i=1;i<=outerN;i++)terrainAxis.push(terrainInner+(terrainExtent-terrainInner)*i/outerN);
 const gridN=terrainAxis.length,terrainHeights=natural||freshwater?new Float32Array(gridN*gridN):null;
 if(terrainHeights)for(let j=0;j<gridN;j++)for(let i=0;i<gridN;i++)terrainHeights[j*gridN+i]=rawHeight(terrainAxis[i],terrainAxis[j]);
 function gridIndex(x){let lo=0,hi=gridN-1;while(hi-lo>1){const m=(lo+hi)>>1;if(terrainAxis[m]<=x)lo=m;else hi=m;}return lo;}
 function heightAt(x,z){
  if(!terrainHeights)return 0;
  if(Math.abs(x)>terrainExtent||Math.abs(z)>terrainExtent)return rawHeight(x,z);
  const i=gridIndex(x),j=gridIndex(z),u=clamp((x-terrainAxis[i])/(terrainAxis[i+1]-terrainAxis[i]),0,1),v=clamp((z-terrainAxis[j])/(terrainAxis[j+1]-terrainAxis[j]),0,1),k=j*gridN+i;
  const a=terrainHeights[k],b=terrainHeights[k+1],c=terrainHeights[k+gridN],d=terrainHeights[k+gridN+1];
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
 }
 const slopeAt=(x,z)=>Math.hypot(heightAt(x+1,z)-heightAt(x-1,z),heightAt(x,z+1)-heightAt(x,z-1))/2;
 const groundSurface=(x,z)=>waterAt(x,z)?Math.max(waterLevel(x,z),heightAt(x,z)):heightAt(x,z);
 const roadPlans=[],bridges=[],terrainPatches=new Map();
 function roadAt(x,z,margin=0){let best=null;for(const road of roadPlans){
  // Curves are monotonic along their principal axis; inspect only neighbouring segments.
  const t=road.axis==='x'?x:z;if(t<road.min-road.width-margin||t>road.max+road.width+margin)continue;const j=clamp(Math.floor((t-road.min)/(road.max-road.min)*(road.points.length-1)),0,road.points.length-2);
  for(let i=Math.max(0,j-3);i<=Math.min(road.points.length-2,j+3);i++){const a=road.points[i],b=road.points[i+1],dx=b.x-a.x,dz=b.z-a.z,u=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-a.x-dx*u,z-a.z-dz*u);if(d<=road.width/2+margin){const y=a.y+(b.y-a.y)*u;if(!best||y>best.y+.02||Math.abs(y-best.y)<=.02&&d<best.distance)best={distance:d,y,bridge:!!(a.bridge&&b.bridge)};}}
 }return best;}
 const walkHeightAt=(x,z)=>Math.max(groundSurface(x,z),roadAt(x,z)?.y??-Infinity);
 const surfaceAt=groundSurface;
 function drapePatch(k,x,z,w,d,y,a=0){
  let p=terrainPatches.get(k);if(!p){p={positions:[],indices:[]};terrainPatches.set(k,p);}
  const nx=clamp(Math.ceil(w/1.6),1,32),nz=clamp(Math.ceil(d/1.6),1,32),start=p.positions.length/3,c=Math.cos(a),sn=Math.sin(a);
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const dx=(i/nx-.5)*w,dz=(j/nz-.5)*d,xx=x+dx*c+dz*sn,zz=z-dx*sn+dz*c;p.positions.push(xx,(k==='burnt'?walkHeightAt(xx,zz):heightAt(xx,zz))+y,zz);}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const q=start+j*(nx+1)+i;p.indices.push(q,q+nx+1,q+1,q+1,q+nx+1,q+nx+2);}
 }
 function onGround(x,z,fn){const old=elevation;elevation=heightAt(x,z);try{return fn();}finally{elevation=old;}}
 const pick=a=>a[Math.floor(R()*a.length)];
 function trackImpact(x,z){let best=0;for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),dist=Math.hypot(x-a.x-dx*t,z-a.z-dz*t),w=a.width+(b.width-a.width)*t,energy=a.energy+(b.energy-a.energy)*t;best=Math.max(best,Math.max(0,1-dist/(w*(2.25+1.4*FT*FT)+4))*energy);}return best;}
 function impact(x,z){if(!S.damage||x>coast)return 0;const core=Math.hypot(x-fall.x,z-fall.z),noise=.88+R()*.36;return Math.max(trackImpact(x,z),Math.max(0,1-core/(width*(2.8+2.2*FT*FT)+3+FT*FT*FT*70))*.98)*noise*Math.min(1,.25+severity*1.25);}
 function tree(x,z,s=1){if(waterAt(x,z,1.2*s)||roadAt(x,z,1.5*s)||reliefTerrain&&slopeAt(x,z)>.85)return;trees.push({x,z,r:.28*s});onGround(x,z,()=>{const pine=kind==='woodland'&&R()<(D.region==='subtropical'?.19:D.region==='northern'?.83:mountain?.76:.56),stretch=.76+R()*.47;cyl('trunk',x,s*1.55,z,.26*s,3.1*s);if(pine){const layers=3+Math.floor(R()*2),lean=(R()-.5)*.22;for(let j=0;j<layers;j++){const t=j/(layers-1),w=s*(3.4-2.4*t)*(.85+R()*.25);part('cone',R()<.53?'conifer2':'conifer',x+s*lean*j,s*(2.75+t*3.35)*stretch,z+s*lean*.6*j,w, s*(3.15-1.2*t)*stretch,w*(.86+R()*.28),R()*6,lean*.16);}}else{part('tree',pick(['leaf','leaf2']),x,s*3.5*stretch,z,3.7*s,4.35*s*stretch,3.65*s,R()*6);for(let j=0;j<3;j++){const a=R()*6.283;part('tree',pick(['leaf','leaf2']),x+Math.cos(a)*s*1.05,s*(2.85+R()*1.2)*stretch,z+Math.sin(a)*s*1.05,s*(1.8+R()*.9),s*(2.1+R()*.9),s*(2.0+R()*.7),R()*6);}}});}
 function lamp(x,z){cyl('steel',x,2.2,z,.17,4.4);box('steel',x+.55,4.3,z,1.3,.12,.2);box('ivory',x+1.05,4.19,z,.45,.12,.32);}
 function car(x,z,ry=0){const c=pick(['white','blue','tan','dark','red']),L=3.15+A()*1.5,W=1.42+A()*.46;box(c,x,.68,z,W,.88,L,ry);box('window',x,1.29,z,W*.89,.49,L*.48,ry);box(c,x,1.55,z,W*.86,.11,L*.40,ry);box('dark',x,.22,z,W*1.04,.40,L*.82,ry);}
 function debris(x,z,w,d,n){for(let j=0;j<n;j++){const a=R()*6.283,rr=R()*.8+.2,xx=x+Math.cos(a)*w*rr,zz=z+Math.sin(a)*d*rr,k=pick(['rubble','stone','broken','burnt']),rw=.4+R()*1.7,rh=.35+R()*.9,rd=.4+R()*1.5,ry=R()*6,rz=.25*R();if(waterAt(xx,zz))continue;const yy=natural?walkHeightAt(xx,zz)-elevation+rh*.37:.2+R()*.26;part('rubble',k,xx,yy,zz,rw,rh,rd,ry,rz);}}
 function facades(x,z,w,d,h,type){
  const floors=Math.max(1,Math.floor(h/3.1)),cols=Math.max(1,Math.floor(w/2.9)),sideCols=Math.max(1,Math.floor(d/3.1));
  if(type==='house'||type==='traditional'){for(const s of [-1,1]){box('window',x+s*w*.23,h*.57,z+d/2+.035,w*.21,h*.29,.09);box('frame',x+s*w*.23,h*.37,z+d/2+.08,w*.25,.11,.17);}box('dark',x,h*.25,z+d/2+.045,.95,h*.5,.10);return;}
  if(type==='warehouse'){for(let j=0;j<Math.min(4,cols);j++){box('dark',x-w*.36+j*w*.23,1.8,z+d/2+.08,w*.16,3.5,.12);box('steel',x-w*.36+j*w*.23,3.7,z+d/2+.33,w*.19,.18,.8);}box('glass',x,h*.78,z-d/2-.06,w*.8,.75,.13);return;}
  for(let j=0;j<floors;j++){let y=(j+.5)*h/floors;
   for(const s of [-1,1]){
    // Strip glazing and individual mullions are batched; silhouettes stay distinct.
    box(type==='tower'?'glass':'window',x,y,z+s*(d/2+.05),w*.84,Math.min(1.65,h/floors*.57),.09);
    box('frame',x,y,z+s*(d/2+.12),w*.89,.09,.13);
    for(let i=1;i<cols;i++)box('frame',x-w*.42+i*w*.84/cols,y,z+s*(d/2+.12),.09,Math.min(1.7,h/floors*.6),.15);
    box('window',x+s*(w/2+.06),y,z,.10,Math.min(1.6,h/floors*.55),d*.78);
    if(type==='apartment'&&j%2===0)box('concrete',x,y-.75,z+s*(d/2+.35),w*.74,.16,.8);
   }
  }
 }
 function building(x,z,w,d,h,type){
  if(!plotDry(x,z,w,d,2)||natural&&roadAt(x,z,Math.hypot(w,d)*.55))return;
  if(!reliefTerrain)return onGround(x,z,()=>buildingLevel(x,z,w,d,h,type));
  const corners=[heightAt(x,z)];for(const dx of [-1,1])for(const dz of [-1,1])corners.push(heightAt(x+dx*w/2,z+dz*d/2));
  const high=Math.max(...corners),low=Math.min(...corners);if(high-low>4.5)return;
  const old=elevation;elevation=high+.08;
  try{if(high-low>.18)box('stone',x,-(high-low+.22)/2,z,w*.98,high-low+.22,d*.98);return buildingLevel(x,z,w,d,h,type);}finally{elevation=old;}
 }
 function buildingLevel(x,z,w,d,h,type){
  const damage=impact(x,z),base=type==='traditional'?pick(['ivory','tan','wood','stone']):pick(['stone','ivory','tan','brick','white','concrete']);
  flat('shadow',x+1,z+.7,w+1.8,d+1.6,.16);footprints.push({x,z,w,d,h,baseY:elevation,type});
  if(S.collapsePossible&&damage>.60){counts.ruin++;const rem=.45+h*(.025+R()*.045);box('broken',x,rem/2,z,w*.83,rem,d*.84,0,(R()-.5)*.045);
   for(let j=0;j<6;j++){const xx=x+(R()-.5)*w*.82,zz=z+(R()-.5)*d*.82,hh=1+R()*Math.min(8,h*.40);box(base,xx,hh/2,zz,w*(.08+R()*.13),hh,.32+R()*.22,R()*3,(R()-.5)*.4);box('steel',xx,hh*.54,zz,.14,hh*1.2,.14,R()*3,(R()-.5)*.42);}
   for(let q=0;q<7;q++){const xx=x+(R()-.5)*w,zz=z+(R()-.5)*d;box(pick(['concrete','stone','broken']),xx,.42+R()*1.1,zz,w*(.14+R()*.25),.24+R()*.32,d*(.13+R()*.24),R()*6,(R()-.5)*.75,(R()-.5)*.58);}
   debris(x,z,w*.85,d*.85,16+Math.floor(severity*24));return;}
  if(S.structuralDamage&&damage>.27){counts.hit++;let hh=h*(.38+R()*.37);box(base,x,hh/2,z,w,hh,d);box('broken',x,hh+.07,z,w*.88,.14,d*.93);
   const rem=h-hh;box(base,x-w*.26,hh+rem*.34,z-d*.18,w*.43,rem*.68,d*.53,0,(R()-.5)*.045);
   facades(x,z,w,d,hh,type);for(let q=0;q<4;q++){let y=hh+q*Math.min(2.8,rem/5);box('concrete',x+w*.12,y,z+d*.18,w*.58,.22,d*.62,0,(R()-.5)*.14);for(const xx of [-.15,.37])box('steel',x+w*xx,hh+rem*.34,z+d*.40,.24,rem*.68,.24,0,(R()-.5)*.12);}debris(x,z,w*.78,d*.78,10+Math.floor(severity*13));return;}
  counts.ok++;box(base,x,h/2,z,w,h,d);
  facades(x,z,w,d,h,type);
  // Small, deterministic architectural details use the existing instance batches; no extra random draws.
  if(r.year>=1960){const side=(Math.abs(Math.floor(x+z))%2?1:-1);box('steel',x+side*w*.45,h*.51,z+d*.505,.095,h*.92,.12);if(type==='house'||type==='apartment'){box('frame',x,h*.76,z+d*.51,w*.62,.11,.14);if(type==='apartment'&&h>9)for(let j=1;j<Math.min(5,Math.floor(h/3.2));j++){const yy=j*3.2;box('frame',x+w*.25,yy+1.25,z+d*.5+.96,w*.30,.075,.10);for(const s of [-1,1])box('frame',x+w*.25+s*w*.14,yy+.77,z+d*.5+.91,.075,.95,.075);}}else if(type==='civic'||type==='shop'){box('concrete',x,.16,z+d*.5+.58,Math.min(w*.55,8),.32,.72);box('steel',x-w*.38,h*.38,z+d*.5+.11,.13,h*.64,.15);}}
  // More specific civic, retail and residential frontage, not just identical window strips.
  if(type==='shop'||type==='civic'){box('glass',x,Math.min(1.7,h*.24),z+d*.5+.14,w*.81,Math.min(2.8,h*.38),.22);box(type==='shop'?'blue':'stone',x,Math.min(h-.3,3.25),z+d*.5+.48,w*.93,.27,.94);for(let j=0;j<4;j++)box('frame',x-w*.36+j*w*.24,1.35,z+d*.5+.27,.12,2.55,.10);}
  if(type==='apartment'&&h>7){for(let j=0;j<Math.floor(h/3.2);j++){box('frame',x-w*.36,1.7+j*3.2,z+d/2+.45,.12,2.1,.16);box('concrete',x+w*.25,1.0+j*3.2,z+d/2+.52,w*.30,.15,1.05);}}
  if(!S.historical&&r.year>=1960&&type!=='traditional'&&type!=='warehouse'&&A()<.6){box('steel',x-w*.25,h+.55,z-d*.24,w*.17,.9,d*.15);for(let q=0;q<3;q++)box('dark',x-w*.34+q*w*.085,h+1.04,z-d*.24,.14,.09,d*.13);}
  if(type==='traditional'){
   const roof=pick(['roofTile','seal','roof']);part('gable',roof,x,h+1.02,z,w*1.18,2.15,d*1.18);box(roof,x,h+.17,z,w*1.23,.18,d*1.21);
   for(const a of [-1,1]){box('wood',x+a*w*.40,h*.5,z+d*.5+.09,.16,h,.15);box('wood',x+a*w*.18,h*.5,z+d*.5+.10,.10,h*.9,.12);box('wood',x+a*w*.5,h*.32,z,.12,.18,d*.93);}
   box('wood',x,.28,z+d*.5+.56,w*.84,.16,1.08);box('roofTile',x,h*.73,z+d*.5+.46,w*.88,.16,1.13,0,0,-.12);box('wood',x,h*.50,z+d*.5+.10,w*.93,.16,.16);
   for(let j=0;j<7;j++)box('roofTile',x-w*.55+j*w*1.1/6,h+.27,z+d*.59,.085,.11,.18);
  }else if(type==='house'){part('gable',pick(['roof','seal','brick']),x,h+.83,z,w*1.1,1.75,d*1.09,R()<.4?Math.PI/2:0);box('stone',x+w*.27,h+1.4,z-d*.12,.5,1.4,.5);box('ivory',x,h*.37,z+d*.5+.28,w*.65,.16,.6);for(const side of [-1,1]){box('frame',x+side*w*.5,h*.65,z,.16,.12,d*.86);box('window',x+side*(w*.5+.05),h*.66,z,.1,h*.22,d*.48);}}
  else if(type==='warehouse'){
   const roofType=Math.floor(R()*4);if(roofType===0)part('gable','roof',x,h+1,z,w*1.07,2,d*1.06);else if(roofType===1){for(let q=0;q<3;q++){part('gable','roof',x-w/3+q*w/3,h+.65,z,w/3*1.045,1.35,d*1.04);box('glass',x-w/3+q*w/3,h+.58,z,w*.11,.22,d*.85,0,.38);}}else{box('roof',x,h+.18,z,w*1.04,.36,d*1.04);for(let q=0;q<2+roofType;q++)box('glass',x-w*.35+q*w*.7/(roofType+1),h+.43,z,w*.075,.20,d*.65);}
   for(let q=0;q<Math.floor(d/1.9);q++){box('frame',x+w/2+.06,h*.53,z-d*.44+q*1.9,.12,h*.91,.07);box('frame',x-w/2-.06,h*.53,z-d*.44+q*1.9,.12,h*.91,.07);}
   box('dark',x,h*.18,z+d/2+.16,w*.94,.24,.32);box('steel',x+w*.28,h+1.05,z-d*.25,w*.15,.85,d*.17);box('concrete',x,h*.5,z+d/2+.32,w*.91,.16,.8);
  }
  else {box(type==='tower'?'dark':'roof',x,h+.15,z,w*1.025,.3,d*1.025);box('steel',x+w*.15,h+.65,z-d*.12,w*.32,1.2,d*.33);
   if(type==='tower'){const variant=R();box('frame',x,h+1,z,w*.71,1.8,d*.66);if(variant<.38){box('glass',x-w*.15,h*.52,z+d*.5+.14,w*.15,h*.92,.25);box('steel',x,h+3,z,.22,3,.22);}else if(variant<.72){box('concrete',x,h+1.8,z,w*.53,3.3,d*.62);box('glass',x,h+3.55,z,w*.46,.2,d*.54);}else{for(let j=0;j<3;j++)box('frame',x-w*.39+j*w*.39,h*.52,z+d*.5+.16,.18,h*.94,.22);}}
   if(type==='apartment')box('ivory',x,h+.56,z+d*.35,w,.85,.22);}
 }
 // Location-informed architecture and landscape. Only regional source data are used.
 const ground=kind==='offshore'?'water':natural?'grass2':'earth';
 if(terrainHeights){
  const n=gridN,pos=new Float32Array(n*n*3),col=new Float32Array(n*n*3),indices=[],colour=new T.Color();
  const low=new T.Color(0x778e66),dark=new T.Color(0x455f42),rock=new T.Color(0x96978a),bank=new T.Color(0xa09a80);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=terrainAxis[i],z=terrainAxis[j],y=terrainHeights[j*n+i],k=(j*n+i)*3;pos[k]=x;pos[k+1]=y;pos[k+2]=z;
   const texture=clamp(.48+.16*Math.sin(x*.043+hillSeed)+.12*Math.cos(z*.038-hillSeed)+.08*Math.sin((x-z)*.13)+.045*Math.cos(x*.23+z*.19),0,1);
   const slope=slopeAt(x,z);
   colour.copy(dark).lerp(low,texture);
   if(reliefTerrain)colour.lerp(rock,clamp((slope-.38)*.85+(y-ampLocal*1.15)/Math.max(55,ampOuter)*.26,0,.57));
   if(waterDistance(x,z)<4)colour.lerp(bank,1-smooth((waterDistance(x,z)+.5)/4.5));col[k]=colour.r;col[k+1]=colour.g;col[k+2]=colour.b;
   if(i<n-1&&j<n-1){const a=j*n+i;indices.push(a,a+n,a+1,a+1,a+n,a+n+1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  const terrain=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));terrain.name=reliefTerrain?'3D hills / mountain terrain mesh':'3D land surface mesh';terrain.receiveShadow=true;terrain.castShadow=reliefTerrain;objects.add(terrain);
 }else flat(ground,0,0,half*5.2,half*5.2,-.045);
 // Water sits in a carved channel or basin, with a visible bank transition.
 const waterMat=new T.MeshStandardMaterial({color:0x4d8292,roughness:.38,metalness:.08,side:T.DoubleSide});
 if(riverOn){const pos=[],indices=[],start=-half*2.55,end=half*2.55,steps=Math.ceil((end-start)/3.5);
  for(let i=0;i<=steps;i++){const z=start+(end-start)*i/steps,x=riverX(z),w=riverHalf(z),y=riverY(z);
   pos.push(x-w,y,z,x+w,y,z);if(i<steps){const j=i*2;indices.push(j,j+2,j+1,j+1,j+2,j+3);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();const m=new T.Mesh(g,waterMat);m.name='Illustrative freshwater river';m.receiveShadow=true;objects.add(m);
  for(let i=0;i<Math.ceil(half/2);i++){const z=(W()-.5)*half*4,x=riverX(z)+(W()-.5)*riverHalf(z)*1.44;box('foam',x,riverY(z)+.018,z,1+W()*2,.015,.09,W()*.4);}
 }
 if(lakeOn){const p=[lake.x,lakeY,lake.z],ix=[];for(let i=0;i<96;i++){const a=i*Math.PI*2/96,r=lakeRadius(a);p.push(lake.x+Math.cos(a)*lake.rx*r,lakeY,lake.z+Math.sin(a)*lake.rz*r);ix.push(0,(i+1)%96+1,i+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,waterMat);m.name='Illustrative freshwater basin';m.receiveShadow=true;objects.add(m);}

 const built=kind==='urban'||kind==='industrial'||kind==='coastal'||kind==='residential'||kind==='regional';
 const harbour=S.harbour;
 if(built&&!freshwater)flat('gravel',(Math.min(coast,half)-half)/2,0,Math.min(coast,half)+half,half*2,.021);
 if(kind==='coastal'||kind==='offshore'){
  const min=kind==='offshore'?-half*3:coast;flat('water',(min+half*3)/2,0,half*3-min,half*6,0);
  for(let i=0;i<90;i++){let x=min+R()*(half*2-min),z=(R()-.5)*half*4;flat('foam',x,z,2+R()*12,.12+R()*.2,.023,(R()-.5)*.25);}
  if(kind==='coastal'&&!harbour){flat('sand',coast-4,0,8,half*4,.045);for(let j=0;j<30;j++){let z=-half*2+j*half*4/30;flat('foam',coast+R()*2,z,.40+R()*.5,9+R()*6,.075);}}
 }else if(S.shoreNearby){
  // Only render distant water at a distance that fits the backdrop's actual scale.
  const edge=S.backgroundCoast;if(finite(edge)){flat('sand',edge-4,0,9,half*5,.025);flat('water',(edge+half*3)/2,0,Math.max(0,half*3-edge),half*6,.035);}
 }
 if(S.sea&&S.shoreNearby){const edge=S.backgroundCoast;flat('earth',edge-half,0,half*2,half*5,.06);flat('sand',edge-3,0,7,half*5,.08);for(let j=0;j<16;j++)tree(edge-15-R()*25,-half*2+j*half/4,1+R()*.4);}
 const oldEra=context.era==='early'||context.era==='postwar',metro=S.metro&&!oldEra;
 const village=kind==='coastal'&&!harbour&&(S.landscape==='coastal-town'||oldEra);
 const industrial=kind==='industrial'||harbour,commercial=['commercial','mixed','civic'].includes(D.theme),freight=['freight','warehouse','logistics','recovery'].includes(D.theme);
 const P=industrial?39:metro?28:kind==='residential'?31:village?44:kind==='regional'?44:35,road=(metro?9:industrial?8:village?5.2:kind==='regional'?6.2:7)*D.roadFactor;
 const districtEast=Math.min(coast-(kind==='coastal'?8:0),half);
 function makeLines(lo,hi,factor,main){
  if(hi-lo<16)return [lo+3,hi-3];
  const a=[lo+4],spacing=P*factor*(D.layout==='compact'?.84:D.layout==='large-parcels'?1.14:1);
  while(a.at(-1)+spacing*.76<hi-6){const step=spacing*(.72+R()*.55);if(a.at(-1)+step>=hi-5)break;a.push(a.at(-1)+step);}
  if(hi-a.at(-1)>spacing*.50)a.push(hi-4);
  if(a.length<2)a.push(hi-4);
  const target=lo+(hi-lo)*(.5+D.mainOffset*.35);
  let mainIndex=a.length>2?1:0;for(let i=1;i<a.length-1;i++)if(Math.abs(a[i]-target)<Math.abs(a[mainIndex]-target))mainIndex=i;
  return a.map((value,i)=>({value,width:road*(i===mainIndex&&main?(D.layout==='avenue'||D.layout==='service-spine'?1.6:1.34):.78+R()*.37)}));
 }
 let xLines=[],zLines=[],streetGrid=[];
 function obstacle(x,z,w,d){siteObstacles.push({x,z,w,d});}
 function roomDetail(k,x,z,w,d){
  if(k==='plaza'||k==='garden'){
   flat(k==='garden'?'grass':'walk',x,z,w*.94,d*.93,.145);
   if(k==='plaza'){for(let j=0;j<4;j++)flat('stone',x-w*.32+j*w*.21,z,w*.012,d*.90,.19);if(!oldEra&&w>12&&d>12){cyl('stone',x,.28,z,Math.min(w,d)*.24,.48);cyl('water',x,.56,z,Math.min(w,d)*.20,.08);obstacle(x,z,Math.min(w,d)*.25,Math.min(w,d)*.25);}}
   for(let j=0;j<Math.max(2,Math.floor((w+d)/9));j++){const a=A()*6.283,xx=x+Math.cos(a)*w*.36,zz=z+Math.sin(a)*d*.36;tree(xx,zz,.54+A()*.42);}
   addFeature(k==='garden'?'Landscaped courtyards':'Neighbourhood public spaces');return;
  }
  if(k==='parking'||k==='loading'){
   flat('asphalt',x,z,w*.94,d*.91,.12);
   const slots=Math.max(1,Math.floor(w*.82/2.8));for(let j=0;j<slots;j++){const xx=x-w*.41+(j+.5)*w*.82/slots;flat('paint',xx,z+d*.27,.10,Math.min(4.7,d*.26),.16);if(!oldEra&&A()<.34&&d>12){car(xx,z+d*.23);obstacle(xx,z+d*.23,2,4.7);}}
   if(k==='loading'&&r.year>=1960){for(let j=0;j<Math.min(5,Math.floor(d/3.4));j++){const zz=z-d*.34+j*3.25,ww=Math.min(6,w*.30),xx=x-w*.22;box(['blue','red','steel','olive'][Math.floor(A()*4)],xx,1.27,zz,ww,2.45,2.44);for(let i=0;i<4;i++)box('frame',xx-ww*.38+i*ww*.25,1.27,zz+1.23,.09,2.2,.06);obstacle(xx,zz,ww,2.5);}}
   addFeature(k==='loading'?'Freight loading and service yards':'Parking and service courts');return;
  }
  if(k==='rail'){
   const len=w*.90,trackCount=d>16?2:1;
   flat('gravel',x,z,w*.96,d*.92,.10);
   for(let t=0;t<trackCount;t++){const zz=z+(t-(trackCount-1)/2)*3.8;for(const side of [-1,1])box('steel',x,.26,zz+side*.72,len,.12,.12);for(let j=0;j<Math.floor(len/.9);j++)box('wood',x-len*.5+j*.9,.13,zz,.19,.13,1.98);}
   const pz=z+d*.31;box('concrete',x,.52,pz,len,.95,Math.min(2.8,d*.19));for(const dx of [-.33,.33])box('steel',x+dx*len,2.12,pz,.19,2.4,.19);box('roof',x,3.43,pz,len*.68,.22,Math.min(3.5,d*.22));obstacle(x,pz,len,Math.min(3.6,d*.23));addFeature('Railway tracks and platform structures');return;
  }
 }
 if(built){
  const X=makeLines(-half,districtEast,D.blockX,D.mainAxis==='z'),Z=makeLines(-half,half,D.blockZ,D.mainAxis==='x');xLines=X.map(a=>a.value);zLines=Z.map(a=>a.value);streetGrid=[X,Z];
  for(const a of X){const x=a.value,w=a.width;flat('asphalt',x,0,w,half*2,.06);flat('walk',x-w*.5-.68,0,1.3,half*2,.12);flat('walk',x+w*.5+.68,0,1.3,half*2,.12);
   for(let z=-half+5;z<half;z+=10){if(Z.every(q=>Math.abs(q.value-z)>q.width*.58)){if(w>=6&&!oldEra)flat('paint',x,z,.14,3.8,.095);if(!oldEra||A()<.35)lamp(x+w*.5+.74,z);}}
  }
  for(const a of Z){const z=a.value,w=a.width;flat('asphalt',(districtEast-half)/2,z,districtEast+half,w,.07);for(let u=-half+5;u<districtEast;u+=10)if(X.every(q=>Math.abs(q.value-u)>q.width*.55)&&w>=6&&!oldEra)flat('paint',u,z,3.8,.14,.095);
   for(const q of X){if(q.value>=districtEast-4||oldEra)continue;for(let j=0;j<4;j++)flat('paint',q.value-2.4+j*1.6,z+w*.57,.56,1.85,.13);}}
  const lots=[];
  for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){
   const l=X[i-1].value+X[i-1].width/2+1.7,rr=X[i].value-X[i].width/2-1.7,b=Z[j-1].value+Z[j-1].width/2+1.7,t=Z[j].value-Z[j].width/2-1.7,w=rr-l,d=t-b,x=(l+rr)/2,z=(b+t)/2;if(w<7||d<7||x+w/2>coast-7)continue;lots.push({x,z,w,d,i,j});
  }
  // Assign distinct functional parcels to the recorded locality, then vary the surrounding fabric.
  const landmark=lots.filter(q=>q.w>12&&q.d>12).sort((a,b)=>(b.w*b.d-a.w*a.d)*.08+Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0];
  for(const q of lots){
   const {x,z,w:bw,d:bd,i,j}=q;let usage='';
   if(q===landmark&&D.theme==='rail')usage='rail';
   else if(q===landmark&&freight)usage='loading';
   else if(q===landmark&&['commercial','civic','junction'].includes(D.theme))usage='plaza';
   else if(q===landmark&&D.layout==='courtyard')usage='garden';
   const chance=R(),open=D.openSpace+(village?.12:kind==='residential'?.08:metro?-.055:0)+(D.layout==='garden-blocks'?.11:0);
   if(!usage&&S.historical&&chance<.63){usage='garden';}else if(!usage&&chance<open){usage=industrial?freight&&A()<.58?'loading':'parking':A()<.48?'plaza':'garden';}
   if(usage){roomDetail(usage,x,z,bw,bd);landUse.push({x,z,w:bw,d:bd,usage});continue;}
   if(industrial||['freight','warehouse','logistics','factory','recovery','quarry'].includes(D.theme)&&kind!=='residential'){
    const split=bw>23&&bd>19&&(D.layout==='offset-compounds'||R()<.38);
    if(split){building(x-bw*.23,z-bd*.19,bw*.40,bd*.44,4+R()*8,'warehouse');building(x+bw*.23,z+bd*.20,bw*.41,bd*.44,oldEra?3.5+R()*4:5+R()*9,R()<.62?'warehouse':'civic');}
    else {const long=D.layout==='large-parcels'?.9:.74;building(x,z,bw*(long*.83+R()*.12),bd*(.62+R()*.22),Math.max(4, (4+R()*9)*D.heightFactor),'warehouse');}
    usage='industry';addFeature('Varied industrial building footprints');
   }else if(metro||kind==='urban'){
    const high=metro&&!oldEra&&R()<(commercial?.66:.44);
    if(high){building(x,z,bw*(.66+R()*.22),bd*(.67+R()*.20),Math.max(9,(15+Math.pow(R(),1.5)*(commercial?55:35))*D.heightFactor),commercial||R()<.48?'tower':'apartment');usage='high-rise';}
    else if(bw>15&&bd>13){const splitX=(i+j+D.seed)%2===0;for(const side of [-1,1])building(x+(splitX?side*bw*.245:0),z+(splitX?0:side*bd*.245),bw*(splitX?.40:.76),bd*(splitX?.76:.40),(oldEra?3.8+R()*4:5.4+R()*(commercial?14:8))*D.heightFactor,commercial&&R()<.52?'shop':D.theme==='civic'&&R()<.45?'civic':R()<.52?'apartment':'house');usage='mixed-density';}
    else{building(x,z,bw*.78,bd*.77,(oldEra?4+R()*5:6+R()*14)*D.heightFactor,commercial?'shop':'apartment');usage='small-block';}
    addFeature('Mixed-height urban architecture');
   }else{
    const nx=!S.historical&&bw>18?2:1,nz=!S.historical&&bd>18?2:1;
    for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){const dx=(a-(nx-1)/2)*bw/nx,dz=(b-(nz-1)/2)*bd/nz;if(R()<(kind==='regional'?.24:.10)){tree(x+dx,z+dz,.7+R()*.45);continue;}
     const traditional=oldEra||village||R()<D.traditionalShare,ww=bw/nx*(.60+R()*.16),dd=bd/nz*(.59+R()*.18);building(x+dx,z+dz,ww,dd,(traditional?3.1+R()*2.1:3.7+R()*3.6)*D.heightFactor,traditional?'traditional':D.theme==='junction'&&R()<.24?'shop':'house');}
    usage='housing';addFeature('Mixed housing and traditional roof forms');
   }
   landUse.push({x,z,w:bw,d:bd,usage});
  }
  addFeature(D.mainAxis==='x'?'East–west local street emphasis':'North–south local street emphasis');
  // Extend surrounding urban development with irregular outer neighbourhoods.
  const backdrop=S.historical?8:metro?78:kind==='urban'?52:kind==='industrial'?38:26;
  for(let i=0;i<backdrop;i++){const a=R()*6.283,d=half*(1.10+R()*.88),x=Math.cos(a)*d,z=Math.sin(a)*d;if(x>coast-12||S.shoreNearby&&kind!=='coastal'&&x>S.backgroundCoast-12)continue;
   const h=metro?8+R()*45:industrial?4+R()*10:oldEra?3+R()*4:3+R()*11,w=6+R()*16,dd=7+R()*17;if(i%5===0&&!industrial){tree(x,z,.9+R());continue;}box(pick(['concrete','stone','dark','ivory']),x,h/2,z,w,h,dd);if(oldEra||kind==='residential'&&R()<.52)part('gable','roof',x,h+.9,z,w*1.08,1.9,dd*1.09);else box('roof',x,h+.2,z,w*1.025,.4,dd*1.025);}
 }
 // Continuous, gently curving road ribbons and actual supported bridge decks.
 function surfaceMesh(name,material,positions,indices,parent=objects){
  if(!positions.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=true;parent.add(m);return m;
 }
 function strip(points,lateralA,lateralB,verticalA,verticalB,name,material,from=0,to=points.length-1){
  const p=[],ix=[];for(let i=from;i<=to;i++){const a=points[i];p.push(a.x+a.nx*lateralA,a.y+verticalA,a.z+a.nz*lateralA,a.x+a.nx*lateralB,a.y+verticalB,a.z+a.nz*lateralB);if(i<to){const q=(i-from)*2;ix.push(q,q+2,q+1,q+1,q+2,q+3);}}
  const m=surfaceMesh(name,material,p,ix);if(m)m.material.side=T.DoubleSide;return m;
 }
 function makeRoad(axis,curve,width,min=-half,max=half){
  const n=Math.max(2,Math.ceil((max-min)/2)),points=[];
  for(let i=0;i<=n;i++){const t=min+(max-min)*i/n,q=curve(t),x=axis==='x'?t:q,z=axis==='x'?q:t;points.push({x,z,y:0,bridge:false});}
  for(let i=0;i<=n;i++){const a=points[i],p=points[Math.max(0,i-1)],q=points[Math.min(n,i+1)],dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz)||1;a.nx=-dz/L;a.nz=dx/L;
   const w=width*.5;a.ground=Math.max(heightAt(a.x,a.z),heightAt(a.x+a.nx*w,a.z+a.nz*w),heightAt(a.x-a.nx*w,a.z-a.nz*w), (roadAt(a.x,a.z)?.y??-Infinity)-.13);a.y=a.ground+.13;
   a.wet=[-w,0,w].some(d=>waterAt(a.x+a.nx*d,a.z+a.nz*d,1.4));
  }
  // A modest raised roadbed fills small grade variations instead of letting the road cut through the mesh.
  for(let i=0;i<=n;i++){const a=points[i];if(!a.wet){let sum=0,weight=0;for(let j=-3;j<=3;j++){const b=points[clamp(i+j,0,n)],w=4-Math.abs(j);sum+=b.ground*w;weight+=w;}a.y=Math.max(a.y,sum/weight+.10);}}
  // Limit abrupt grade changes on dry approaches; shoulders below support the modest fill.
  for(const direction of [1,-1])for(let k=direction===1?1:n-1;k>=0&&k<=n;k+=direction){const a=points[k],b=points[k-direction];if(!a.wet&&!b.wet)a.y=Math.max(a.y,b.y-.19*Math.hypot(a.x-b.x,a.z-b.z));}
  let i=0;while(i<=n){
   if(!points[i].wet){i++;continue;}let j=i;while(j<n&&points[j+1].wet)j++;
   const start=Math.max(0,i-2),end=Math.min(n,j+2);
   const span=points.slice(start,end+1),deck=Math.max(...span.map(p=>Math.max(p.ground+.20,waterLevel(p.x,p.z)+1.10)));
   // One continuous deck spanning both banks, with smoothly graded approaches.
   for(let k=start;k<=end;k++){points[k].y=deck;points[k].bridge=true;}
   const ramp=Math.max(5,Math.ceil(Math.max(deck-points[start].ground,deck-points[end].ground)/.17/2));
   for(let d=1;d<=Math.min(16,ramp);d++){const t=smooth(1-d/(Math.min(16,ramp)+1));for(const k of [start-d,end+d])if(k>=0&&k<=n&&!points[k].bridge)points[k].y=Math.max(points[k].y,points[k].y+(deck-points[k].y)*t);}
   const spanLength=span.slice(1).reduce((sum,p,k)=>sum+Math.hypot(p.x-span[k].x,p.z-span[k].z),0);
   bridges.push({axis,start,end,spanLength,deckY:deck,x:points[Math.floor((start+end)/2)].x,z:points[Math.floor((start+end)/2)].z});
   strip(points,-width*.58,width*.58,-.06,-.06,'Bridge structural deck',mat('concrete'),start,end);
   for(const side of [-1,1]){
    strip(points,side*width*.55,side*width*.55,-.49,.02,'Bridge deck fascia',mat('concrete'),start,end);
    strip(points,side*width*.54,side*width*.54,.08,.78,'Bridge parapet',mat('rail'),start,end);
   }
   // Abutments connect the deck to dry banks; longer spans have occasional supports.
   for(const k of [start,end]){const p=points[k],base=Math.min(heightAt(p.x,p.z),heightAt(p.x+p.nx*width*.52,p.z+p.nz*width*.52),heightAt(p.x-p.nx*width*.52,p.z-p.nz*width*.52)),h=Math.max(.45,deck-base);box('concrete',p.x,deck-h*.5-.06,p.z,width*1.12,h,1.8,Math.atan2(p.nx,p.nz)+Math.PI/2);}
   if(spanLength>20)for(let k=start+Math.ceil((end-start)/3);k<end-2;k+=Math.max(6,Math.floor((end-start)/3))){const p=points[k],base=heightAt(p.x,p.z)-.25,h=Math.max(.5,deck-base-.3);for(const d of [-width*.24,width*.24])cyl('concrete',p.x+p.nx*d,base+h/2,p.z+p.nz*d,.75,h);}
   i=end+1;
  }
  strip(points,-width*.5,width*.5,0,0,'Continuous countryside road',mat('street'));
  // Raised shoulders join the road edge to the actual ground rather than floating above slopes.
  const shoulders=[],indices=[];
  for(const side of [-1,1])for(let k=0;k<n;k++){const a=points[k],b=points[k+1];if(a.bridge&&b.bridge)continue;
   const q=shoulders.length/3;for(const p of [a,b]){const x=p.x+p.nx*side*width*.5,z=p.z+p.nz*side*width*.5,fill=clamp(1.1+Math.max(0,p.y-heightAt(x,z))*1.9,1.1,12),xx=p.x+p.nx*side*(width*.5+fill),zz=p.z+p.nz*side*(width*.5+fill);shoulders.push(x,p.y-.025,z,xx,heightAt(xx,zz)+.025,zz);}indices.push(q,q+2,q+1,q+1,q+2,q+3);}
  const shoulder=surfaceMesh('Grounded roadside shoulders',mat('gravel'),shoulders,indices);if(shoulder)shoulder.material.side=T.DoubleSide;
  if(width>=4.4){const pos=[],ix=[];for(let k=1;k<n-1;k+=5){const q=pos.length/3;for(const p of [points[k],points[k+1]])pos.push(p.x-p.nx*.055,p.y+.018,p.z-p.nz*.055,p.x+p.nx*.055,p.y+.018,p.z+p.nz*.055);ix.push(q,q+2,q+1,q+1,q+2,q+3);}const marks=surfaceMesh('Road centre markings',mat('paint'),pos,ix);if(marks)marks.material.side=T.DoubleSide;}
  roadPlans.push({axis,width,points,min,max});
 }
 if(natural){
  const roadWidth=kind==='woodland'?3.8:4.8,highland=mountain||hills||kind==='woodland';
  // Roads in steep country run along the valley floor and use a short cross-valley connector.
  if(highland&&riverOn){
   const setback=riverWidth*.55+half*.14;
   const nearBank=z=>riverX(z)-side*setback+Math.sin(z/(half*.70)+hillSeed)*half*.018;
   const farBank=z=>riverX(z)+side*setback+Math.sin(z/(half*.66)-hillSeed)*half*.018;
   // Keep the second valley road away from any lake and restrict it to the local valley.
   let crossZ=0,best=Infinity;
   for(const frac of [-.66,-.44,-.22,0,.22,.44,.66]){const z=frac*half,l=Math.min(nearBank(z),farBank(z)),r=Math.max(nearBank(z),farBank(z));let cost=0;for(let x=l;x<=r;x+=3){cost+=slopeAt(x,z)*4+(lakeOn&&lakeDistance(x,z)<5?100:0);}if(cost<best){best=cost;crossZ=z;}}
   makeRoad('z',nearBank,roadWidth);
   makeRoad('z',farBank,roadWidth,Math.max(-half,crossZ-half*.46),Math.min(half,crossZ+half*.46));
   makeRoad('x',()=>crossZ,roadWidth,Math.min(nearBank(crossZ),farBank(crossZ)),Math.max(nearBank(crossZ),farBank(crossZ)));
  }else{
   const roadX=z=>riverOn?riverX(z)-side*(riverWidth*.75+half*.15)+Math.sin(z/(half*.63)+hillSeed)*half*.025:Math.sin(z/(half*.78)+hillSeed)*half*.12;
   const candidates=[-.62,-.40,-.18,.04,.26,.48,.68].map(f=>f*half);
   let crossZ=candidates[0],best=Infinity;
   const limit=highland?half*.62:half;
   for(const z0 of candidates){let cost=0,previous=null;for(let x=-limit;x<=limit;x+=5){const z=z0+Math.sin(x/(half*.90)+hillSeed)*half*.07,y=heightAt(x,z);if(previous!==null)cost+=Math.abs(y-previous)*1.2;previous=y;cost+=slopeAt(x,z)*5+(lakeOn&&lakeDistance(x,z)<8?80:0);}if(cost<best){best=cost;crossZ=z0;}}
   const roadZ=x=>crossZ+Math.sin(x/(half*.90)+hillSeed)*half*.07;
   makeRoad('z',roadX,roadWidth,highland?-half*.86:-half,highland?half*.86:half);makeRoad('x',roadZ,roadWidth,-limit,limit);
  }
  if(D.theme==='rail'&&roadPlans.length){
   // A separate short illustrative rail corridor following a generated valley contour.
   const base=roadPlans[0],axis=base.axis,min=base.min,max=base.max,offset=9+6*A();
   const curve=t=>{const f=clamp((t-min)/(max-min)*(base.points.length-1),0,base.points.length-1),j=Math.min(base.points.length-2,Math.floor(f)),a=base.points[j],b=base.points[j+1],u=f-j;return (axis==='z'?a.x+(b.x-a.x)*u:a.z+(b.z-a.z)*u)+offset;};
   makeRoad(axis,curve,3.6,min,max);const rail=roadPlans.at(-1);rail.rail=true;
   for(const side of [-1,1])strip(rail.points,side*.70-.055,side*.70+.055,.11,.11,'Illustrative railway rail',mat('steel'));
   for(let j=0;j<rail.points.length;j++){const p=rail.points[j];box('wood',p.x,p.y+.055,p.z,2.1,.10,.19,Math.atan2(p.nx,p.nz)+Math.PI/2);}
   addFeature('Terrain-following railway corridor');
  }
  const cellSize=36*D.fieldScale,cells=Math.max(3,Math.floor(half/cellSize));
  for(let i=-cells;i<cells;i++)for(let j=-cells;j<cells;j++){
   const x=(i+.5)*cellSize+(R()-.5)*cellSize*.22,z=(j+.5)*cellSize+(R()-.5)*cellSize*.22;
   if(kind==='agricultural'){
    if(roadAt(x,z,9))continue;
    const ww=cellSize*(.54+R()*.23),dd=cellSize*(.52+R()*.24);if(!plotDry(x,z,ww,dd,2)||roadAt(x,z,Math.max(ww,dd)*.45))continue;const crop=pick(['rice','field','soil','grass2']),rotation=A()<.5?0:Math.PI/2;flat(crop,x,z,ww,dd,.10);const rows=Math.max(4,Math.floor(ww/(1.9+A()*1.4)));for(let k=0;k<rows;k++){if(rotation)flat('soilDark',x,z-dd*.43+k*dd*.86/(rows-1),ww*.92,.19,.15);else flat('soilDark',x-ww*.43+k*ww*.86/(rows-1),z,.19,dd*.92,.15);}if(R()<(D.theme==='irrigation'?.44:.23)){flat('wet',x,z,ww*.85,dd*.85,.115);for(const a of [-1,1])flat('soilDark',x+a*ww*.46,z,ww*.07,dd,.19);}landUse.push({x,z,w:ww,d:dd,usage:'cultivated plot'});addFeature('Varied cultivated field mosaic');
    if(R()<(D.theme==='storage'?.43:.19)){const storage=D.theme==='storage'&&R()<.65;building(x+ww*.40,z-dd*.35,6+R()*4,6+R()*3,3.5+R()*2,storage?'warehouse':'traditional');if(storage)addFeature('Agricultural storage buildings');}
   }else{
    const house=kind==='rural'&&R()<.46||kind==='woodland'&&R()<.045;
    if(house&&!roadAt(x,z,8))building(x,z,6+R()*5,6+R()*4,3.5+R()*2,'traditional');
    const density=Math.round((kind==='woodland'?12:5)*D.treeFactor);
    for(let k=0;k<density;k++){const a=x+(R()-.5)*30,b=z+(R()-.5)*30;if(roadAt(a,b,2)||Math.hypot(a-fall.x,b-fall.z)<6||footprints.some(f=>Math.abs(a-f.x)<f.w/2+1&&Math.abs(b-f.z)<f.d/2+1))continue;if(impact(a,b)<.48)tree(a,b,.75+R()*.9);else onGround(a,b,()=>debris(a,b,2,2,2));}
   }
  }
  for(let i=0;i<Math.round((kind==='woodland'?220:65)*D.treeFactor);i++){const a=R()*6.283,d=half*(1.02+R()*1.1),x=Math.cos(a)*d,z=Math.sin(a)*d;tree(x,z,.8+R()*1.1);}
  if(reliefTerrain){const N=rng(hash(r.id+'|groundcover-v1'));for(let i=0;i<Math.ceil(half*2.6);i++){const x=(N()-.5)*half*3.6,z=(N()-.5)*half*3.6;if(waterAt(x,z,1.3)||roadAt(x,z,2.5)||footprints.some(b=>Math.abs(x-b.x)<b.w/2+1&&Math.abs(z-b.z)<b.d/2+1)||Math.hypot(x-fall.x,z-fall.z)<7)continue;const slope=slopeAt(x,z),size=.4+N()*1.65,y=heightAt(x,z);if(slope>.34||N()<.20)part('rubble',N()<.65?'stone':'rubble',x,y+size*.22,z,size,size*.60,size*(.6+N()*.8),N()*6);else if(slope<.6)part('tree',N()<.6?'leaf2':'leaf',x,y+size*.26,z,size*1.4,size*.65,size*1.22,N()*6);}}
 }

 if(kind==='coastal'&&harbour){box('concrete',coast-2,.35,0,4,.7,half*2);const piers=2+Math.floor(A()*4);for(let i=0;i<piers;i++){const z=-half*.72+(i+.5)*half*1.44/piers,p=9+A()*13,w=5+A()*5;box('concrete',coast+p/2,.3,z,p,.6,w);for(const dx of [2,p-2])for(const dz of [-w*.35,w*.35])cyl('steel',coast+dx,.9,z+dz,.65,1.8);}addFeature('Distinct waterfront quay and pier forms');}
 if(natural){
  if(reliefTerrain)addFeature('Regional hills, valleys and irregular forest stands');
  if(bridges.length)addFeature('Terrain-following bridges and road approaches');

 }
 // Distinct low-cost animated surface glints are aesthetic, not recorded historical weather.
 if(S.sea||kind==='coastal'||riverOn||lakeOn){
  const p=[],ix=[],N=S.sea?96:kind==='coastal'?55:32,weatherSeed=rng(hash(r.id+'|surface-glints'));
  for(let j=0;j<N;j++){let x,z,y;if(S.sea){x=(weatherSeed()-.5)*half*3.7;z=(weatherSeed()-.5)*half*3.7;if(S.shoreNearby&&x<S.backgroundCoast+3)continue;y=.055;}else if(kind==='coastal'){x=coast+4+weatherSeed()*half*1.4;z=(weatherSeed()-.5)*half*3.4;y=.055;}else if(riverOn){z=(weatherSeed()-.5)*half*2.2;x=riverX(z)+(weatherSeed()-.5)*riverHalf(z)*1.2;y=riverY(z)+.025;}else{x=lake.x+(weatherSeed()-.5)*lake.rx;z=lake.z+(weatherSeed()-.5)*lake.rz;y=lakeY+.025;}
   const w=1.2+weatherSeed()*(S.sea?10:3.8),d=.07+weatherSeed()*.13,k=p.length/3;p.push(x-w/2,y,z-d,x+w/2,y,z-d,x-w/2,y,z+d,x+w/2,y,z+d);ix.push(k,k+2,k+1,k+1,k+2,k+3);}
  const material=new T.MeshBasicMaterial({color:0xe0f3ef,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide}),mesh=surfaceMesh('Ambient water surface glints',material,p,ix);if(mesh)animatedWater.push({material,phase:A()*6.283});addFeature('Modelled water surface variation');
 }
 function animateEnvironment(time){for(const fi of fireFlames){const k=.85+.3*Math.sin(time*5.3+fi.userData.ph)*Math.sin(time*2.1+fi.userData.ph*1.7);fi.scale.set(k*.95+.1,k,k*.95+.1);}for(const w of animatedWater)w.material.opacity=.20+.09*Math.sin(time*.67+w.phase);for(const p of ambientProps)p.object.rotation.y=p.angle+Math.sin(time*.8+p.phase)*.12;}

 // Small civilian environmental details give scale in street view. These are generic props, not new archive facts.
 if(!S.sea){
  const dry=(x,z,w,d)=>Math.abs(x)<half-8&&Math.abs(z)<half-8&&x+w/2<coast-8&&!waterAt(x,z,Math.max(w,d)*.5+1)&&!roadAt(x,z,Math.max(w,d)*.5+1)&&!footprints.some(b=>Math.abs(x-b.x)<(b.w+w)/2+1&&Math.abs(z-b.z)<(b.d+d)/2+1)&&!siteObstacles.some(b=>Math.abs(x-b.x)<(b.w+w)/2+1&&Math.abs(z-b.z)<(b.d+d)/2+1)&&!trees.some(t=>Math.hypot(x-t.x,z-t.z)<Math.max(w,d)*.5+t.r+.6)&&(!reliefTerrain||slopeAt(x,z)<.13);
  const details=landUse.filter(p=>['garden','plaza','parking','loading','cultivated plot'].includes(p.usage));
  const utility=['freight','logistics','warehouse','factory','storage','recovery','quarry'].includes(D.theme);
  let builtDetails=0;
  // Small generic street furniture in available public spaces; no active traffic or extra responders.
  for(const q of details){if(builtDetails>Math.min(36,Math.round(half/4)))break;const x=q.x+q.w*.30,z=q.z-q.d*.29;
   if(!dry(x,z,2.6,1.7)||q.usage==='cultivated plot')continue;
   if(q.usage==='garden'||q.usage==='plaza'){onGround(x,z,()=>{box('wood',x,.56,z,1.95,.16,.65);box('wood',x,.98,z-.29,1.95,.42,.13);for(const dx of [-.65,.65])box('steel',x+dx,.28,z,.11,.56,.48);});obstacle(x,z,2.1,1.1);builtDetails++;}
   else if(utility&&q.w>15&&q.d>13){onGround(x,z,()=>{cyl('steel',x,1.4,z,2.1,2.8);cyl('stone',x,2.87,z,2.2,.18);for(let j=0;j<4;j++)box('steel',x+.98, .25+j*.64,z,.12,.09,.42);});obstacle(x,z,2.4,2.4);builtDetails++;}
  }
  if(builtDetails)addFeature(utility?'Civilian service-yard fixtures':'Public-space and neighbourhood details');
  // One or two simple moving civilian banners, kept in clear public parcels. No invented emergency activity.
  if(r.year>=1960&&!S.historical&&built){const props=details.filter(q=>q.usage==='garden'||q.usage==='plaza');for(const q of props.slice(0,2)){
   const x=q.x-q.w*.29,z=q.z+q.d*.28;if(!dry(x,z,1.0,1.0))continue;const y=heightAt(x,z),angle=A()*6.283;
   cyl('steel',x,y+2.4,z,.09,4.8);const group=new T.Group();group.position.set(x,y+4.10,z);group.rotation.y=angle;
   const banner=new T.Mesh(new T.PlaneGeometry(1.1,.56,3,1),new T.MeshStandardMaterial({color:palette.ivory,roughness:1,side:T.DoubleSide}));banner.position.x=.58;group.add(banner);objects.add(group);ambientProps.push({object:group,angle,phase:A()*6.283});obstacle(x,z,.22,.22);}
   if(ambientProps.length)addFeature('Subtle ambient environmental motion');}
  if(D.theme==='forestry'&&natural){let n=0;for(let i=0;i<90&&n<3;i++){const x=(A()-.5)*half*1.5,z=(A()-.5)*half*1.5;if(!dry(x,z,5,3))continue;onGround(x,z,()=>{for(let j=0;j<5;j++)part('cyl','wood',x,.27+j%2*.38,z+(j-2)*.40,.36,3.8,.36,0,Math.PI/2);});obstacle(x,z,4,2.5);n++;}if(n)addFeature('Illustrative forestry materials');}
 }
 // Damage geometry: visibly broken streets and rubble, not a uniform colour filter.
 if(S.damage&&!S.sea){const major=S.structuralDamage;for(let i=0;i<route.length-1;i++){const a=route[i],b=route[i+1];for(let j=0;j<(major?Math.min(24,8+Math.round(width*.35)):2);j++){const t=R(),localWidth=a.width+(b.width-a.width)*t,x=a.x+(b.x-a.x)*t+(R()-.5)*localWidth,z=a.z+(b.z-a.z)*t+(R()-.5)*localWidth;if(x>coast||waterAt(x,z,1))continue;flat('burnt',x,z,major?1+R()*width*.60:.30+R()*.75,major?.6+R()*4:.18+R()*.4,.23,R()*6.28);if(major&&R()<.75)onGround(x,z,()=>debris(x,z,2+severity*3,2+severity*3,2+Math.floor(severity*5)));}}}
 // Illustrative response assets share the incident seed but are independent of architecture.
 const reserved=[],occupied=[];
 const openGround=(x,z,margin=.7)=>Math.abs(x)<half-4&&Math.abs(z)<half-4&&x<coast-(kind==='coastal'?8:3)&&!waterAt(x,z,margin+1)&&(!reliefTerrain||slopeAt(x,z)<(margin>3?.18:.58))&&!footprints.some(b=>Math.abs(x-b.x)<b.w/2+margin&&Math.abs(z-b.z)<b.d/2+margin)&&!siteObstacles.some(b=>Math.abs(x-b.x)<b.w/2+margin&&Math.abs(z-b.z)<b.d/2+margin)&&!trees.some(t=>Math.hypot(x-t.x,z-t.z)<t.r+margin);
 const free=(x,z,margin=1.1)=>openGround(x,z,margin)&&!reserved.some(b=>Math.hypot(x-b.x,z-b.z)<b.rad+margin)&&!occupied.some(b=>Math.hypot(x-b.x,z-b.z)<margin);
 function locate(x,z,margin,max=half*2){if(free(x,z,margin))return {x,z};for(let rad=2;rad<=max;rad+=2){const steps=Math.max(16,Math.ceil(rad*1.9));for(let j=0;j<steps;j++){const a=(j+.25)*Math.PI*2/steps,xx=x+Math.cos(a)*rad,zz=z+Math.sin(a)*rad;if(free(xx,zz,margin))return{x:xx,z:zz};}}return null;}
 // A single low-poly asset is assembled from beveled and curved reusable primitives.
 // These are visual props only; no real equipment specifications or tactical simulation.
 function local(x,y,z,yaw){const c=Math.cos(yaw),q=Math.sin(yaw);return(g,k,lx,ly,lz,w,h,d,ry=0,rz=0,rx=0)=>part(g,k,x+lx*c+lz*q,y+ly,z-lx*q+lz*c,w,h,d,yaw+ry,rz,rx);}
 function truck(x,z,yaw,transport){
  const l=local(x,walkHeightAt(x,z),z,yaw),L=transport?7.3:5.7;
  l('box','shadow',0,.13,0,3.2,.05,L+.6);l('box','boots',0,.70,0,2.3,.60,L*.94);
  for(const side of [-1,1])for(const az of transport?[-2.35,.85,2.35]:[-1.8,1.8]){
   l('cyl','tyre',side*1.15,.55,az,1.08,.48,1.08,0,Math.PI/2);
   l('cyl','steel',side*1.40,.55,az,.52,.12,.52,0,Math.PI/2);
  }
  l('hull','olive',0,1.30,-L*.32,2.35,1.12,L*.38,Math.PI);
  l('hull','uniform',0,2.10,-L*.22,2.27,1.20,2.03,Math.PI);
  l('box','visor',0,2.22,-L*.22-1.00,1.89,.45,.10,0,0,-.18);
  for(const side of [-1,1]){
   l('box','glass',side*1.145,2.20,-L*.23,.10,.46,1.16);
   l('box','steel',side*1.21,1.67,-L*.14,.08,.11,.30);
   l('box','amber',side*1.22,1.32,-L*.22,.08,.13,.83);
   l('box','boots',side*1.34,.91,-L*.20,.26,.14,.85);
   l('box','light',side*.82,1.37,-L*.48,.41,.23,.10);
   l('box','steel',side*1.03,1.27,-L*.49,.14,.18,.32);
  }
  if(transport){
   l('box','olive',0,1.47,L*.15,2.45,.43,L*.60);
   l('box','vest',0,2.10,L*.17,2.38,1.52,L*.57);
   l('gable','uniform',0,2.92,L*.17,2.39,.40,L*.58);
   for(const side of [-1,1])for(let j=0;j<4;j++)l('box','steel',side*1.205,2.05,-.60+j*.99,.07,1.42,.08);
   l('box','boots',0,1.92,L*.46,1.56,1.14,.12);
  }else{
   l('hull','olive',0,1.91,L*.11,2.55,1.50,L*.65);
   l('box','seal',0,2.72,L*.13,1.84,.12,L*.39);
   l('cyl','steel',0,2.83,L*.13,1.02,.17);
   for(const side of [-1,1]){l('box','visor',side*1.25,2.05,L*.16,.09,.28,1.18);l('box','steel',side*1.30,1.55,L*.18,.12,.21,L*.46);}
  }
  l('box','boots',0,1.07,-L*.51,2.36,.24,.23);
  l('box','light',-.84,1.45,L*.49,.23,.18,.10);l('box','red',.84,1.45,L*.49,.23,.18,.10);
  vehicles.push({kind:transport?'Transport truck':'Armoured truck',x,z,y:walkHeightAt(x,z),yaw});
 }
 function boat(x,z,yaw,transport){
  const l=local(x,.07,z,yaw),L=transport?22:17,W=transport?6.6:5.1;
  l('hull','navy',0,.58,0,W,1.4,L);l('hull','steel',0,1.25,0,W*.91,.24,L*.92);
  l('hull','white',0,2.30,-L*.20,W*.63,2.0,L*.23);
  l('box','visor',0,2.89,-L*.325,W*.54,.46,.12);
  for(const side of [-1,1]){
   l('box','glass',side*W*.32,2.87,-L*.20,.10,.46,L*.16);
   l('box','rail',side*W*.42,1.82,L*.12,.10,.09,L*.63);
   for(let q=0;q<6;q++)l('box','rail',side*W*.42,1.57,-L*.17+q*L*.11,.08,.55,.08);
   l('box','amber',side*W*.47,1.12,-L*.12,.06,.16,L*.46);
  }
  l('box','roof',0,3.35,-L*.20,W*.67,.18,L*.25);l('cyl','steel',0,4.16,-L*.19,.14,1.6);
  l('box','steel',0,4.78,-L*.19,1.55,.10,.12);
  l('cyl','white',0,4.18,-L*.19,.62,.27);
  for(const side of [-1,1])l('cyl','orange',side*W*.36,1.86,-L*.05,.62,.22,.62,0,Math.PI/2);
  l('box','seal',0,1.51,L*.38,W*.55,.13,L*.13);
  vehicles.push({kind:transport?'Maritime transport':'Military patrol boat',x,z,y:0,yaw});
  return {x,z,yaw,W,L,deck:1.45};
 }
 function helicopter(x,y,z,yaw){
  const l=local(x,y,z,yaw);
  l('sphere','olive',0,0,0,2.85,2.65,6.7);l('sphere','visor',0,.28,-2.14,2.65,1.75,2.35);
  l('box','uniform',0,-.58,.36,2.28,1.08,3.8);l('sphere','olive',0,.64,2.11,1.35,1.28,2.8);
  l('box','olive',0,.66,4.70,.63,.78,4.6,0,0,-.05);l('box','olive',0,1.35,6.85,.21,1.83,1.15,0,0,.12);
  for(const side of [-1,1]){
   l('box','glass',side*1.32,.18,-.21,.12,.74,1.8);
   l('box','amber',side*1.43,-.36,.67,.06,.13,1.2);
   l('box','steel',side*1.39,-1.18,0,.15,.17,4.58);for(const a of [-1,1])l('box','steel',side*1.0,-.94,a*1.32,.16,.76,.15,0,side*.40);
   l('box','olive',side*.85,1.02,.41,.75,.70,1.78);
  }
  l('cyl','steel',0,1.63,.16,.24,.68);l('cyl','boots',0,1.97,.16,.59,.20);
  l('box','boots',0,2.12,.16,13.8,.09,.38,.22);l('box','boots',0,2.15,.16,.38,.09,13.8,.22);
  l('cyl','steel',.13,1.46,6.95,.39,.18,.39,0,Math.PI/2);l('box','boots',.28,1.46,6.95,.07,2.0,.23,0,0,.39);
  l('box','boots',.28,1.46,6.95,.07,.23,2.0,0,0,.39);
  vehicles.push({kind:'KDC helicopter',x,z,y,yaw});
 }
 // One clean 3D map symbol per modelled individual, at human scale.
 function member(p,index,x,z,y,yaw,recovery=false){
  const l=local(x,y,z,yaw),id=p.id+'-'+String(index+1).padStart(3,'0'),m={id,name:(recovery?(p.isKES?'KES':'Recovery'):'KDC')+' member '+String(index+1).padStart(2,'0'),unit:p.name,unitId:p.id,x,z,y,yaw,kind:recovery?'recovery-member':'member',source:'Illustrative personnel placement; identity and position not recorded'};
  (recovery?recoveryMembers:members).push(m);
  l('cyl',recovery?'kesMarker':'kdcMarker',0,.065,0,1.05,.05,1.05);
  l('cyl',recovery?'kesCharcoal':'kdcEdge',0,.115,0,.81,.06,.81);
  l('pawn',recovery?'kesEdge':'kdcEdge',0,.19,0,.77,1,.94);
  l('pawn',recovery?'kesPawn':'kdcPawn',0,.20,-.012,.68,.96,1.04);
  l('sphere',recovery?'kesEdge':'kdcEdge',0,1.79,0,.61,.61,.61);
  l('sphere',recovery?'kesIvory':'kdcPawn',0,1.79,-.024,.51,.51,.53);
 }
 // Visual grouping only: small symbolic squads distributed around the fictional scene.
 // The arrangements are illustrative and do not represent real deployment practices.
 const allGround=[];
 function reserveFormation(p,shape,yaw,nearBuilding=false){
  const c=Math.cos(yaw),sn=Math.sin(yaw);
  const slots=(x,z)=>shape.map(a=>({...a,x:x+a.lx*c+a.lz*sn,z:z-a.lx*sn+a.lz*c}));
  function accept(x,z){const list=slots(x,z);for(const a of list){if(!openGround(a.x,a.z,a.margin)||allGround.some(b=>Math.hypot(a.x-b.x,a.z-b.z)<b.margin+a.margin+.18))return null;}return list;}
  function wallDistance(x,z){let d=Infinity;for(const b of footprints)d=Math.min(d,Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2)));return d;}
  let fallback=null;
  // Find open display space near each group’s illustrative target. Prefer varied surroundings.
  for(let rad=0;rad<=half*2;rad+=2){const steps=Math.max(1,Math.ceil(rad*1.6));
   for(let j=0;j<steps;j++){const a=(j+.5)*Math.PI*2/steps,x=p.x+rad*Math.cos(a),z=p.z+rad*Math.sin(a),list=accept(x,z);if(!list)continue;
    const q={x,z,slots:list,yaw};if(!fallback)fallback=q;
    if(!nearBuilding||wallDistance(x,z)<7)return q;
   }if(fallback&&rad>=12)return fallback;
  }
  return fallback;
 }
 function placeRank(p,q,groupIndex=null){
  formations.push({unitId:p.id,yaw:q.yaw,x:q.x,z:q.z,groupIndex,slots:q.slots.map(a=>({...a}))});
  for(const a of q.slots){allGround.push(a);if(a.kind==='vehicle'){batchLayer='vehicles';truck(a.x,a.z,q.yaw,a.index!==0);vehicles[vehicles.length-1].unitId=p.id;}else{batchLayer='personnel';member(p,a.index,a.x,a.z,walkHeightAt(a.x,a.z)+.08,q.yaw);members[members.length-1].unit=p.name+' · '+(q.label||'modelled squad '+(groupIndex+1));}}
 }
 function groundRank(p){
  const unitIndex=S.positions.indexOf(p),phase=(S.seed%360)*Math.PI/180+unitIndex*1.05;
  // Military structure: a command section behind a cordon of eight-person squads (two four-person fire teams in echelon), all facing the incident.
  const hq=p.count>=12?2:0,rest=p.count-hq,squads=Math.max(1,Math.ceil(rest/8)),base=Math.floor(rest/squads),extra=rest%squads;
  const lineR=clamp(Math.max(24+severity*20+(unitIndex%3)*9,width*.95+18+(unitIndex%3)*8),22,Math.max(24,half-30));
  let index=0,first=null,g=0;
  const place=(target,shape,label,nearB)=>{const yaw=Math.atan2(fall.x-target.x,fall.z-target.z),q=reserveFormation(target,shape,yaw,nearB)||reserveFormation(target,shape,yaw+Math.PI/2);if(!q)throw Error('No open squad display surface: '+r.id);q.label=label;placeRank(p,q,g++);if(!first)first=q;};
  const at=(ang,rad)=>({x:clamp(fall.x+Math.cos(ang)*rad,-half+9,Math.min(half-9,coast-12)),z:clamp(fall.z+Math.sin(ang)*rad,-half+9,half-9)});
  for(let s=0;s<squads;s++){
   const n=base+(s<extra?1:0),tm=Math.ceil(n/2),shape=[];
   for(let j=0;j<n;j++){const team=j<tm?0:1,k=team?j-tm:j,rank=k?Math.ceil(k/2):0;shape.push({kind:'member',index:index++,lx:(team?4.2:-4.2)+(k?(k%2?1:-1)*rank*1.7:0),lz:(k?-rank*1.5:0)+(k===0&&!team?.9:0),margin:.62});}
   place(at(phase+(s-(squads-1)/2)*(18/lineR),lineR),shape,'modelled squad '+(s+1)+' · fire teams A/B',s%3===1&&footprints.length>0);
  }
  if(hq)place(at(phase,lineR+17),[{kind:'vehicle',index:0,lx:0,lz:-3.2,margin:3.8},{kind:'member',index:index++,lx:-2.8,lz:-.6,margin:.62},{kind:'member',index:index++,lx:2.8,lz:-.6,margin:.62}],'command section',false);
  p.x=first.x;p.z=first.z;p.yaw=first.yaw;p.squadCount=squads+(hq?1:0);
  if(r.training&&p.id==='unit-0'){const available=members.filter(m=>m.unitId===p.id);for(let j=0;j<r.training.members.length;j++){const m=available[j];if(m){m.name=r.training.members[j].name;m.unit=r.training.squad;m.source='Named recruit in optional post-enlistment example; position modelled';}}const trainer=available[r.training.members.length];if(trainer){trainer.name=r.training.trainer;trainer.unit='Training · supervising instructor';trainer.source='Supervising instructor in optional field report; position modelled';}}
  const num=2+(p.count>=40?1:0),shape=Array.from({length:num},(_,j)=>({kind:'vehicle',index:j,lx:0,lz:(j-(num-1)/2)*9.4,margin:4.0}));
  const target={x:clamp(first.x+Math.cos(phase+.7)*11,-half+8,Math.min(half-8,coast-12)),z:clamp(first.z+Math.sin(phase+.7)*11,-half+8,half-8)};
  let q=reserveFormation(target,shape,first.yaw)||reserveFormation(target,shape,first.yaw+Math.PI/2);
  if(!q){const row=shape.map((a,i)=>({...a,lx:(i-(num-1)/2)*8.5,lz:0}));q=reserveFormation(target,row,first.yaw);}
  if(q)placeRank(p,q);else for(let j=0;j<num;j++){const one={...shape[j],lx:0,lz:0};const a=reserveFormation(target,[one],first.yaw);if(a)placeRank(p,a);}
 }
 // Maritime groups are displayed aboard aligned vessels. No personnel stand on water.
 const maritimeOnly=kind==='offshore'||kind==='coastal'&&r.before_landfall===true;
 const waterFree=(x,z)=>Math.abs(z)<half-12&&Math.abs(x)<half-5&&(kind!=='coastal'||x>coast+6)&&!vehicles.some(v=>/boat|Maritime/.test(v.kind)&&Math.abs(x-v.x)<9&&Math.abs(z-v.z)<25);
 function navalSlot(x,z){if(waterFree(x,z))return{x,z};for(let rad=4;rad<=half*2;rad+=4)for(let i=0;i<16;i++){const a=i*Math.PI/8,xx=x+rad*Math.cos(a),zz=z+rad*Math.sin(a);if(waterFree(xx,zz))return{x:xx,z:zz};}return null;}
 const shipCount=S.positions.length;
 for(const [i,p] of S.positions.entries()){
  if(maritimeOnly){
   const columns=kind==='coastal'?(coast>65?1:2):3,col=i%columns,row=Math.floor(i/columns),rows=Math.ceil(shipCount/columns),x=kind==='coastal'?Math.min(half-10,coast+16+col*21): (col-(Math.min(columns,shipCount)-1)/2)*22,z=clamp(fall.z+(row-(rows-1)/2)*30,-half+22,half-22),yaw=0;
   batchLayer='vehicles';const b=boat(x,z,yaw,true);vehicles[vehicles.length-1].unitId=p.id;p.x=x;p.z=z;p.deckY=b.deck;p.yaw=yaw;
   batchLayer='personnel';const cols=5,rankRows=Math.ceil(p.count/cols),slots=[];
   for(let j=0;j<p.count;j++){const lx=((j%cols)-(cols-1)/2)*.95,lz=-b.L*.02+Math.floor(j/cols)*Math.min(1.05,b.L*.39/Math.max(1,rankRows-1)),wx=b.x+lx,wz=b.z+lz;member(p,j,wx,wz,b.deck,yaw);slots.push({kind:'member',x:wx,z:wz,row:Math.floor(j/cols),col:j%cols});}
   formations.push({unitId:p.id,yaw,x,z,slots,maritime:true});
  }else groundRank(p);
 }
 batchLayer='vehicles';
 if(S.positions.length){
  if(kind==='coastal'||kind==='offshore'){
   const x=kind==='coastal'?coast+32:clamp(fall.x+42,-half+14,half-14),z=clamp(fall.z-42,-half+20,half-20);
   // Aligned naval display group, with a separate patrol vessel.
   const q=navalSlot(x,z);if(q)boat(q.x,q.z,0,false);
   if(kind==='coastal'&&!maritimeOnly){const a=navalSlot(coast+17,clamp(fall.z+20,-half+20,half-20));if(a)boat(a.x,a.z,0,true);}
  }
  const aerialCount=severity>.67?2:1;
  for(let j=0;j<aerialCount;j++){const x=clamp(fall.x-30-j*20,-half+15,half-15),z=clamp(fall.z+30,-half+15,half-15);helicopter(x,Math.max(32,Math.max(heightAt(x,z),heightAt(x-8,z),heightAt(x+8,z),heightAt(x,z-8),heightAt(x,z+8))+26)+j*2,z,0);}
 }
 // Post-clearance civilian phase, based on the archive's recorded recovery authority.
 // A missing authority must not be silently replaced by KES.
 const authority=r.recovery_authority||null,isKES=!!authority&&/Kaid[oō]|\bKES\b/i.test(authority),recovery={available:!!authority&&!S.historical&&r.outcome==='neutralised',authority,isKES,members:recoveryMembers,vehicles:recoveryVehicles,point:null};
 if(recovery.available){
  const workerCount=Math.min(40,6+Math.round(severity*8)*3+Math.round(FT*8));
  const p={id:'recovery',kind:'recovery',name:isKES?'KES · recovery team':authority,source:'Recorded recovery authority; illustrative post-clearance workforce',count:workerCount,isKES};
  batchLayer='recovery';
  function recoveryTruck(x,z,yaw,containment){
   const l=local(x,walkHeightAt(x,z),z,yaw),L=containment?7.8:5.4;
   l('box','kesCharcoal',0,.72,0,2.3,.55,L*.94);
   for(const side of [-1,1])for(const az of containment?[-2.6,.85,2.65]:[-1.6,1.6]){
    l('cyl','tyre',side*1.15,.54,az,1.02,.46,1.02,0,Math.PI/2);l('cyl','steel',side*1.40,.54,az,.50,.12,.50,0,Math.PI/2);
   }
   l('hull','kesIvory',0,1.78,-L*.28,2.36,1.64,2.35,Math.PI);
   l('box','visor',0,2.11,-L*.28-1.16,1.93,.52,.12);
   l('box','kesOrange',0,1.19,0,2.47,.40,L);
   l('box','kesIvory',0,2.04,L*.17,2.36,1.55,L*.56);
   l('box','kesOrange',0,2.87,L*.17,2.41,.15,L*.57);
   for(const side of [-1,1]){l('box','kesOrange',side*1.19,1.91,L*.17,.09,.28,L*.48);l('box','glass',side*1.19,2.13,-L*.28,.09,.43,.93);l('box','light',side*.85,1.33,-L*.5,.33,.20,.12);}
   if(containment){for(let j=0;j<4;j++)l('box','steel',0,2.88,-.3+j*.88,2.40,.07,.12);}
   else {l('cyl','kesOrange',0,3,-L*.27,.23,.18);l('box','steel',0,2.86,L*.17,1.45,.15,1.9);if(severity>.35){l('cyl','kesOrange',0,3.15,L*.17,.65,.45);l('box','kesOrange',0,3.67,L*.17,.28,1.25,.30,0,0,-.5);l('box','steel',0,4.24,L*.17+.65,.22,.25,1.65,0,0,-.15);l('box','steel',0,3.88,L*.17+1.43,.09,.6,.09);l('box','kesCharcoal',0,3.55,L*.17+1.43,.22,.13,.22);}}
   recoveryVehicles.push({kind:containment?'Sealed biological transport':severity>.35?'Recovery support / lifting vehicle':'Recovery support vehicle',x,z,y:walkHeightAt(x,z),yaw});
  }
  function recoveryBoat(x,z,yaw){
   const l=local(x,.07,z,yaw);l('hull','kesCharcoal',0,.58,0,6.5,1.4,20);l('hull','kesIvory',0,1.25,0,5.9,.25,18.7);l('hull','kesIvory',0,2.35,-4.3,4,1.9,4.8);l('box','visor',0,2.91,-6.6,3.6,.46,.11);
   for(const side of [-1,1]){l('box','kesOrange',side*3.0,1.1,0,.12,.28,15);l('box','rail',side*2.6,1.78,1,.1,.10,13);}
   l('box','kesOrange',0,3.35,-4.3,4.2,.17,5);l('cyl','steel',0,4.1,-4.2,.16,1.55);l('box','kesIvory',0,2.05,4.8,3.3,1.1,3.7);
   l('box','kesOrange',0,2.69,4.8,3.45,.17,3.8);recoveryVehicles.push({kind:'Biological recovery vessel',x,z,y:0,yaw});return 1.46;
  }
  if(maritimeOnly){
   const x=kind==='coastal'?coast+20:clamp(fall.x+12,-half+18,half-18),z=clamp(fall.z+9,-half+22,half-22),yaw=0,deck=recoveryBoat(x,z,yaw);
   p.x=x;p.z=z;p.deckY=deck;
   for(let j=0;j<workerCount;j++)member(p,j,x+(j%4-1.5)*1.05,z-1+Math.floor(j/4)*1.05,deck,yaw,true);
  }else{
   // Recovery is a different phase; its display may reuse the cleared KDC staging area.
   const clear=(x,z,m)=>openGround(x,z,m);
   function near(x,z,m){if(clear(x,z,m))return{x,z};for(let rad=2;rad<=half*2;rad+=2)for(let i=0;i<32;i++){const a=i*Math.PI/16,xx=x+rad*Math.cos(a),zz=z+rad*Math.sin(a);if(clear(xx,zz,m))return{x:xx,z:zz};}return null;}
   const q=near(fall.x,fall.z,4);if(!q)throw Error('No recovery surface: '+r.id);p.x=q.x;p.z=q.z;
   const l=local(q.x,walkHeightAt(q.x,q.z)+.06,q.z,0),scale=1+severity*2;
   // Sealed biological material and portable barriers, not a graphic carcass.
   l('box','kesCharcoal',0,.10,0,scale*2.5,.12,scale*1.8);l('box','kesIvory',0,.68*scale,0,scale*2.1,scale*1.15,scale*1.25);l('box','kesOrange',0,1.27*scale,0,scale*2.18,.13,scale*1.31);
   for(const side of [-1,1]){l('box','kesOrange',side*scale*1.10,.68*scale,0,.1,scale*.42,scale*1.30);l('box','steel',0,.22,side*scale*.78,scale*2.25,.16,.15);}
   const used=[{x:q.x,z:q.z,rad:scale*1.4}];
   const available=(x,z,m)=>clear(x,z,m)&&!used.some(a=>Math.hypot(x-a.x,z-a.z)<m+a.rad);
   function reserve(x,z,m){for(let rad=0;rad<=half*2;rad+=2)for(let i=0;i<32;i++){const a=i*Math.PI/16,xx=x+rad*Math.cos(a),zz=z+rad*Math.sin(a);if(available(xx,zz,m)){used.push({x:xx,z:zz,rad:m});return{x:xx,z:zz};}}return null;}
   for(let j=0;j<2+(severity>.6?1:0);j++){const a=reserve(q.x+10+j*8,q.z+6,4.2);if(a)recoveryTruck(a.x,a.z,0,j===0);}
   for(let j=0;j<workerCount;j++){const a=reserve(q.x+Math.cos(j*2.4)*5,q.z+Math.sin(j*2.4)*5,.60);if(!a)throw Error('No recovery worker surface: '+r.id);member(p,j,a.x,a.z,walkHeightAt(a.x,a.z)+.08,0,true);}
   // Orange containment cordon, removable with the recovery layer.
   for(const dx of [-3.5,3.5])for(const dz of [-3.5,3.5]){if(clear(q.x+dx,q.z+dz,.25)){onGround(q.x+dx,q.z+dz,()=>{cyl('kesOrange',q.x+dx,.55,q.z+dz,.16,1.1);box('kesIvory',q.x+dx,1.12,q.z+dz,.24,.18,.24);});}}
  }
  recovery.point=p;
 }
 batchLayer='environment';
 // Layers that the phase timeline fades (personnel, vehicles, recovery) own their materials, so fading them never touches the static scene.
 const layerMats={},layerMat=(l,k)=>l==='environment'?mat(k):(layerMats[l+'|'+k]||(layerMats[l+'|'+k]=mat(k).clone()));
 // Instanced meshes limit draw calls; subtle per-instance material tint makes surfaces less uniform.
 const tint=new T.Color();for(const {g,k,items,layer} of batches.values()){
  const mesh=new T.InstancedMesh(G[g],layerMat(layer,k),items.length);mesh.name=layer+' / '+g+' / '+k;mesh.castShadow=!['asphalt','street','paint','yellow','foam','water','earth','grass2','gravel','shadow','walk','curb','kdcMarker','kesMarker','burnt'].includes(k);mesh.receiveShadow=!['kdcMarker','kesMarker'].includes(k);
  const C=rng(hash(r.id+'|'+layer+'|'+g+'|'+k));
  items.forEach((a,i)=>{dummy.position.set(a[0],a[1],a[2]);dummy.scale.set(a[3],a[4],a[5]);dummy.rotation.set(a[8],a[6],a[7]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   if(layer==='environment'&&!['paint','yellow','foam','water'].includes(k)){const v=.86+C()*.14;tint.setRGB(v,v,v);mesh.setColorAt(i,tint);}
  });mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
  (layer==='personnel'?personnelLayer:layer==='vehicles'?vehicleLayer:layer==='recovery'?recoveryLayer:objects).add(mesh);
  if(layer==='personnel'&&g==='cyl'&&k==='kdcMarker'){mesh.userData.members=members;hitMeshes.push(mesh);}if(layer==='recovery'&&g==='cyl'&&k==='kesMarker'){mesh.userData.members=recoveryMembers;recoveryHitMeshes.push(mesh);}
 }
 const ring=(x,z,radius,color,opacity=.85,y=.23)=>{
  const g=new T.RingGeometry(Math.max(.1,radius-.35),radius,64);g.rotateX(-Math.PI/2);const a=g.attributes.position;
  for(let i=0;i<a.count;i++)a.setY(i,walkHeightAt(x+a.getX(i),z+a.getZ(i))+y);g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthWrite:false}));m.position.set(x,0,z);return m;
 };
 // Distance along the route (0 at emergence, 1 at the neutralisation point); the phase timeline reveals the route and its damage along it.
 const cum=[0];for(let i=1;i<route.length;i++)cum[i]=cum[i-1]+Math.hypot(route[i].x-route[i-1].x,route[i].z-route[i-1].z);const routeTotal=cum[cum.length-1]||1;
 const late=m=>{m.userData.frac=1;m.userData.fade=true;return m;};
 if(S.damage){const zone=new T.Group();for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z;
  const L=Math.hypot(dx,dz)||1,n=Math.max(1,Math.ceil(L/2)),p=[],ix=[],factor=S.structuralDamage?1.7:.375,cols=Math.max(4,Math.min(80,Math.ceil(Math.max(a.width,b.width)*factor*2/2)));
  for(let j=0;j<=n;j++){const t=j/n,w=(a.width+(b.width-a.width)*t)*factor;for(let k=0;k<=cols;k++){const v=(2*k/cols-1)*w,x=a.x+dx*t-dz/L*v,z=a.z+dz*t+dx/L*v;p.push(x,surfaceAt(x,z)+.09,z);}}
  for(let j=0;j<n;j++)for(let k=0;k<cols;k++){const q=j*(cols+1)+k;const ids=[q,q+cols+1,q+1,q+1,q+cols+1,q+cols+2];if(natural&&ids.some(i=>waterAt(p[i*3],p[i*3+2])))continue;ix.push(...ids);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const area=new T.Mesh(g,new T.MeshBasicMaterial({color:0xed704f,transparent:true,opacity:(S.structuralDamage?.22:.12)*(a.energy+b.energy)/2,side:T.DoubleSide,depthWrite:false}));area.userData.frac=(cum[i-1]+cum[i])/2/routeTotal;area.userData.fade=true;zone.add(area);}
  zone.add(late(ring(fall.x,fall.z,Math.max(1.8,width*1.35),0xff8c5f,.85)));if(S.structuralDamage&&width>12)zone.add(late(ring(fall.x,fall.z,width*2.2,0xff8c5f,.36)));damageLayer.add(zone);
 if(S.structuralDamage&&FT>=.45){const RR=rng(hash(r.id+'|devastation')),dg=new T.Group(),dark=new T.MeshBasicMaterial({color:0x140c0a,transparent:true,opacity:.82,depthWrite:false}),glow=new T.MeshBasicMaterial({color:0xff6a1f,transparent:true,opacity:.92}),hot=new T.MeshBasicMaterial({color:0xffc247}),smoke=new T.MeshBasicMaterial({color:0x2a2a2d,transparent:true,opacity:.38,depthWrite:false});
  const spot=()=>{const k=1+Math.floor(RR()*(route.length-1)),a=route[k-1],b=route[k],t=RR(),sp=Math.max(width,10)*(RR()-.5)*1.3,dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1;return{x:a.x+dx*t-dz/L*sp,z:a.z+dz*t+dx/L*sp,frac:(cum[k-1]+L*t)/routeTotal};};
  for(let i=0;i<Math.round(4+FT*FT*30);i++){const p=spot();if(p.x>coast||waterAt(p.x,p.z,2))continue;const m=new T.Mesh(new T.CircleGeometry(2.5+RR()*(3+FT*FT*14),24),dark);m.rotation.x=-Math.PI/2;m.position.set(p.x,surfaceAt(p.x,p.z)+.14,p.z);m.userData.frac=p.frac;dg.add(m);}
  for(let i=0;i<Math.round(8+FT*FT*FT*90);i++){const p=spot();if(p.x>coast||waterAt(p.x,p.z,2))continue;const h=2+RR()*(3+FT*FT*8),y=surfaceAt(p.x,p.z),fl=new T.Mesh(new T.ConeGeometry(h*.34,h,7),glow);fl.position.set(p.x,y+h/2,p.z);fl.userData.ph=RR()*6.28;fl.userData.frac=p.frac;fl.userData.pop=true;dg.add(fl);fireFlames.push(fl);
   const c=new T.Mesh(new T.ConeGeometry(h*.17,h*.62,6),hot);c.position.set(p.x,y+h*.31,p.z);c.userData.frac=p.frac;c.userData.pop=true;dg.add(c);
   if(RR()<.38+FT*.3){const sm=new T.Mesh(new T.CylinderGeometry(h*.5,h*1.1,h*(5+RR()*7),10,1,true),smoke);sm.position.set(p.x,y+h*3.2,p.z);sm.userData.frac=p.frac;sm.userData.pop=true;dg.add(sm);}}
  if(FT>=.6)for(let i=1;i<=3;i++)zone.add(late(ring(fall.x,fall.z,width*(1.2+i*.9),0xff8c5f,.3/i)));
  damageLayer.add(dg);}
 }
 // Separate route overlay: visible in minor incidents even if there is no structural damage.
 // Draw a translucent underlay plus an arrowed dashed route on top of geometry for analytical readability.
 if(!S.historical){
  const pts=[];for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.5));for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;pts.push(new T.Vector3(x,.30+walkHeightAt(x,z),z));}}const path=new T.BufferGeometry().setFromPoints(pts),line=new T.Line(path,new T.LineDashedMaterial({color:0xffb05a,dashSize:2.2,gapSize:1.4,transparent:true,opacity:.95,depthTest:natural,depthWrite:false}));
  line.computeLineDistances();line.renderOrder=7;routeLayer.add(line);
  for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L<.01)continue;
   const angle=Math.atan2(dx,dz),arrowShape=new T.Shape();arrowShape.moveTo(-.8,-.8);arrowShape.lineTo(0,1.15);arrowShape.lineTo(.8,-.8);arrowShape.lineTo(0,-.25);arrowShape.closePath();
   const ax=a.x+dx*.55,az=a.z+dz*.55,g=new T.ShapeGeometry(arrowShape);g.rotateZ(Math.PI+angle);g.rotateX(-Math.PI/2);const at=g.attributes.position;for(let j=0;j<at.count;j++){const x=ax+at.getX(j),z=az+at.getZ(j);at.setXYZ(j,x,walkHeightAt(x,z)+.36,z);}g.computeVertexNormals();g.computeBoundingSphere();const arrow=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffc075,side:T.DoubleSide,transparent:true,opacity:.92,depthTest:natural,depthWrite:false}));arrow.renderOrder=8;arrow.userData.frac=(cum[i-1]+L*.55)/routeTotal;routeLayer.add(arrow);
  }
 }
 // Occasional partly submerged wreck silhouettes, explicitly modelled and not an archived sinking.
 const wreckMarkers=[];
 if(S.wrecks){
  const used=[];
  for(let j=0;j<S.wrecks;j++){
   const a=route[Math.min(route.length-1,Math.floor((j+1)*route.length/(S.wrecks+1)))];let q=null;
   for(let k=0;k<40;k++){const t=k*Math.PI*.38,dist=5+k*.55,x=clamp(a.x+Math.cos(t)*dist,-half+15,half-15),z=clamp(a.z+Math.sin(t)*dist,-half+15,half-15);if(!vehicles.some(v=>Math.hypot(v.x-x,v.z-z)<20)&&!used.some(v=>Math.hypot(v.x-x,v.z-z)<17)){q={x,z};break;}}
   if(!q)continue;used.push(q);
   const yaw=Math.atan2(fall.x-route[0].x,fall.z-route[0].z)+j*.8,group=new T.Group(),material=new T.MeshStandardMaterial({color:0x364953,roughness:.95}),deckMat=new T.MeshStandardMaterial({color:0x666b66,roughness:1});
   const hull=new T.Mesh(G.hull,material);hull.scale.set(5.6,1.5,16);hull.position.y=-.27;group.add(hull);
   const deck=new T.Mesh(G.box,deckMat);deck.scale.set(3.6,.45,7.2);deck.position.set(0,.66,-1.4);group.add(deck);
   const cabin=new T.Mesh(G.box,material);cabin.scale.set(2.6,1.25,3.4);cabin.position.set(.45,1.18,-2.2);group.add(cabin);
   group.rotation.set(.13,yaw,.42+j*.18);group.position.set(q.x,-.33,q.z);group.userData.frac=.92;group.userData.pop=true;damageLayer.add(group);
   const outline=ring(q.x,q.z,9,0xe6ad83,.65,.16);outline.userData.frac=.92;outline.userData.fade=true;damageLayer.add(outline);
   wreckMarkers.push({...q,id:'wreck-'+j,kind:'wreck',name:'Modelled submerged vessel',source:'Illustrative maritime damage only; vessel loss / sinking not established by the public record'});
  }
 }
 const markers=[S.point,...(!S.historical?[S.emergence]:[]),...wreckMarkers,...S.positions,...(recovery.point?[recovery.point]:[])];
 for(const p of markers){
  const color=p.kind==='fall'?0xffb74d:p.kind==='emergence'?0xf2e6a2:p.kind==='wreck'?0xe6ad83:p.kind==='recovery'?0xf0a052:0x65d0e8,y=(p.deckY||walkHeightAt(p.x,p.z))+(p.kind==='fall'?2.8:2.4);
  // Group labels summarize the individual modelled members; each member has a selectable footprint.
  const group=new T.Group();(p.kind==='recovery'?recoveryLayer:p.kind==='emergence'?routeLayer:p.kind==='wreck'?damageLayer:markerLayer).add(group);p.object=group;const outline=ring(p.x,p.z,p.kind==='fall'?Math.max(2.5,Math.min(5.5,width*.65)):3.1,color,.93,.32+(p.deckY||0));if(p.kind==='fall'){outline.material.depthTest=false;outline.renderOrder=9;}group.add(outline);
  const stem=new T.Mesh(new T.CylinderGeometry(.10,.10,p.kind==='fall'?2.8:2.4,8),new T.MeshBasicMaterial({color,transparent:true,opacity:.8}));stem.position.set(p.x,(p.deckY||walkHeightAt(p.x,p.z))+(p.kind==='fall'?1.4:1.2),p.z);group.add(stem);
  const pin=new T.Mesh(new T.OctahedronGeometry(p.kind==='fall'?.75:.52),new T.MeshBasicMaterial({color}));pin.position.set(p.x,y,p.z);group.add(pin);
  p.anchor=new T.Vector3(p.x,y+1.4,p.z);
 }
 for(const [key,p] of terrainPatches){const m=surfaceMesh('Terrain-conforming '+key,mat(key),p.positions,p.indices);if(m)m.material.side=T.DoubleSide;}
 const framePoints=[];
 function extent(x,z,w,d,h=0,y=0){for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2]){framePoints.push([x+dx,y,z+dz]);if(h>0)framePoints.push([x+dx,y+h,z+dz]);}}
 if(!S.sea){extent(0,0,half*2,half*2);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)framePoints.push([i*half/2,heightAt(i*half/2,j*half/2),j*half/2]);}
 for(const b of footprints)extent(b.x,b.z,b.w+1,b.d+1,b.h+3,b.baseY||0);
 for(const p of route)extent(p.x,p.z,Math.max(4,width*2.2),Math.max(4,width*2.2));
 for(const p of vehicles){const aircraft=p.kind==='KDC helicopter',water=/boat|Maritime/.test(p.kind);extent(p.x,p.z,aircraft?16:water?24:9,aircraft?16:water?24:9,aircraft?5:water?6:3,Math.max(0,p.y-(aircraft?2:0)));}
 for(const p of markers)extent(p.x,p.z,4,4,5,p.deckY||walkHeightAt(p.x,p.z));
 if(!framePoints.length)extent(0,0,half,half);
 const xs=framePoints.map(p=>p[0]),zs=framePoints.map(p=>p[2]),center=[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...zs)+Math.min(...zs))/2];
 const heights=[];for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++)heights.push(heightAt(i*half/5,j*half/5));
 const reliefRange=Math.max(...heights)-Math.min(...heights);
 let streetStart=null;if(natural){const p=roadPlans.flatMap(a=>a.points).filter(p=>!p.wet&&!p.bridge).sort((a,b)=>Math.hypot(a.x-fall.x,a.z-fall.z-28)-Math.hypot(b.x-fall.x,b.z-fall.z-28))[0];if(p)streetStart=[p.x,p.z];}
 return {...S,design:D,siteFeatures,landUse,streetGrid,ambientMotion:animatedWater.length+ambientProps.length,animateEnvironment,reliefRange,streetStart,walkHeightAt,roadPlans,bridges,slopeAt,wreckCount:wreckMarkers.length,heightAt,waterAt,waterFeatures,xLines,zLines,scene,damageLayer,routeLayer,markerLayer,personnelLayer,vehicleLayer,recoveryLayer,recovery,recoveryHitMeshes,formations,markers,members,vehicles,hitMeshes,framePoints,frameCenter:center,epi:[fall.x,fall.z],counts,maxD:S.sea?100:140,half,footprints,ambient,sun,sky,drawBatches:batches.size};
}

// Keep the orbit distance unchanged; steep terrain can constrain its viewing angle.
export function terrainOrbit(site,tx,tz,theta,phi,dist){
 const y=site.heightAt(tx,tz)+2,position=p=>[tx+dist*Math.sin(p)*Math.sin(theta),y+dist*Math.cos(p),tz+dist*Math.sin(p)*Math.cos(theta)];
 let pos=position(phi);if(!(site.reliefRange>8))return {position:pos,target:[tx,y,tz]};
 for(let i=0;i<18;i++){
  let clear=true;for(let j=1;j<=12;j++){const t=j/12,x=tx+(pos[0]-tx)*t,z=tz+(pos[2]-tz)*t,cy=y+(pos[1]-y)*t;if(cy<site.heightAt(x,z)+1.2){clear=false;break;}}
  if(clear)break;phi=Math.max(.025,phi-.085);pos=position(phi);
 }
 return {position:pos,target:[tx,y,tz]};
}

// Distance required to contain the complete populated site in the camera frustum.
// The unoccupied surrounding terrain plane is deliberately excluded.
export function fitDistance(site,aspect,theta,phi,fov=54){
 const [cx,cz]=site.frameCenter,ct=Math.cos(theta),st=Math.sin(theta),cp=Math.cos(phi),sp=Math.sin(phi);
 const tv=Math.tan(fov*Math.PI/360)*.93,th=tv*Math.max(.3,aspect);
 let result=24;for(const p of site.framePoints){const x=p[0]-cx,y=p[1]-2,z=p[2]-cz,back=x*sp*st+y*cp+z*sp*ct,side=x*ct-z*st,up=-x*cp*st+y*sp-z*cp*ct;
  result=Math.max(result,back+Math.max(Math.abs(side)/th,Math.abs(up)/tv));}
 return Math.max(28,result+1.5);
}

// Close reconstruction browsing: never zoom farther out to fit the district.
// Smaller maritime scenes may use a tighter natural fit. Pan remains available at the limit.
export function zoomLimit(site,aspect,theta,phi,fov=54){
 return Math.min(site.maxD,fitDistance(site,aspect,theta,phi,fov));
}
