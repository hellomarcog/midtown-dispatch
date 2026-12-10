const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ctx=vm.createContext({console,Math});vm.runInContext(scripts[0],ctx);const THREE=ctx.THREE;
const noop=()=>{},gradient={addColorStop:noop},canvasContext=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:50})},{get:(o,k)=>o[k]||noop});
const elements=new Map();function element(id){if(!elements.has(id))elements.set(id,{value:id==='quality'?'high':'',style:{},classList:{add:noop,remove:noop,toggle:noop},appendChild:noop,addEventListener:noop,setAttribute:noop,blur:noop,getContext:()=>canvasContext});return elements.get(id);}
const document={getElementById:element,createElement:()=>({getContext:()=>canvasContext}),addEventListener:noop,activeElement:{blur:noop}},window={addEventListener:noop};
THREE.WebGLRenderer=class{constructor(){this.domElement=element('canvas');this.shadowMap={};this.info={render:{calls:0}};this.ratio=1;}setClearColor(){}setSize(){}setPixelRatio(x){this.ratio=x;}getPixelRatio(){return this.ratio;}render(){}};
let frame;const app=scripts[1].replace('window.__ride={','window.__test={traffic,peds,cityFixtures,streetBody,streetOverlap,StreetGrid,initializeStreet,updateStreet,proposeStreet,signalAt,animateCityCyclists,avenueHalf,streetHalf,streetDirection,featuredCorner,signalTiming,turningCab,getMounted:()=>mounted,getMountAge:()=>mountAge,reset,renderer};window.__ride={');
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

function audit(){const grid=new t.StreetGrid(),r={vv:0,pp:0,pv:0,fixtures:0};for(const f of t.cityFixtures)grid.add({...f});for(const b of [...t.traffic.map(c=>t.streetBody(c)),...t.peds.map(p=>t.streetBody(p,true))]){for(const o of grid.nearby(b))if(t.streetOverlap(b,o)){const fixture=t.cityFixtures.some(f=>f.owner===o.owner);r[fixture?'fixtures':b.ped&&o.ped?'pp':b.ped||o.ped?'pv':'vv']++;}grid.add(b);}return r;}
assert.deepStrictEqual(audit(),{vv:0,pp:0,pv:0,fixtures:0});
let maxBoneError=0;ride.keys.KeyW=true;for(let i=0;i<240;i++){ride.step(1/60);const p=ride.pose();for(const pair of p.legLengths)for(const l of pair)maxBoneError=Math.max(maxBoneError,Math.abs(l-.45));}assert(t.getMounted());assert(ride.state().speed>1.5,'launch gets moving');
const release=ride.state();ride.keys.KeyW=false;for(let i=0;i<60;i++)ride.step(1/60);const coast=ride.state();assert(coast.speed>0&&coast.pedal>release.pedal,'fixed gear continues pedaling after releasing W');
for(let i=0;i<60*30;i++)ride.step(1/60);assert(ride.state().speed<.05,'release eventually stops');assert(maxBoneError<.025,'mount leg lengths remain plausible');
console.log('Mechanics',JSON.stringify({launchSpeed:release.speed,afterRelease:coast.speed,finalSpeed:ride.state().speed,maxBoneError}));
// Render with real scene geometry and matrices, substituting only the GPU call.
frame(performance.now());
t.reset(true);
const queuedCars=t.traffic.filter(c=>c.vertical&&!c.parked&&!c.cyclist&&c.lane===3.5&&c.dir===-1);
const lead=queuedCars.find(c=>c.pos===-5);
const follower=queuedCars.find(c=>c.pos===9);
assert(lead&&follower,'queue fixture has two Sixth Avenue cars at the junction');
const riderZ=lead.pos-9;
ride.set(lead.lane,riderZ,0,0);
for(let i=0;i<300;i++)ride.step(1/30);
assert(lead.reason==='RIDER'&&lead.velocity<.1,'the car waits for the stopped rider');
assert(follower.reason==='QUEUE'&&follower.velocity<.1,'the following car joins the queue');
const blockedPosition=lead.pos;
const followerBlockedPosition=follower.pos;
ride.set(20,riderZ,0,0);
for(let i=0;i<300;i++)ride.step(1/30);
assert(blockedPosition-lead.pos>10,'the car clears the blockage after the rider leaves its lane');
assert(followerBlockedPosition-follower.pos>10,'the following car also clears the blockage');
assert.deepStrictEqual(audit(),{vv:0,pp:0,pv:0,fixtures:0});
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
let tick=0;
for(let i=0;tick<totalTicks;i++){
 const ps=t.peds.map(p=>p.dir),loc=t.traffic.map(c=>[c.g.position.x,c.g.position.z]);
 const ticks=Math.min(totalTicks-tick,ticksPerCycle-tick%ticksPerCycle,i%47===0?1:2);
 ride.step(ticks/60);
 const flow=junctionFlow[Math.floor(tick/ticksPerCycle)];
 tick+=ticks;
 const r=audit();for(const k in r){max[k]=Math.max(max[k],r[k]);assert.equal(r[k],0,k+' at '+i);}
 t.peds.forEach((p,j)=>{
  if(!p.cross||p.dir===ps[j])return;
  crossings++;
  flow.pedestrianTrips++;
  if(!p.jay&&p.avenue===cornerX&&p.street===cornerZ)flow.cornerPedestrianTrips++;
 });
 t.traffic.forEach((c,j)=>{
  const [x,z]=loc[j],nx=c.g.position.x,nz=c.g.position.z,d=Math.hypot(nx-x,nz-z);
  if(d>=5)return;
  movement+=d;
  if(!flow||c.parked||c.cyclist)return;
  flow.motorDistance+=d;
  if(Math.abs(nx-cornerX)<12&&crossed(z-cornerZ,nz-cornerZ))flow.avenue++;
  if(Math.abs(nz-cornerZ)<12&&crossed(x-cornerX,nx-cornerX))flow.street++;
 });
 if(i%3600===0)console.log('simulation step',i);
}
console.log('W 41st motor traffic by signal cycle',JSON.stringify(junctionFlow));
for(let i=0;i<Math.floor(totalTicks/ticksPerCycle);i++){
 const {avenue,street,cornerPedestrianTrips,motorDistance}=junctionFlow[i];
 assert(avenue>0&&street>0,`W 41st should pass motor traffic on both axes in cycle ${i+1}`);
 assert(cornerPedestrianTrips>0,`pedestrians should finish crossings at W 41st in cycle ${i+1}`);
 assert(motorDistance>100,`motor traffic should keep moving in cycle ${i+1}`);
}
assert(movement>100,'traffic keeps moving');assert(t.peds.filter(p=>!p.cross).every(p=>{const av=[-160,0].sort((a,b)=>Math.abs(p.x-a)-Math.abs(p.x-b))[0];return Math.abs(p.x-av)>=15.5&&Math.abs(p.x-av)<=17.4;}),'ordinary walkers stay on sidewalks');
console.log('City',JSON.stringify({seconds:ride.state().elapsed-before.elapsed,max,movement,crossings,vehicles:t.traffic.length,cyclists:t.traffic.filter(c=>c.cyclist).length,regularWalkers:t.peds.filter(p=>!p.cross).length,jaywalkers:t.peds.filter(p=>p.jay).length,turns:ride.state().turns}));
