// Shared world scale: 700c wheels, 1.05 m wheelbase, adult limb lengths.
const WHEEL_RADIUS=.35, GEAR_RATIO=48/17, CRANK_RADIUS=.17;
const bike=new T.Group(),lean=new T.Group();bike.add(lean);scene.add(bike);
const wheels=[];for(const z of[-.54,.51]){const group=new T.Group();group.position.set(0,.35,z);const tire=new T.Mesh(new T.TorusGeometry(.332,.018,6,28),mat(0x1d2426));tire.rotation.y=Math.PI/2;group.add(tire);const rim=new T.Mesh(new T.TorusGeometry(.311,.012,5,28),mat(0x929c9b));rim.rotation.y=Math.PI/2;group.add(rim);for(let a=0;a<Math.PI;a+=Math.PI/8)line([0,Math.cos(a)*.305,Math.sin(a)*.305],[0,-Math.cos(a)*.305,-Math.sin(a)*.305],.0035,0x889895,group);lean.add(group);wheels.push(group);}
const wheelSteering=new T.Group();wheelSteering.position.copy(wheels[0].position);lean.add(wheelSteering);wheelSteering.add(wheels[0]);wheels[0].position.set(0,0,0);
const barSteering=new T.Group();barSteering.position.set(0,1.035,-.43);lean.add(barSteering);
const frame=0x95c4ba,A=[0,.31,.02],B=[0,.87,.2],C=[0,.9,-.36],D=[0,.35,.51],E=[0,.35,-.54];for(const[a,b]of[[A,B],[B,C],[C,A],[A,D],[B,D]])line(a,b,.023,frame,lean);for(const side of[-1,1])line([side*.05,.35,-.54],[side*.045,.9,-.36],.016,frame,lean);line(B,[0,.94,.24],.016,0x87958e,lean);box(0,.94,.23,.17,.05,.25,0x252c2c,lean);line(C,[0,1.025,-.43],.018,0x87958e,lean);line([0,0,0],[0,0,-.1],.02,0x87958e,barSteering);line([-.23,0,-.1],[.23,0,-.1],.019,0x1f2929,barSteering);
const crank=new T.Group();crank.position.set(0,.31,.02);lean.add(crank);const chainring=new T.Mesh(new T.TorusGeometry(.103,.012,5,24),mat(0x9aa8a7));chainring.rotation.y=Math.PI/2;chainring.position.x=.085;crank.add(chainring);line([.085,.414,.02],[.085,.39,.51],.006,0x252b2a,lean);line([.085,.206,.02],[.085,.31,.51],.006,0x252b2a,lean);
const rider=new T.Group();lean.add(rider);const torso=new T.Mesh(new T.CapsuleGeometry(.14,.24,5,12),mat(0x283d43));torso.scale.set(1.25,1,.85);rider.add(torso);const pelvis=box(0,0,0,.27,.16,.2,0x343c43,rider);
const headGroup=new T.Group();rider.add(headGroup);const head=new T.Mesh(new T.SphereGeometry(.115,12,10),mat(0xbd997d));head.scale.set(.9,1.12,.95);headGroup.add(head);const helmet=new T.Mesh(new T.SphereGeometry(.132,12,9,0,Math.PI*2,0,Math.PI*.64),mat(0xd6d8c7));helmet.position.y=.07;headGroup.add(helmet);for(const x of[-.06,0,.06])box(x,.188,-.01,.024,.015,.11,0x37464a,headGroup);line([-.09,.02,0],[0,-.1,-.01],.009,0x273632,headGroup);line([.09,.02,0],[0,-.1,-.01],.009,0x273632,headGroup);
const bag=new T.Group();rider.add(bag);box(0,0,0,.34,.28,.12,0xb37638,bag);box(0,-.015,.068,.24,.16,.025,0x8c552f,bag);box(0,-.025,.087,.035,.12,.01,0xe2c89b,bag);
const neck=line([0,0,0],[0,1,0],.047,0xbd997d,rider),strap=line([0,0,0],[0,1,0],.017,0xb39d77,rider);
const legs=[],arms=[];for(const side of[-1,1]){const upper=line([0,0,0],[0,1,0],.066,0x343c43,rider),lower=line([0,0,0],[0,1,0],.043,0x464b4c,rider),shoe=box(0,0,0,.105,.08,.26,0xc3c8bd,rider),pedalMesh=box(0,0,0,.105,.022,.07,0x252e2d,lean),crankArm=line([0,0,0],[0,1,0],.012,0x97a39e,lean);legs.push({side,upper,lower,shoe,pedalMesh,crankArm});
 const upperArm=line([0,0,0],[0,1,0],.049,0x283d43,rider),forearm=line([0,0,0],[0,1,0],.037,0xbd997d,rider),hand=new T.Mesh(new T.SphereGeometry(.038,8,6),mat(0xbd997d));rider.add(hand);arms.push({side,upper:upperArm,lower:forearm,hand});}
function bone(mesh,a,b){const va=new T.Vector3(...a),vb=new T.Vector3(...b),d=vb.sub(va);mesh.position.copy(va.addScaledVector(d,.5));mesh.scale.y=d.length();mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
// Two-bone IK: knees and elbows bend while bone lengths and contacts stay fixed.
function jointBetween(a,b,l1,l2,bend){const av=new T.Vector3(...a),bv=new T.Vector3(...b),dir=bv.clone().sub(av),dist=dir.length();dir.normalize();const along=(l1*l1-l2*l2+dist*dist)/(2*Math.max(.001,dist));const outward=new T.Vector3(...bend).addScaledVector(dir,-new T.Vector3(...bend).dot(dir)).normalize();return av.addScaledVector(dir,along).addScaledVector(outward,Math.sqrt(Math.max(0,l1*l1-along*along))).toArray();}
let mountAge=-1,mounted=false,mountTravel=0;
let backWalkSpeed=0,backWalkHold=0,backWalkTravel=0,backWalkPose=0;
let frontGround=0,rearGround=0,groundHeight=0,groundPitch=0;
let pedestrianBump=0,bumpSide=1,bumpStrength=0,pedestrianContact=null;
let launchAge=-1,launchX=0,launchZ=0,driveEffort=0,restBlend=1,sprintBlend=0,skidPose=0,poseMetrics={},sideView=false;
function riderFoot(side){
const a=pedal+(side===1?Math.PI:0),pedalContact=[side*.15,.31+Math.cos(a)*CRANK_RADIUS,.02-Math.sin(a)*CRANK_RADIUS];
let plant=side===-1?restBlend:0,ground=new T.Vector3(-.39,.012,.14).applyAxisAngle(new T.Vector3(0,0,1),-lean.rotation.z);
const launching=side===-1&&launchAge>=0&&launchAge<.85;
if(launching){const dx=launchX-px,dz=launchZ-pz;ground.set(Math.cos(heading)*dx-Math.sin(heading)*dz,.012,Math.sin(heading)*dx+Math.cos(heading)*dz).applyAxisAngle(new T.Vector3(0,0,1),-lean.rotation.z);
const t=T.MathUtils.clamp((launchAge-.38)/.47,0,1),blend=t*t*(3-2*t);plant=1-blend;ground.lerp(new T.Vector3(...pedalContact),blend);ground.y+=Math.sin(Math.PI*t)*.13;}
let contact=launching?ground:new T.Vector3(...pedalContact).lerp(ground,plant),pitch=(slideActive?0:.11*Math.sin(a-.6))*(1-plant),rotation=new T.Euler(pitch,0,-lean.rotation.z*plant);
if(!mounted){const u=mountAge<0?0:T.MathUtils.clamp((mountAge-.45)/.65,0,1),blend=u*u*(3-2*u),gait=Math.sin(mountTravel*8+(side===1?Math.PI:0));const foot=new T.Vector3(-.62+side*.105,.04+Math.max(0,gait)*Math.min(.13,speed*.1),-.1+gait*.22);foot.lerp(new T.Vector3(...pedalContact),blend);if(side===1)foot.y+=Math.sin(Math.PI*u)*.75;contact=foot;rotation.set(0,0,0);}
if(backWalkPose>0){
 const gait=backWalkTravel*8+(side===1?Math.PI:0);
 const stride=Math.sin(gait);
 const swing=Math.max(0,Math.cos(gait));
 const walkingFoot=new T.Vector3(side*(mounted?.28:.11)-(mounted?0:.62),.025+swing*.10,.12+stride*.16);
 contact.lerp(walkingFoot,backWalkPose);
 rotation.x*=1-backWalkPose;
 rotation.z*=1-backWalkPose;
}
const sole=new T.Vector3(0,-.04,-.012).applyEuler(rotation),shoe=contact.clone().sub(sole).add(new T.Vector3(0,.011,0)),ankle=shoe.clone().add(new T.Vector3(0,.039,.058).applyEuler(rotation));
return {side,pedalContact,contact:contact.toArray(),rotation,shoe,ankle};}
function animateRider(){const feet=[riderFoot(-1),riderFoot(1)];
 const effort=Math.max(sprintBlend,launchAge>=0?Math.sin(Math.PI*Math.min(1,launchAge/1.1))*.55:0)*(1-skidPose),stroke=Math.sin(pedal),rock=stroke*effort*.045;const bodyBalance=Math.sin(lean.rotation.z)*.16;
 const hip=[rock+bodyBalance,1.025+effort*(.155+.018*Math.cos(pedal*2))+skidPose*.09-restBlend*.15,.22-effort*.20-skidPose*.23-restBlend*.16];
 if(!mounted){const u=mountAge<0?0:T.MathUtils.clamp((mountAge-.45)/.65,0,1),b=u*u*(3-2*u);hip[0]=T.MathUtils.lerp(-.62,hip[0],b);hip[1]=T.MathUtils.lerp(.94,hip[1],b)+Math.sin(Math.PI*u)*.1;hip[2]=T.MathUtils.lerp(-.1,hip[2],b);}
 hip[1]-=.12*backWalkPose;
 // Keep both legs reachable throughout the standing stroke, with soft knees.
 for(const f of feet){const dx=hip[0]+f.side*.105-f.ankle.x,dz=hip[2]-f.ankle.z;hip[1]=Math.min(hip[1],f.ankle.y+Math.sqrt(Math.max(.01,.89*.89-dx*dx-dz*dz)));}
 const mountBlend=mounted?1:mountAge<0?0:T.MathUtils.smoothstep(mountAge,.45,1.1);const bump=bumpStrength*Math.sin(Math.PI*T.MathUtils.clamp(pedestrianBump/.36,0,1));
 const torsoAngle=T.MathUtils.lerp(.45,.88+effort*.31-skidPose*.13-restBlend*.27,mountBlend)-.19*bump-.16*backWalkPose;
 const shoulder=[T.MathUtils.lerp(hip[0],rock*.12+bodyBalance*2.1,mountBlend)+bumpSide*bump*.14,hip[1]+.51*Math.cos(torsoAngle)-.045*bump,hip[2]-.51*Math.sin(torsoAngle)+bump*.09];
 pelvis.position.set(...hip);const mid=new T.Vector3(...hip).lerp(new T.Vector3(...shoulder),.52);torso.position.copy(mid);torso.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...shoulder).sub(new T.Vector3(...hip)).normalize());
 const headBase=[shoulder[0],shoulder[1]+.175,shoulder[2]-.11];headGroup.position.set(...headBase);headGroup.rotation.x=effort*.04-.15*bump;headGroup.rotation.z=-lean.rotation.z*.65;headGroup.rotation.y=frontSteerAngle*.3-bumpSide*bump*.22;bone(neck,shoulder,[headBase[0],headBase[1]-.065,headBase[2]]);bag.position.copy(mid).add(new T.Vector3(0,.015,.19));bag.quaternion.copy(torso.quaternion);bone(strap,[shoulder[0]-.16,shoulder[1]-.025,shoulder[2]-.08],[hip[0]+.13,hip[1]+.04,hip[2]-.1]);
 const legLengths=[],footContacts=[];
 for(const l of legs){const f=feet[l.side===-1?0:1],contact=f.contact,pedalContact=f.pedalContact;l.shoe.rotation.copy(f.rotation);l.shoe.position.copy(f.shoe);const ankle=f.ankle.toArray(),h=[hip[0]+l.side*.105,hip[1],hip[2]];const knee=jointBetween(h,ankle,.45,.45,[l.side*.07,0,-1]);bone(l.upper,h,knee);bone(l.lower,knee,ankle);l.pedalMesh.position.set(...pedalContact);bone(l.crankArm,[l.side*.1,.31,.02],pedalContact);legLengths.push([new T.Vector3(...h).distanceTo(new T.Vector3(...knee)),new T.Vector3(...knee).distanceTo(new T.Vector3(...ankle))]);footContacts.push(contact);}
 for(const a of arms){const shoulderSide=[shoulder[0]+a.side*.14,shoulder[1]-.04,shoulder[2]+.06],hand=[a.side*.23*Math.cos(frontSteerAngle)-.1*Math.sin(frontSteerAngle),1.035,-.43-a.side*.23*Math.sin(frontSteerAngle)-.1*Math.cos(frontSteerAngle)];if(!mounted){const hold=a.side>0?[-.23,1.035,-.53]:[hip[0]-.17,hip[1]+.14,hip[2]-.04];for(let k=0;k<3;k++)hand[k]=T.MathUtils.lerp(hold[k],hand[k],mountBlend);}const elbow=jointBetween(shoulderSide,hand,.285,.275,[a.side*(.45+effort*.8),-.35,.5]);bone(a.upper,shoulderSide,elbow);bone(a.lower,elbow,hand);a.hand.position.set(...hand);}
 crank.rotation.x=-pedal;
 poseMetrics={launchAge,driveEffort,restBlend,lean:lean.rotation.z,mode:backWalkPose>.35?'WALKING BACKWARD':!mounted?(mountAge<0?'STANDING BESIDE BIKE':mountAge<.45?'WALKING BIKE':'MOUNTING'):launchAge>=0&&launchAge<.85?'PUSH OFF':restBlend>.5?'FOOT DOWN':skidPose>.5?'BRACED SKID':effort>.5?'STANDING SPRINT':'SEATED',saddleClearance:hip[1]-1.025,legLengths,footContacts,hip,shoulder,frontSteerAngle,crankAngle:pedal,cadence:slideActive?0:(speed-backWalkSpeed)/WHEEL_RADIUS/GEAR_RATIO*60/(2*Math.PI),sprintBlend,wheelbase:1.05,wheelDiameter:.7,helmetTop:headBase[1]+.202};
}

const shadowCanvas=document.createElement('canvas');shadowCanvas.width=64;shadowCanvas.height=64;const sc=shadowCanvas.getContext('2d'),gr=sc.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');sc.fillStyle=gr;sc.fillRect(0,0,64,64);const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false});function shadow(parent,w,d){const m=new T.Mesh(new T.PlaneGeometry(w,d),shadowMat);m.rotation.x=-Math.PI/2;m.position.y=.045;parent.add(m);}shadow(bike,1.15,2.1);traffic.forEach(c=>shadow(c.g,c.g.userData.halfWidth?4:3.4,c.g.userData.halfLength?8:5.6));
const skidMarks=new T.InstancedMesh(new T.PlaneGeometry(.075,1),new T.MeshBasicMaterial({color:0x202325,transparent:true,opacity:.6,depthWrite:false}),420);const effectObj=new T.Object3D();for(let i=0;i<420;i++){effectObj.scale.setScalar(0);effectObj.updateMatrix();skidMarks.setMatrixAt(i,effectObj.matrix);}skidMarks.frustumCulled=false;scene.add(skidMarks);let markIndex=0,markLast=null,travelHeading=0,slip=0,skidDistance=0,skidTotal=0,wasSkidding=false;
const smoke=[];const smokeGeo=new T.SphereGeometry(1,5,4);for(let i=0;i<24;i++){const m=new T.Mesh(smokeGeo,new T.MeshBasicMaterial({color:0xc5c2b5,transparent:true,opacity:0,depthWrite:false}));m.visible=false;scene.add(m);smoke.push({m,life:0});}let smokeIndex=0,smokeTick=0;
function angleDiff(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
function updateSkid(dt,active){slip=angleDiff(heading,travelHeading);if(active){skidDistance+=speed*dt;const x=px+Math.sin(heading)*.51,z=pz+Math.cos(heading)*.51;if(markLast){const len=Math.hypot(x-markLast.x,z-markLast.z);if(len>.04&&len<2){const mx=(x+markLast.x)/2,mz=(z+markLast.z)/2;effectObj.position.set(mx,sidewalkHeight(mx,mz)+.058,mz);effectObj.rotation.set(-Math.PI/2,0,-Math.atan2(x-markLast.x,z-markLast.z));effectObj.scale.set(1,len,1);effectObj.updateMatrix();skidMarks.setMatrixAt(markIndex++%420,effectObj.matrix);skidMarks.instanceMatrix.needsUpdate=true;}}markLast={x,z};smokeTick+=dt;if(smokeTick>.065&&Math.abs(slip)>.2){smokeTick=0;const p=smoke[smokeIndex++%smoke.length];p.life=.5;p.m.position.set(x,sidewalkHeight(x,z)+.13,z);p.m.visible=true;}}else{markLast=null;}wasSkidding=active;
for(const p of smoke)if(p.life>0){p.life-=dt;p.m.position.y+=dt*.3;p.m.scale.setScalar(.06+(.5-p.life)*.5);p.m.material.opacity=Math.max(0,p.life*.22);p.m.visible=p.life>0;}soundUpdate(active);}
