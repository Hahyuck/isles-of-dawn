import * as T from 'three';
import {clamp,mix,smooth,rng} from './land.js';
const vert=`varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
function screenShader(uniforms,fragmentShader) {
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader,depthWrite:false,depthTest:false}));
 mesh.frustumCulled=false;return mesh;
}
function makeWater(scene,land,noise,reflect){
 const uniforms={time:{value:0},coast:{value:land.coast},tex:{value:noise},mat:{value:new T.Matrix4()},ref:{value:reflect.texture},reflectivity:{value:1},warmth:{value:1},sunDir:{value:new T.Vector3()}};
 const mat=new T.ShaderMaterial({uniforms,vertexShader:`
  varying vec3 vW; varying vec4 vProj;
  uniform mat4 mat;uniform float time;
  void main(){
   vec3 p=position;
   p.y+=.039*sin(p.x*1.74+p.z*1.21+time*1.63)+.021*sin(p.z*3.51+time*2.58);
   vW=p;vProj=mat*vec4(p.x,0.,p.z,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
 fragmentShader:`
 varying vec3 vW; varying vec4 vProj;
 uniform float time,reflectivity,warmth; uniform sampler2D coast,tex,ref; uniform vec3 sunDir;
 float H(vec2 u){return texture2D(coast,(u/120.)*(320./321.)+.5).r*12.-5.;}
 vec3 wave(vec2 uv){
  vec3 a=texture2D(tex,uv*vec2(.0028,.0056)+vec2(.0011,-.0006)*time).rgb-.5;
  vec3 b=texture2D(tex,uv*vec2(.008,.014)+vec2(-.001,.003)*time+a.xy*.002).rgb-.5;
  vec3 c=texture2D(tex,uv*vec2(.021,.039)+vec2(.004,.002)*time+.001*b.xz).rgb-.5;
  return (a*.55+b*.35+c*.3);
 }
 void main(){
  vec2 uv=vW.xz;
  vec3 n=wave(uv);vec3 N=normalize(vec3(n.r*.29,1.,n.b*.33));
  vec3 V=normalize(cameraPosition-vW);
  float fr=.024+.88*pow(1.-max(0.,dot(V,N)),3.45);
  vec2 q=uv+n.rb*.43;
  float ht=H(q)-vW.y;
  float shoal=smoothstep(-3.7,-.22,ht);
  float noise=texture2D(tex,uv*.00091).r;
  float deep=clamp(smoothstep(-4.,-2.4,ht)+noise*.54-.22,0.,1.);
  vec3 sea=mix(vec3(.002,.044,.109),vec3(.002,.142,.238),deep*.86);
  vec3 aqua=mix(vec3(.008,.27,.315),vec3(.078,.67,.60),shoal);
  sea=mix(sea,aqua,shoal);
  vec3 shallow=mix(vec3(.28,.44,.282),vec3(.78,.66,.39),noise);
  sea=mix(sea,shallow,smoothstep(-.74,.13,ht)*.9);
  vec3 caust=texture2D(tex,q*.0092+n.rb*.004+time*.0005).rgb;
  sea+=smoothstep(.42,.495,.5-abs(caust.b-.5))*.074*shoal;
  vec2 puv=vProj.xy/vProj.w*.5+.5;
  puv+=n.rb*vec2(.021,.069);
  vec3 reflected=texture2D(ref,clamp(puv,.001,.999)).rgb;
  float edge=max(abs(puv.x-.5),abs(puv.y-.5));
  vec3 sky=mix(vec3(.21,.48,.68),reflected,reflectivity*(1.-smoothstep(.445,.5,edge)));
  sea*=.95+n.x*.19+noise*.12;
  sea=mix(sea,sky,fr+.098);
  float surf=sin(7.7*ht+time*2.05+noise*3.9+n.x*2.9);
  float foam=smoothstep(-.56,.08,ht+.23*surf+.39*n.b);
  foam+=.68*smoothstep(-2.,-.2,ht)*smoothstep(.79,1.03,surf+n.g*1.2);
  foam*=smoothstep(-.42,.27,n.g+.22)+.15;
  sea=mix(sea,vec3(.83,1.02,.965),min(foam,.92));
  vec3 spec=normalize(V+sunDir);
  float ss=max(0.,dot(spec,N));
  sea+=vec3(1.,.87,.56)*pow(ss,125.)*.51;
  sea+=vec3(2.4,2.1,1.7)*pow(ss,1560.);
  sea+=vec3(.64,.89,.91)*smoothstep(.27,.44,n.g)*.64;
  sea=mix(vec3(.012,.054,.107),sea,warmth);
  float fog=1.-exp(-pow(length(cameraPosition-vW)*.0051,3.6));
  gl_FragColor=vec4(mix(sea,vec3(.52,.737,.79)*warmth,fog),1.);
 }`});
 const water=new T.Mesh(new T.PlaneGeometry(440,440,360,360).rotateX(-Math.PI/2),mat);water.renderOrder=1;scene.add(water);
 return {water,uniforms};
}
function addBackground(scene){
 let random=rng(590);
 const v=[],colors=[];
 for(let j=0;j<22;j++){
  let a=j*.295+.06*random(),rad=84+random()*12,X=Math.cos(a)*rad,Z=Math.sin(a)*rad,w=10+random()*16,h=3+random()*21;
  let geom=new T.IcosahedronGeometry(1,5),p=geom.attributes.position;
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   let ry=y*(.73+.24*Math.sin(x*6+z*8)+.12*Math.sin(y*30+x*26));
   let q=new T.Color(0x476874).lerp(new T.Color(0x94aaa1),clamp(ry*1.4));q.multiplyScalar(.93+.14*random());
   v.push(X+x*w,ry*h-3,Z+z*w*.76);colors.push(q.r,q.g,q.b);
  }geom.dispose();
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true})));
}
export function makeRenderer(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.autoClear=true;
 let scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.28,330);
 const sun=new T.DirectionalLight(0xffdfa6,2.7),hemi=new T.HemisphereLight(0xfffaff,0xccab8d,1.4),rim=new T.DirectionalLight(0xbbe9ff,1.05);
 scene.add(hemi,sun,sun.target,rim);
 sun.castShadow=true;const sh=sun.shadow;
 sh.mapSize.setScalar(3072);
 Object.assign(sh.camera,{left:-36,right:36,top:36,bottom:-36,near:4,far:166});
 sh.camera.updateProjectionMatrix();sh.normalBias=.042;sh.bias=-.00026;sh.radius=2;
 rim.position.set(14,15,32);
 scene.background=new T.Color(0xb4e1f8);scene.fog=new T.Fog(0xc9e4ef,27,118);
 addBackground(scene);
 const screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const makeRT=(w,h,depthBuffer=true)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer,magFilter:T.LinearFilter,minFilter:T.LinearFilter});
 const main=makeRT(8,8), reflection=makeRT(8,8),sm=makeRT(8,8,false),blur=makeRT(8,8,false);
 main.depthTexture=new T.DepthTexture(8,8,T.UnsignedIntType);main.samples=4;
 const refCam=camera.clone();
 const bloom=screenShader({img:{value:main.texture},axis:{value:new T.Vector2()},cut:{value:1}},`
 varying vec2 vUv;uniform sampler2D img;uniform vec2 axis; uniform float cut;
 void main(){
  vec3 c=vec3(0.);float s=0.;
  for(int i=-6;i<=6;i++){
   float w=exp(-float(i*i)/16.);
   vec3 l=texture2D(img,vUv+axis*float(i)).rgb;
   if(cut>.5)l*=smoothstep(.43,1.88,dot(l,vec3(.3,.58,.12)));
   c+=min(l,vec3(5.))*w;s+=w;
  }
  gl_FragColor=vec4(c/s,1.);
 }`);
 const final=screenShader({img:{value:main.texture},zbuf:{value:main.depthTexture},glow:{value:blur.texture},px:{value:new T.Vector2()},focus:{value:36},quality:{value:2}},`
 varying vec2 vUv;
 uniform sampler2D img,zbuf,glow;
 uniform vec2 px;
 uniform float focus,quality;
 float depth(vec2 uv){float z=texture2D(zbuf,uv).r;return 92.4/(330.-329.72*z);}
 float hash(vec2 p){return fract(52.982*fract(.06711056*p.x+.00583715*p.y));}
 vec3 pos(vec2 uv){return vec3((uv-.5)*vec2(px.y/px.x,1.)*.708,-1.)*depth(uv);}
 float occ(vec2 uv, vec3 p,float jitter){
   vec3 dx=pos(uv+vec2(px.x,0.))-p;vec3 dd=p-pos(uv-vec2(px.x,0.));if(abs(dx.z)>abs(dd.z))dx=dd;
   vec3 dy=pos(uv+vec2(0.,px.y))-p;dd=p-pos(uv-vec2(0.,px.y));if(abs(dy.z)>abs(dd.z))dy=dd;
   vec3 n=normalize(cross(dx,dy));
   float angle=jitter*6.283;vec2 dir=vec2(cos(angle),sin(angle));
   float s=0.;
   for(int i=0;i<16;i++){
    float u=(float(i)+.5)/16.;
    dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
    vec2 offset=dir*(.018+u*u)*min(.15,2.35/-p.z)*vec2(px.x/px.y,1.);
    vec3 d=pos(uv+offset)-p;
    float l=length(d)+.0001;
    s+=max(0.,(dot(n,d)-.013)/l-.08)*(1.-smoothstep(.02,1.72,l));
   }
   return clamp(1.-s*.109,.49,1.);
 }
 void main(){
  vec2 uv=vUv;float noise=hash(gl_FragCoord.xy);
  vec3 p=pos(uv);vec3 c=texture2D(img,uv).rgb;
  vec3 blur=texture2D(glow,uv).rgb;
  if(quality>.5) {
   float radius=clamp((abs(p.z+focus)/focus-.39)*3.4,0.,2.7);
   vec2 offset=px*max(1.,radius);
   vec3 avg=.25*(texture2D(img,uv+offset).rgb+texture2D(img,uv-offset).rgb+texture2D(img,uv+vec2(offset.x,-offset.y)).rgb+texture2D(img,uv+vec2(-offset.x,offset.y)).rgb);
   c=max(vec3(0.),mix(c,avg,clamp(radius*.44-.105,-.12,.78)));
   float ao=occ(uv,p,noise); c*=vec3(ao,ao*.96+.04,ao*.86+.14);
  }
  c+=blur*.26;
  vec2 rays=uv-vec2(.08,1.65);float a=atan(rays.x,-rays.y);
  float f=.4+.24*sin(a*27.)+.125*sin(a*69.)+.083*sin(a*139.);
  c+=vec3(.96,.64,.33)*f*pow(uv.y,2.)*(.6-uv.x*.45)*.31;
  c*=vec3(1.068,1.03,.984);
  vec2 coord=(uv-.5)*1.36;
  c*=1.065-.51*dot(coord,coord);
  c=c*(1.+c*.16)/(1.+c*.52);
  c=mix(vec3(dot(c,vec3(.243,.69,.067))),c,1.095);
  c=pow(max(c,vec3(.0001)),vec3(1.052));
  c+=vec3(.003,.009,.016)*exp(-c*9.);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(noise-.5)*.008;
 }`);
 let quality=2,sea,land,frame=0;
 function resize(q=quality){
  const changed=quality!=q;quality=q;
  const dpr=Math.min(devicePixelRatio,Math.sqrt([1166400,2280000,4500000][q]/(innerWidth*innerHeight)),[1,1.35,2][q]);
  let w=Math.max(8,Math.floor(innerWidth*dpr)),h=Math.max(8,Math.floor(innerHeight*dpr));
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);
  if(changed){main.dispose();main.samples=[0,2,4][q];sh.mapSize.setScalar([1536,2304,3072][q]);sh.map?.dispose();sh.map=null;}
  main.setSize(w,h); reflection.setSize(w>>1,h>>1);sm.setSize(w>>2,h>>2);blur.setSize(w>>2,h>>2);
  const un=final.material.uniforms;un.px.value.set(1/w,1/h);un.quality.value=quality;
  frame=0;
 }
 function initWorld(l,tex){land=l;sea=makeWater(scene,land,tex,reflection)}
 const vec=new T.Vector3();
 function render(time,target,distance,cycle){
  frame++;
  const phase=(cycle+.019)*Math.PI*2,light=smooth(.01,.67,.5+.5*Math.sin(phase)),intens=.38+.62*light;
  const warm=smooth(.15,.78,light);
  sun.color.set(0x90abff).lerp(new T.Color(0xffab67),smooth(.04,.35,light)).lerp(new T.Color(0xffebc7),warm);
  sun.intensity=(1.03+2.82*light);hemi.color.set(0xaccbff).lerp(new T.Color(0xfffaff),light*.52);
  hemi.intensity=.66+light*.73;rim.intensity=.43+light*.35;
  sun.target.position.copy(target);
  sun.position.set(-48,39+33*light,-28+Math.cos(phase)*12).add(target);
  scene.fog.near=distance*.83;scene.fog.far=distance*1.27+72;
  scene.fog.color.set(0x829fc6).lerp(new T.Color(0xc9e4ec),light);
  scene.background.copy(scene.fog.color);
  const un=sea.uniforms;
  un.sunDir.value.copy(sun.position).sub(target).normalize();
  un.time.value=time;un.warmth.value=intens;un.reflectivity.value=quality>0?1:0;
  const sw=Math.ceil(Math.max(28,Math.min(70,distance*.81))/4)*4;
  if(sh.camera.top!==sw){Object.assign(sh.camera,{left:-sw,right:sw,top:sw,bottom:-sw});sh.camera.updateProjectionMatrix()}
  renderer.shadowMap.needsUpdate=true;
  if(quality>=1&&(quality==2||frame%2)){
   refCam.copy(camera);refCam.position.y*=-1;refCam.up.set(0,-1,0);vec.copy(target);vec.y*=-1;refCam.lookAt(vec);refCam.updateMatrixWorld(true);
   un.mat.value.multiplyMatrices(refCam.projectionMatrix,refCam.matrixWorldInverse);
   sea.water.visible=false;land.mirror.value=1;
   renderer.setRenderTarget(reflection);renderer.render(scene,refCam);
   sea.water.visible=true;land.mirror.value=0;
  }
  renderer.setRenderTarget(main);renderer.render(scene,camera);
  const b=bloom.material.uniforms;
  b.img.value=main.texture;b.axis.value.set(1/sm.width,0);b.cut.value=1;
  renderer.setRenderTarget(sm);renderer.render(bloom,screenCam);
  b.img.value=sm.texture;b.axis.value.set(0,1/blur.height);b.cut.value=0;
  renderer.setRenderTarget(blur);renderer.render(bloom,screenCam);
  final.material.uniforms.focus.value=distance;
  renderer.setRenderTarget(null);renderer.render(final,screenCam);
 }
 addEventListener('resize',()=>resize());
 return {renderer,scene,camera,resize,initWorld,render};
}
