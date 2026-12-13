const pedestriansPerBlock = 32;
const peds = Array.from({length: 80}, (_, id) => {
 const g = new T.Group(), coat = [0x3e4f5c,0x776b57,0x637875,0x876151][id%4];
 box(0,1.1,0,.4,.65,.27,coat,g);
 const head = new T.Mesh(new T.SphereGeometry(.17,10,8),mat([0xc39b7c,0x997151,0xd7b799][id%3]));
 head.position.y=1.65;
 g.add(head);
 const a=box(-.11,.46,0,.13,.65,.16,0x303a42,g);
 const b=box(.11,.46,0,.13,.65,.16,0x303a42,g);
 line([-.23,1.38,0],[-.28,.78,.04],.06,coat,g);
 line([.23,1.38,0],[.28,.78,.04],.06,coat,g);
 scene.add(g);
 return {id,g,a,b,phase:rnd()*6,pace:.92+rnd()*.56};
});

function sidewalkAvenue(x){return x< -80?-160:0;}
function sidewalkLane(x,dir){
 const avenue=sidewalkAvenue(x),side=Math.sign(x-avenue);
 return avenue+side*(dir===side?17.1:15.55);
}
function sidewalkCrossing(z){
 const street=Math.round(z/90)*90;
 return {street,edge:streetHalf(street)+.8};
}
function posePedestrian(p){
 if(p.cross){
  p.g.position.set(p.avenue+(p.axis?p.crossLine+p.offset:p.progress),0,p.street+(p.axis?p.progress:p.crossLine+p.offset));
  p.g.rotation.y=p.axis?(p.dir===1?0:Math.PI):(p.dir===1?Math.PI/2:-Math.PI/2);
 }else{
  p.g.position.set(p.x,0,p.z);
  p.g.rotation.y=p.dir===1?0:Math.PI;
 }
 p.g.position.y=sidewalkHeight(p.g.position.x,p.g.position.z);
}

function placeCrossingPedestrian(p,grid){
 const markedCount=avenues.length*streets.length*2;
 const jay=p.id>=markedCount;
 const avenue=avenues[jay?Math.floor((p.id-markedCount)/2):Math.floor(p.id/(streets.length*2))];
 const street=jay?(p.id%2?(avenue===-160?-36:-31):54):streets[Math.floor(p.id/2)%streets.length];
 const axis=!jay&&p.id%2===1;
 const dir=(p.id%4<2)!==axis?1:-1;
 const span=jay?avenueHalf(avenue)-.35:axis?streetHalf(street)+1.45:avenue===-160?16.375:13.15;
 Object.assign(p,{cross:true,jay,avenue,street,axis,dir,span,progress:-dir*span,offset:dir*.55,
  crossLine:jay?0:(axis?avenueHalf(avenue):streetHalf(street))+1.6,nextCross:jay?18+p.id%4*8:0});
 posePedestrian(p);
 const body=streetBody(p,true);
 if(!grid.clear(body))return false;
 grid.add(body);
 return true;
}

function initializePedestrians(grid){
 const crossingCount=avenues.length*streets.length*2+4;
 for(const p of peds){
  p.walking=false;
  p.reason='READY';
  if(p.id<crossingCount&&placeCrossingPedestrian(p,grid))continue;
  const index=(p.id-crossingCount+2*pedestriansPerBlock)%(2*pedestriansPerBlock);
  const first=streets[Math.floor(index/pedestriansPerBlock)],last=first+90;
  const low=first+streetHalf(first)+9,high=last-streetHalf(last)-9;
  const avenue=avenues[Math.floor(index/4)%avenues.length],side=Math.floor(index/8)%2?1:-1;
  const dir=index%2?1:-1;
  Object.assign(p,{cross:false,jay:false,dir,low,high,x:sidewalkLane(avenue+side*16,dir)});
  let placed=false;
  for(let n=0;n<100;n++){
   p.z=low+((p.id*13+n*.83)%(high-low));
   posePedestrian(p);
   const body=streetBody(p,true);
   if(!grid.clear(body))continue;
   grid.add(body);placed=true;break;
  }
  if(!placed)throw new Error('No safe sidewalk spawn for pedestrian '+p.id);
 }
}

function savePed(p){
 return {x:p.g.position.x,y:p.g.position.y,z:p.g.position.z,a:p.g.rotation.y,progress:p.progress,offset:p.offset,
  routeX:p.x,routeZ:p.z,dir:p.dir,walking:p.walking,reason:p.reason,nextCross:p.nextCross};
}
function restorePed(p,s){
 p.progress=s.progress;p.offset=s.offset;p.x=s.routeX;p.z=s.routeZ;p.dir=s.dir;
 p.walking=s.walking;p.reason=s.reason;p.nextCross=s.nextCross;
 p.g.position.set(s.x,s.y,s.z);p.g.rotation.y=s.a;
}

function walkAcross(p,dt,turningAt,crossingTrafficClear){
 const signal=signalAt(p.avenue,p.street);
 const allowed=p.jay?elapsed>=p.nextCross:p.axis?signal.walkV:signal.walkH;
 p.walking=Math.abs(p.progress)<p.span;
 p.reason=p.walking?'CROSSING':allowed?'WAIT TRAFFIC':'WAIT SIGNAL';
 if(!p.walking&&allowed){
  const x=p.avenue+(p.axis?p.crossLine:0),z=p.street+(p.axis?0:p.crossLine);
  p.walking=!turningAt(p.avenue,p.street)&&crossingTrafficClear(x,z,p.axis?1.05:p.span,p.axis?p.span:1.05,!p.axis,p.axis?p.avenue:p.street);
  if(p.walking)p.reason='CROSSING';
 }
 if(p.walking){
  p.offset+=T.MathUtils.clamp(p.dir*.55-p.offset,-dt*.85,dt*.85);
  p.progress+=p.dir*dt*(p.pace+.2);
  if(Math.abs(p.progress)>=p.span&&p.progress*p.dir>0){
   p.progress=p.dir*p.span;
   p.dir*=-1;
   p.nextCross=elapsed+(p.jay?24+p.id%4*9:0);
   p.walking=false;
  }
 }
 posePedestrian(p);
}

function walkSidewalk(p,dt){
 const target=sidewalkLane(p.x,p.dir),lateral=target-p.x;
 const pace=p.pace*(1+.16*Math.sin(elapsed*.36+p.phase));
 const atSide=Math.abs(lateral)<.025;
 const pause=(elapsed+p.phase*11)%31<1.7&&p.id%4===0;
 p.walking=!pause||!atSide;
 p.reason=p.walking?'WALK':'CURB PAUSE';
 if(p.walking){
  if(!atSide){
   p.x+=Math.sign(lateral)*Math.min(Math.abs(lateral),pace*dt);
  }else{
   p.z=T.MathUtils.clamp(p.z+p.dir*dt*pace,p.low,p.high);
   if(p.z===p.high)p.dir=-1;
   if(p.z===p.low)p.dir=1;
  }
 }
 posePedestrian(p);
 if(!atSide)p.g.rotation.y=Math.sign(lateral)*Math.PI/2;
}

function proposePedestrians(dt,turningAt,crossingTrafficClear){
 for(const p of peds){
  if(p.cross)walkAcross(p,dt,turningAt,crossingTrafficClear);
  else walkSidewalk(p,dt);
 }
}
