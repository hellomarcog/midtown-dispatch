// Compressed Midtown grid. The two playable block cores measure 160 by 90 m on centerlines.
const avenues=[-160,0],streets=[-90,0,90];
const cityBounds={minX:-210,maxX:50,minZ:-140,maxZ:165};
const serviceLane={x:-81,zFrom:0,zTo:90,width:23};
const featuredCorner={x:0,z:90,truckId:48,signalOffset:-12};
function avenueHalf(x){return x===-160?15:12;}
function streetHalf(z){return z===0?9:15;}
function streetDirection(z){return z===0?1:0;}

const cityFixtures=[],sidewalkSurfaces=[],SIDEWALK_HEIGHT=.26;
function raisedSidewalk(left,right,back,front){
 const x=(left+right)/2,z=(back+front)/2,w=right-left,d=front-back;
 box(x,SIDEWALK_HEIGHT/2,z,w,SIDEWALK_HEIGHT,d,0x9c9c90);
 sidewalkSurfaces.push({x,z,halfWidth:w/2,halfDepth:d/2});
}
function sidewalkHeight(x,z){
 return sidewalkSurfaces.some(s=>Math.abs(x-s.x)<s.halfWidth&&Math.abs(z-s.z)<s.halfDepth)?SIDEWALK_HEIGHT:0;
}
function fixture(x,z,w,l){
 const owner={};
 cityFixtures.push({owner,x,z,w,l,a:0,c:1,s:0,ped:false});
 obstacles.push({x,z,w,d:l});
}

// Road markings and frontage continue a little beyond the gates to cover portal approaches.
const groundLeft=cityBounds.minX-20,groundRight=cityBounds.maxX+20;
const groundBack=cityBounds.minZ-20,groundFront=cityBounds.maxZ+20;
const groundWidth=groundRight-groundLeft,groundDepth=groundFront-groundBack;
const groundX=(groundLeft+groundRight)/2,groundZ=(groundBack+groundFront)/2;
box(groundX,-.2,groundZ,groundWidth,.4,groundDepth,0x4c5050);
const texCanvas=document.createElement('canvas');texCanvas.width=128;texCanvas.height=128;const tc=texCanvas.getContext('2d');
for(let y=0;y<128;y++)for(let x=0;x<128;x++){const v=65+Math.floor(rnd()*18);tc.fillStyle=`rgb(${v},${v+2},${v+3})`;tc.fillRect(x,y,1,1);}
const asphalt=new T.CanvasTexture(texCanvas);
asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.set(groundWidth/4.4,groundDepth/4.4);asphalt.colorSpace=T.SRGBColorSpace;
const ground=new T.Mesh(new T.PlaneGeometry(groundWidth,groundDepth),new T.MeshLambertMaterial({map:asphalt}));
ground.rotation.x=-Math.PI/2;ground.position.set(groundX,.012,groundZ);ground.receiveShadow=true;scene.add(ground);

const laneGreen=0x526b60,paint=0xd3d2c1,centerPaint=0xd4b479;
const avenueSpans=[groundBack,...streets.flatMap(z=>[z-20,z+20]),groundFront];
const streetSpans=[groundLeft,...avenues.flatMap(x=>[x-20,x+20]),groundRight];
for(const x of avenues){
 for(let z=groundBack+5;z<groundFront-3;z+=9){
  if(streets.some(s=>Math.abs(s-z)<22))continue;
  const dividers=x===-160?[-5.1,0,5.1]:[1.65,5.15];
  for(const offset of dividers)box(x+offset,.026,z,.13,.018,4,offset===0?centerPaint:paint);
 }
 for(let i=0;i<avenueSpans.length;i+=2){
  const from=avenueSpans[i],to=avenueSpans[i+1];
  const cycleLanes=x===-160?[-13,11]:[10.5];
  for(const offset of cycleLanes)box(x+offset,.024,(from+to)/2,2.5,.016,to-from,laneGreen);
 }
}
for(const z of streets){
 for(let x=groundLeft+5;x<groundRight-3;x+=9){
  if(avenues.some(a=>Math.abs(a-x)<22))continue;
  box(x,.029,z,4,.018,.12,streetDirection(z)?paint:centerPaint);
 }
}
// Westbound bicycles can turn from the service lane across the eastbound carriageway.
const contraFrom=streetSpans[2],contraTo=streetSpans[3];
box((contraFrom+contraTo)/2,.024,-7.5,contraTo-contraFrom,.016,2.8,laneGreen);
function roadArrow(x,z,dir,color){
 box(x,.043,z,3.2,.018,.14,color);
 for(const side of [-1,1]){
  box(x+dir*1.3,.043,z+side*.3,.75,.018,.13,color);
  box(x+dir*1,.043,z+side*.52,.68,.018,.13,color);
 }
}
for(const x of [-120,-65,-30]){
 roadArrow(x,.3,1,paint);
 roadArrow(x,-7.5,-1,0xe3eee1);
}
for(const z of streets)for(const x of avenues){
 const featured=x===featuredCorner.x&&z===featuredCorner.z;
 const aw=avenueHalf(x),sw=streetHalf(z),spacing=featured?1.6:1.7;
 for(const side of [-1,1]){
  for(let n=-Math.floor((aw-.55)/spacing);n<=Math.floor((aw-.55)/spacing);n++){
   box(x+n*spacing,.04,z+side*(sw+1.6),featured?1.15:1,.025,3.2,featured?0xeee8d2:paint);
  }
  for(let n=-Math.floor((sw-.55)/1.7);n<=Math.floor((sw-.55)/1.7);n++){
   const width=x===-160?3.2:5.6;
   box(x+side*(aw+width/2),.04,z+n*1.7,width,.025,1,paint);
  }
  const incomingAvenue=x===-160?5.1:4.2, incomingStreet=z===0?3.4:3.6;
  if(x===-160||side===1)box(x+side*incomingAvenue,.039,z+side*19.5,9.3,.024,.27,paint);
  if(z!==0||side===-1)box(x+side*19.5,.039,z-side*incomingStreet,.27,.024,z===0?12.4:6.3,paint);
 }
}

// Frontage strips frame the six junctions and short approaches. The alley is a cut through one core.
const xFrontages=[[groundLeft,avenues[0]-avenueHalf(avenues[0])],
 [avenues[0]+avenueHalf(avenues[0]),avenues[1]-avenueHalf(avenues[1])],
 [avenues[1]+avenueHalf(avenues[1]),groundRight]];
const zFrontages=[[groundBack,streets[0]-streetHalf(streets[0])],
 [streets[0]+streetHalf(streets[0]),streets[1]-streetHalf(streets[1])],
 [streets[1]+streetHalf(streets[1]),streets[2]-streetHalf(streets[2])],
 [streets[2]+streetHalf(streets[2]),groundFront]];
const alleyLeft=serviceLane.x-serviceLane.width/2,alleyRight=serviceLane.x+serviceLane.width/2;
const facadeColors=[0x817c6f,0x9b9483,0x6c7677,0x847464,0x626e73,0xa69d8d];
const facadeCache=new Map();
function facadeMaterial(color){if(facadeCache.has(color))return facadeCache.get(color);const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');g.fillStyle='#'+color.toString(16).padStart(6,'0');g.fillRect(0,0,256,256);
for(let y=0;y<256;y+=8){g.fillStyle='rgba(20,16,12,.19)';g.fillRect(0,y,256,1);for(let x=(y%16?0:-16);x<256;x+=32)g.fillRect(x,y,1,8);}
for(let i=0;i<1900;i++){g.fillStyle=rnd()>.5?'rgba(255,244,215,.065)':'rgba(0,0,0,.06)';g.fillRect(rnd()*256,rnd()*256,1+rnd()*3,1+rnd()*3);}
for(let y=12;y<256;y+=64)for(let x=14;x<256;x+=64){g.fillStyle='#353732';g.fillRect(x-3,y-3,40,48);let grad=g.createLinearGradient(x,y,x+32,y+41);grad.addColorStop(0,'#71858c');grad.addColorStop(.45,'#344b57');grad.addColorStop(1,'#172a35');g.fillStyle=grad;g.fillRect(x,y,33,41);if(rnd()<.2){g.fillStyle='#b5a27b';g.fillRect(x+2,y+2,29,36);}g.fillStyle='#222e32';g.fillRect(x+15,y,2,41);g.fillRect(x,y+19,33,2);g.fillStyle='rgba(190,202,198,.2)';g.fillRect(x+3,y+2,5,35);g.fillStyle='#b1ad9c';g.fillRect(x-4,y+42,41,3);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x-2,y+45,38,3);}
const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4;const m=new T.MeshStandardMaterial({map:tx,roughness:.88});facadeCache.set(color,m);return m;}
function addFacade(x,y,z,w,h,rot,c){const geo=new T.PlaneGeometry(w,h);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++){uv.setXY(i,uv.getX(i)*w/13,uv.getY(i)*h/14);}const m=new T.Mesh(geo,facadeMaterial(c));m.position.set(x,y+h/2,z);m.rotation.y=rot;m.receiveShadow=true;m.castShadow=true;scene.add(m);}
function addFrontage(left,right,back,front,names,tone){
 raisedSidewalk(left,right,back,front);
 const setback=3.7;
 const l=left+(left===avenueHalf(0)?5.9:setback),r=right-(right===-avenueHalf(0)?5.9:setback);
 const b=back+setback,f=front-setback;
 const units=Math.max(1,Math.round((r-l)/24)),unitWidth=(r-l)/units;
 for(let k=0;k<units;k++){
  const x=l+unitWidth*(k+.5),z=(b+f)/2,w=unitWidth-1,d=f-b;
  const h=24+rnd()*48,c=facadeColors[Math.floor(rnd()*facadeColors.length)];
  box(x,h/2+SIDEWALK_HEIGHT,z,w,h,d,c);
  obstacles.push({x,z,w:w/2,d:d/2});
  box(x,h+.35,z,w+.75,1,d+.75,0x555953);
  box(x,h+2,z,5,3,6,0x777b74);
  box(x,2.95,z,w+.1,5.4,d+.1,0x484b46);
  addFacade(x,3.2,f+.08,w,h-3,0,c);
  addFacade(x,3.2,b-.08,w,h-3,Math.PI,c);
  addFacade(x-w/2-.08,3.2,z,d,h-3,-Math.PI/2,c);
  addFacade(x+w/2+.08,3.2,z,d,h-3,Math.PI/2,c);
  for(let xx=x-w/2+2;xx<x+w/2-1;xx+=4){
   box(xx,2,f+.08,2.9,3.3,.12,0x273d41);
   box(xx,2,b-.08,2.9,3.3,.12,0x2a3e42);
  }
  const name=names[k%names.length];
  if(name){
   sign(name,x,4.55,f+.17,Math.min(w-1,15),1.1,tone);
   box(x,3.7,f+.7,w-1,.2,1.5,0x273d32);
  }
 }
}
for(let i=0;i<xFrontages.length;i++)for(let j=0;j<zFrontages.length;j++){
 const [left,right]=xFrontages[i],[back,front]=zFrontages[j];
 if(i===1&&j===2){
  addFrontage(left,alleyLeft,back,front,['ATELIER / 41','GARMENT WORKS'],'#5f342e');
  addFrontage(alleyRight,right,back,front,['PRINT WORKS','PAPER & INK'],'#82613a');
 }else{
  const names=i===1&&j===1?['STUDIO 43','RECORDS','NOODLE BAR','DELI & GROCERY']:[];
  addFrontage(left,right,back,front,names,'#26483d');
 }
}

// Far-side signals keep their corner landings clear. One pole occupies each quadrant.
const lights=[];
const lampMesh=new T.InstancedMesh(new T.SphereGeometry(.19,7,6),new T.MeshBasicMaterial({color:0xffffff}),avenues.length*streets.length*12);
lampMesh.frustumCulled=false;scene.add(lampMesh);
const lampColors=[0xff5544,0xffc247,0x83eea2,0x29332c].map(c=>new T.Color(c));
const walkMaterials={go:textSign('WALK','#162c24','#eaffdc',128,64),wait:textSign('WAIT','#241f18','#e5aa65',128,64)};
for(const x of avenues)for(const z of streets){
 for(const vertical of [true,false])for(const side of [-1,1]){
  const lx=x+side*(avenueHalf(x)+2.85),lz=z+side*(vertical?-1:1)*(streetHalf(z)+2.85);
  const bulbX=lx+(vertical?0:-side*.3),bulbZ=lz+(vertical?side*.3:0);
  box(lx,3,lz,.16,6,.16,0x353e3b);box(lx,5.05,lz,.54,1.65,.54,0x292c29);
  const bulbs=[];
  for(let k=0;k<3;k++){
   const index=lights.length*3+k;
   lampMesh.setMatrixAt(index,new T.Matrix4().makeTranslation(bulbX,5.58-k*.52,bulbZ));
   lampMesh.setColorAt(index,lampColors[3]);bulbs.push(index);
  }
  const walk=new T.Mesh(new T.PlaneGeometry(.55,.55),walkMaterials.wait);
  walk.position.set(bulbX,3.5,bulbZ);walk.rotation.y=vertical?(side===1?0:Math.PI):-side*Math.PI/2;
  scene.add(walk);lights.push({x,z,vertical,bulbs,walk});
 }
 sign('W '+(42-Math.round(z/90))+' ST',x+avenueHalf(x)+2.85,4.5,z+streetHalf(z)+2.85,3.8,.6);
}
for(const z of streets){
 const text=z===0?'ONE WAY →':'TWO WAY ↔';
 for(const x of [-120,-35])sign(text,x,3.1,z-streetHalf(z)-.35,5,.6,'#243833');
}
for(const x of avenues)for(const z of [-45,45,135]){
 sign(x===-160?'TWO WAY ↕':'ONE WAY ↓',x+avenueHalf(x)+.7,3.3,z,4,.65,'#243833',-Math.PI/2);
}

// The dispatch storefront is set back from the curbside start at (10, 150).
box(17.1,3.55,153,2.8,.25,18,0xba7248);
for(let z=145;z<162;z+=4)box(18.3,1.85,z,.1,2.8,3.3,0x334e59);
for(let z=145;z<162;z+=2)box(15.65,3.48,z,.04,.28,.8,0xefdbc0);
sign('HUDSON / DISPATCH',15.65,5,151,12,1.4,'#c36937',-Math.PI/2);
sign('24H DELI',18.2,2.8,159,5,.9,'#b66b39',-Math.PI/2);

// A yellow newsstand canopy marks the far side of the W 41st crossing.
box(23.7,3.4,72.05,10,.35,2.6,0xc69731);
box(23.7,3.05,73.35,10,.4,.16,0x927127);
sign('CORNER NEWS',23.7,4.25,72.1,9,1.25,'#66501e');
box(18.12,4.25,72.6,.34,1.4,1.3,0xc69731);

// The theater's delivery apron projects a meter into the curbside margin.
raisedSidewalk(-147,-145,-68,-60);
box(-143,4,-64,4.3,.65,19,0x843d37);
sign('THE MERIDIAN',-145.2,4,-64,17,1.1,'#733a35',-Math.PI/2);
sign('STAGE DOOR / PROOFS',-141.1,2.6,-64,6,.7,'#182e32',-Math.PI/2);
box(-140.9,1.5,-64,.2,3,2,0x24414a);box(-146,.278,-64,1.9,.03,7,0x9f4941);
for(let z=-72;z<-55;z+=1.3){
 const bulb=new T.Mesh(new T.SphereGeometry(.085,5,4),new T.MeshBasicMaterial({color:0xffd78c}));
 bulb.position.set(-145.12,3.66,z);scene.add(bulb);
}

// Curb cuts at both mouths join the service lane directly to the two cross streets.
const alleyBack=serviceLane.zFrom+streetHalf(serviceLane.zFrom);
const alleyFront=serviceLane.zTo-streetHalf(serviceLane.zTo);
box(serviceLane.x,.028,(alleyBack+alleyFront)/2,serviceLane.width,.024,alleyFront-alleyBack,0x65635b);
for(let z=alleyBack+5;z<alleyFront-3;z+=8)box(serviceLane.x,.05,z,.15,.022,2,0xc0aa74);
for(const [z,rotation] of [[alleyBack+.6,Math.PI],[alleyFront-.6,0]]){
 box(serviceLane.x,4.95,z,serviceLane.width,.16,.16,0x5d635a);
 sign('SERVICE LANE',serviceLane.x,4.3,z,12,1.1,'#374e45',rotation);
 for(const x of [alleyLeft,alleyRight]){
  box(x,2.5,z,.2,5,.2,0x5d635a);
  fixture(x,z,.1,.1);
 }
}
for(const z of [alleyBack+1.4,alleyFront-1.4])for(const x of [alleyLeft+1.2,alleyRight-1.2]){
 box(x,.55,z,.28,1.1,.28,0xc18c48);box(x,.82,z,.35,.14,.35,0xf0dc9a);
 fixture(x,z,.14,.14);
}
for(const x of [alleyLeft+2,alleyRight-2]){
 box(x,1.3,63,1.1,2.6,2,0x3c554e);fixture(x,63,.55,1);
 box(x,.7,40,1.3,1.4,1.3,0x907252);fixture(x,40,.65,.65);
}

// Stripes and signs match the two taxi pickup bays.
for(const [x,z] of [[-170,128],[-10,133]]){
 box(x-1.42,.036,z,.13,.016,12,centerPaint);
 for(const side of [-1,1])box(x,.036,z+side*6,2.9,.016,.13,centerPaint);
 sign('TAXI PICKUP',x-5,2.4,z,4,.55,'#6a4a33',Math.PI/2);
}
for(const x of avenues)for(const side of [-1,1])for(const z of [-120,-42,40,122]){
 const tx=x+side*(avenueHalf(x)+3.2);
 box(tx,3.13,z,.14,6.2,.14,0x435050);
 box(tx-side*.85,6.2,z,1.8,.14,.17,0x435050);
 box(tx-side*1.65,6.1,z,.55,.12,.55,0xc2c9b7);
}
for(const [x,z] of [[-178.15,-45],[-178.15,36],[-141.85,120]]){
 box(x,.51,z,1.05,.5,1.25,0x686d60);fixture(x,z,.55,.65);
 line([x,.64,z],[x,4.5,z],.17,0x68533c,scene);
 for(let k=0;k<3;k++){
  const crown=new T.Mesh(new T.IcosahedronGeometry(1.35+k*.1,1),mat([0x53684a,0x647d50,0x738857][k]));
  crown.position.set(x+(k-1)*.6,4.4+k*.45,z+(k%2)*.45);crown.scale.set(1,1.3,.9);scene.add(crown);
 }
}

// Sixth Avenue work occupies only the curbside motor lane on the northern core.
const workSite={x:6.8,z:-53,halfWidth:1.4,halfLength:7};
fixture(workSite.x,workSite.z,workSite.halfWidth,workSite.halfLength);
box(workSite.x,.075,workSite.z,workSite.halfWidth*2,.12,workSite.halfLength*2,0x383833);
for(const side of [-1,1])box(workSite.x+side*1.25,.45,workSite.z,.28,.9,14,0xd27a3f);
const coneGeo=new T.ConeGeometry(.23,.7,8);
for(let n=-2;n<=2;n++){
 const cone=new T.Mesh(coneGeo,mat(0xed9c4b));
 cone.position.set(workSite.x+n*.48,.36,workSite.z+6.5);scene.add(cone);
}
sign('STREET WORK · MERGE',workSite.x,1.6,workSite.z+5.8,4,.85,'#a96130');

// Work fencing shows the rideable limits and leaves the road mouths open for vehicles.
function fenceBetween(from,to,fixed,vertical){
 const panels=Math.ceil((to-from)/7);
 const length=(to-from)/panels;
 for(let i=0;i<panels;i++){
  const p=from+(i+.5)*length,x=vertical?fixed:p,z=vertical?p:fixed;
  box(x,.7,z,vertical?.4:length-.15,1.4,vertical?length-.15:.4,0x475a52);
  box(x,1,z,vertical?.43:length-.45,.2,vertical?length-.45:.43,0xd1a15c);
 }
}
const xFenceSpans=[cityBounds.minX,...avenues.flatMap(x=>[x-19,x+19]),cityBounds.maxX];
const zFenceSpans=[cityBounds.minZ,...streets.flatMap(z=>[z-streetHalf(z)-3,z+streetHalf(z)+3]),cityBounds.maxZ];
for(let i=0;i<xFenceSpans.length;i+=2)for(const z of [cityBounds.minZ,cityBounds.maxZ])fenceBetween(xFenceSpans[i],xFenceSpans[i+1],z,false);
for(let i=0;i<zFenceSpans.length;i+=2)for(const x of [cityBounds.minX,cityBounds.maxX])fenceBetween(zFenceSpans[i],zFenceSpans[i+1],x,true);
sign('LOCAL ACCESS / STREET WORK',-80,2.8,cityBounds.minZ+.3,18,1.15,'#a26637');
sign('HUDSON / DISPATCH',24,2.65,cityBounds.maxZ-.3,11,1.05,'#a26637',Math.PI);

// A stepped tower gives the northeast skyline a bearing beyond the rideable streets.
box(84,69,-181,28,138,28,0x899495);box(84,144,-181,20,14,19,0x919b99);
box(84,159,-181,10,16,10,0x879391);box(84,180,-181,1,26,1,0xb4b9b2);
// Merge the repeated facade planes by material to reduce older-GPU draw overhead.
const facadeGroups=new Map();scene.traverse(o=>{if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&[...facadeCache.values()].includes(o.material)){if(!facadeGroups.has(o.material))facadeGroups.set(o.material,[]);facadeGroups.get(o.material).push(o);}});
for(const [material,items]of facadeGroups){const positions=[],normals=[],uvs=[];for(const mesh of items){mesh.updateMatrix();const geo=mesh.geometry.toNonIndexed();geo.applyMatrix4(mesh.matrix);positions.push(...geo.attributes.position.array);normals.push(...geo.attributes.normal.array);uvs.push(...geo.attributes.uv.array);scene.remove(mesh);geo.dispose();mesh.geometry.dispose();}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.computeBoundingSphere();const mesh=new T.Mesh(geo,material);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}

for(const [c,items] of batches){const mesh=new T.InstancedMesh(boxgeo,mat(c),items.length),o=new T.Object3D();items.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.scale.set(a[3],a[4],a[5]);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}batches.clear();
