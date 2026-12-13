import * as T from 'three';
import {makeRenderer} from './render.js';
import {makeLand,makeNoise,clamp,dist,mix} from './land.js';
import {createNature} from './nature.js';
import {createGame,powers,names} from './game.js';
import {createAudio} from './sound.js';
import {makeEffects} from './effects.js';
import {makeHUD} from './hud.js';
import {createHand} from './hand.js';
const hand=createHand();
const $=s=>document.querySelector(s),canvas=$('#world');
const STORAGE='islesDawn-world-v1',PREF='islesDawn-options-v1';
function get(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
const old=get(STORAGE),opts=get(PREF);
let pendingMode=1;
try{pendingMode=Number(sessionStorage.getItem('dawn-new-game')??1);sessionStorage.removeItem('dawn-new-game')}catch{}
function unpack(data){if(!data)return null;let text=atob(data);return new Float32Array(Uint8Array.from(text,c=>c.charCodeAt(0)).buffer)}
function pack(data){let a=new Uint8Array(data.buffer),s='';for(let i=0;i<a.length;i+=24000)s+=String.fromCharCode(...a.subarray(i,i+24000));return btoa(s)}
const startView={x:-17.55,z:8.9,d:33,yaw:.26,tilt:.62};
let goal={...(old?.cam||startView)},cam={...goal},hud,nature,effects,dirty=true,stamp=-1,playing=false,resetting=false,hoverPoint=null,drag=null,display=true;
const cursor={x:0,y:0,inside:false},keys=new Set();
let gfx;
try{gfx=makeRenderer(canvas)}catch(e){$('#loading p').textContent='이 게임은 WebGL 2가 필요합니다. Chrome이나 Edge에서 그래픽 가속을 켜 주세요.';throw e}
const {scene,camera,render,resize,initWorld}=gfx;
const noise=makeNoise(),land=makeLand(scene,noise,unpack(old?.heights));
initWorld(land,noise);
let audio=createAudio(),unlocked=false;
const c={quality:opts?.quality??2,power:0,audio:opts?.audio??true,speed:1,modal:'',cam,
 select(i){c.power=i;canvas.className=i?'spell':'hand';hud.change();audio.play('button')},
 setSpeed(i){c.speed=i;playing=true;hud.change();c.freeze()},
 setQuality(i){c.quality=i;resize(i);pref()},
 freeze(){audio.pause(!!c.modal||!c.speed||document.hidden)},
 fly(x,z,d=goal.d,yaw=goal.yaw,tilt=goal.tilt){goal={x,z,d,yaw,tilt}},
 home(){goal={...startView}},
 overview(){if(goal.d>76)c.home();else c.fly(0,0,104,0,1.34)},
 send(b){if(!act())return;game.cast(5,b.x,b.z);c.select(0)},
 splash(b){if(!act())return;game.cast(3,b.x,b.z)},
 reset(mode=1){resetting=true;try{sessionStorage.setItem('dawn-new-game',String(mode));localStorage.removeItem(STORAGE)}catch{}location.reload()},
 save,
 mute(){c.audio=!c.audio;audio.enable(c.audio);unlocked=true;c.freeze();pref();hud.change()},
};
function pref(){try{localStorage.setItem(PREF,JSON.stringify({quality:c.quality,audio:c.audio}))}catch{}}
function save(notify=false){
 if(resetting||drag?.held||(!playing&&!notify))return;
 try{
  let record={state:game.state,heights:pack(land.data),trees:nature.getHarvested(),cam};
  localStorage.setItem(STORAGE,JSON.stringify(record));if(notify)hud.note('현재 세계를 저장했습니다');
 }catch{if(notify)hud.note('저장할 수 없습니다. 브라우저의 저장 공간을 확인하세요')}
}
function begin(){
 if(!unlocked){audio.enable(c.audio);unlocked=true;c.freeze()}
}
function act(){if(c.modal)return false;if(!c.speed){hud.note('Space를 눌러 시간을 다시 흐르게 하세요');return false}playing=true;return true}
const game=createGame(land,old?.state,{
 dirty(){dirty=true},note(s){hud?.note(s)},
 fx(kind,x,z,team){effects.fx(kind,x,z,team);if(!team||kind==='claim'||Math.hypot(cam.x-x,cam.z-z)<24)audio.play(kind)},
 end(i){audio.play(i?'lose':'win');hud.menu('end');save()}
},pendingMode);
const {state,player}=game;
resize(c.quality);
nature=createNature(scene,land.height,game.allowed,568);
if(old?.trees)nature.setHarvested(old.trees);
effects=makeEffects(scene,camera,land,game);
stamp=state.stamp;dirty=false;
hud=makeHUD(game,land,camera,c);canvas.className='hand';
if(old){c.speed=0;hud.change();hud.note('저장한 군도입니다  ·  Space로 계속하기');if(state.won>=0&&!state.free)hud.menu('end')}
else if(pendingMode!==1){playing=true;save()}
function sync(){
 if(!dirty)return;
 if(stamp!==state.stamp){nature.refresh();stamp=state.stamp}
 effects.sync();hud.update();dirty=false;
}
const center=new T.Vector3(),ray=new T.Raycaster(),tmp=new T.Vector3(),view=new T.Vector2();
let camY=2.65;
function frameView(dt){
 let mx=+keys.has('KeyD')-keys.has('KeyA')+keys.has('ArrowRight')-keys.has('ArrowLeft'),
 mz=+keys.has('KeyS')-keys.has('KeyW')+keys.has('ArrowDown')-keys.has('ArrowUp');
 goal.yaw+=dt*1.28*(+keys.has('KeyE')-keys.has('KeyQ'));
 scroll(mx*dt*goal.d*.55,mz*dt*goal.d*.55);
 goal.x=clamp(goal.x,-50,50);goal.z=clamp(goal.z,-49,49);goal.d=clamp(goal.d,10,107);goal.tilt=clamp(goal.tilt,.33,1.43);
 const f=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-Math.exp(-dt*(drag?22:8.7));
 for(let k of Object.keys(cam))cam[k]=mix(cam[k],goal[k],f);
 camY=mix(camY,clamp(land.height(cam.x,cam.z)+.19,1.25,7.6),1-Math.exp(-dt*4.1));
 center.set(cam.x,camY,cam.z);
 const a=cam.yaw,b=cam.tilt;
 camera.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(cam.d).add(center);
 camera.position.y=Math.max(camera.position.y,land.height(camera.position.x,camera.position.z)+2.45);
 camera.lookAt(center);camera.updateMatrixWorld(true);
}
function scroll(dx,dz){goal.x+=Math.cos(goal.yaw)*dx+Math.sin(goal.yaw)*dz;goal.z+=Math.cos(goal.yaw)*dz-Math.sin(goal.yaw)*dx}
function hit(x,y){
 view.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(view,camera);
 const {direction:d,origin:o}=ray.ray;if(d.y>=-.03)return null;
 let end=Math.min(210,-o.y/d.y+.15),a=Math.max(0,(o.y-19)/(-d.y)),b=a;
 const above=t=>o.y+d.y*t-Math.max(0,land.height(o.x+d.x*t,o.z+d.z*t));
 for(;b<end&&above(b)>0;b+=.29)a=b;
 for(let i=0;i<9;i++){let m=.5*(a+b);if(above(m)>0)a=m;else b=m}
 let px=o.x+d.x*b,pz=o.z+d.z*b;
 if(Math.abs(px)>53||Math.abs(pz)>53)return null;
 return {x:px,z:pz};
}
function screen(x,y,z){
 tmp.set(x,y,z).project(camera);
 return {x:(tmp.x+1)*innerWidth*.5,y:(1-tmp.y)*innerHeight*.5,z:tmp.z};
}
function under(x,y){
 let min=Infinity,item=null;
 for(let u of game.units){
  if(u.team!==0)continue;
  let is=u.kind==='guardian',h=land.height(u.x,u.z);
  let p=screen(u.x,h+(is?2.2:.53),u.z),k=innerHeight/cam.d;
  let dx=(p.x-x)/(is?2.46*k:Math.max(10,.55*k)),dy=(p.y-y)/(is?2.72*k:Math.max(10,.7*k));
  if(p.z<1&&dx*dx+dy*dy<Math.min(min,1)){item=u;min=dx*dx+dy*dy}
 }
 return item;
}
function treeAt(pt,x,y){
 if(!pt)return null;
 for(let i=0;i<6;i++){
  let f=i*.72/Math.tan(cam.tilt);
  let t=nature.nearestTree(pt.x+Math.sin(cam.yaw)*f,pt.z+Math.cos(cam.yaw)*f,1.34);if(!t)continue;
  let p=screen(t.x,t.y+1.78,t.z);
  if(Math.hypot((p.x-x)*1.6,p.y-y)<innerHeight*3.12/cam.d)return t;
 }return null;
}
function point(e){cursor.x=e.clientX;cursor.y=e.clientY;cursor.inside=true;return hit(cursor.x,cursor.y)}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerleave=()=>{cursor.inside=false};
canvas.onpointerdown=e=>{
 begin();if(c.modal||drag)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);
 let pt=point(e);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,kind:'pan',start:pt,moved:0};
 if(e.button===2||e.shiftKey){drag.kind='rotate';return}
 if(e.button!==0||!pt)return;
 if(c.power){
  if(!act())return;
  drag.kind=c.power<3?'brush':'cast';
  drag.power=c.power;game.cast(c.power,pt.x,pt.z);drag.last=pt;return;
 }
 const u=under(cursor.x,cursor.y);
 if(u&&act()){
  if(u.kind==='guardian'){game.bless();drag.kind='pet';return}
  drag.kind='unit';drag.held=u;u.held=true;audio.play('hand');canvas.className='lift';
  hud.hint('원하는 평지에 주민을 내려놓으세요');return;
 }
 const tree=treeAt(pt,cursor.x,cursor.y);
 if(tree&&act()){
  drag.kind='tree';drag.held=tree;audio.play('hand');canvas.className='lift';hud.hint('나무를 푸른 신전으로 끌어 신력과 식량을 얻으세요');return;
 }
 canvas.className='lift';
};
canvas.onpointermove=e=>{
 let pt=point(e);
 if(!drag||drag.id!==e.pointerId)return;
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 drag.moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
 if(drag.kind==='pan')scroll(-dx*cam.d*.708/innerHeight,-dy*cam.d*.708/innerHeight/Math.sin(cam.tilt));
 if(drag.kind==='rotate'){goal.yaw-=dx*.0055;goal.tilt+=dy*.004}
 if(!pt)return;
 if(drag.kind==='unit'){drag.held.x=pt.x;drag.held.z=pt.z}
 if(drag.kind==='brush'&&c.speed){
  let last=drag.last,d=dist(last,pt);
  if(d>2.65){
   let n=Math.min(16,Math.floor(d/2.65));
   for(let i=1;i<=n;i++){
    let x=mix(last.x,pt.x,i/n),z=mix(last.z,pt.z,i/n);
    game.cast(drag.power,x,z);
   }
   drag.last=pt;
  }
 }
};
function release(cancel=false){
 if(!drag)return;
 const {kind,held,start}=drag;
 let pt=hit(cursor.x,cursor.y);
 if(kind==='unit'){
  held.held=false;held.wait=1.7;held.path=null;held.reached=false;
  if(cancel||!pt||land.height(pt.x,pt.z)<.32||!game.connected(0,pt)){
   game.recover(held);hud.note('본진과 이어진 땅에만 주민을 놓을 수 있습니다');
  }else{held.x=pt.x;held.z=pt.z;effects.fx('hand',pt.x,pt.z);audio.play('hand')}
 }
 if(kind==='tree'){
  nature.carry(held.id,null);
  if(!cancel&&pt&&dist(pt,game.home(0))<5.2&&nature.harvest(held.id)){
   player.trees++;player.food=clamp(player.food+5,0,240);player.mana=clamp(player.mana+10,0,100);
   effects.fx('bless',pt.x,pt.z);audio.play('bless');hud.note('나무를 봉헌했습니다  ·  신력 +10  식량 +5');
  }else hud.note('나무를 푸른 신전까지 끌어오세요');
 }
 if(kind==='pan'&&drag.moved<5&&pt&&!cancel){
  let b=game.sites.find(b=>dist(b,pt)<3.18);
  if(b)c.send(b);else if(dist(game.home(0),pt)<3.5)hud.note('푸른 부족  ·  주민 '+game.pop(0)+'명  /  정원 '+game.cap(0)+'명');
 }
 if(kind==='rotate'&&drag.moved<5)c.select(0);
 drag=null;canvas.className=c.power?'spell':'hand';hud.hint();
}
canvas.onpointerup=()=>release();canvas.onpointercancel=()=>release(true);
canvas.onlostpointercapture=()=>release(true);
canvas.onwheel=e=>{
 e.preventDefault();
 let pt=hit(e.clientX,e.clientY),pre=goal.d;
 goal.d=clamp(goal.d*Math.exp(clamp(e.deltaY*.0011,-.65,.65)),10,107);
 if(pt&&pre>goal.d){let f=(1-goal.d/pre)*.81;goal.x=mix(goal.x,pt.x,f);goal.z=mix(goal.z,pt.z,f)}
 goal.tilt=clamp(goal.tilt+(goal.d-pre)*.006,.33,1.43);
};canvas.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
window.addEventListener('pointerdown',begin,true);
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 begin();let key=e.code;
 if(c.modal){if(key==='Escape'||key==='KeyH')hud.close();return}
 if(key==='Tab'||(key==='Space'&&e.target.matches('button:focus-visible')))return;
 if(['Space','Home','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key))e.preventDefault();
 keys.add(key);if(e.repeat)return;
 if(key==='Space')c.setSpeed(c.speed?0:1);
 if(key==='Home')c.home();
 if(key==='Escape'){if(drag)release(true);else if(c.power)c.select(0);else hud.menu('options')}
 if(key==='KeyH')hud.menu('help');
 if(key==='KeyM')c.mute();
 if(key==='KeyF'){display=!display;$('#hud').hidden=$('#labels').hidden=!display;canvas.style.cursor=display?'':'none'}
 if(key==='KeyT')c.overview();
 if(key.startsWith('Digit')&&+e.key>=1&&+e.key<=6)document.querySelectorAll('.spellkey')[+e.key-1].click();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();release(true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();c.freeze();lastTime=performance.now()});
window.addEventListener('pagehide',()=>save());
setInterval(()=>save(),20000);
let lastTime=performance.now(),t=0,nextHUD=0,first=true,seconds=0;
function loop(now){
 let dt=clamp((now-lastTime)*.001,.001,.10);lastTime=now;
 if(!document.hidden){
  const active=!c.modal&&c.speed;
  let tick=active?dt*c.speed:0;
  t+=tick;seconds+=dt;
  if(!playing&&tick&&!old)game.idle(tick);
  if(playing&&tick)for(let d=tick;d>0&&!c.modal;d-=.0333333)game.tick(Math.min(.0333333,d));
  if(!c.modal)frameView(dt);else if(first)frameView(.1);
  sync();nature.update(t,camera);
  hoverPoint=cursor.inside?hit(cursor.x,cursor.y):null;
  if(drag?.kind==='tree'&&hoverPoint){
   const p=hoverPoint,amt=Math.min(.42,3.18/Math.max(6,camera.position.y));
   nature.carry(drag.held.id,{x:mix(p.x,camera.position.x,amt),z:mix(p.z,camera.position.z,amt),y:mix(Math.max(0,land.height(p.x,p.z)),camera.position.y,amt)-.93});
  }
  hand.update(cursor.x,cursor.y,cursor.inside&&!c.modal&&!c.power&&display,!!drag?.held||drag?.kind==='pet',seconds);
  effects.update(t,tick,hoverPoint,c.power,drag?.held);
  if(display)hud.labels();
  if(seconds>nextHUD){hud.update();nextHUD=seconds+.135}
  const cycle=(state.time/210)%1;
  render(t,center,cam.d,cycle);
  if(first){first=false;$('#loading').classList.add('gone');$('#loading').setAttribute('aria-hidden','true')}
 }
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
