// Collision severity depends on the velocity into the surface, not just proximity.
function hit(normalSpeed,label='Impact'){if(cooldown>0)return;const hard=normalSpeed>4.5;speed*=hard?.25:.78;backWalkSpeed*=.45;cooldown=hard?1.1:.45;impactShake=hard?.28:.09;slideClean=false;if(hard){crashes++;if(!practice)time=Math.max(0,time-3);toast(label+(practice?'':' · 3s penalty'));tone(75,.22,.08,'triangle');}else{toast('Glancing contact · keep your line');tone(120,.07,.025,'triangle');}}
const smooth=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
function wheelGround(offset){
 return sidewalkHeight(px+Math.sin(heading)*offset,pz+Math.cos(heading)*offset);
}
function sampleRiderGround(dt){
 const front=wheelGround(-.54),rear=wheelGround(.51),stepUp=speed>0?front>frontGround:backWalkSpeed>0&&rear>rearGround;
 if(dt>0&&stepUp){speed*=.92;backWalkSpeed*=.9;}
 frontGround=front;
 rearGround=rear;
 const height=(front+rear)*.5,pitch=Math.atan2(front-rear,1.05);
 groundHeight=dt>0?smooth(groundHeight,height,24,dt):height;
 groundPitch=dt>0?smooth(groundPitch,pitch,22,dt):pitch;
}
function resetRiderMotion(){
 backWalkSpeed=0;backWalkHold=0;backWalkTravel=0;backWalkPose=0;pedestrianBump=0;pedestrianContact=null;
 sampleRiderGround(0);
}

function update(dt){if(!running)return;elapsed+=dt;time=practice?120:Math.max(0,time-dt);cooldown=Math.max(0,cooldown-dt);recovering=Math.max(0,recovering-dt);hornCooldown=Math.max(0,hornCooldown-dt);slideCooldown=Math.max(0,slideCooldown-dt);impactShake=Math.max(0,impactShake-dt);pedestrianBump=Math.max(0,pedestrianBump-dt);toastTime-=dt;if(toastTime<0)$('toast').classList.remove('visible');updateStreet(dt);animateCityCyclists(dt);
 const pedalOn=keys.KeyW||keys.ArrowUp,brake=keys.KeyS||keys.ArrowDown,sprint=(keys.ShiftLeft||keys.ShiftRight)&&stamina>1&&pedalOn&&!brake&&!slideActive&&!keys.Space;const steer=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);steerSmooth=smooth(steerSmooth,steer,steer*steerSmooth<0?20:14,dt);
 if(!mounted){if(pedalOn&&!brake&&mountAge<0){mountAge=0;initAudio();}if(mountAge>=0){mountAge+=dt;if(mountAge>=1.1){mounted=true;mountAge=1.1;}}mountTravel+=speed*dt;}
 if(mounted&&pedalOn&&!brake&&speed<.25&&restBlend>.8&&launchAge<0){launchAge=0;launchX=px-.39*Math.cos(heading)+.14*Math.sin(heading);launchZ=pz+.39*Math.sin(heading)+.14*Math.cos(heading);}
 if(launchAge>=0){launchAge+=dt;if(launchAge>1.1)launchAge=-1;}
 driveEffort=smooth(driveEffort,pedalOn&&!brake&&!slideActive?(mounted?1:T.MathUtils.smoothstep(mountAge,.65,1.1)):0,pedalOn?7:2.8,dt);
 // Brief rear-wheel lock: release, low speed, countersteering, and grip recovery end it.
 if(!keys.Space)slideNeedsRelease=false;
 if(keys.Space&&!slideActive&&!slideNeedsRelease&&slideCooldown===0&&speed>3.8){slideActive=true;slideNeedsRelease=true;slideAge=0;slideEntrySpeed=speed;rearGrip=.25;slideSettle=0;skidDistance=0;slidePeak=0;slideStartHeading=heading;slideClean=true;recovering=0;}
 if(slideActive){
  slideAge+=dt;const aligned=Math.abs(angleDiff(heading,travelHeading))<.18;
  const countersteer=steerSmooth*angleDiff(heading,travelHeading)<-.08;
  const speedLost=1-speed/Math.max(slideEntrySpeed,.01);
  rearGrip=T.MathUtils.clamp(.2+speedLost*.95+(countersteer?.22:0)+(brake?.15:0),.18,1);
  slideSettle=slideAge>.2&&aligned?slideSettle+dt:0;
  const recovered=rearGrip>.72||(countersteer&&aligned)||slideSettle>.22;
  if(!keys.Space||speed<2.6||recovered||slideAge>=1.55){const turn=Math.abs(angleDiff(heading,slideStartHeading));slideActive=false;recovering=.45;slideCooldown=.35;if(skidDistance>2&&slidePeak>.25&&turn>.3&&slideClean){cleanSlides++;skidTotal+=skidDistance;toast('SNAP BACK · '+Math.round(skidDistance)+'m');tone(440,.07,.025);}else if(keys.Space)toast('Grip restored · release Space to skid again');skidDistance=0;}
 }else rearGrip=smooth(rearGrip,1,10,dt);
 stamina=T.MathUtils.clamp(stamina+(sprint?-22:12)*dt,0,100);
 // Lumped rider/bike mechanics: force from crank torque and power, plus a brief ground impulse.
 // Cadence is never animated independently of rear-wheel travel (48/17 gearing).
 const mass=90,omega=speed/(WHEEL_RADIUS*GEAR_RATIO),power=sprint?720:390,torque=sprint?155:120;
 const stroke=.72+.28*Math.abs(Math.sin(pedal)),oneFoot=launchAge>=0&&launchAge<.85?.3+.7*Math.max(0,Math.sin(pedal+Math.PI)):1;
 const crankTorque=Math.min(torque,power/Math.max(omega,.5))*stroke*oneFoot*driveEffort;
 const pedalForce=!slideActive?crankTorque*.97/(WHEEL_RADIUS*GEAR_RATIO):0;
 const pushForce=!mounted&&pedalOn&&!brake?Math.max(0,(1.35-speed)*mass*5):launchAge>=0&&launchAge<.38&&pedalOn&&!brake?225*Math.sin(Math.PI*launchAge/.38):0;
 const resistance=speed>0?5.3+.24*speed*speed+(!pedalOn?mass*(.23+.035*speed)*(1-driveEffort):0):0;
 speed=T.MathUtils.clamp(speed+((pedalForce+pushForce-resistance)/mass-(brake?6.5:0)-(slideActive?2.2+speed*.11+Math.abs(slip)*1.4:0))*dt,0,17);
 // A deliberate hold at rest lets the rider put both feet down and walk the bike.
 const wantsBack=brake&&!pedalOn&&!slideActive&&speed===0;
 backWalkHold=wantsBack?backWalkHold+dt:0;
 backWalkSpeed=pedalOn?0:smooth(backWalkSpeed,backWalkHold>=.18?.95:0,backWalkHold>=.18?7:14,dt);
 if(backWalkSpeed<.015)backWalkSpeed=0;
 const rollingSpeed=speed-backWalkSpeed,movementSpeed=Math.abs(rollingSpeed);
 // Speed-sensitive steering reverses the bicycle's yaw when walked backward.
 const turnRate=Math.sign(rollingSpeed)*Math.min(movementSpeed*.34,1.6/(1+movementSpeed*.055));
 yawRate=smooth(yawRate,steerSmooth*turnRate*(slideActive?2.05:1),slideActive?8:16,dt);heading+=yawRate*dt;
 const steerSpeed=Math.sign(rollingSpeed||1)*Math.max(movementSpeed,.5);
 frontSteerAngle=smooth(frontSteerAngle,slideActive?-angleDiff(heading,travelHeading)*.6:Math.atan(1.05*yawRate/steerSpeed),15,dt);wheelSteering.rotation.y=frontSteerAngle;barSteering.rotation.y=frontSteerAngle;
 if(slideActive){const desiredSlip=steerSmooth*Math.min(1.42,speed*.16)*(1-rearGrip*.22);travelHeading+=angleDiff(heading-desiredSlip,travelHeading)*(1-Math.exp(-(4+rearGrip*5)*dt));travelHeading=heading-T.MathUtils.clamp(angleDiff(heading,travelHeading),-1.45,1.45);slidePeak=Math.max(slidePeak,Math.abs(angleDiff(heading,travelHeading)));}else if(recovering>0){travelHeading+=angleDiff(heading,travelHeading)*(1-Math.exp(-(10+rearGrip*9)*dt));}else travelHeading=heading;
 if(speed<.3)travelHeading=heading;
 const startX=px,startZ=pz,alongX=Math.sin(travelHeading),alongZ=Math.cos(travelHeading);
 const backingUp=rollingSpeed<0,contactMargin=backingUp?.001:.03;
 let nx=px-alongX*rollingSpeed*dt,nz=pz-alongZ*rollingSpeed*dt;
 const wall=obstacles.find(o=>Math.abs(nx-o.x)<o.w+.17&&Math.abs(nz-o.z)<o.d+.17);
 if(wall){const penX=wall.w+.17-Math.abs(nx-wall.x),penZ=wall.d+.17-Math.abs(nz-wall.z),margin=backingUp?.171:.19;if(penX<penZ){hit(Math.abs(alongX*movementSpeed),'Wall impact');nx=wall.x+Math.sign(px-wall.x)*(wall.w+margin);}else{hit(Math.abs(alongZ*movementSpeed),'Wall impact');nz=wall.z+Math.sign(pz-wall.z)*(wall.d+margin);}}
 const {minX,maxX,minZ,maxZ}=cityBounds;
 if(nx<minX||nx>maxX||nz<minZ||nz>maxZ){nx=T.MathUtils.clamp(nx,minX,maxX);nz=T.MathUtils.clamp(nz,minZ,maxZ);speed*=.5;backWalkSpeed*=.5;if(cooldown<=0){toast('Edge of the delivery area');cooldown=.6;}}
 px=nx;pz=nz;
 for(let i=0;i<traffic.length;i++){const c=traffic[i],dx=px-c.g.position.x,dz=pz-c.g.position.z,co=Math.cos(c.g.rotation.y),si=Math.sin(c.g.rotation.y),lx=co*dx-si*dz,lz=si*dx+co*dz;const w=(c.g.userData.halfWidth||.9)+.28+(c.g===van&&doorAngle>.35?1.05:0),length=(c.g.userData.halfLength||2.2)+.28;
 if(Math.abs(lx)<w&&Math.abs(lz)<length){const penX=w-Math.abs(lx),penZ=length-Math.abs(lz);let localX=0,localZ=0;if(penX<penZ){localX=Math.sign(lx||1)*(penX+contactMargin);hit(Math.abs(Math.sin(travelHeading-c.g.rotation.y))*movementSpeed+c.velocity*.35,'Vehicle impact');}else{localZ=Math.sign(lz||1)*(penZ+contactMargin);hit(Math.abs(Math.cos(travelHeading-c.g.rotation.y))*movementSpeed+c.velocity*.35,'Vehicle impact');}px+=co*localX+si*localZ;pz+=-si*localX+co*localZ;}
 else if(Math.abs(lx)<w+.6&&Math.abs(lx)>w&&Math.abs(lz)<length+.3&&speed>6&&!nearSeen.has(i)&&cooldown===0){nearMisses++;nearSeen.add(i);toast('Close pass · '+nearMisses+' this run');tone(320,.05,.018);}}
 if(pedestrianContact&&Math.hypot(px-pedestrianContact.g.position.x,pz-pedestrianContact.g.position.z)>.75)pedestrianContact=null;
 for(const p of peds){
  const dx=px-p.g.position.x,dz=pz-p.g.position.z,d=Math.hypot(dx,dz);
  if(d>=.62)continue;
  if(movementSpeed>.15&&!pedestrianContact&&pedestrianBump===0){
   pedestrianBump=.36;
   bumpStrength=T.MathUtils.clamp(.25+movementSpeed*.13,.3,1);
   const localX=dx*Math.cos(heading)-dz*Math.sin(heading);
   bumpSide=Math.sign(localX)||1;
  }
  pedestrianContact??=p;
  hit(movementSpeed,'Pedestrian collision');
  const separation=(backingUp?.621:.64)-d;
  px+=(d>1e-5?dx/d:Math.sin(travelHeading)*Math.sign(rollingSpeed||1))*separation;
  pz+=(d>1e-5?dz/d:Math.cos(travelHeading)*Math.sign(rollingSpeed||1))*separation;
 }
 const backwardDistance=T.MathUtils.clamp((px-startX)*alongX+(pz-startZ)*alongZ,0,Math.max(0,-rollingSpeed*dt));
 if(dt>0)backWalkSpeed=Math.min(backWalkSpeed,backwardDistance/dt);
 backWalkPose=smooth(backWalkPose,backWalkSpeed>.015?1:0,10,dt);
 if(backWalkPose<.005)backWalkPose=0;
 sampleRiderGround(dt);
 if(cooldown===0&&!wall&&(avenues.some(x=>Math.abs(px-x)<10)||streets.some(z=>Math.abs(pz-z)<10))){if(!traffic.some(c=>Math.hypot(px-c.g.position.x,pz-c.g.position.z)<5))lastSafe={x:px,z:pz,h:heading};}
 if(routeHint===0&&pz<125){toast('At W 41st: avenue left, or cut through the service lane');routeHint=1;}if(routeHint===1&&px< -70&&px> -93&&pz<76&&pz>15){toast('Service lane · tight exit ahead');routeHint=2;}
 if(time<=0&&!practice){end(false);return;}const rollDistance=speed*dt-backwardDistance;
 backWalkTravel+=backwardDistance;
 pedal+=slideActive?0:rollDistance/WHEEL_RADIUS/GEAR_RATIO;
 wheels[0].rotation.x-=rollDistance/WHEEL_RADIUS;
 if(!slideActive)wheels[1].rotation.x-=rollDistance/WHEEL_RADIUS;
 updateSkid(dt,slideActive);
 restBlend=smooth(restBlend,launchAge>=0?Math.max(0,1-launchAge/.85):speed<.45&&!pedalOn&&!slideActive?1:0,launchAge>=0?10:7,dt);sprintBlend=smooth(sprintBlend,sprint&&speed>1?1:0,8,dt);skidPose=smooth(skidPose,slideActive?1:0,8,dt);lean.rotation.z=smooth(lean.rotation.z,!mounted?0:(1-backWalkPose)*restBlend*.14+(1-restBlend)*(T.MathUtils.clamp(Math.atan(speed*yawRate/9.81)*(slideActive?1.05:.8),-.6,.6)+Math.sin(pedal)*sprintBlend*(1-skidPose)*.17),14,dt);
}
