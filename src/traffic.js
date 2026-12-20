// IDM car following (Treiber): desired gap includes headway and closing speed.
// Signals are staggered by block; all-red clearance and downstream storage prevent box blocking.
const signalTiming={cycle:64,verticalEnd:25,horizontalEnd:54};
const signalStopDistance=19.5;
function signalAt(x,z){const isFeatured=Math.round(x/160)*160===featuredCorner.x&&Math.round(z/90)*90===featuredCorner.z;
const {cycle,verticalEnd,horizontalEnd}=signalTiming,offset=Math.round(z/90)*12+(x< -80?5:0)+(isFeatured?featuredCorner.signalOffset:0);
const phase=((elapsed+offset)%cycle+cycle)%cycle;
return {phase,vertical:phase>=5&&phase<verticalEnd?'green':phase>=verticalEnd&&phase<28?'amber':'red',horizontal:phase>=34&&phase<horizontalEnd?'green':phase>=horizontalEnd&&phase<57?'amber':'red',walkV:phase<9,walkH:phase>=29&&phase<38};}
function avenueCenter(lane){return lane< -80?-160:0;}
function turnPlan(c,j){
 const x=c.vertical?avenueCenter(c.lane):j,z=c.vertical?j:Math.round(c.lane/90)*90,key=x+','+z;
 if(c.cyclist||c.bay||c.mergeTo!=null||c.lastJunction===key)return null;
 const feature=c===turningCab&&c.turns===0&&x===featuredCorner.x&&z===featuredCorner.z;
 const choice=(c.id*7+Math.round(z/90)*3+(x<0?1:0)+c.entryVisits*3+c.turns*5)%10;
 if(!feature&&choice>3)return null;
 const outVertical=!c.vertical;
 let outDir,outLane,crossesOncoming;
 if(c.vertical){
  const lanes=avenueTravelLanes.get(x)[c.dir<0?'north':'south'];
  const inner=c.lane===lanes[c.dir<0?0:lanes.length-1],outer=c.lane===lanes[c.dir<0?lanes.length-1:0];
  outDir=outer?-c.dir:inner?c.dir:0;
  if(!outDir||streetDirection(z)&&streetDirection(z)!==outDir)return null;
  outLane=z+outDir*3.6;
  crossesOncoming=inner&&x===-160;
 }else{
  const wantsSouth=x===-160&&!feature&&(z===0?c.lane>z:choice%2===1);
  if(z===0&&c.lane>z&&!wantsSouth)return null;
  outDir=wantsSouth?1:-1;
  const lanes=avenueTravelLanes.get(x)[wantsSouth?'south':'north'];
  outLane=outDir===c.dir?lanes[outDir<0?lanes.length-1:0]:lanes[outDir<0?0:lanes.length-1];
  crossesOncoming=wantsSouth?c.dir<0:c.dir>0&&!streetDirection(z);
 }
 const p0=new T.Vector2(c.vertical?c.lane:c.pos,c.vertical?c.pos:c.lane);
 const p1=new T.Vector2(c.vertical?c.lane:outLane,c.vertical?outLane:c.lane);
 const p2=outVertical?new T.Vector2(outLane,z+outDir*signalStopDistance):new T.Vector2(x+outDir*signalStopDistance,outLane);
 // Approximate the arc length for timing and sample the actual steering path for clearance.
 const length=(p0.distanceTo(p1)+p1.distanceTo(p2))*.82;
 return {x,z,key,outVertical,outDir,outLane,p0,p1,p2,t:0,length,crossesOncoming};
}
function turnPose(t,u){
 const x=(1-u)*(1-u)*t.p0.x+2*(1-u)*u*t.p1.x+u*u*t.p2.x,z=(1-u)*(1-u)*t.p0.y+2*(1-u)*u*t.p1.y+u*u*t.p2.y;
 const dx=2*(1-u)*(t.p1.x-t.p0.x)+2*u*(t.p2.x-t.p1.x),dz=2*(1-u)*(t.p1.y-t.p0.y)+2*u*(t.p2.y-t.p1.y);
 return {x,z,a:Math.atan2(-dx,-dz),scale:Math.hypot(dx,dz)};
}
function turnSpeed(c){return c.g.userData.halfLength>3?2.6:3.6;}
function moveTurn(c,dt){
 const t=c.turn,old=turnPose(t,t.t),half=c.g.userData.halfLength,width=c.g.userData.halfWidth;
 const look=turnPose(t,Math.min(1,t.t+(half+.8+c.velocity*.45)/old.scale));
 const blocked=peds.some(p=>p.walking&&Math.abs(p.g.position.x-look.x)<width+.68&&Math.abs(p.g.position.z-look.z)<width+.68)||
  running&&Math.hypot(px-look.x,pz-look.z)<2;
 c.velocity=Math.max(0,c.velocity+T.MathUtils.clamp((blocked?0:turnSpeed(c))-c.velocity,-c.braking*dt,c.acceleration*dt));
 t.t=Math.min(1,t.t+c.velocity*dt/old.scale);
 const {x,z,a}=turnPose(t,t.t);
 c.g.position.set(x,0,z);c.g.rotation.y=a;c.reason=blocked?'TURN YIELD':'TURNING';
 if(t.t===1){
  c.vertical=t.outVertical;c.dir=t.outDir;c.lane=t.outLane;c.pos=c.vertical?z:x;c.lastJunction=t.key;c.turns++;c.turn=null;
 }
}
function portalDelay(c){
 const period=[.9,1.2,.75,1.05][Math.floor(elapsed/65)%4];
 return (3+(c.id*13+c.entryVisits*7)%13)*period;
}
function waitAtPortal(c,delay){
 c.recycling=true;c.velocity=0;c.mergeTo=null;c.mergeIntent=null;c.entryAfter=elapsed+delay;c.reason='WAITING TO ENTER';
 c.g.position.set(10000+c.id*16,0,10000);
}
function roadRotation(c){
 return c.vertical?(c.dir<0?0:Math.PI):(c.dir>0?-Math.PI/2:Math.PI/2);
}
function mergePose(c,lane,u){
 const side=(lane-c.mergeFrom)*u*u*(3-2*u),dx=(lane-c.mergeFrom)*6*u*(1-u);
 return {lane:c.mergeFrom+side,angle:Math.atan2(dx,c.mergeLength)*(c.vertical?c.dir:-c.dir)};
}
function parkingPose(plan,u){
 const lateral=plan.laneTo-plan.laneFrom,forward=plan.posTo-plan.posFrom;
 const dx=lateral*6*u*(1-u);
 return {x:plan.laneFrom+lateral*u*u*(3-2*u),z:plan.posFrom+forward*u,a:Math.atan2(-dx,-forward)};
}
function parkingDwell(c){return c.bay.dwell+(c.id*7+c.parkingVisits*13)%9;}
function moveParking(c,dt){
 const plan=c.parkingPlan,pullingIn=c.parkingState==='PULL IN',remaining=(1-plan.u)*plan.length;
 const target=pullingIn?Math.min(2.9,Math.sqrt(2*remaining)):2.9;
 const velocity=smooth(c.velocity,target,1.8,dt),u=Math.min(1,plan.u+(c.velocity+velocity)*.5*dt/plan.length);
 const {x,z,a}=parkingPose(plan,u);
 if(running&&Math.hypot(px-x,pz-z)<3){
  c.velocity=0;c.reason='PARKING YIELD';return;
 }
 plan.u=u;c.velocity=velocity;c.pos=z;c.lane=x;c.reason=c.parkingState;
 c.g.position.set(x,0,z);c.g.rotation.y=a;
 if(u===1){
  c.parkingPlan=null;c.parkingState=pullingIn?'PARKED':'DRIVING';
  if(pullingIn){c.velocity=0;c.parkingVisits++;c.parkAfter=elapsed+parkingDwell(c);}
 }
}
function proposeStreet(dt){
 lights.forEach(l=>{const q=signalAt(l.x,l.z),state=l.vertical?q.vertical:q.horizontal;l.bulbs.forEach((index,i)=>lampMesh.setColorAt(index,lampColors[state===['red','amber','green'][i]?i:3]));l.walk.material=(l.vertical?q.walkV:q.walkH)?walkMaterials.go:walkMaterials.wait;});
 lampMesh.instanceColor.needsUpdate=true;
 const cabApproach=!turningCab.recycling&&!turningCab.vertical&&turningCab.dir<0&&
  Math.abs(turningCab.lane-featuredCorner.z)<10&&turningCab.pos>featuredCorner.x&&turningCab.pos<featuredCorner.x+45;
 indicatorMat.color.setHex((cabApproach||turningCab.turn)&&Math.floor(elapsed*3.8)%2===1?0xffb34c:0x6d512d);
 const movers=traffic.filter(c=>!c.parked),activeTraffic=traffic.filter(c=>!c.recycling);
 const parkingDepartures=movers.filter(c=>c.bay&&c.bay.lane!==c.bay.travelLane&&
  (c.parkingState==='PULL OUT'||c.parkingState==='PARKED'&&elapsed>=c.parkAfter+5));
 const snap=activeTraffic.map(c=>({c,pos:c.pos,lane:c.lane,v:c.velocity||0,half:c.g.userData.halfLength,
  width:c.special?2.55:c.g.userData.halfWidth,mergeIntent:c.mergeTo??c.mergeIntent}));
 const mergeRequests=snap.filter(o=>o.mergeIntent!=null&&!o.c.cyclist);
 const cyclingTraffic=snap.filter(o=>o.c.cyclist);
 const laneBins=[new Map(),new Map()];
 for(const o of snap){
  const bins=laneBins[+o.c.vertical],key=Math.floor(o.lane/4);
  if(!bins.has(key))bins.set(key,[]);
  bins.get(key).push(o);
 }
 const laneNeighbors=(vertical,lane,radius)=>{
  const out=[],bins=laneBins[+vertical];
  for(let k=Math.floor((lane-radius)/4);k<=Math.floor((lane+radius)/4);k++)if(bins.has(k))out.push(...bins.get(k));
  return out;
 };
 const committed=new Map();
 for(const o of snap){
  const key=o.c.turn?.key||o.c.commitJunction;
  if(!key)continue;
  if(!committed.has(key))committed.set(key,[]);
  committed.get(key).push(o.c);
 }
 const crossingPeds=peds.filter(p=>p.cross&&Math.abs(p.progress)<p.span);
 const turningAt=(x,z)=>movers.some(c=>c.turn&&c.turn.x===x&&c.turn.z===z);
 function crossingClear(x,z,w,l){
  const strip={x,z,w,l,c:1,s:0,ped:false};
  return !activeTraffic.some(c=>Math.abs(c.g.position.x-x)<w+5&&Math.abs(c.g.position.z-z)<l+5&&streetOverlap(strip,streetBody(c)));
 }
 function crossingTrafficClear(x,z,w,l,vertical,junction){
  if(!crossingClear(x,z,w,l))return false;
   // Finish a committed vehicle movement before admitting anyone to its exit crossing.
  const lane=vertical?x:z,span=vertical?w:l,line=vertical?z:x;
  return laneNeighbors(vertical,lane,span+2).every(o=>o.c.parked||
   Math.abs(o.lane-lane)>span+o.width||
   Math.abs(o.pos-junction)>=signalStopDistance+o.half||
   (line-o.pos)*o.c.dir< -o.half);
 }
 let turnGrid;
 function maneuverClear(c,length,poseAt,reservations=[]){
  if(!turnGrid){turnGrid=new StreetGrid();for(const f of cityFixtures)turnGrid.add({...f});for(const v of activeTraffic)turnGrid.add(streetBody(v));for(const p of peds)turnGrid.add(streetBody(p,true));}
  const body=streetBody(c),samples=Math.ceil(length/.65);
  for(let i=0;i<=samples;i++){
   const {x,z,a}=poseAt(i/samples);
   const footprint={...body,x,z,a,c:Math.cos(a),s:Math.sin(a)};
   if(!turnGrid.clear(footprint)||reservations.some(strip=>streetOverlap(footprint,strip)))return false;
  }
  return true;
 }
 function startParking(c,pullingIn){
  const bay=c.bay,laneTo=pullingIn?bay.lane:bay.travelLane,posTo=bay.pos+(pullingIn?0:bay.dir*bay.pullLength);
  const plan={laneFrom:c.lane,laneTo,posFrom:c.pos,posTo,u:0,length:Math.hypot(laneTo-c.lane,posTo-c.pos)};
  const half=c.g.userData.halfLength,width=c.g.userData.halfWidth;
  if(!pullingIn){
   const clear=laneNeighbors(true,laneTo,width+2.75).every(o=>o.c===c||
    Math.abs(o.lane-laneTo)>width+o.width+.2||
    Math.abs(o.pos-posTo)>half+o.half+4+o.v*.8);
   if(!clear)return;
  }
  if(!maneuverClear(c,plan.length,u=>parkingPose(plan,u)))return;
  c.parkingPlan=plan;c.parkingState=pullingIn?'PULL IN':'PULL OUT';c.reason=c.parkingState;
 }
 const admittedEntrances=new Set();
 for(const c of movers){
  const half=c.g.userData.halfLength,width=c.g.userData.halfWidth;
  if(c.recycling){
   if(elapsed<c.entryAfter)continue;
   const entry=boundaryPosition(c.baseVertical,-c.baseDir),portal=[c.baseVertical,c.baseLane,c.baseDir].join(',');
   const clear=laneNeighbors(c.baseVertical,c.baseLane,width+2.75).every(o=>
    Math.abs(o.lane-c.baseLane)>width+o.width+.2||Math.abs(o.pos-entry)>half+o.half+5+o.v*.75);
   if(clear&&!admittedEntrances.has(portal)){
    admittedEntrances.add(portal);
    c.recycling=false;c.vertical=c.baseVertical;c.dir=c.baseDir;c.lane=c.baseLane;c.pos=entry;c.lastJunction=null;c.commitJunction=null;c.entryVisits++;
    c.g.position.set(c.vertical?c.lane:c.pos,0,c.vertical?c.pos:c.lane);
    c.g.rotation.y=roadRotation(c);
   }
   continue;
  }
  if(c.parkingPlan){moveParking(c,dt);continue;}
  if(c.parkingState==='PARKED'){
   c.reason='PARKED';
   if(elapsed>=c.parkAfter){
    // A double-parked truck already occupies the travel lane.
    if(c.bay.lane===c.bay.travelLane)c.parkingState='DRIVING';
    else startParking(c,false);
   }
   continue;
  }
  if(c.turn){moveTurn(c,dt);continue;}
  const v=c.velocity,acc=c.acceleration,bay=c.bay;
  const parkingApproach=bay&&(bay.pos-c.pos)*bay.dir-bay.pullLength;
  const parkingApproaching=bay&&c.vertical&&c.dir===bay.dir&&Math.abs(c.lane-bay.travelLane)<.1&&parkingApproach> -3&&parkingApproach<16&&
   !parkingCars.some(o=>o!==c&&o.bay===bay&&o.parkingState!=='DRIVING');
  if(parkingApproaching&&parkingApproach<=0&&v<3){
   startParking(c,true);
   if(c.parkingPlan)continue;
  }
  let freeSpeed=parkingApproaching?Math.min(c.speed,2.5+Math.max(0,parkingApproach)*.28):c.speed;
  const sameLane=laneNeighbors(c.vertical,c.lane,width+2.7);let gap=1000,leadV=c.speed,reason='FLOW';
  const limit=(g,vv,why)=>{if(g<gap){gap=g;leadV=vv;reason=why;}};
  const laneOverlap=o=>Math.abs(o.lane-c.lane)<width+o.width+.15;
  for(const o of sameLane){
   const d=(o.pos-c.pos)*c.dir;
   if(o.c===c||o.c.turn||!laneOverlap(o)||d<=0)continue;
   const parked=o.c.parked||o.c.parkingState==='PARKED';
   limit(d-half-o.half,o.c.dir===c.dir?o.v:0,parked?'PARKED VEHICLE':'QUEUE');
  }
  for(const o of cityFixtures){
   const side=Math.abs((c.vertical?o.x:o.z)-c.lane),d=((c.vertical?o.z:o.x)-c.pos)*c.dir;
   if(side<width+(c.vertical?o.w:o.l)+.2&&d>0)limit(d-half-(c.vertical?o.l:o.w)-.5,0,'ROAD WORK');
  }
  if(c.vertical&&!c.cyclist)for(const departure of parkingDepartures){
   const bay=departure.bay,d=(bay.pos-c.pos)*c.dir;
   // Leave a short opening so a pickup can rejoin a lane even when traffic is queued.
   if(c!==departure&&c.dir===bay.dir&&Math.abs(c.lane-bay.travelLane)<width+1.25&&d>0)
    limit(d-half-2.9,0,'PARKING MERGE');
  }
  if(c.vertical&&!c.cyclist)for(const o of mergeRequests){
   const d=(o.pos-c.pos)*c.dir,room=half+o.half+3.5;
   if(o.c!==c&&o.c.dir===c.dir&&d>room&&Math.abs(o.mergeIntent-c.lane)<width+o.width+.25)
    limit(d-room,0,'MERGE YIELD');
  }
  const intersections=c.vertical?streets:avenues;
  const x0=c.vertical?avenueCenter(c.lane):null,z0=c.vertical?null:Math.round(c.lane/90)*90;
  if(c.commitJunction){
   const [x,z]=c.commitJunction.split(',').map(Number);
   if((c.pos-(c.vertical?z:x))*c.dir>signalStopDistance+half)c.commitJunction=null;
  }
  let pendingTurn;
  for(const j of intersections){
   const d=(j-c.pos)*c.dir,stopGap=d-signalStopDistance-half;
   if(stopGap<-.15||d>85)continue;
   const x=c.vertical?x0:j,z=c.vertical?j:z0,key=x+','+z,q=signalAt(x,z),light=c.vertical?q.vertical:q.horizontal;
   const canStop=v<.5||v*v/(2*c.braking)+1<stopGap;
   if(light==='red'||light==='amber'&&canStop){limit(stopGap,0,'SIGNAL');continue;}
   // Reserve room for the entire vehicle beyond the far crosswalk before entering.
   const exitEdge=c.vertical?streetHalf(j):avenueHalf(j);
   const departure=exitEdge+4+half*2+c.followingGap;
   const blocked=sameLane.some(o=>o.c!==c&&!o.c.turn&&o.c.dir===c.dir&&laneOverlap(o)&&
    (o.pos-c.pos)*c.dir>0&&(o.pos-j)*c.dir-o.half<departure);
   const occupied=committed.get(key)?.some(o=>o!==c&&!o.turn&&o.vertical!==c.vertical)||
    laneNeighbors(!c.vertical,j,16).some(o=>!o.c.turn&&Math.abs(o.pos-c.lane)<o.half+width+1&&Math.abs(o.lane-j)<16);
   const conflicts=committed.get(key)?.some(o=>{
    const t=o.turn;
    if(!t||o===c)return false;
    const side=c.vertical?o.g.position.x:o.g.position.z,end=c.vertical?t.p2.x:t.p2.y;
    const radius=o.g.userData.halfLength+width+.35;
    return c.lane>Math.min(side,end)-radius&&c.lane<Math.max(side,end)+radius;
   });
   if(blocked)limit(stopGap,0,'BLOCKED JUNCTION');
   if(occupied)limit(stopGap,0,'CROSS TRAFFIC');
   if(conflicts)limit(stopGap,0,'TURN CLEARANCE');
   if(!blocked&&!occupied&&!conflicts&&light==='green'&&d<48&&(!pendingTurn||d<pendingTurn.d)){
    const plan=turnPlan(c,j);
    const phaseEnd=c.vertical?signalTiming.verticalEnd:signalTiming.horizontalEnd;
    if(plan&&phaseEnd-q.phase>plan.length/turnSpeed(c)+1.4)pendingTurn={plan,d};
   }
  }
  // Reserve each lane ahead of a pedestrian until they have cleared it.
  for(const p of crossingPeds){
   if(Boolean(p.axis)===c.vertical)continue;
   const laneOffset=c.lane-(c.vertical?p.avenue:p.street);
   const center=(c.vertical?p.street:p.avenue)+p.crossLine;
   const d=(center-c.pos)*c.dir;
   if(Math.abs(laneOffset)<p.span+width&&(laneOffset-p.progress)*p.dir>-(width+.55)&&d>0){
    const junction=c.vertical?p.street:p.avenue;
    const stopGap=(junction-c.pos)*c.dir-signalStopDistance-half;
    limit(stopGap>=-.15?stopGap:d-half-1.15,0,'CROSSWALK');
   }
  }
  if(running){
   const d=((c.vertical?pz:px)-c.pos)*c.dir,side=Math.abs((c.vertical?px:pz)-c.lane);
   if(d>0&&side<width+.7)
    limit(d-half-.75,Math.max(0,(speed-backWalkSpeed)*(c.vertical?-Math.cos(travelHeading):-Math.sin(travelHeading))*c.dir),'RIDER');
  }
  if(pendingTurn){
   const {plan,d}=pendingTurn;
   freeSpeed=Math.min(freeSpeed,turnSpeed(c)+Math.max(0,d-signalStopDistance-4)*.2);
   if(d<=signalStopDistance+half+2.5&&(gap>half+4||reason==='CROSSWALK')){
    const alreadyTurning=committed.get(plan.key)?.some(o=>o.turn);
    const end=plan.outVertical?plan.p2.y:plan.p2.x;
    const exitClear=laneNeighbors(plan.outVertical,plan.outLane,width+2.5).every(o=>o.c===c||
     Math.abs(o.lane-plan.outLane)>width+o.width+.3||Math.abs(o.pos-end)>half+o.half+6+o.v*.5);
    const oncoming=plan.crossesOncoming&&laneNeighbors(c.vertical,c.vertical?plan.x:plan.z,16).some(o=>
     !o.c.parked&&!o.c.cyclist&&o.c.dir!==c.dir&&(o.pos-(c.vertical?plan.z:plan.x))*c.dir>=-half&&
     (o.pos-(c.vertical?plan.z:plan.x))*c.dir<signalStopDistance+o.half+o.v*2.2);
    // A turning car yields to the part of each marked crossing the pedestrian
    // still needs. A person on the opposite crosswalk leaves a clear turn.
    const reservations=crossingPeds.filter(p=>p.avenue===plan.x&&p.street===plan.z).map(p=>{
     const end=p.dir*p.span,mid=(p.progress+end)/2,span=Math.abs(end-p.progress)/2+.55;
     return {x:plan.x+(p.axis?p.crossLine+p.offset:mid),z:plan.z+(p.axis?mid:p.crossLine+p.offset),
      w:p.axis?.72:span,l:p.axis?span:.72,c:1,s:0,ped:false};
    });
    // A turn across a bike lane yields to riders already approaching it. A
    // static footprint check alone misses a rider moving into the turn path.
    for(const bike of cyclingTraffic){
     const vertical=bike.c.vertical,side=vertical?plan.x:plan.z,junction=vertical?plan.z:plan.x;
     if(Math.abs(bike.lane-side)>19||Math.abs(bike.pos-junction)>80||
      vertical!==c.vertical&&bike.c.commitJunction!==plan.key)continue;
     const distance=bike.c.speed*(plan.length/turnSpeed(c)+.8);
     const mid=bike.pos+bike.c.dir*distance/2,span=distance/2+bike.half+.35;
     reservations.push({x:vertical?bike.lane:mid,z:vertical?mid:bike.lane,
      w:vertical?bike.width+.35:span,l:vertical?span:bike.width+.35,c:1,s:0,ped:false});
    }
    if(!alreadyTurning&&exitClear&&!oncoming&&maneuverClear(c,plan.length,u=>turnPose(plan,u),reservations)){
     c.turn=plan;c.commitJunction=plan.key;c.velocity=Math.min(v,turnSpeed(c));c.reason='TURNING';
     if(!committed.has(plan.key))committed.set(plan.key,[]);
     committed.get(plan.key).push(c);
     continue;
    }
   }
  }
  // Drivers merge around a stopped delivery truck or lane works. Cyclists can take
  // the curb-side opening along a queue after checking the same swept footprint.
  const needsMerge=reason==='PARKED VEHICLE'||reason==='ROAD WORK';
  c.mergeIntent=null;
  if(c.vertical&&!bay&&c.mergeTo==null&&((needsMerge&&gap<27)||(c.cyclist&&reason==='QUEUE'&&gap<17&&leadV<2))){
   const direction=c.dir<0?'north':'south',lanes=avenueTravelLanes.get(x0)[direction];
   const candidates=c.cyclist?[x0+(c.dir<0?10:-12.6)]:lanes;
   const length=c.cyclist?5:10;
   const awayFromCrosswalk=intersections.every(j=>{
    const d=(j-c.pos)*c.dir,margin=signalStopDistance+half;
    return d< -margin||d>margin+length;
   });
   if(awayFromCrosswalk){
    const nearbyLanes=candidates.filter(lane=>Math.abs(lane-c.lane)>=1&&Math.abs(lane-c.lane)<5.3)
     .sort((a,b)=>Math.abs(a-c.lane)-Math.abs(b-c.lane));
    const target=nearbyLanes.find(lane=>{
      const frontClear=laneNeighbors(true,lane,width+2.7).every(o=>{
       if(o.c===c||Math.abs(o.lane-lane)>width+o.width+.3&&(o.c.mergeTo==null||Math.abs(o.c.mergeTo-lane)>width+o.width+.3))return true;
       const d=(o.pos-c.pos)*c.dir;
       return d>half+o.half+length+2.5||d< -(half+o.half+3.5+o.v*1.2);
      });
      return frontClear&&maneuverClear(c,length,u=>{
       const merge={...c,mergeFrom:c.lane,mergeLength:length},pose=mergePose(merge,lane,u);
       return {x:pose.lane,z:c.pos+c.dir*length*u,a:roadRotation(c)+pose.angle};
      });
     });
    if(target!==undefined){
     c.mergeTo=target;c.mergeFrom=c.lane;c.mergeLength=length;c.mergeTravel=0;
    }else if(needsMerge&&!c.cyclist&&nearbyLanes.length){
     // Stop far enough back to steer once the next lane offers an opening.
     c.mergeIntent=nearbyLanes[0];
     limit(gap-length-.6,0,reason);
    }
   }
  }
  if(c.mergeTo!=null)freeSpeed=Math.min(freeSpeed,c.cyclist?2.7:3.7);
  const desired=c.followingGap+Math.max(0,v*c.headway+v*(v-leadV)/(2*Math.sqrt(acc*c.braking)));
  const dv=acc*(1-Math.pow(v/freeSpeed,4)-Math.pow(desired/Math.max(.15,gap),2));
  c.velocity=Math.max(0,v+T.MathUtils.clamp(dv,-6,acc)*dt);
  let travel=(v+c.velocity)*.5*dt;
  // Hard guard for emergency queues, independent of frame rate.
  if(travel>Math.max(0,gap-.3)){
   travel=Math.max(0,gap-.3);c.velocity=Math.min(c.velocity,Math.max(0,leadV));
  }
  const previous=c.pos;
  c.pos+=c.dir*travel;c.reason=reason;c.g.rotation.y=roadRotation(c);
  if(c.mergeTo!=null){
   c.mergeTravel+=travel;
   const u=Math.min(1,c.mergeTravel/c.mergeLength),pose=mergePose(c,c.mergeTo,u);
   c.lane=pose.lane;c.g.rotation.y+=pose.angle;c.reason=c.cyclist?'FILTERING':'MERGING';
   if(u===1)c.mergeTo=null;
  }
  for(const j of intersections){
   const entry=j-c.dir*(signalStopDistance+half-.16);
   if((entry-previous)*c.dir>=0&&(entry-c.pos)*c.dir<0){
    const key=c.vertical?x0+','+j:j+','+z0;
    c.commitJunction=key;
    if(!committed.has(key))committed.set(key,[]);
    committed.get(key).push(c);
   }
  }
  if((c.pos-boundaryPosition(c.vertical,c.dir))*c.dir>0){
   waitAtPortal(c,portalDelay(c));
   continue;
  }
  c.g.position.set(c.vertical?c.lane:c.pos,0,c.vertical?c.pos:c.lane);
 }
 proposePedestrians(dt,turningAt,crossingTrafficClear);
 const doorPhase=elapsed%13;doorAngle=smooth(doorAngle,doorPhase>3&&doorPhase<8?1.15:0,3,dt);doorPivot.rotation.y=doorAngle;hazardRing.material.opacity=doorPhase<3?.25+.35*Math.sin(elapsed*8)**2:doorAngle>.2?.6:0;
 if(Math.hypot(px+155,pz-34)<20&&doorPhase<3&&hornCooldown<=0){toast('Loading van · watch the door');tone(240,.13,.02,'triangle');hornCooldown=6;}
}
// Broad phase: local cells only. Narrow phase: oriented rectangles and pedestrian discs.
// Safety is independent of route choice: proposed motion must clear every occupied body.
// Mirrors/bumper overhangs are included; the loading truck reserves its opening door.
let streetReady=false;
const streetStats={blockedVehicles:0,blockedPedestrians:0,acceptedMoves:0,entered:0,exited:0,merges:0,filters:0};
class StreetGrid{
 constructor(){this.cells=new Map();}
 keys(b){const rx=b.ped?b.w+.08:Math.abs(b.c)*b.w+Math.abs(b.s)*b.l+.08,rz=b.ped?b.w+.08:Math.abs(b.s)*b.w+Math.abs(b.c)*b.l+.08,out=[];for(let x=Math.floor((b.x-rx)/8);x<=Math.floor((b.x+rx)/8);x++)for(let z=Math.floor((b.z-rz)/8);z<=Math.floor((b.z+rz)/8);z++)out.push(x*4096+z);return out;}
 add(b){b.cells=this.keys(b);for(const k of b.cells){let a=this.cells.get(k);if(!a)this.cells.set(k,a=new Set());a.add(b);}}
 remove(b){for(const k of b.cells||[])this.cells.get(k)?.delete(b);}
 nearby(b){const out=new Set();for(const k of this.keys(b))for(const o of this.cells.get(k)||[])if(o.owner!==b.owner)out.add(o);return out;}
 clear(b){for(const o of this.nearby(b))if(streetOverlap(b,o))return false;return true;}
}
function streetBody(o,ped=false){return {owner:o,x:o.g.position.x,z:o.g.position.z,a:o.g.rotation.y,c:Math.cos(o.g.rotation.y),s:Math.sin(o.g.rotation.y),w:ped?.38:o.special?2.55:(o.g.userData.halfWidth||1.1)+.04,l:ped?.38:(o.g.userData.halfLength||2.25)+.04,ped};}
function streetOverlap(a,b){
 if(a.ped&&b.ped)return (a.x-b.x)**2+(a.z-b.z)**2<(a.w+b.w+.025)**2;
 if(a.ped||b.ped){const p=a.ped?a:b,r=a.ped?b:a,dx=p.x-r.x,dz=p.z-r.z,c=r.c,s=r.s,x=Math.abs(dx*c-dz*s),z=Math.abs(dx*s+dz*c);return Math.max(0,x-r.w)**2+Math.max(0,z-r.l)**2<(p.w+.04)**2;}
 const ca=a.c,sa=a.s,cb=b.c,sb=b.s,dx=b.x-a.x,dz=b.z-a.z,cc=Math.abs(ca*cb+sa*sb),ss=Math.abs(ca*sb-sa*cb),pad=.06;
 return Math.abs(dx*ca-dz*sa)<a.w+b.w*cc+b.l*ss+pad&&Math.abs(dx*sa+dz*ca)<a.l+b.w*ss+b.l*cc+pad&&Math.abs(dx*cb-dz*sb)<b.w+a.w*cc+a.l*ss+pad&&Math.abs(dx*sb+dz*cb)<b.l+a.w*ss+a.l*cc+pad;
}
const vehicleFields=['pos','lane','vertical','dir','velocity','mergeTo','mergeFrom','mergeLength','mergeTravel','mergeIntent','lastJunction','commitJunction','turns','reason','recycling','entryAfter','entryVisits','parkingState','parkAfter','parkingVisits'];
function saveVehicle(c){const s={x:c.g.position.x,z:c.g.position.z,a:c.g.rotation.y,turn:c.turn?{...c.turn}:null,parkingPlan:c.parkingPlan?{...c.parkingPlan}:null};for(const k of vehicleFields)s[k]=c[k];return s;}
function restoreVehicle(c,s){for(const k of vehicleFields)c[k]=s[k];c.turn=s.turn?{...s.turn}:null;c.parkingPlan=s.parkingPlan?{...s.parkingPlan}:null;c.g.position.set(s.x,0,s.z);c.g.rotation.y=s.a;}
function clearStreetSweep(grid,old,b){
 const d=Math.hypot(b.x-old.x,b.z-old.z),angle=angleDiff(b.a,old.a);if(d<1e-10&&(b.ped||Math.abs(angle)<1e-10))return true;
 // Boundary recycling is a teleport to a separately checked empty entry.
 if(d>30)return grid.clear(b);
 const n=Math.max(1,Math.ceil((d+Math.abs(angle)*Math.hypot(b.w,b.l))/.12));
 const q={...b};for(let i=1;i<=n;i++){q.x=old.x+(b.x-old.x)*i/n;q.z=old.z+(b.z-old.z)*i/n;q.a=old.a+angle*i/n;q.c=Math.cos(q.a);q.s=Math.sin(q.a);if(!grid.clear(q))return false;}return true;
}
function initializeStreet(){
 const grid=new StreetGrid();
 for(const b of cityFixtures)grid.add({...b});
 grid.add({owner:{},x:px,z:pz,w:1.2,l:2,a:0,c:1,s:0,ped:false});
 for(const key of Object.keys(streetStats))streetStats[key]=0;
 // Reset entry schedules before planting the fixed vehicles and curb pickups.
 for(const c of traffic){
  c.entryVisits=0;c.entryAfter=0;c.commitJunction=null;c.mergeIntent=null;c.brakeTime=0;
  if(!c.parked&&c.initialWait)waitAtPortal(c,c.initialWait);
  if(c.parked||c.parkingState==='PARKED'){
   if(c.parkingState==='PARKED'){c.g.position.set(c.lane,0,c.pos);c.g.rotation.y=roadRotation(c);}
   grid.add(streetBody(c));
  }
 }
 for(const c of traffic){
  if(c.parked||c.parkingState==='PARKED'||c.recycling)continue;
  c.g.rotation.y=roadRotation(c);
  const intersections=c.vertical?streets:avenues,entry=boundaryPosition(c.vertical,-c.dir);
  let placed=false;
  while((c.pos-entry)*c.dir>=0){
   c.g.position.set(c.vertical?c.lane:c.pos,0,c.vertical?c.pos:c.lane);
   const body=streetBody(c);
   const inJunction=intersections.some(j=>Math.abs(c.pos-j)<signalStopDistance+body.l);
   if(!inJunction&&grid.clear(body)){grid.add(body);placed=true;break;}
   c.pos-=c.dir*.8;
  }
  if(!placed)waitAtPortal(c,1+(c.id*7)%8);
 }
 initializePedestrians(grid);
 streetReady=true;
}
function updateBrakeLamp(c,previousSpeed,dt){
 // Speeds are m/s. Hold briefly through steady deceleration and release on pull-away.
 const speedChange=c.velocity-previousSpeed;
 if(c.parkingState==='PARKED'||speedChange>.18*dt&&c.velocity>.06)c.brakeTime=0;
 else if(c.velocity<.12||speedChange<-.45*dt)c.brakeTime=.16;
 else c.brakeTime=Math.max(0,(c.brakeTime||0)-dt);
}
function updateStreet(dt){
 if(!streetReady)initializeStreet();
 const before=traffic.map(saveVehicle),pedBefore=peds.map(savePed);
 proposeStreet(dt);
 const after=traffic.map(saveVehicle),pedAfter=peds.map(savePed),grid=new StreetGrid(),bodies=[];for(const b of cityFixtures)grid.add({...b});
 traffic.forEach((c,i)=>{restoreVehicle(c,before[i]);const b=streetBody(c);bodies.push(b);if(!c.recycling)grid.add(b);});
 const pedBodies=peds.map((p,i)=>{restorePed(p,pedBefore[i]);const b=streetBody(p,true);grid.add(b);return b;});
 traffic.forEach((c,i)=>{if(c.parked||before[i].recycling&&after[i].recycling)return;const old=bodies[i];grid.remove(old);restoreVehicle(c,after[i]);if(c.recycling){c.brakeTime=0;if(!c.cyclist)streetStats.exited++;return;}let b=streetBody(c);
 if(!clearStreetSweep(grid,old,b)){restoreVehicle(c,before[i]);c.velocity=0;c.reason='YIELD / OCCUPIED SPACE';streetStats.blockedVehicles++;b=old;}else {
  streetStats.acceptedMoves++;
  if(before[i].recycling&&!c.cyclist)streetStats.entered++;
  if(before[i].mergeTo!=null&&c.mergeTo==null)streetStats[c.cyclist?'filters':'merges']++;
 }
 if(!c.cyclist)updateBrakeLamp(c,before[i].velocity,dt);
 if(!c.recycling)grid.add(b);});
 // Alternate priority so neither direction owns the pavement. Try a small sidestep
 // when blocked; unlike overlap repulsion this never pushes someone into a vehicle.
 const reverse=Math.floor(elapsed*2)%2;for(let j=0;j<peds.length;j++){const i=reverse?peds.length-1-j:j,p=peds[i],old=pedBodies[i],prev=pedBefore[i],next=pedAfter[i];grid.remove(old);restorePed(p,next);let b=streetBody(p,true),ok=clearStreetSweep(grid,old,b);
 if(!ok&&dt>0&&p.cross){for(const side of [p.dir]){
 restorePed(p,prev);const step=side*.85*dt;
 p.offset=T.MathUtils.clamp(p.offset+step,-.62,.62);if(p.axis)p.g.position.x=p.avenue+p.crossLine+p.offset;else p.g.position.z=p.street+p.crossLine+p.offset;
 b=streetBody(p,true);if(clearStreetSweep(grid,old,b)&&Math.hypot(b.x-old.x,b.z-old.z)>.0001){ok=true;break;}
 }}
 if(!ok){restorePed(p,prev);p.walking=false;p.reason='YIELD';b=old;streetStats.blockedPedestrians++;}else p.walking=Math.hypot(b.x-old.x,b.z-old.z)>.00001;
 grid.add(b);p.a.rotation.x=p.walking?Math.sin(elapsed*6+p.phase)*.4:0;p.b.rotation.x=-p.a.rotation.x;
 }
}
// 46/17 vs the player's fixed-gear 48/17 (rider-rig gearRatio): both sit in the documented city single-speed range, so intent is unconfirmed - deliberate commuter tuning or accidental drift. Verify with the owner before folding this into gearRatio.
function animateCityCyclists(dt){for(const c of traffic){if(!c.cyclist)continue;const r=c.g.userData.rig;r.phase+=c.velocity*dt/.35/(46/17);for(const w of r.wheels)w.rotation.x-=c.velocity*dt/.35;for(const leg of r.legs){const a=r.phase+(leg.side>0?Math.PI:0),foot=[leg.side*.14,.34+Math.cos(a)*.16,-Math.sin(a)*.16],hip=[leg.side*.11,1.04,.17],knee=jointBetween(hip,foot,.45,.45,[0,0,-1]);bone(leg.upper,hip,knee);bone(leg.lower,knee,foot);leg.shoe.position.set(...foot);}}}
