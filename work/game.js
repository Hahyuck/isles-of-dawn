import {homes,shrines,dist,clamp,mix,rng} from './land.js';
export const names=['새벽','북녘','남녘'];
export const powers=[
 ['hand','신의 손',0,'사슴을 쓰다듬거나 주민과 나무를 끌어 옮기세요.'],
 ['up','융기',3,'바다를 드래그해 길을 잇고 평지를 넓히세요.'],
 ['down','침강',4,'높은 땅을 깎거나 상대의 바닷길을 끊으세요.'],
 ['rain','단비',14,'농지에 비를 내려 식량을 얻고 불을 끕니다.'],
 ['bolt','벼락',22,'상대의 집에 불을 내거나 순례대를 돌려보냅니다.'],
 ['flag','인도',0,'성소를 찍으면 수호신과 주민이 함께 출발합니다.']
];
const half=53, width=half*2+1;
const key=(x,z)=>Math.round(x)+half+(Math.round(z)+half)*width;
const coord=i=>({x:i%width-half,z:Math.floor(i/width)-half});
const step8=[1,-1,width,-width,1+width,-1+width,1-width,-1-width];
const siteRad={temple:3.3,house:1.53,field:1.96,beacon:1.75};
export const radius=b=>siteRad[b.kind]||1;
function fresh(){
 let buildings=[],units=[],teams=[];
 homes.forEach(([x,z],team)=>{
  const k=team?-1:1;
  teams.push({food:52,mana:85,spirit:36,target:-1,nextGrowth:14,nextBuild:19,hold:0,nextPrayer:15,stun:0,trees:0});
  buildings.push({x,z,team,kind:'temple',angle:.22*k});
  [[-5.75,-1.9],[-4,2.6],[-7.5,3.6],[-3.3,6.4],[1,6.9],[4.6,1.5],[5.65,-2.7],[8.3,-.3]].forEach(([a,b],i)=>{
   buildings.push({x:x+k*a,z:z+k*b,team,kind:'house',angle:[.72,-.36,.66,.89,-.57,-.76,.23,-.83][i],level:i===3||i===5?2:1,variant:i});
  });
  [[-7.4,7.4],[-6.4,10.5],[-2.1,10.55]].forEach(([a,b],i)=>{
   buildings.push({x:x+k*a,z:z+k*b,kind:'field',team,angle:i==2?.14:-.26,variant:i});
  });
  units.push({kind:'guardian',team,x:x+k*6.45,z:z+k*6.25,angle:-.63,wait:11,act:0});
  for(let i=0;i<23;i++){
   let a=i*2.39996,d=2.93+(i%5)*1.21;
   units.push({kind:'villager',team,x:x+Math.sin(a)*d,z:z+Math.cos(a)*d,angle:-a,variant:i,wait:.05+i*.19});
  }
 });
 shrines.forEach(([x,z],id)=>buildings.push({x,z,id,team:2,kind:'beacon',progress:0}));
 return {buildings,units,teams,time:0,nextAI:43,aiStage:0,aiSite:2,nextEvent:87,nextStorm:58,stamp:0,won:-1,free:false,objective:0};
}
export function createGame(land,saved,events,mode=1){
 const state=saved||fresh(),{buildings,units,teams}=state;
 if(!saved){
  state.mode=mode;state.free=mode===0;state.nextAI=mode===2?12:43;
  state.nextEvent=mode===2?47:87;state.aiSite=mode===2?0:2;
 }
 const random=rng(29138+Math.floor(state.time));
 const {height}=land;
 const home=team=>buildings.find(b=>b.kind==='temple'&&b.team===team);
 const sites=buildings.filter(b=>b.kind==='beacon');
 const guardians=units.filter(u=>u.kind==='guardian');
 const player=teams[0];
 player.alignment??=0;
 function align(value){
  const old=Math.sign(player.alignment)*Math.floor(Math.abs(player.alignment)/25);
  player.alignment=clamp(player.alignment+value,-45,45);
  const now=Math.sign(player.alignment)*Math.floor(Math.abs(player.alignment)/25);
  if(old!==now){
   guardians[0].act=1;
   events.note(now>0?'자비의 아루  ·  식량 생산 증가':now<0?'심판의 아루  ·  성소에서 영향력 증가':'아루가 균형을 되찾았습니다');
  }
 }
 const houses=i=>buildings.filter(b=>b.team===i&&b.kind==='house'&&!b.dead);
 const pop=i=>units.filter(b=>b.team===i&&b.kind==='villager').length;
 const cap=i=>houses(i).reduce((s,b)=>s+b.level*2+1,0)+4;
 const owns=i=>sites.filter(b=>b.team===i&&connected(i,b)).length;
 const roads=[];
 const hgrid=new Float32Array(width*width),prev=[new Int32Array(width*width),new Int32Array(width*width)],todo=new Int32Array(width*width);
 const pass=(i,j)=>hgrid[j]>.27&&Math.abs(hgrid[i]-hgrid[j])<1.52;
 const cost=new Float32Array(hgrid.length),queued=new Uint8Array(hgrid.length);
 function refreshTravel(){
  for(let i=0;i<hgrid.length;i++){let {x,z}=coord(i);hgrid[i]=height(x,z)}
  for(const b of buildings)if(!b.dead&&(b.kind==='field'||b.kind==='house')){
   for(let z=Math.floor(b.z)-2;z<=Math.ceil(b.z)+2;z++)for(let x=Math.floor(b.x)-2;x<=Math.ceil(b.x)+2;x++){
    if((x-b.x)**2+(z-b.z)**2<(b.kind==='field'?2.66:1.84))hgrid[key(x,z)]=-50;
   }
  }
  for(let t=0;t<2;t++){
   let hx=home(t),k=key(hx.x,hx.z),pr=prev[t],len=1;pr.fill(-1);pr[k]=k;todo[0]=k;
   cost.fill(Infinity);cost[k]=0;queued.fill(0);
   for(let p=0;p<len;p++){
    let a=todo[p%todo.length];queued[a]=0;
    for(let d of step8){
     let b=a+d;
     if(!pass(a,b))continue;
     let step=Math.abs(d)===1||Math.abs(d)===width?1:1.414;
     let value=cost[a]+step+1.62*Math.abs(hgrid[b]-hgrid[a])+Math.max(0,1.38-hgrid[b])*2;
     if(value>=cost[b]-.0001)continue;
     if(Math.abs(d)!==1&&Math.abs(d)!==width&&(!pass(a,a+(d>0?width:-width))||!pass(a,a+(d>0?d-width:d+width))))continue;
     pr[b]=a;if(!queued[b]){todo[len++%todo.length]=b;queued[b]=1}cost[b]=value;
    }
   }
  }
 }
 const connected=(team,b)=>prev[team][key(b.x,b.z)]>=0;
 function allowed(x,z,r){
  if(r>.59&&((x+14.4)**2+(z-12)**2<23||(x+19)**2+(z-14)**2<12))return false;
  for(const b of buildings)if(!b.dead&&(x-b.x)**2+(z-b.z)**2<(radius(b)+r+.24)**2)return false;
  if(r>.26)for(const [u,v,a,b] of roads){
   let f=clamp(((x-u)*(a-u)+(z-v)*(b-v))/((a-u)**2+(b-v)**2||1));
   if((x-u-f*(a-u))**2+(z-v-f*(b-v))**2<(r+.67)**2)return false;
  }
  return true;
 }
 function sync(){
  roads.length=0;
  for(let b of buildings)if(!b.dead&&b.kind!=='beacon'&&b.kind!=='temple'){
   let h=home(b.team),parent=h;
   for(let c of buildings)if(c.team===b.team&&!c.dead&&c.kind==='house'&&dist(c,h)+.1<dist(b,h)&&dist(b,c)<dist(b,parent))parent=c;
   roads.push([b.x,b.z,parent.x,parent.z]);
  }
  refreshTravel();
  for(let t=0;t<2;t++)for(let b of sites){
   if(!connected(t,b))continue;
   let prev=home(t);
   for(let pt of route(t,b)){roads.push([prev.x,prev.z,pt.x,pt.z]);prev=pt}
  }
  land.sync(buildings,roads);state.stamp++;
  events.dirty();
 }
 if(!saved){
  for(const b of buildings)if(b.kind==='house'||b.kind==='field')land.flat(b.x,b.z,radius(b)-.04,clamp(height(b.x,b.z),1.75,3));
 }
 sync();
 function route(t,b){
  if(!connected(t,b))return [];
  const a=[];let i=key(b.x,b.z),p=prev[t];
  while(p[i]!==i&&a.length<300){a.push(coord(i));i=p[i]}
  return a.reverse();
 }
 function pickTarget(t,id,quiet=false){
  const tm=teams[t];tm.target=id;
  let band=units.filter(u=>u.team===t&&!u.held);
  let n=Math.min(9,Math.max(4,Math.floor(pop(t)*.36)));
  for(const u of band){
   let next=id<0?-1:(u.kind==='guardian'||n-->0)?id:-1;
   if(u.ordered===next)continue;
   u.ordered=next;u.wait=next>=0?random()*1.25:0;u.path=null;u.reached=false;
  }
  if(t===0&&!quiet){
   if(id<0)events.note('마을로 돌아옵니다');
   else events.note(connected(t,sites[id])?names[id]+' 성소로 순례를 시작합니다':'융기로 바닷길을 이으면 순례대가 출발합니다');
  }
 }
 function atHome(u){
  let h=home(u.team);
  for(let i=0;i<18;i++){
   let a=random()*6.284,r=3.2+random()*1.45;
   let x=h.x+Math.sin(a)*r,z=h.z+Math.cos(a)*r;
   if(allowed(x,z,.01))return {x,z};
  }return {x:h.x,z:h.z+3.4};
 }
 function recover(u,delay=1){
  Object.assign(u,atHome(u),{wait:delay,path:null,reached:false,move:0});
 }
 function commandPath(u,goal){
  let path=route(u.team,goal);
  if(!path.length)return null;
  let i=0,near=999;
  for(let j=0;j<path.length;j++){
   let d=dist(u,path[j]);
   if(d<near){i=j;near=d}
  }
  let list=path.slice(i);
  if(near>2.3){
   let back=route(u.team,u).reverse();
   if(back.length){let set=new Set(path.map(c=>key(c.x,c.z)));
    let cross=back.findIndex(c=>set.has(key(c.x,c.z)));
    if(cross>=0){let a=back[cross];list=back.slice(0,cross).concat(path.slice(path.findIndex(c=>c.x===a.x&&c.z===a.z)))}
    else list=back.concat([homeLoc(u.team)],path);
   }
  }
  while(list.length&&dist(list.at(-1),goal)<2.06)list.pop();
  let angle=(u.variant||0)*2.4+.3+(u.team?0:Math.PI);
  const rad=u.kind==='guardian'?3.1:2.22;
  list.push({x:goal.x+Math.cos(angle)*rad,z:goal.z+Math.sin(angle)*rad});return list;
 }
 const homeLoc=t=>({x:home(t).x,z:home(t).z});
 function move(u,dt){
  if(u.held)return;
  let guardian=u.kind==='guardian',tm=teams[u.team],h=home(u.team);
  u.act=Math.max(0,(u.act||0)-dt*.55);u.move=0;u.wait=(u.wait||0)-dt;
  if(height(u.x,u.z)<.14){recover(u,1.1);return}
  if(u.wait>0)return;
  const site=u.ordered>=0?sites[u.ordered]:null;
  let directed=site&&connected(u.team,site)&&tm.stun<=state.time;
  if(u.stamp!==state.stamp||u.directed!==!!directed){u.stamp=state.stamp;u.path=null;u.directed=!!directed;u.reached=false}
  if(!u.path?.length){
   if(directed){
    if(dist(u,site)<3.85){u.reached=true;u.angle=Math.atan2(site.x-u.x,site.z-u.z);return}
    u.path=commandPath(u,site);
   }else if(dist(u,h)>11.6){
    if(!connected(u.team,u)){recover(u);return}
    u.path=route(u.team,u).reverse().filter(p=>dist(p,h)>3.8);
   }else{
    // Wander only across open dry ground.
    let to=null;
    for(let j=0;j<10;j++){
     const a=random()*6.283,r=guardian?3.5+random()*5.5:3.3+random()*7.8;
     const p={x:h.x+Math.cos(a)*r,z:h.z+Math.sin(a)*r};
     if(height(p.x,p.z)<.5||!allowed(p.x,p.z,guardian?.49:.02))continue;
     let ok=true;
     for(let k=.13;k<1;k+=.14){let x=mix(u.x,p.x,k),z=mix(u.z,p.z,k);
      if(height(x,z)<.41||(!allowed(x,z,-.45)&&k>.29)){ok=false;break}}
     if(ok){to=p;break}
    }
    if(!to){u.wait=1;return}
    u.path=[to];
   }
  }
  if(!u.path?.length)return;
  let p=u.path[0],d=dist(u,p),vel=guardian?1.95:1.4+(u.variant%4)*.11;
  if(!directed)vel*=.72;
  if(d<.09){
   u.path.shift();
   if(!u.path.length&&!directed)u.wait=guardian?5+random()*10:random()*3;
   return;
  }
  let step=clamp(vel*dt/d);
  u.angle=Math.atan2(p.x-u.x,p.z-u.z);
  u.x=mix(u.x,p.x,step);u.z=mix(u.z,p.z,step);u.move=vel/1.95;
 }
 function build(t){
  let tm=teams[t];if(tm.food<12||houses(t).length>=19)return;
  let best,score=999,h=home(t);
  for(let i=0;i<260;i++){
   let ang=random()*6.283,r=4+random()*15;
   let x=h.x+Math.cos(ang)*r,z=h.z+Math.sin(ang)*r;
   if(dist(guardians[t],{x,z})<3.4||!allowed(x,z,1.56)||buildings.some(b=>!b.dead&&Math.hypot(b.x-x,b.z-z)<radius(b)+1.85))continue;
   if(!connected(t,{x,z}))continue;
   let hs=[height(x,z)];for(let k=0;k<8;k++)hs.push(height(x+1.52*Math.sin(k*.7854),z+1.52*Math.cos(k*.7854)));
   let spread=Math.max(...hs)-Math.min(...hs);
   if(Math.min(...hs)<.55||spread>.96)continue;
   let s=r+spread*3+random()*1.6;
   if(s<score){score=s;best={x,z,angle:ang+1.25,variant:i%4,team:t,kind:'house',level:1,born:state.time}}
  }
  if(!best){
   let b=houses(t).find(b=>b.level<3&&!b.fire);
   if(b){b.level++;tm.food-=7;events.fx('build',b.x,b.z,t);events.dirty()}
   return;
  }
  buildings.push(best);tm.food-=11;land.flat(best.x,best.z,1.54);sync();
  events.fx('build',best.x,best.z,t);if(!t)events.note('새 집이 완성됐습니다  ·  수용 인구 +3');
 }
 function ruin(b){
  b.dead=true;b.fire=0;events.fx('down',b.x,b.z,b.team);
 }
 function shape(x,z,up){
  if(!land.sculpt(x,z,up))return false;
  for(let b of buildings)if(!b.dead&&(b.kind==='house'||b.kind==='field')){
   if(height(b.x,b.z)<.32){ruin(b);continue}
   if(Math.hypot(b.x-x,b.z-z)<6)land.flat(b.x,b.z,radius(b)-.09);
  }
  sync();
  for(let u of units)if(!u.held&&height(u.x,u.z)<.24)recover(u);
  return true;
 }
 function cast(index,x,z){
  if(Math.abs(x)>52||Math.abs(z)>52)return;
  const [key,label,cost]=powers[index];
  if(player.mana<cost){events.note('신력이 부족합니다  ·  기도를 기다리세요');return}
  if(index===1||index===2){
   if(!shape(x,z,index===1)){events.note('신전과 성소의 중심은 보호됩니다');return}
   if(index===1)state.objective=Math.max(1,state.objective);
  }
  if(index===3){
   let count=0;
   for(let b of buildings)if(!b.dead&&dist(b,{x,z})<6.3){
    if(b.fire){b.fire=0;count+=4}
    if(b.kind==='field'&&b.team===0)count+=7;
   }
   player.food=Math.min(240,player.food+count+2);
   player.spirit=clamp(player.spirit+5,0,100);
   events.note('단비가 내립니다  ·  식량 +'+(count+2));if(count>0)align(14);
  }
  if(index===4){
   let n=0;
   for(let b of houses(1))if(dist(b,{x,z})<4){b.fire=state.time+22;n++}
   for(let u of units)if(u.team===1&&dist(u,{x,z})<5.25){recover(u,6);n++}
   events.note(n?'붉은 부족에 벼락이 내렸습니다':'붉은 부족의 집이나 순례대 근처를 노리세요');if(n>0)align(-22);
  }
  if(index===5){
   const nearest=sites.slice().sort((a,b)=>dist(a,{x,z})-dist(b,{x,z}))[0];
   if(dist(nearest,{x,z})<5.4){pickTarget(0,nearest.id);x=nearest.x;z=nearest.z}
   else if(dist(home(0),{x,z})<6){pickTarget(0,-1)}
   else {events.note('성소를 선택하세요  ·  신전을 찍으면 귀환합니다');return}
  }
  player.mana-=cost;events.fx(key,x,z,0);
 }
 function bless(){
  let u=guardians[0];if(u.act>.32)return;
  u.act=1;u.wait=2;player.spirit=clamp(player.spirit+4,0,100);
  events.fx('bless',u.x,u.z,0);events.note('아루가 기뻐합니다  ·  유대 +4');align(5);
 }
 function tick(dt){
  state.time+=dt;let t=state.time;
  for(let u of units)move(u,dt);
  for(let i=0;i<2;i++){
   let tm=teams[i],n=pop(i),fields=buildings.filter(b=>!b.dead&&b.team===i&&b.kind==='field').length;
   tm.food=clamp(tm.food+((tm.alignment>=25?.38:.09)+fields*.248+tm.spirit*.0022-n*.019)*dt,0,240);
   tm.mana=clamp(tm.mana+dt*(.47+n*.017+owns(i)*.25+tm.spirit*.002),0,100);
   if(t>tm.nextGrowth){
    tm.nextGrowth=t+11;
    if(n<cap(i)&&tm.food>=5){
     let p=atHome({team:i});tm.food-=4;
     units.push({kind:'villager',team:i,...p,angle:0,variant:n,wait:2});events.dirty();
    }
   }
   if(t>tm.nextBuild){tm.nextBuild=t+26;if(cap(i)-n<14)build(i)}
   if(t>tm.nextPrayer){tm.nextPrayer=t+26;
    if(tm.spirit>=50){
     tm.food=Math.min(240,tm.food+6);tm.mana=Math.min(100,tm.mana+6);
     const g=guardians[i];g.act=1;events.fx('bless',g.x,g.z,i);
     if(i===0)events.note('아루의 축복  ·  식량과 신력 +6');
    }
   }
   tm.hold=owns(i)>=2?tm.hold+dt:0;
   if(tm.hold>=20&&state.won===-1&&!state.free){state.won=i;events.end(i)}
  }
  for(let b of buildings)if(b.fire&&(t>=b.fire||(b.team===1&&b.fire-t<7&&random()<dt*.18))){
   if(t>=b.fire){ruin(b);sync()}else{b.fire=0;events.fx('rain',b.x,b.z,1)}
  }
  for(let b of sites){
   let scores=[0,0];
   for(let u of units)if(!u.held&&dist(b,u)<4.2&&connected(u.team,b))scores[u.team]+=u.kind==='guardian'?3+teams[u.team].spirit*.03+(teams[u.team].alignment<=-25?4:0):1;
   const old=b.team,difference=scores[0]-scores[1];
   if(Math.abs(difference)>.001){
    b.progress=clamp(b.progress+Math.sign(difference)*dt*(2.6+Math.abs(difference)*.68),-100,100);
    if(b.progress===100)b.team=0;
    if(b.progress===-100)b.team=1;
    if((old===0&&b.progress<=0)||(old===1&&b.progress>=0))b.team=2;
   }
   if(old!==b.team){
    events.dirty();events.fx('claim',b.x,b.z,b.team);
    events.note(names[b.id]+' 성소'+['를 차지했습니다','를 붉은 부족이 차지했습니다','가 중립이 됐습니다'][b.team]);
   }
  }
  if(t>state.nextEvent&&state.mode!==0){
   state.nextEvent=t+(state.mode===2?67:118);let b=houses(0).find(b=>!b.fire);
   if(b){b.fire=t+34;events.fx('alarm',b.x,b.z,0);events.note('마을에 불이 났습니다  ·  단비로 꺼 주세요')}
  }
  // Rival builds its own land bridges. If a crossing is cut, repair from home outward.
  if(state.mode===2&&t>state.nextStorm){
   state.nextStorm=t+46;
   const threatened=sites.find(b=>b.team===0&&connected(0,b));
   if(threatened){
    const pts=route(0,threatened).filter(p=>dist(p,threatened)>4.4&&dist(p,home(0))>12);
    let p=pts.at(-1);
    if(p){shape(p.x,p.z,false);events.fx('down',p.x,p.z,1);events.note('상대 신이 '+names[threatened.id]+' 성소로 가는 길을 침강시켰습니다')}
   }
  }
  if(t>state.nextAI&&state.mode!==0){
   state.nextAI=t+(state.mode===2?2.8:4.6);
   let target=sites[state.aiSite];
   const isolated=sites.find(b=>b.team===1&&!connected(1,b));
   if(isolated){target=isolated;state.aiSite=target.id}
   else if(target.team===1&&target.progress<=-95){
    target=sites.find(b=>b.team===0&&b.progress<95)||[sites[0],sites[1],sites[2]].find(b=>b.team!==1)||target;
    state.aiSite=target.id;
   }
   if(connected(1,target)){if(teams[1].target!==target.id)pickTarget(1,target.id)}
   else{
    let h=home(1),len=dist(h,target);
    for(let k=3.6;k<len;k+=1.95){
     let x=mix(h.x,target.x,k/len),z=mix(h.z,target.z,k/len);
     if(buildings.some(b=>!b.dead&&b.kind!=='beacon'&&dist(b,{x,z})<radius(b)+.7&&height(x,z)>.6))continue;
     if(height(x,z)<.62||!connected(1,{x,z})){
      let up=height(x,z)<2.25;
      shape(x,z,up);events.fx(up?'up':'down',x,z,1);break;
     }
    }
   }
  }
 }
 function idle(dt){for(let u of units)if(u.kind==='villager'&&!(u.ordered>=0))move(u,dt)}
 return {idle,state,player,sites,buildings,units,guardians,allowed,sync,home,owns,connected,route,pop,cap,pickTarget,tick,cast,bless,recover};
}
