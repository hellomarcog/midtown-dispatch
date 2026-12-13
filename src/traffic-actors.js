const brakeLampMaterial=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
const brakeLampColors=[new T.Color(0x641b18),new T.Color(0xff4939)];
function brakeLamp(g,x,y,z,width,height,depth){
 const lamp=new T.Mesh(boxgeo,brakeLampMaterial);
 lamp.position.set(x,y,z);
 lamp.scale.set(width,height,depth);
 g.add(lamp);
}
function car(color,kind="sedan"){const g=new T.Group();box(0,.65,0,1.8,.7,4.3,color,g);const cabinGeo=new T.BoxGeometry(1.58,.72,2.35);const cp=cabinGeo.attributes.position;for(let i=0;i<cp.count;i++)if(cp.getY(i)>0){cp.setX(i,cp.getX(i)*.82);cp.setZ(i,cp.getZ(i)*.72);}cabinGeo.computeVertexNormals();const cabin=new T.Mesh(cabinGeo,mat(color));cabin.position.set(0,1.2,.15);g.add(cabin);box(0,.38,0,1.7,.17,4.15,0x303638,g);box(0,.55,-2.19,1.6,.12,.08,0x929c9b,g);box(0,.55,2.19,1.6,.12,.08,0x929c9b,g);for(const side of [-1,1]){box(side*.98,1.13,-.65,.22,.14,.23,color,g);box(side*.91,.94,.2,.03,.035,3.3,0x707976,g);} box(0,1.3,-.98,1.4,.43,.045,0x314956,g);box(0,1.3,1.26,1.4,.4,.045,0x314956,g);box(-.79,1.3,.12,.03,.4,1.7,0x314956,g);box(.79,1.3,.12,.03,.4,1.7,0x314956,g);for(const xx of [-.92,.92])for(const zz of [-1.35,1.35]){const t=new T.Mesh(new T.CylinderGeometry(.36,.36,.18,14),mat(0x242828));t.rotation.z=Math.PI/2;t.position.set(xx,.4,zz);g.add(t);}for(const xx of [-.62,.62]){box(xx,.72,-2.16,.37,.17,.05,0xf5eac9,g);brakeLamp(g,xx,.72,2.16,.35,.16,.05);}if(color===0xc59a28)box(0,1.67,.1,.5,.22,.48,0xe8d4a0,g);
const sizes={compact:[.88,.92,.8],sedan:[1,1,1],suv:[1.1,1.24,1.08],minivan:[1.06,1.32,1.19]},v=sizes[kind]||sizes.sedan;if(kind==='suv'||kind==='minivan'){box(0,1.22,.8,1.6,.72,1.4,color,g);box(0,1.32,1.52,1.37,.43,.035,0x314956,g);box(0,1.63,.4,1.4,.08,2.6,0x3a4446,g);}g.scale.set(...v);g.userData.halfWidth=1.1*v[0];g.userData.halfLength=2.25*v[2];g.userData.kind=kind;return g;}
function boxTruck(color=0xd4cabb){const g=new T.Group();g.userData.halfWidth=1.5;g.userData.halfLength=3.7;g.userData.kind="truck";
box(0,.7,0,2.25,.35,6.9,0x303638,g);box(0,2.1,.85,2.45,2.55,5.2,color,g);box(0,1.45,-2.65,2.3,1.9,1.7,color,g);
box(0,1.98,-3.51,1.94,.67,.04,0x344c57,g);box(0,.75,-3.56,2.42,.22,.16,0x85918e,g);
for(const side of[-1,1]){box(side*1.17,1.99,-2.65,.035,.65,1.1,0x344c57,g);box(side*1.34,1.8,-3.1,.25,.35,.18,0x303638,g);box(side*1.235,2.1,.8,.035,.22,4.6,0xad6744,g);for(const z of[-2.55,2.25]){const w=new T.Mesh(new T.CylinderGeometry(.49,.49,.25,12),mat(0x242828));w.rotation.z=Math.PI/2;w.position.set(side*1.12,.5,z);g.add(w);}}
for(const x of[-.84,.84]){box(x,1.05,-3.52,.35,.2,.04,0xffedba,g);brakeLamp(g,x,1,3.47,.23,.28,.04);}box(0,2.05,3.47,2.2,2.2,.04,0xaeb5ad,g);return g;}
function cityBike(color){const g=new T.Group();g.userData.halfWidth=.48;g.userData.halfLength=.92;g.userData.kind='bicycle';const wheels=[];for(const z of[-.54,.51]){const wheel=new T.Group();wheel.position.set(0,.35,z);const tire=new T.Mesh(new T.TorusGeometry(.33,.022,6,18),mat(0x232a2a));tire.rotation.y=Math.PI/2;wheel.add(tire);for(let a=0;a<Math.PI;a+=Math.PI/4)line([0,Math.sin(a)*.31,Math.cos(a)*.31],[0,-Math.sin(a)*.31,-Math.cos(a)*.31],.007,0xa7aca0,wheel);g.add(wheel);wheels.push(wheel);}
for(const[a,b]of[[[0,.35,.51],[0,.92,.16]],[[0,.92,.16],[0,.9,-.36]],[[0,.9,-.36],[0,.32,0]],[[0,.32,0],[0,.92,.16]],[[0,.32,0],[0,.35,.51]],[[0,.9,-.36],[0,.35,-.54]]])line(a,b,.025,color,g);
box(0,.97,.16,.18,.06,.25,0x293232,g);line([0,.95,-.4],[0,1.08,-.48],.02,0xa7aca0,g);line([-.25,1.08,-.48],[.25,1.08,-.48],.025,0x35413d,g);line([0,1.04,.17],[0,1.47,-.19],.15,color,g);const head=new T.Mesh(new T.SphereGeometry(.14,9,7),mat(0xd5b08b));head.position.set(0,1.65,-.27);g.add(head);const helmet=new T.Mesh(new T.SphereGeometry(.15,9,7,0,Math.PI*2,0,Math.PI*.55),mat(0xe3d5b9));helmet.position.set(0,1.7,-.27);g.add(helmet);for(const side of[-1,1])line([side*.16,1.43,-.19],[side*.25,1.08,-.48],.05,0xb39379,g);
const legs=[];for(const side of[-1,1])legs.push({side,upper:line([0,0,0],[0,1,0],.06,0x364348,g),lower:line([0,0,0],[0,1,0],.045,0x364348,g),shoe:box(0,0,0,.12,.08,.24,0xc8c8b7,g)});g.userData.rig={wheels,legs,phase:0};return g;}
const avenueTravelLanes=new Map([
 [-160,{south:[-166.8,-163.4],north:[-156.6,-153.2]}],
 [0,{south:[],north:[-.2,3.5,6.8]}]
]);
const vehicleRoutes=[
 ...[...avenueTravelLanes.values()].flatMap(({south,north})=>[
  ...south.map(lane=>({lane,dir:1,vertical:true})),
  ...north.map(lane=>({lane,dir:-1,vertical:true}))
 ]),
 {lane:-93.6,dir:-1,vertical:false},{lane:-86.4,dir:1,vertical:false},
 {lane:-3.4,dir:1,vertical:false},{lane:3.4,dir:1,vertical:false},
 {lane:86.4,dir:-1,vertical:false},{lane:93.6,dir:1,vertical:false}
];
const drivingStyles=[
 {pace:.91,headway:1.45,gap:2.05,acceleration:.84},
 {pace:1,headway:1.15,gap:1.75,acceleration:1},
 {pace:1.08,headway:.95,gap:1.45,acceleration:1.12}
];
const motorProfiles={
 compact:{speed:8.2,acceleration:1.75,braking:2.9},
 sedan:{speed:8,acceleration:1.55,braking:2.8},
 suv:{speed:7.7,acceleration:1.4,braking:2.7},
 minivan:{speed:7.3,acceleration:1.28,braking:2.5},
 truck:{speed:6.5,acceleration:.85,braking:2.2},
 bicycle:{speed:5.5,acceleration:1.35,braking:2.5}
};
const traffic=[];
function streetActor(g,id,{vertical,dir,lane},spawn,details={}){
 const style=drivingStyles[(id*7+Math.floor(id/4))%drivingStyles.length],profile=motorProfiles[g.userData.kind];
 const c={g,id,vertical,dir,lane,baseVertical:vertical,baseDir:dir,baseLane:lane,spawn,pos:spawn,
  speed:profile.speed*style.pace,acceleration:profile.acceleration*style.acceleration,
  braking:profile.braking,headway:style.headway,followingGap:style.gap,velocity:0,...details};
 scene.add(g);traffic.push(c);return c;
}
function boundaryPosition(vertical,dir){
 const min=vertical?cityBounds.minZ:cityBounds.minX,max=vertical?cityBounds.maxZ:cityBounds.maxX;
 return dir<0?min-5:max+5;
}
const approachOffsets=[13,22,27,44,37,59,28,23,19,14,62,5,20];
const deliveryBay={lane:-166.8,travelLane:-166.8,pos:-49,dir:1,pullLength:14,dwell:15};
let deliveryTruck;
for(let i=0;i<29;i++){
 if(i===13){
  // A delivery occupies the outer moving lane alongside a curb-parked car.
  deliveryTruck=streetActor(boxTruck(0xd4cabb),i,{vertical:true,dir:1,lane:deliveryBay.travelLane},-66,{bay:deliveryBay});
  continue;
 }
 const route=vehicleRoutes[i%vehicleRoutes.length],row=Math.floor(i/vehicleRoutes.length);
 const offset=approachOffsets[i%vehicleRoutes.length]+row*(89+(i%3)*10);
 const spawn=boundaryPosition(route.vertical,-route.dir)+route.dir*offset;
 const g=i%9===4?boxTruck():car([0xc59a28,0x77838a,0x3f4c55,0x963e30,0xc8c6b7,0x547168][i%6],
  ['compact','sedan','suv','sedan','minivan'][i%5]);
 streetActor(g,i,route,spawn,{initialWait:i===7?7:i===16?4:i===22?10:0});
}
const cyclistStarts=[
 [true,1,-172.6,-120],[true,1,-172.6,-25],
 [true,-1,-150,65],[true,-1,-150,40],
 [true,-1,6.8,120],[true,-1,10,14],[true,-1,10,-107],
 [false,-1,-7.5,-56]
];
for(const [i,[vertical,dir,lane,spawn]] of cyclistStarts.entries()){
 const g=cityBike([0xa55d46,0x709596,0x87904f,0x545b80][i%4]);
 streetActor(g,300+i,{vertical,dir,lane},spawn,{cyclist:true,initialWait:i===6?5:0});
}
const parkingBays=[
 {lane:-170,travelLane:-166.8,pos:128,dir:1,pullLength:11,dwell:12},
 {lane:-10,travelLane:-.2,pos:133,dir:-1,pullLength:19,dwell:16}
];
for(const [i,[lane,z]] of [[-170,-66],[-170,-51],[-170,45],[-10,43],[-10,-52]].entries()){
 const g=i===4?boxTruck(0xbcc1b6):car(0x909b9e);
 g.position.set(lane,0,z);scene.add(g);
 traffic.push({g,vertical:true,dir:-1,lane,pos:z,speed:0,velocity:0,parked:true});
}
const parkingCars=[...parkingBays.flatMap((bay,i)=>[
 parkedCar(bay,i===1,265+i*2,8),parkedCar(bay,i===0,266+i*2,29)
]),deliveryTruck];
function parkedCar(bay,atBay,id,approachDistance){
 const spawn=atBay?bay.pos:bay.pos-bay.dir*(bay.pullLength+approachDistance);
 return streetActor(car(0xc59a28),id,{vertical:true,dir:bay.dir,lane:bay.travelLane},spawn,
  {startsParked:atBay,bay});
}
// The feature cab's right turn and the stopped delivery van are recurring street encounters.
const cab=car(0xc59a28);
const indicatorMat=new T.MeshBasicMaterial({color:0x6d512d});
for(const z of[-2.2,2.2]){
 const lamp=new T.Mesh(new T.BoxGeometry(.18,.17,.04),indicatorMat);
 lamp.position.set(.7,.75,z);cab.add(lamp);
}
const turningCab=streetActor(cab,264,{vertical:false,dir:-1,lane:86.4},35);
const van=boxTruck(0xd4cabb);
const doorPivot=new T.Group();doorPivot.position.set(1.18,1.48,-3.25);van.add(doorPivot);box(0,0,.58,.1,.92,1.2,0xd4cabb,doorPivot);box(.06,.17,.57,.03,.37,.87,0x415962,doorPivot);
van.position.set(-158,0,34);scene.add(van);traffic.push({g:van,vertical:true,parked:true,lane:-158,pos:34,velocity:0,dir:1,speed:0,special:true});
const hazardRing=new T.Mesh(new T.RingGeometry(2.4,2.52,32),new T.MeshBasicMaterial({color:0xf6b65c,transparent:true,opacity:.65,side:T.DoubleSide}));hazardRing.rotation.x=-Math.PI/2;hazardRing.position.set(-155,.07,34);scene.add(hazardRing);
