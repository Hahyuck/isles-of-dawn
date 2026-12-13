import * as T from 'three';
import {rng,clamp,dist} from './land.js';
import {makeVillageKit} from './village.js';
import {createGuardian} from './guardian.js';
const {sin,cos,PI}=Math;
const TAU=2*PI;
export function makeEffects(scene,camera,land,game){
 const kit=makeVillageKit(),models=new Map(),random=rng(12034),bursts=[],rain=[],bolts=[];
 const ground=(x,z)=>Math.max(.03,land.height(x,z));
 const teams=[0x6cf8e6,0xff8055,0xffda72];
 const tint=[0xffcd7f,0x75ffc4,0x84d0ff,0x65dfff,0xffb85e,0xffde76];
 const colors={hand:0xffd875,up:0x8eff9c,down:0x99dfff,rain:0x75dfff,bolt:0xffbb58,flag:0xf8cb5c,build:0xffbb50,claim:0xffec97,bless:0xffe27a};
 const smokes=[],beams=[];
 function sync(){
  smokes.length=0;beams.length=0;
  for(const b of [...game.buildings,...game.units]){
   let key=b.team+'/'+(b.level||0);
   let m=models.get(b);
   if(m&&(m.key!==key||b.dead)){scene.remove(m.obj);m=null;models.delete(b)}
   if(b.dead)continue;
   if(!m){
    const animal=b.kind==='guardian'?createGuardian(b.team):null;
    const obj=animal?animal.root:kit[b.kind](b.team,b.variant,b.level);
    const base=land.height(b.x,b.z);
    obj.position.set(b.x,base,b.z);obj.rotation.y=b.angle||0;
    scene.add(obj);m={obj,key,animal};models.set(b,m);
   }
   let obj=m.obj;
   if(b.kind==='villager'||b.kind==='guardian')continue;
   obj.position.y=land.height(b.x,b.z)-.035;
   if(obj.userData.smoke)smokes.push(obj.localToWorld(new T.Vector3(...obj.userData.smoke)));
   if(obj.userData.glow)beams.push({p:obj.localToWorld(new T.Vector3(...obj.userData.glow)),b});
  }
 }
 sync();
 // World-space spell boundary with interrupted orbit and cardinal accents.
 const mark=new T.Group();scene.add(mark);
 const bands=[];
 function ring(r,w,arc,n){
  const g=new T.BufferGeometry(),arr=[],ix=[];
  for(let i=0;i<=n;i++){arr.push(0,0,0,0,0,0);let a=i*2;if(i)ix.push(a-2,a,a-1,a-1,a,a+1)}
  g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.setIndex(ix);
  let o=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.91,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
  o.frustumCulled=false;mark.add(o);bands.push({o,r,w,arc,n});
 }
 ring(1,.025,TAU,120);
 for(let i=0;i<4;i++)ring(.942,.015,1.24,32);
 function cursor(pt,index,t,held){
  mark.visible=!!pt&&(index!==0||!!held);if(!mark.visible)return;
  const R=held?.92:[1,3.77,3.77,6.28,4.6,3.9][index];
  bands.forEach(({o,r,w,arc,n},k)=>{
   o.material.color.setHex(tint[index]).multiplyScalar(1.3);
   const p=o.geometry.attributes.position;
   for(let i=0;i<=n;i++)for(let j=0;j<2;j++){
    let a=(i/n)*arc+(k-1)*PI*.5+t*.54;
    let x=pt.x+sin(a)*(r-j*w)*R,z=pt.z+cos(a)*(r-j*w)*R;
    p.setXYZ(2*i+j,x,ground(x,z)+.115,z);
   }
   p.needsUpdate=true;
  });
 }
 function sprites(n,add){
  const p=new T.BufferGeometry();
  const attr=(name,len)=>{let a=new T.BufferAttribute(new Float32Array(n*len),len);p.setAttribute(name,a);return a};
  let pos=attr('position',3),col=attr('tint',4),size=attr('rad',1),i=0;
  const uniforms={px:{value:1}};
  let o=new T.Points(p,new T.ShaderMaterial({uniforms,transparent:true,blending:add?T.AdditiveBlending:T.NormalBlending,depthWrite:false,
  vertexShader:`attribute vec4 tint; attribute float rad; varying vec4 c;uniform float px;void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(rad*px/-q.z,1.,232.);c=tint;}`,
  fragmentShader:`varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
  float a=pow(max(0.,1.-d*d),3.);gl_FragColor=vec4(c.rgb,c.a*a);}`}));
  o.frustumCulled=false;scene.add(o);
  return {put(x,y,z,r,c,a){
    if(i>=n)return;pos.setXYZ(i,x,y,z);size.setX(i,r);col.setXYZW(i,c.r,c.g,c.b,a);i++;
   },flush(){uniforms.px.value=document.querySelector('#world').height*1.41;p.setDrawRange(0,i);pos.needsUpdate=col.needsUpdate=size.needsUpdate=true;i=0}};
 }
 const glow=sprites(6200,true),mist=sprites(1100,false);
 const honey=new T.Color(0xffdd89).multiplyScalar(2.5),silver=new T.Color(0xf9efe0),ash=new T.Color(0x403537),orange=new T.Color(0xff690d).multiplyScalar(2.9),white=new T.Color(0xf8fff5);
 const luminosity=teams.map(c=>new T.Color(c).multiplyScalar(1.95));
 const lightningMat=new T.LineBasicMaterial({color:new T.Color(3.4,3.7,5.2),transparent:true});
 const flash=new T.PointLight(0xb3d6ff,0,20,1.6);scene.add(flash);
 function fx(kind,x,z,team=0){
  let y=ground(x,z),start=game.state.time;
  bursts.push({x,y,z,start,kind,c:new T.Color(team?teams[team]:colors[kind]||colors.bolt).multiplyScalar(2.1)});
  if(kind==='rain')rain.push({x,y,z,start});
  if(kind==='bolt'){
   flash.position.set(x,y+3,z);
   for(let k=0;k<5;k++){
    let p=[];for(let j=0;j<17;j++){
     let r=j?j/16:0;
     p.push(new T.Vector3(x+(random()-.5)*(j?1.6:0)+r*3+k*.057,y+17*r,z+(random()-.5)*(j?1.65:0)));
    }
    let mesh=new T.Line(new T.BufferGeometry().setFromPoints(p),lightningMat);
    bolts.push({start,mesh});scene.add(mesh);
   }
  }
 }
 const birds=new T.BufferGeometry(),flock=new Float32Array(7*120*3),tints=new Float32Array(flock.length);
 birds.setAttribute('position',new T.BufferAttribute(flock,3));birds.setAttribute('color',new T.BufferAttribute(tints,3));
 let wings=new T.Mesh(birds,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 wings.frustumCulled=false;scene.add(wings);
 const droplet=new T.BufferGeometry(),drops=new Float32Array(900*6);
 droplet.setAttribute('position',new T.BufferAttribute(drops,3));
 let shower=new T.LineSegments(droplet,new T.LineBasicMaterial({transparent:true,opacity:.54,color:0x99deff,depthWrite:false}));
 shower.frustumCulled=false;scene.add(shower);
 const dryads=Array.from({length:166},()=>{let x=random()*37-37,z=random()*24-6;return {x,z,v:random()}});
 const beamGeo=new T.CylinderGeometry(.76,.178,6,20,1,true);
 const pillars=game.sites.map(()=>{let o=new T.Mesh(beamGeo,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color()}},vertexShader:`varying float a;void main(){a=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 c;varying float a; void main(){gl_FragColor=vec4(c,.18*(1.-a)*(1.-a));}`}));scene.add(o);return o});
 function update(t,dt,pointer,index,held){
  const time=game.state.time;
  cursor(pointer,index,t,held);
  for(let b of game.units){
   const m=models.get(b);if(!m)continue;const {obj,animal}=m;
   const delta=b.angle-obj.rotation.y;
   obj.rotation.y+=Math.atan2(sin(delta),cos(delta))*Math.min(1,dt*8);
   obj.position.x=b.x;obj.position.z=b.z;
   const lift=b.held?3.2:0;
   obj.position.y=ground(b.x,b.z)+lift;
   if(animal){animal.influence(game.player.alignment);animal.update(t,b.move||0,b.act||0)}
   else{obj.position.y+=Math.abs(sin(t*8+b.variant))*.125*(b.move||0);obj.rotation.z=.12*sin(t*8+b.variant)*(b.move||0)}
  }
  for(let b of game.buildings)if(!b.dead){
   const o=models.get(b)?.obj;
   if(b.born&&o){let u=clamp((time-b.born)/1.65);o.scale.setScalar(.002+.998*(1-Math.pow(1-u,3))+sin(PI*u)*.08)}
   if(b.fire){
    const y=ground(b.x,b.z)+1;
    for(let i=0;i<64;i++){
     let a=i*2.36,u=(t*1.08+.652*i)%1;
     let x=b.x+sin(a)*(.89-u*.73),z=b.z+cos(a)*(.89-u*.73);
     glow.put(x,y+2.7*u,z,1.12-u,orange,1.-u);
     if(i<24)mist.put(x-.8*u,y+2+u*3.55,z,1.15+u,ash,.54-u*.52);
    }
   }
  }
  smokes.forEach((p,i)=>{
   for(let j=0;j<8;j++){let a=(.25*t+j/8+.193*i)%1;mist.put(p.x+a*a*1.58,p.y+.1+2.58*a,p.z+.2*sin(t+j*2.7)*a,.31+a*1.42,silver,.33*(1-a))}
  });
  beams.forEach(({p,b})=>{
   const c=luminosity[b.team];glow.put(p.x,p.y,p.z,2.4,c,.35+.12*cos(t*2));
   if(b.kind==='beacon'){
    let o=pillars[b.id];o.position.set(p.x,p.y+3,p.z);o.material.uniforms.c.value.copy(c);
    for(let i=0;i<19;i++){
     let v=(i*.635+t*.23)%1;glow.put(p.x+cos(i+t)*v,p.y+v*4,p.z+sin(i+t)*v,.13,c,1-v);
    }
   }
  });
  for(let j=0;j<dryads.length;j++){
   let {x,z,v}=dryads[j];x+=sin(t*.66+v*21);z+=cos(t*.81+v*18);
   let y=ground(x,z);if(y>.6)glow.put(x,y+.29+v*1.75+.31*sin(t*1.6+v*15),z,.073+v*.063,honey,.49+.5*sin(v*16+t*2.8));
  }
  for(let i=bursts.length-1;i>=0;i--){
   let {x,y,z,c,start,kind}=bursts[i],u=(time-start)/1.67;
   if(u>1){bursts.splice(i,1);continue}
   let rise=kind==='bless'||kind==='claim';
   for(let k=0;k<85;k++){
    let a=k*2.4,r=(rise?2.4:4.2)*Math.sqrt(u)*(.3+.69*(k*.693%1));
    glow.put(x+cos(a)*r,y+(rise?5*u:sin(u*PI)*3.3)*(1-k/92)+.21,z+sin(a)*r,.14+.26*(1-u),c,1-u);
   }
  }
  flash.intensity=0;
  for(let i=bolts.length-1;i>=0;i--){
   let {start,mesh}=bolts[i],u=(time-start)/.52;
   if(u>=1){scene.remove(mesh);mesh.geometry.dispose();bolts.splice(i,1)}
   else{lightningMat.opacity=(1-u)*(.6+.4*cos(u*20));flash.intensity=lightningMat.opacity*150}
  }
  let n=0;
  for(let i=rain.length-1;i>=0;i--){
   let {x,y,z,start}=rain[i],u=(time-start)/4.5;
   if(u>1){rain.splice(i,1);continue}
   for(let k=0;k<440&&n<drops.length;k++){
    let r=6.1*Math.sqrt(k*.618%1),a=k*2.585;
    let p=x+r*cos(a),q=z+r*sin(a),h=(k*.831+t*1.21)%1;
    let yy=ground(p,q)+h*7.54;
    drops[n++]=p-h;drops[n++]=yy;drops[n++]=q;drops[n++]=p-h-.09;drops[n++]=yy+.67;drops[n++]=q;
    if(k<27)mist.put(x+cos(a)*r*.72,y+8+sin(k),z+sin(a)*r*.72,6,ash,Math.min(.59,u*3,(1-u)*4));
   }
  }
  droplet.setDrawRange(0,n/3);droplet.attributes.position.needsUpdate=true;
  let ofs=0;
  for(let i=0;i<7;i++){
   let a=t*.205+i*.124+.32,r=10.8+1.64*sin(i*7),x=-3+cos(a)*r,z=-4+sin(a)*r,y=5.1+1.38*sin(a+i*4.86);
   const vertex=([u,v,w],light)=>{flock[ofs]=x+u*cos(a)-v*sin(a);tints[ofs++]=light;flock[ofs]=y+w;tints[ofs++]=light*.995;flock[ofs]=z+u*sin(a)+v*cos(a);tints[ofs++]=light*.955};
   function tri(p,q,r,b){vertex(p,b);vertex(q,b);vertex(r,b)}
   function quad(p,q,r,s,b){tri(p,q,r,b);tri(r,s,p,b)}
   let flap=sin(t*6+i*1.7)*(.4+.56*sin(t*.68+i)),lean=.03*cos(a);
   for(let k of [-1,1]){
    let u=[.029*k,.066,0],v=[.035*k,-.064,-.008],m=[.216*k,.053,.062+.086*flap+k*lean],n=[m[0],-.067,m[2]-.021],s=[.33*k,-.015,.052+.155*flap+k*lean],b=[s[0],-.084,s[2]-.022];
    quad(u,m,n,v,.97);quad(m,s,b,n,.76);tri(s,[.432*k,-.138,.034+.233*flap],b,.109);
    tri([0,.224,.01],u,v,.86);tri([0,.22,.01],u,[0,.05,.04],1);
    tri(u,v,[0,.05,.04],.85);tri([0,.05,.04],v,[0,-.19,0],.59);
    tri([0,-.09,-.01],[k*.063,-.23,.012],[0,-.205,.004],.83);
   }
  }
  birds.setDrawRange(0,ofs/3);birds.attributes.position.needsUpdate=birds.attributes.color.needsUpdate=true;
  glow.flush();mist.flush();
 }
 return {sync,update,fx,models};
}
