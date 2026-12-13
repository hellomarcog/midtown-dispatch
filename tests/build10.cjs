const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ctx=vm.createContext({console,Math});vm.runInContext(scripts[0],ctx);const THREE=ctx.THREE;
const noop=()=>{},gradient={addColorStop:noop},canvasContext=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:50})},{get:(o,k)=>o[k]||noop});
const elements=new Map();function element(id){if(!elements.has(id))elements.set(id,{value:id==='quality'?'high':'',style:{},classList:{add:noop,remove:noop,toggle:noop},appendChild:noop,addEventListener:noop,setAttribute:noop,blur:noop,getContext:()=>canvasContext});return elements.get(id);}
const document={getElementById:element,createElement:()=>({getContext:()=>canvasContext}),addEventListener:noop,activeElement:{blur:noop}},window={addEventListener:noop};
THREE.WebGLRenderer=class{constructor(){this.domElement=element('canvas');this.shadowMap={};this.info={render:{calls:0}};this.ratio=1;}setClearColor(){}setSize(){}setPixelRatio(x){this.ratio=x;}getPixelRatio(){return this.ratio;}render(){}};
let frame;const app=scripts[1].replace('window.__ride={','window.__test={traffic,peds,cityFixtures,streetBody,streetOverlap,StreetGrid,initializeStreet,updateStreet,proposeStreet,signalAt,animateCityCyclists,avenues,streets,avenueHalf,streetHalf,streetDirection,sidewalkLane,featuredCorner,signalTiming,signalStopDistance,turningCab,parkingCars,wheels,GEAR_RATIO,getMounted:()=>mounted,getMountAge:()=>mountAge,setElapsed:value=>elapsed=value,reset,renderer};window.__ride={');
new Function('THREE','window','document','requestAnimationFrame','localStorage','innerWidth','innerHeight','devicePixelRatio','performance',app)(THREE,window,document,f=>frame=f,{getItem:()=>null,setItem:noop},1440,900,1,performance);
const ride=window.__ride,t=window.__test;assert(ride.state().running&&ride.state().practice,'opens directly in free city ride');assert.equal(ride.pose().mode,'STANDING BESIDE BIKE');assert.equal(t.traffic.filter(c=>c.cyclist).length,24);assert.equal(t.renderer.getPixelRatio(),1);
assert.equal(Math.sign(t.turningCab.baseLane-t.featuredCorner.z),t.turningCab.baseDir,'W 41st cab starts in the lane for its direction');
const streetSnapshot=()=>({vehicles:t.traffic.map(c=>[c.g.position.x,c.g.position.z,c.dir,c.lane]),pedestrians:t.peds.map(p=>[p.g.position.x,p.g.position.z,p.dir,p.cross,p.offset])});
const initialStreet=streetSnapshot();
// A WALK phase controls entry, never strands someone already in the road.
const crossing=t.peds.find(p=>p.cross&&!p.jay&&!p.axis&&!t.signalAt(p.avenue,p.street).walkH);
assert(crossing,'fixture includes a crossing whose WALK phase is closed');
crossing.progress=-crossing.span+.02;crossing.dir=1;
const crossingProgress=crossing.progress;
t.proposeStreet(.1);
assert(crossing.progress>crossingProgress,'an entered pedestrian continues when WALK is closed');
t.reset(true);

function audit(){const grid=new t.StreetGrid(),r={vv:0,pp:0,pv:0,fixtures:0};for(const f of t.cityFixtures)grid.add({...f});for(const b of [...t.traffic.filter(c=>!c.recycling).map(c=>t.streetBody(c)),...t.peds.map(p=>t.streetBody(p,true))]){for(const o of grid.nearby(b))if(t.streetOverlap(b,o)){const fixture=t.cityFixtures.some(f=>f.owner===o.owner);r[fixture?'fixtures':b.ped&&o.ped?'pp':b.ped||o.ped?'pv':'vv']++;}grid.add(b);}return r;}
assert.deepStrictEqual(audit(),{vv:0,pp:0,pv:0,fixtures:0});
let maxBoneError=0;ride.keys.KeyW=true;for(let i=0;i<240;i++){ride.step(1/60);const p=ride.pose();for(const pair of p.legLengths)for(const l of pair)maxBoneError=Math.max(maxBoneError,Math.abs(l-.45));}assert(t.getMounted());assert(ride.state().speed>1.5,'launch gets moving');
const release=ride.state();ride.keys.KeyW=false;for(let i=0;i<60;i++)ride.step(1/60);const coast=ride.state();assert(coast.speed>0&&coast.pedal>release.pedal,'fixed gear continues pedaling after releasing W');
for(let i=0;i<60*30;i++)ride.step(1/60);assert(ride.state().speed<.05,'release eventually stops');assert(maxBoneError<.025,'mount leg lengths remain plausible');
console.log('Mechanics',JSON.stringify({launchSpeed:release.speed,afterRelease:coast.speed,finalSpeed:ride.state().speed,maxBoneError}));
// Render with real scene geometry and matrices, substituting only the GPU call.
frame(performance.now());
t.reset(true);
function withStreetFixture(vehicles,pedestrians,check){
 const originalTraffic=t.traffic.splice(0,t.traffic.length,...vehicles);
 const originalPedestrians=t.peds.splice(0,t.peds.length,...pedestrians);
 try{check();}finally{
  t.traffic.splice(0,t.traffic.length,...originalTraffic);
  t.peds.splice(0,t.peds.length,...originalPedestrians);
  t.reset(true);
 }
}
function stageVehicle(car,position,velocity=0){
 car.pos=position;
 car.velocity=velocity;
 car.g.position.set(car.vertical?car.lane:position,0,car.vertical?position:car.lane);
}
const [lead,follower]=t.traffic.filter(c=>c.vertical&&!c.parked&&!c.cyclist&&c.lane===3.5&&c.dir===-1);
assert(lead&&follower,'queue fixture has two Sixth Avenue cars');
withStreetFixture([lead,follower],[],()=>{
 stageVehicle(lead,155);
 stageVehicle(follower,163);
 const riderZ=lead.pos-9;
 ride.set(lead.lane,riderZ,0,0);
 for(let i=0;i<300;i++)ride.step(1/30);
 assert(lead.reason==='RIDER'&&lead.velocity<.1,'the car waits for the stopped rider');
 assert(follower.reason==='QUEUE'&&follower.velocity<.1,'the following car joins the queue');
 assert(lead.brakeTime>0&&follower.brakeTime>0,'both stopped cars show their brake lights');
 const blockedPosition=lead.pos;
 const followerBlockedPosition=follower.pos;
 ride.set(20,riderZ,0,0);
 let pullAwaySeen=false;
 for(let i=0;i<300;i++){
  ride.step(1/30);
  if(!pullAwaySeen&&lead.velocity>.2){
   assert.equal(lead.brakeTime,0,'brake lights switch off when the car pulls away');
   pullAwaySeen=true;
  }
 }
 assert(pullAwaySeen,'the test observes a pull-away');
 assert(blockedPosition-lead.pos>10,'the car clears the blockage after the rider leaves its lane');
 assert(followerBlockedPosition-follower.pos>10,'the following car also clears the blockage');
 assert.deepStrictEqual(audit(),{vv:0,pp:0,pv:0,fixtures:0});
});
const eastbound=t.traffic.find(c=>!c.vertical&&!c.parked&&c.dir===1&&c.lane===t.featuredCorner.z+3.6);
assert(eastbound,'signal fixture has a W 41st eastbound car');
withStreetFixture([lead,eastbound],[],()=>{
 const {x,z}=t.featuredCorner;
 const avenueStop=z+t.signalStopDistance+lead.g.userData.halfLength;
 const streetStop=x-t.signalStopDistance-eastbound.g.userData.halfLength;
 stageVehicle(lead,avenueStop+2,1);
 stageVehicle(eastbound,streetStop-2,1);
 ride.set(25,150,0,0);
 assert.equal(t.signalAt(x,z).vertical,'red');
 for(let i=0;i<135;i++)ride.step(1/30);
 assert(lead.pos>=avenueStop&&lead.velocity<.5,'red holds the avenue car before the signal line');
 for(let i=0;i<270;i++)ride.step(1/30);
 assert(lead.pos<z,'avenue green releases the waiting car');
 assert(eastbound.pos<=streetStop&&eastbound.velocity<.5,'perpendicular vehicle waits during the avenue phase');
 t.setElapsed(t.signalTiming.verticalEnd);
 stageVehicle(lead,avenueStop+6,3);
 assert.equal(t.signalAt(x,z).vertical,'amber');
 for(let i=0;i<15;i++)ride.step(1/30);
 assert(lead.velocity<3&&lead.pos>avenueStop,'amber slows a car with room to stop');
 t.setElapsed(34);
 assert.equal(t.signalAt(x,z).horizontal,'green');
 for(let i=0;i<270;i++)ride.step(1/30);
 assert(eastbound.g.position.x>streetStop+12,'crosstown green releases the waiting car into the junction');
 assert(lead.pos>=avenueStop,'avenue red holds while crosstown traffic crosses');
});
const sidewalkWalker=t.peds.find(person=>!person.cross);
assert(sidewalkWalker,'signal fixture has an ordinary sidewalk walker');
withStreetFixture([eastbound],[sidewalkWalker],()=>{
 const {z}=t.featuredCorner;
 const curb=z+t.streetHalf(z)+.8;
 Object.assign(sidewalkWalker,{x:t.sidewalkLane(16,-1),z:curb,dir:-1});
 sidewalkWalker.g.position.set(sidewalkWalker.x,0,curb);
 stageVehicle(eastbound,sidewalkWalker.x);
 t.setElapsed(20);
 ride.step(1/30);
 assert.equal(sidewalkWalker.z,curb,'sidewalk walker waits when WALK is closed');
 t.setElapsed(0);
 ride.step(1/30);
 assert.equal(sidewalkWalker.z,curb,'sidewalk walker waits for a vehicle in the crossing');
 stageVehicle(eastbound,40);
 ride.step(1/30);
 assert(sidewalkWalker.z<curb,'sidewalk walker enters when WALK and the crossing are clear');
 const enteredAt=sidewalkWalker.z;
 t.setElapsed(20);
 ride.step(1/30);
 assert(sidewalkWalker.z<enteredAt,'a sidewalk walker already in the crossing continues after WALK closes');
});
const initiallyParked=t.parkingCars.find(car=>car.startsParked);
const parkingArrival=t.parkingCars.find(car=>car.bay===initiallyParked?.bay&&!car.startsParked);
assert(initiallyParked&&parkingArrival,'parking fixture has a parked and an arriving car for one bay');
withStreetFixture([initiallyParked,parkingArrival,lead],[],()=>{
 const bay=initiallyParked.bay;
 lead.vertical=true;lead.dir=bay.dir;lead.lane=bay.travelLane;
 stageVehicle(lead,bay.pos+bay.dir*bay.pullLength);
 t.setElapsed(initiallyParked.parkAfter+.1);
 ride.step(1/30);
 assert.equal(initiallyParked.parkingState,'PARKED','parked car yields while the merge gap is occupied');
 t.traffic.splice(t.traffic.indexOf(lead),1);
 ride.step(1/30);
 assert.equal(initiallyParked.parkingState,'PULL OUT','parked car pulls out after the merge gap clears');
 for(let i=0;i<290&&initiallyParked.parkingState==='PULL OUT';i++){
  ride.step(1/30);
  assert.deepStrictEqual(audit(),{vv:0,pp:0,pv:0,fixtures:0});
 }
 assert.equal(initiallyParked.parkingState,'DRIVING','the pull-out joins the travel lane');
 assert(Math.abs(initiallyParked.lane-bay.travelLane)<1e-8,'pull-out centers the car in the travel lane');
 stageVehicle(parkingArrival,bay.pos-bay.dir*bay.pullLength+.1*bay.dir,1);
 ride.step(1/30);
 assert.equal(parkingArrival.parkingState,'PULL IN','an arriving vehicle takes the open bay');
 for(let i=0;i<350&&parkingArrival.parkingState==='PULL IN';i++){
  ride.step(1/30);
  assert.deepStrictEqual(audit(),{vv:0,pp:0,pv:0,fixtures:0});
 }
 assert.equal(parkingArrival.parkingState,'PARKED','the pull-in reaches a parked dwell');
 assert(Math.abs(parkingArrival.lane-bay.lane)<1e-8,'pull-in centers the car in the bay');
 assert.equal(parkingArrival.velocity,0);
 assert.equal(parkingArrival.brakeTime,0,'dwell-parked cars keep their brake lights off');
});
withStreetFixture([],[],()=>{
 ride.keys.KeyW=true;
 for(let i=0;i<240;i++)ride.step(1/60);
 ride.keys.KeyW=false;
 ride.keys.KeyS=true;
 for(let i=0;i<180&&ride.state().speed>0;i++){
  ride.step(1/60);
  assert.equal(ride.state().backWalkSpeed,0,'braking finishes before reverse starts');
 }
 const stopped=ride.state(),rearWheel=t.wheels[1].rotation.x;
 assert.equal(stopped.speed,0,'holding S stops the rolling bicycle');
 for(let i=0;i<68;i++)ride.step(1/60);
 const backed=ride.state();
 assert(backed.backWalkSpeed>.5&&backed.pz>stopped.pz+.45,'holding S at a stop walks the bicycle backward');
 assert.equal(ride.pose().mode,'WALKING BACKWARD');
 assert(ride.pose().legLengths.flat().every(length=>Math.abs(length-.45)<.025),'reverse steps stay within leg reach');
 const crankTravel=stopped.pedal-backed.pedal;
 assert(crankTravel>0&&Math.abs(t.wheels[1].rotation.x-rearWheel-crankTravel*t.GEAR_RATIO)<1e-8,'the rear wheel drives the fixed gear in reverse');
 ride.keys.KeyW=true;
 for(let i=0;i<10;i++)ride.step(1/60);
 assert.equal(ride.state().backWalkSpeed,0,'W and S together brake without walking backward');
 ride.keys.KeyS=false;
 for(let i=0;i<120;i++)ride.step(1/60);
 assert(ride.state().speed>.8,'forward pedaling works after backing up');
});
withStreetFixture([],[],()=>{
 ride.set(11.2,150,-Math.PI/2,1.5);
 for(let i=0;i<20;i++)ride.step(1/60);
 assert(ride.state().groundPitch>.08&&ride.state().groundHeight>.04,'the front wheel climbs onto the curb first');
 ride.set(13.5,150,-Math.PI/2,0);
 assert(ride.state().groundHeight>.2&&Math.abs(ride.state().groundPitch)<.01,'the bike levels once both wheels are on the sidewalk');
});
const parkedTruck=t.traffic.find(car=>car.parked&&car.lane===-10&&car.g.userData.kind==='truck');
assert(parkedTruck,'reverse contact fixture has a parked truck');
withStreetFixture([parkedTruck],[],()=>{
 const curbGap=parkedTruck.g.userData.halfLength+.295;
 ride.set(parkedTruck.lane,parkedTruck.pos-curbGap,0,0);
 const before=ride.state(),wheel=t.wheels[1].rotation.x;
 ride.keys.KeyS=true;
 for(let i=0;i<120;i++)ride.step(1/60);
 assert(ride.state().pz<parkedTruck.pos-parkedTruck.g.userData.halfLength,'reverse contact stays outside the truck');
 assert(ride.state().pz-before.pz<.05&&t.wheels[1].rotation.x-wheel<.15,'the wheels stop rolling when reverse is blocked');
});
withStreetFixture([],[sidewalkWalker],()=>{
 const {x,z}=sidewalkWalker.g.position;
 ride.set(x-.25,z,-Math.PI/2,1.5);
 ride.step(1/60);
 assert(ride.state().pedestrianBump>.3,'pedestrian contact produces a rider recoil');
 const before=ride.pose().shoulder;
 for(let i=0;i<10;i++)ride.step(1/60);
 assert(Math.hypot(...ride.pose().shoulder.map((value,i)=>value-before[i]))>.05,'the rider visibly moves after contact');
 for(let i=0;i<24;i++)ride.step(1/60);
 assert.equal(ride.state().pedestrianBump,0,'the recoil settles after the contact');
});
// Start traffic observation from the same fresh street state as a new player.
t.reset(true);
assert.deepStrictEqual(streetSnapshot(),initialStreet,'retry restores the same traffic and pedestrian routes');
const {cycle}=t.signalTiming;
const ticksPerCycle=cycle*60;
const totalTicks=Math.round(Number(process.env.SIM_SECONDS||4*cycle)*60);
let max={vv:0,pp:0,pv:0,fixtures:0},movement=0,crossings=0;const before=ride.state();
const junctionFlow=Array.from({length:Math.ceil(totalTicks/ticksPerCycle)},()=>({avenue:0,street:0,pedestrianTrips:0,cornerPedestrianTrips:0,motorDistance:0}));
const crossed=(a,b)=>a<0&&b>=0||a>0&&b<=0;
const {x:cornerX,z:cornerZ}=t.featuredCorner;
const intersections=new Map();
for(const x of t.avenues)for(const z of t.streets){
 intersections.set(`${x},${z}`,{
  x,z,cycles:junctionFlow.map(()=>({north:0,south:0,east:0,west:0,waitingOnGreen:{north:0,south:0,east:0,west:0}})),
  longestStop:0,stoppedVehicle:null,stoppedReason:null
 });
}
const stoppedDurations=new Map(),sidewalkIdleDurations=new Map(),crossingWaitDurations=new Map();
const occupiedJunctions=new Map();
const parkingCounts=new Map(t.parkingCars.map(car=>[car.bay,{pulledIn:0,pulledOut:0}]));
const previousParkingStates=new Map(t.parkingCars.map(car=>[car,car.parkingState]));
let nextSample=30,sidewalkStalls=0,longestSidewalkStall={seconds:0},longestCrossingWait={seconds:0};
const movementDirection=(vertical,dir)=>vertical?(dir<0?'north':'south'):(dir<0?'west':'east');
const nearestJunction=(x,z)=>intersections.get(`${Math.round(x/160)*160},${Math.round(z/90)*90}`);
const insideJunction=(junction,x,z)=>junction&&Math.abs(x-junction.x)<t.avenueHalf(junction.x)-2&&Math.abs(z-junction.z)<t.streetHalf(junction.z)-2;
function countDeparture(vehicle,x,z,nx,nz,cycleIndex){
 const junction=nearestJunction(nx,nz),entered=occupiedJunctions.get(vehicle);
 if(insideJunction(junction,nx,nz)){
  if(entered?.junction===junction||insideJunction(junction,x,z))return;
  const vertical=Math.abs(z-junction.z)>=t.streetHalf(junction.z)-2;
  occupiedJunctions.set(vehicle,{junction,direction:movementDirection(vertical,vertical?Math.sign(nz-z):Math.sign(nx-x))});
 }else if(entered){
  entered.junction.cycles[cycleIndex][entered.direction]++;
  occupiedJunctions.delete(vehicle);
 }
}
function sampleStreet(cycleIndex){
 const waiting=new Set();
 for(const vehicle of t.traffic){
  if(vehicle.parked||vehicle.parkingState==='PARKED'||vehicle.cyclist||vehicle.recycling){stoppedDurations.delete(vehicle);continue;}
  const {x,z}=vehicle.g.position;
  const junction=nearestJunction(x,z);
  if(vehicle.velocity<.25&&insideJunction(junction,x,z)){
   const previous=stoppedDurations.get(vehicle);
   const duration=(previous?.junction===junction?previous.duration:0)+.5;
   stoppedDurations.set(vehicle,{junction,duration});
   if(duration>junction.longestStop){
    junction.longestStop=duration;
    junction.stoppedVehicle=vehicle.id;
    junction.stoppedReason=vehicle.reason;
   }
  }else stoppedDurations.delete(vehicle);
  if(vehicle.velocity>=.5)continue;
  const incomingX=vehicle.vertical?Math.round(x/160)*160:vehicle.dir*Math.ceil(vehicle.dir*x/160)*160;
  const incomingZ=vehicle.vertical?vehicle.dir*Math.ceil(vehicle.dir*z/90)*90:Math.round(z/90)*90;
  const distance=vehicle.vertical?Math.abs(incomingZ-z):Math.abs(incomingX-x);
  const approach=intersections.get(`${incomingX},${incomingZ}`);
  const direction=movementDirection(vehicle.vertical,vehicle.dir);
  const key=`${incomingX},${incomingZ},${direction}`;
  if(approach&&distance>=18&&distance<=65&&!waiting.has(key)){
   const signal=t.signalAt(incomingX,incomingZ);
   if((vehicle.vertical?signal.vertical:signal.horizontal)==='green')approach.cycles[cycleIndex].waitingOnGreen[direction]+=.5;
   waiting.add(key);
  }
 }
 for(const [id,person] of t.peds.entries()){
  if(person.reason==='WAIT SIGNAL'||person.reason==='WAIT TRAFFIC'){
   const duration=(crossingWaitDurations.get(person)||0)+.5;
   crossingWaitDurations.set(person,duration);
   if(duration>longestCrossingWait.seconds){
    longestCrossingWait={seconds:duration,person:id,x:person.g.position.x,z:person.g.position.z,reason:person.reason};
   }
  }else crossingWaitDurations.delete(person);
  if(person.cross||person.walking||person.reason==='WAIT SIGNAL'||person.reason==='WAIT TRAFFIC'){
   sidewalkIdleDurations.delete(person);
   continue;
  }
  const duration=(sidewalkIdleDurations.get(person)||0)+.5;
  sidewalkIdleDurations.set(person,duration);
  if(duration===8)sidewalkStalls++;
  if(duration>longestSidewalkStall.seconds){
   longestSidewalkStall={seconds:duration,person:id,x:person.g.position.x,z:person.g.position.z,reason:person.reason};
  }
 }
}
let tick=0;
for(let i=0;tick<totalTicks;i++){
 const cycleIndex=Math.floor(tick/ticksPerCycle);
 const ps=t.peds.map(p=>p.dir),loc=t.traffic.map(c=>[c.g.position.x,c.g.position.z]);
 const ticks=Math.min(totalTicks-tick,ticksPerCycle-tick%ticksPerCycle,i%47===0?1:2);
 ride.step(ticks/60);
 const flow=junctionFlow[cycleIndex];
 tick+=ticks;
 for(const car of t.parkingCars){
  const previous=previousParkingStates.get(car),counts=parkingCounts.get(car.bay);
  if(previous==='PULL OUT'&&car.parkingState==='DRIVING')counts.pulledOut++;
  if(previous==='PULL IN'&&car.parkingState==='PARKED')counts.pulledIn++;
  previousParkingStates.set(car,car.parkingState);
 }
 const r=audit();for(const k in r){max[k]=Math.max(max[k],r[k]);assert.equal(r[k],0,k+' at '+i);}
 t.peds.forEach((p,j)=>{
  if(!p.cross||p.dir===ps[j])return;
  crossings++;
  flow.pedestrianTrips++;
  if(!p.jay&&p.avenue===cornerX&&p.street===cornerZ)flow.cornerPedestrianTrips++;
 });
 t.traffic.forEach((c,j)=>{
  const [x,z]=loc[j],nx=c.g.position.x,nz=c.g.position.z,d=Math.hypot(nx-x,nz-z);
  if(d>=5){occupiedJunctions.delete(c);return;}
  movement+=d;
  if(!flow||c.parked||c.cyclist||c.recycling)return;
  flow.motorDistance+=d;
  if(d>.0001)countDeparture(c,x,z,nx,nz,cycleIndex);
  if(Math.abs(nx-cornerX)<12&&crossed(z-cornerZ,nz-cornerZ))flow.avenue++;
  if(Math.abs(nz-cornerZ)<12&&crossed(x-cornerX,nx-cornerX))flow.street++;
 });
 if(tick>=nextSample){sampleStreet(cycleIndex);nextSample+=30;}
 if(i%3600===0)console.log('simulation step',i);
}
console.log('W 41st motor traffic by signal cycle',JSON.stringify(junctionFlow));
const completeCycles=Math.floor(totalTicks/ticksPerCycle),flags=[];
for(const [location,junction] of intersections){
 if(junction.longestStop>=4)flags.push({location,stoppedInIntersection:junction.longestStop,vehicle:junction.stoppedVehicle,reason:junction.stoppedReason});
 for(const [i,cycle] of junction.cycles.slice(0,completeCycles).entries()){
  for(const [direction,waiting] of Object.entries(cycle.waitingOnGreen)){
   if(waiting>=5&&cycle[direction]===0)flags.push({location,cycle:i+1,direction,queuedGreenSeconds:waiting,departures:0});
  }
 }
}
if(sidewalkStalls)flags.push({sidewalkStalls,longestSidewalkStall});
if(longestCrossingWait.seconds>=2*cycle)flags.push({longestCrossingWait});
const intersectionFlow=[...intersections].map(([location,{cycles,longestStop}])=>({
 location,
 north:cycles.map(cycle=>cycle.north),
 south:cycles.map(cycle=>cycle.south),
 east:cycles.map(cycle=>cycle.east),
 west:cycles.map(cycle=>cycle.west),
 longestStop
}));
const parking=[...parkingCounts].map(([bay,counts])=>({x:bay.lane,z:bay.pos,...counts}));
if(completeCycles>=4){
 for(const bay of parking)if(!bay.pulledIn||!bay.pulledOut)flags.push({parkingBay:[bay.x,bay.z],pulledIn:bay.pulledIn,pulledOut:bay.pulledOut});
}
console.log('Build evaluation',JSON.stringify({intersections:intersectionFlow,parking,flags}));
for(let i=0;i<completeCycles;i++){
 const {avenue,street,cornerPedestrianTrips,motorDistance}=junctionFlow[i];
 assert(avenue>0&&street>0,`W 41st should pass motor traffic on both axes in cycle ${i+1}`);
 assert(cornerPedestrianTrips>0,`pedestrians should finish crossings at W 41st in cycle ${i+1}`);
 assert(motorDistance>100,`motor traffic should keep moving in cycle ${i+1}`);
}
assert(movement>100,'traffic keeps moving');assert(t.peds.filter(p=>!p.cross).every(p=>{const av=[-160,0].sort((a,b)=>Math.abs(p.x-a)-Math.abs(p.x-b))[0];return Math.abs(p.x-av)>=15.5&&Math.abs(p.x-av)<=17.4;}),'ordinary walkers stay on sidewalks');
console.log('City',JSON.stringify({seconds:ride.state().elapsed-before.elapsed,max,movement,crossings,vehicles:t.traffic.length,cyclists:t.traffic.filter(c=>c.cyclist).length,regularWalkers:t.peds.filter(p=>!p.cross).length,jaywalkers:t.peds.filter(p=>p.jay).length,turns:ride.state().turns}));
