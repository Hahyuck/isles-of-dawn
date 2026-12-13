import * as T from 'three';
export const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
export const mix=(a,b,k)=>a+(b-a)*k;
export const smooth=(a,b,x)=>{let k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
export function rng(seed){return ()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}}
const R=rng(634),N=Array.from({length:65536},()=>R());
function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);
 const n=(a,b)=>N[(a&255)+((b&255)<<8)];
 return mix(mix(n(i,j),n(i+1,j),u),mix(n(i,j+1),n(i+1,j+1),u),v);
}
const W=120, S=320, D=W/S,L=S+1;
export function makeNoise(){
 const B=512; const dat=new Uint8Array(B*B*4);
 for(let i=0;i<B*B;i++) {
  const x=(i%B)/2,y=Math.floor(i/B)/2,k=i*4;
  const m=(s)=>noise(x*s,y*s);
  dat[k]=255*(m(1)*.62+m(2)*.23+m(4)*.15);
  dat[k+1]=255*R();
  dat[k+2]=255*m(1);
  dat[k+3]=255*R();
 }
 let t=new T.DataTexture(dat,B,B,T.RGBAFormat);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export const homes=[[-21,5],[22,-10]], shrines=[[0,2],[-12,-21],[14,19]];
export const anchors=[...homes,...shrines];
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function peak(x,z,px,pz,rx,rz){return Math.max(0,1-Math.hypot((x-px)/rx,(z-pz)/rz))}
function landform(x,z){
 const j=noise(x/4,z/4),k=noise(x/1.55,z/1.55),f=noise(x/10,z/10),rough=(j-.5)*1.65+(k-.5)*.65+(f-.5)*3;
 let is=Math.max(peak(x,z,-23,5,21.4,18.2)*19,peak(x,z,-32,14,16,14)*14,
 peak(x,z,-30,-6,14,12)*12,peak(x,z,-28,25,10,10)*10,
 peak(x,z,25,-9,21,19)*20,peak(x,z,32,-19,13,13)*13,peak(x,z,37,-6,15,16)*15,
 peak(x,z,-42,-30,12,10)*10,peak(x,z,33,33,12,10)*11,peak(x,z,-7,40,7,8)*7,peak(x,z,46,-42,9,8)*8);
 // Coastal shelf, exposed crags and deep inlets
 let h=mix(-3.7,2.35,smooth(0,6.8,is+rough))+rough*.47+Math.sin(x*.8+z)*.07;
 if(is<.001)h=-3.5+rough*.42;
 let beach=smooth(-26,-17,x)*smooth(7,15,z)*smooth(-3,-10,x);
 h=mix(h,mix(-2.8,2.24,smooth(-1.2,8.5,is+rough*.55))+.22*rough,beach);
 h-=peak(x,z,-9,21,9.2,7.6)*1.82;
 let m=Math.max(peak(x,z,-32,-5,9,12)*12,peak(x,z,-37,-8,7,8)*9.5,peak(x,z,-39,16,8.4,8)*7,peak(x,z,-26,26,7.2,7.5)*6,
 peak(x,z,-18,-6,7.6,8)*3.1,peak(x,z,-12,-3.7,5,5)*2.86,
 peak(x,z,31,-20,12,10)*13,peak(x,z,38,-14,10,10)*9,peak(x,z,35,-1,6,8)*6,peak(x,z,17,-19,8,6)*5,peak(x,z,-44,-31,8,9)*10,peak(x,z,34,34,10,8)*10);
 h+=m*(.84+.36*k)+smooth(.1,3,m)*(rough*1.65+Math.abs(noise(x*1.4,z*1.4)-.5));
 for(const [px,pz] of shrines) {
  const r=Math.hypot(x-px,z-pz);
  h=Math.max(h,mix(1.96,-4,smooth(2,6.8,r+rough*.31))+rough*.15);
 }
 for(const [px,pz,rx,rz,v] of [[-3,25,4,5,3.8],[-5,-11,5,3,4.5],[7,-29,5,5,6],[-21,-25,4,5,7],[6,13,3,3,4],[21,24,3,6,5],[-14,28,3.5,4,4.7],[36,15,7,7,8],[-48,-9,5,7,6],[-35,40,6,6,7]]){
  h=Math.max(h,-3.5+peak(x,z,px,pz,rx,rz)*(v+3.5)+rough*.85);
 }
 return h;
}
export function makeLand(scene,tex,saved){
 const geom=new T.PlaneGeometry(W,W,S,S).rotateX(-Math.PI/2),pos=geom.attributes.position;
 const data=new Float32Array(L*L),map=new Float32Array(L*L*3), mask=new T.BufferAttribute(map,3);
 geom.setAttribute('detail',mask);
 for(let i=0;i<data.length;i++)data[i]=saved?saved[i]:landform(pos.getX(i),pos.getZ(i));
 function height(x,z){
  let u=clamp((x+60)/D,0,S-.001),v=clamp((z+60)/D,0,S-.001),i=Math.floor(u)+L*Math.floor(v);
  u%=1;v%=1;return u+v<=1? data[i]*(1-u-v)+data[i+1]*u+data[i+L]*v:data[i+L+1]*(u+v-1)+data[i+1]*(1-v)+data[i+L]*(1-u);
 }
 function brush(x,z,r,fn){
  const mx=Math.min(S,Math.ceil((x+60+r)/D)),mz=Math.min(S,Math.ceil((z+60+r)/D));
  for(let j=Math.max(0,Math.floor((z+60-r)/D));j<=mz;j++)
   for(let k=Math.max(0,Math.floor((x+60-r)/D));k<=mx;k++){
    const i=j*L+k, d=Math.hypot(pos.getX(i)-x,pos.getZ(i)-z);
    if(d<r)fn(i,d/r,d);
   }
 }
 function flat(x,z,r,y=height(x,z)){
  brush(x,z,r+1.1,(i,u,d)=>data[i]=mix(y,data[i],smooth(r,r+1.1,d)));
 }
 if(!saved) homes.forEach(([x,z])=>brush(x,z,17.8,(i,u,d)=>data[i]=mix(2.55+.11*Math.sin(i%L*.4),data[i],smooth(11.9,17.8,d))));
 if(!saved) anchors.forEach(([x,z],k)=>flat(x,z,k<2?3.1:1.8,k<2?2.55:2));
 function sculpt(x,z,up=true){
  let changed=false;
  brush(x,z,3.8,(i,u,d)=>{
   const px=pos.getX(i),pz=pos.getZ(i);
   if(anchors.some(([a,b],j)=>(px-a)**2+(pz-b)**2<(j<2?3.6:2.25)**2))return;
   let weight=1-smooth(.39,1,u),old=data[i],v;
   if(up)v=old<1.48?mix(old,1.5,weight):Math.min(10,old+1.04*weight);
   else v=old<=2.1?mix(old,-2,weight):Math.max(1.6,old-2.1*weight);
   if(Math.abs(old-v)>.01){data[i]=v;changed=true}
  });return changed;
 }
 const waterData=new Uint8Array(L*L*4);
 const coast=new T.DataTexture(waterData,L,L,T.RGBAFormat);coast.magFilter=coast.minFilter=T.LinearFilter;
 const paint=(x,z,r,ch,strength,inner=.1)=>brush(x,z,r,(i,u)=>map[i*3+ch]=Math.max(map[i*3+ch],(1-smooth(inner,1,u))*strength));
 function sync(buildings,roads){
  map.fill(0);
  for(const [x,z,endX,endZ] of roads){
   const ln=Math.hypot(endX-x,endZ-z), steps=Math.ceil(ln*3);
   for(let i=0;i<=steps;i++){
    let u=i/(steps||1),bend=Math.sin(u*Math.PI)*.42;
    paint(mix(x,endX,u)+bend,mix(z,endZ,u)-bend*.6,1.03,0,1,.28);
   }
  }
  for(let b of buildings){
   if(b.dead)continue;
   const r=b.kind==='temple'?3.35:b.kind==='beacon'?1.83:b.kind==='field'?1.94:1.55;
   paint(b.x,b.z,r+.55,0,1,.6);paint(b.x+.18,b.z-.1,r*1.48,1,.77,.38);
  }
  for(let i=0;i<data.length;i++){
   let y=data[i];pos.setY(i,y);waterData[4*i]=255*clamp((y+5)/12);
   const diff=(data[i-2]+data[i+2]+data[i-L*2]+data[i+L*2])/4-y;
   map[i*3+2]=clamp((diff||0)*.92,0,.57);
  }
  coast.needsUpdate=true;mask.needsUpdate=true;pos.needsUpdate=true;geom.computeVertexNormals();geom.computeBoundingSphere();
 }
 const mirror={value:0};
 const mat=new T.MeshStandardMaterial({roughness:.98});
 mat.onBeforeCompile=s=>{
  s.uniforms.tNoise={value:tex};s.uniforms.uMirror=mirror;
  s.vertexShader='attribute vec3 detail; varying vec3 vTer,vDetail,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTer=position;vDetail=detail;vN=normal;');
  s.fragmentShader='varying vec3 vTer,vDetail,vN; uniform sampler2D tNoise; uniform float uMirror;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   if(uMirror>.5 && vTer.y<-.03) discard;
   vec2 loc=vTer.xz+vec2(.81,-.87)*vTer.y;
   float ht=vTer.y; float steep=1.-max(0.,normalize(vN).y);
   vec3 t0=texture2D(tNoise,loc*.00072).rgb;
   vec3 t1=texture2D(tNoise,loc*.0025).rgb;
   vec3 t2=texture2D(tNoise,loc*.0096).rgb;
   vec3 t3=texture2D(tNoise,loc*.0433).rgb;
   vec3 t4=texture2D(tNoise,loc*.111).rgb;
   float dust=(t1.g*.29+t2.g*.33+t3.g*.23+t4.g*.15)-.5;
   float patchV=t0.b*.44+t1.b*.32+t2.r*.18+t3.g*.06;
   float pat=smoothstep(.29,.72,patchV+dust*.3);
   vec3 grass=mix(vec3(.082,.199,.042),vec3(.37,.542,.101),pat);
   grass=mix(grass,vec3(.49,.375,.109),smoothstep(.65,.85,t0.r*.5+t2.r*.5));
   float shore=1.-smoothstep(.38,1.28,ht+patchV*.8-.42+dust*.74);
   vec3 sand=mix(vec3(.36,.237,.148),vec3(.86,.729,.445),t1.r*.35+t2.r*.4+t3.b*.25);
   float path=smoothstep(.15,.84,vDetail.x+(t2.r-.5)*.45+dust*.63);
   vec3 earth=mix(grass,sand*vec3(.91,.76,.72),path);
   earth=mix(earth,sand,shore);
   vec2 cp=vec2(loc.x+loc.y*.64,ht*2.8+.28*loc.x);
   vec3 vein=texture2D(tNoise,cp*.005+t2.g*.0004).rgb;
   float erode=vein.r*.37+t1.b*.18+t2.b*.23+t3.b*.22;
   vec3 rock=mix(vec3(.093,.091,.091),vec3(.43,.393,.321),smoothstep(.21,.80,erode));
   rock*=.76+.45*vein.g;
   float cliff=smoothstep(.095,.34,steep+(.5-patchV)*.27+dust*.22+smoothstep(5.,11.,ht)*.26);
   cliff*=smoothstep(.23,1.84,ht);
   vec3 base=mix(earth,rock,cliff);
   base*=.97+.64*dust+(t4.g-.5)*.13;
   base*=mix(.61,1.,smoothstep(-.2,.39,ht));
   base*=1.-vDetail.y*.83-vDetail.z*.58;
   diffuseColor.rgb=max(base,vec3(.008));`);
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+vec3(t3.g-.5,t4.r-.5,t3.b-.5)*(.12+cliff*.42));`);
 };
 const ground=new T.Mesh(geom,mat);ground.receiveShadow=true;ground.castShadow=true;scene.add(ground);
 return {height,flat,sculpt,sync,data,ground,coast,mirror};
}

