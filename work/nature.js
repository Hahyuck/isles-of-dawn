import * as T from 'three';

// Procedural coastal ecology. The same seed always yields the same candidate sites,
// so a terrain edit never rerolls a whole forest or revives a harvested tree.
const TAU = 2*Math.PI, {sin,cos,max,min,abs,sqrt,floor}=Math;
function random(seed) {
  let x = (seed|0) || 182193;
  return () => { x ^= x<<13; x ^= x>>>17; x ^= x<<5; return (x>>>0)/4294967296 };
}
const clamp = n=>min(1,max(0,n));
const vec = (x,y,z)=>new T.Vector3(x,y,z);
const color = hex=>new T.Color(hex);
const shade = (v, cool=0)=>new T.Color().setRGB(v*(1-cool),v,v*(1+cool));
const polar = (a,d,y=0)=>vec(sin(a)*d,y,cos(a)*d);
const pick = (a,r)=>a[min(a.length-1,floor(r*a.length))];

// Small hand-built cutout atlas. Each tile is painted in 256x256 local coordinates.
function plantAtlas() {
  const c = document.createElement('canvas'); c.width=c.height=1024;
  const g=c.getContext('2d'), r=random(80736);
  function tile(i) { g.setTransform(1,0,0,1,(i%4)*256,floor(i/4)*256) }
  function stroke(x,y,b,d,w,t) {
    g.beginPath(); g.moveTo(x,y); g.lineTo(b,d); g.lineWidth=w; g.strokeStyle=t; g.stroke();
  }
  function leaf(x,y,b,d,w,t) {
    const mx=(x+b)*.5, my=(y+d)*.5, dx=b-x,dy=d-y, p=w/(Math.hypot(dx,dy)||1);
    g.fillStyle=t; g.beginPath(); g.moveTo(x,y);
    g.quadraticCurveTo(mx-dy*p,my+dx*p,b,d);
    g.quadraticCurveTo(mx+dy*p,my-dx*p,x,y); g.fill();
  }
  function ink(a) { const i=min(255,floor(255*a)); return 'rgb('+i+','+i+','+i+')' }
  tile(0); g.fillStyle='white'; g.fillRect(0,0,256,256);
  tile(1); // Pine with fine forked secondary shoots.
  stroke(128,254,128,12,6,'#c8c4af');
  for(let j=0;j<15;j++) for(const sign of [-1,1]){
    const y=244-j*14, len=14+(1-j/15)*96*(.67+.33*r()), dx=sign*len, dy=-20-len*.49;
    const bright=.72+.23*r();
    leaf(128,y,128+dx,y+dy,24,ink(bright*.91));
    for(let k=0;k<13;k++){
      const u=k/14,x=128+u*dx, h=y+u*dy;
      const d=(9+24*r())*(1-.34*u);
      leaf(x,h,x+sign*d*.6,h-d*1.4,8+r()*6,ink(bright+.13*r()));
      leaf(x,h,x+sign*d,h-d*.16,7+r()*6,ink(bright-.12+.18*r()));
    }
  }
  tile(2); // Broadleaves. Negative space between sprays softens the silhouette.
  for(let j=0;j<29;j++){
    const a=r()*TAU,l=sqrt(r())*76, x=128+sin(a)*l, y=128+cos(a)*l;
    stroke(128,128,x,y,3,'#99875f');
    const value=.62+.25*r();
    for(let k=0;k<12;k++){
      const b=r()*TAU, s=r()*18, w=14+r()*21;
      leaf(x+sin(b)*s,y+cos(b)*s,x+sin(b)*(s+w),y+cos(b)*(s+w)-4,
        11+r()*15,ink(value+.21*r()));
    }
  }
  tile(3); // Curved, serrated frond.
  stroke(128,257,128,14,6,'#ccccaa');
  for(let j=0;j<15;j++) for(const sign of [-1,1]){
    const u=j/15,y=231-u*206,w=(.23+.76*sin((u+.055)*Math.PI))*(118-48*u);
    leaf(128,y,128+sign*w,y-22-w*.16,10+15*(1-u),ink(.73+.26*r()));
  }
  leaf(128,32,128,2,22,'#ffffff');
  for(let k=4;k<=10;k++) {
    tile(k);
    const flowers=k>=6 && k<=8 || k===10;
    for(let j=0;j<(flowers?24:52);j++){
      const x=48+r()*160, h=(52+r()*185)*(flowers?.55:1)*(1-abs(x-128)*.002), bend=r()*60-24;
      g.beginPath(); g.moveTo(x-4,258); g.quadraticCurveTo(x-4,255-h*.65,x+bend,255-h);
      g.quadraticCurveTo(x+6,255-h*.5,x+5,258); g.fillStyle=flowers?pick(['#65872d','#91ae42','#436b2b'],r()):ink(.65+r()*.35); g.fill();
    }
    if(k===4) continue;
    for(let i=0;i<(flowers?11:17);i++){
      const x=44+r()*163, y=52+r()*132, b=x+26*(r()*2-1);
      stroke(x,258,b,y,2.7,flowers?'#749834':'#d9d9d9');
      leaf(x,224,b+(r()<.5?-37:37),y+12,8,flowers?'#92a737':'#eeeeee');
      if(k===5 || k===9) {
        for(let j=0;j<7;j++) leaf(b,y-j*4,b+((j%2)*2-1)*6,y-12-j*4,k===5?5:8,k===5?'#fff9e2':'#ffe7a1');
      } else if(k===7) {
        for(let j=0;j<7;j++) leaf(b,y-j*4,b+((j%2)*2-1)*11,y-11-j*4,11,j<3?'#805ad5':'#c1abff');
      } else {
        const fill=k===6?'#fffef4':k===8?'#ffcc39':'#ff6951';
        const s=9+r()*6;
        for(let j=0;j<6;j++) leaf(b,y,b+s*sin(j*TAU/6),y+s*cos(j*TAU/6),s*.72,fill);
        g.beginPath(); g.arc(b,y,4.6,0,TAU); g.fillStyle=k===10?'#583323':'#ffb115'; g.fill();
      }
    }
  }
  const map=new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace; map.anisotropy=4; return map;
}

// Per-vertex wind and tint weights keep the bark still and prevent canopy colors
// from leaking onto the trunk. Cards share normals with the volume they envelope.
class Shape {
  constructor(){ this.p=[];this.n=[];this.c=[];this.a=[];this.uv=[];this.indices=[] }
  put(p,n,c,w=0,tint=1,tile=0,u=.5,v=.5){
    this.p.push(p.x,p.y,p.z); this.n.push(n.x,n.y,n.z); this.c.push(c.r,c.g,c.b);
    this.a.push(w,tint); this.uv.push(((tile%4)+.01+.98*u)/4,1-(floor(tile/4)+.99-.98*v)/4);
    return this.p.length/3-1;
  }
  quad(a,b,c,d){ this.indices.push(a,b,d,b,c,d) }
  finish(){
    const g=new T.BufferGeometry();
    for(const [key,data,size] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['botany',this.a,2],['uv',this.uv,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(data,size));
    g.setIndex(this.indices);g.computeBoundingSphere();return g;
  }
}
function branch(s,p,q,r1,r2,n,r) {
  const axis=q.clone().sub(p).normalize(), right=vec(1,0,.25).cross(axis).normalize(), front=axis.clone().cross(right).normalize();
  const rings=[[],[]];
  for(let i=0;i<n;i++){
    const a=i*TAU/n, normal=right.clone().multiplyScalar(sin(a)).addScaledVector(front,cos(a));
    const c=pick([0x75503a,0x97704b,0x593c32,0x8c634a],r());
    rings[0].push(s.put(p.clone().addScaledVector(normal,r1),normal,color(c).multiplyScalar(.68),0,0));
    rings[1].push(s.put(q.clone().addScaledVector(normal,r2),normal,color(c),0,0));
  }
  for(let i=0;i<n;i++) {
    const j=(i+1)%n; s.quad(rings[0][i],rings[0][j],rings[1][j],rings[1][i]);
  }
}
function pine(seed) {
  const r=random(seed), s=new Shape(), height=4.55, narrow=r()*.18+.91;
  branch(s,vec(0,-.37,0),vec(0,1.76,0),.21,.105,8,r);
  branch(s,vec(0,1.74,0),vec(0,4.54,0),.11,.024,6,r);
  for(let i=0;i<4;i++) branch(s,vec(0,.42,0),polar(i*TAU/4,.51,-.12),.11,.058,4,r);
  for(let j=0;j<8;j++){
    const u=j/8, h=1.18+j*.45, spread=narrow*(1.13-u*.96), n=9-floor(u*4), phase=r()*TAU;
    const top=s.put(vec(0,h+.52,0),vec(0,1,0),shade(1+u*.32),.055*u);
    const shell=[];
    for(let i=0;i<n;i++){
      const a=phase+(i+r()*.28)*TAU/n, side=polar(a+Math.PI/2,1), d=spread*(.88+r()*.26), y=h+r()*.18;
      const normal=polar(a,.76,.65).normalize();
      shell.push(s.put(polar(a,d*.65,y-.29),normal,shade(.36+u*.23,.23),.04*u));
      let prev;
      for(let k=0;k<3;k++) {
        const v=k*.5, point=polar(a,d*v,y+[.17,-.14,.015][k]*.94+(u*.42-.26)*v);
        const wid=d*[.38,.59,.39][k], bright=(.55+v*.47+u*.43)*(.91+.2*r());
        const tint=shade(bright,.22-.22*v-.13*u), wind=.044*u+.068*v;
        const row=[-1,1].map(sign=>s.put(point.clone().addScaledVector(side,sign*wid),
          normal.clone().addScaledVector(side,sign*.23).normalize(),tint,wind,1,1,(sign+1)*.5,v));
        if(prev) s.quad(prev[0],prev[1],row[1],row[0]); prev=row;
      }
    }
    for(let i=0;i<n;i++) s.indices.push(top,shell[i],shell[(i+1)%n]);
  }
  for(let j=0;j<3;j++){
    const side=polar(j*Math.PI/3,.29), normal=polar(j*Math.PI/3+.8,.5,.85);
    const a=s.put(vec(0,4.06,0).sub(side),normal,shade(.84),.06,1,1,0,0);
    const b=s.put(vec(0,4.06,0).add(side),normal,shade(.84),.06,1,1,1,0);
    const c=s.put(vec(0,height+.21,0).add(side),normal,shade(1.59,-.12),.1,1,1,1,1);
    const d=s.put(vec(0,height+.21,0).sub(side),normal,shade(1.59,-.12),.1,1,1,0,1);
    s.quad(a,b,c,d);
  }
  return s.finish();
}
function crown(s,center,rad,r,light=1){
  const phase=r()*TAU, stretch=.81+r()*.4;
  // Distribute hundreds of tiny leafy sprays over the individual limbs. Bend
  // their shading normals towards each lobe to soften intersections in sunlight.
  const n=rad>.48?38:21;
  for(let j=0;j<n;j++){
    const h=1-2*(j+.5)/n, a=j*2.39996+phase, normal=polar(a,sqrt(1-h*h),h);
    const pos=center.clone().addScaledVector(normal,rad*(j%4===0?.28:.61+r()*.32));
    const half=rad*(.43+.32*r());
    const lateral=polar(a+Math.PI/2,1,.47-r()*.94).normalize().applyAxisAngle(normal,r()*2.1);
    const vertical=normal.clone().cross(lateral).normalize();
    lateral.addScaledVector(normal,r()-.5).setLength(half);
    vertical.addScaledVector(normal,r()-.5).setLength(half*stretch);
    const value=(.71+.56*r())*light*(j%4===0?.62:1.1);
    const corners=[];
    for(const [i,k] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const p=pos.clone().addScaledVector(lateral,i).addScaledVector(vertical,k);
      const face=p.clone().sub(center).normalize().addScaledVector(normal,.55)
        .add(vec(center.x*.26,.37,center.z*.26)).normalize();
      const t=clamp(.51+.52*(p.y-center.y)/rad);
      corners.push(s.put(p,face,shade(value*(.49+1.03*t),.23-.42*t),.025+.071*t,1,2,.5+i*.5,.5+k*.5));
    }
    s.quad(...corners);
  }
}
function oak(seed, shrub=false) {
  const r=random(seed), s=new Shape();
  if(shrub) {
    crown(s,vec(0,.34,0),.58,r); crown(s,vec(.54,.19,.11),.34,r,.96);
    return s.finish();
  }
  const tilt=r()*.31-.13;
  branch(s,vec(0,-.45,0),vec(tilt,1.42,.07),.215,.124,8,r);
  branch(s,vec(tilt,1.28,.07),vec(.09,3.26,.16),.13,.04,6,r);
  for(let j=0;j<6;j++){
    const a=TAU*(j+r()*.3)/6, b=polar(a,.76+r()*.52,1.72+1.28*r());
    const q=b.clone().multiplyScalar(.62).add(vec(0,.28,0));
    branch(s,vec(tilt,1.06,.07),q,.1,.073,5,r);
    branch(s,q,b,.077,.035,4,r);
    crown(s,b,.51+r()*.36,r,.78+.24*r());
    crown(s,b.clone().add(polar(a+r()*1.1-.55,.51,r()*.54-.16)),.32+r()*.29,r,.91+.23*r());
  }
  for(let j=0;j<6;j++) crown(s,polar(j*TAU/6,.36+r()*.48,2.67+.82*r()),.46+.36*r(),r,1.04);
  crown(s,vec(0,3.57,.2),.68,r,1.19);
  crown(s,vec(0,2.45,0),.78,r,.73);
  return s.finish();
}
function herbs(tile){
  const s=new Shape(),r=random(691+tile);
  if(tile===3) {
    for(let j=0;j<7;j++){
      const a=j*TAU/7, side=polar(a+TAU/4,.208), d=.41+r()*.22;
      const n=polar(a,.34,.94), light=.91+r()*.46;
      let prev;
      for(let k=0;k<=2;k++){
        const pos=polar(a,d*[0,.43,1][k],[-.08,.35,.3][k]+r()*.07);
        const row=[-1,1].map(sign=>s.put(pos.clone().addScaledVector(side,sign),n,
          shade([.34,light,light*1.15][k],.17-.16*k),k*.032,1,3,(sign+1)/2,k*.5));
        if(prev) s.quad(prev[0],prev[1],row[1],row[0]); prev=row;
      }
    }
  } else {
    for(let j=0;j<3;j++){
      const a=j*TAU/3, side=polar(a+TAU/4,.49), n=polar(a,.56,.83);
      const lo=polar(a,.062,-.158), hi=polar(a,.25,.43+.21*r());
      const low=shade(.59,.11), high=shade(1.55,-.09);
      s.quad(s.put(lo.clone().sub(side),n,low,0,1,tile,0,0),
        s.put(lo.clone().add(side),n,low,0,1,tile,1,0),
        s.put(hi.clone().add(side),n,high,.084,1,tile,1,1),
        s.put(hi.clone().sub(side),n,high,.084,1,tile,0,1));
    }
  }
  return s.finish();
}

// Weathered blocky tors. The upper faces are bevelled and broken at the edges.
function rocks(seed,crag){
  const s=new Shape(), r=random(seed);
  function block(x,y,z,w,h,d,tilt) {
    const n=6+floor(r()*3), phase=r()*TAU, rings=[[],[],[],[]];
    const lean=r()*.4-.2;
    for(let j=0;j<n;j++) {
      const a=(j+.47*r())*TAU/n+phase, sx=sin(a)*w*(.78+.36*r()), sz=cos(a)*d*(.8+.33*r());
      const top=h*(.85+.19*r()+sin(a)*tilt+cos(a)*lean);
      for(let k=0;k<4;k++) {
        const rad=[1.1,1,.84,.57][k]*(.94+.1*r());
        const up=[crag?-2.03:-1.24,.21+.2*r(),.78+.13*r(),1][k]*top;
        rings[k].push(vec(x+sx*rad+max(up,-.37)*.21,y+up,z+sz*rad-max(up,-.37)*.12));
      }
    }
    const cap=vec(x+h*.17,y+h*.91,z-h*.13);
    function face(a,b,c,d,k) {
      const norm=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const mul=.85+.23*r();
      const v=(pos,level)=>{
        const sn=norm.clone().addScaledVector(vec(pos.x-x,pos.y-y,pos.z-z).normalize(),.34).normalize();
        return s.put(pos,sn,shade(mul*[.43,.8,1.01,1.14][level],.12-level*.06));
      };
      if(d) s.quad(v(a,k),v(b,k),v(c,k+1),v(d,k+1));
      else s.indices.push(v(a,k),v(b,k),v(c,k));
    }
    for(let j=0;j<n;j++){
      const i=(j+1)%n;
      for(let k=0;k<3;k++) face(rings[k][j],rings[k][i],rings[k+1][i],rings[k+1][j],k);
      face(rings[3][j],rings[3][i],cap,null,3);
    }
  }
  block(0,0,0,1,crag?1.34:.72,.7+r()*.36,r()*.23);
  if(crag) {
    block(-.52,-.1,.49,.65,.95,.57,-.16);
    block(.65,-.06,.36,.51,.67,.49,.24);
  }
  return s.finish();
}

function foliageMaterial(map,time) {
  const mat=new T.MeshStandardMaterial({vertexColors:true,map,side:T.DoubleSide,roughness:.94,alphaTest:.34});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.windTime=time;
    shader.vertexShader='uniform float windTime; attribute vec2 botany;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vColor.rgb = mix(color.rgb, vColor.rgb, botany.y);
      vec3 site = (instanceMatrix * vec4(position,1.)).xyz;
      float phase = dot(site.xz, vec2(.48,.29)) - windTime*1.32;
      float bend = .33 + .6*sin(phase)+.27*sin(phase*2.47+site.z);
      transformed.xz += normalize(vec2(instanceMatrix[0].x,instanceMatrix[2].x)) * botany.x*bend;
    `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb /= max(.43,.18+.82*diffuseColor.a);')
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n if(!gl_FrontFacing) normal = -normal;')
      .replace('#include <opaque_fragment>','outgoingLight += diffuseColor.rgb * .059;\n#include <opaque_fragment>');
  };
  return mat;
}
function graniteMaterial() {
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.91});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 tor;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n tor = (instanceMatrix * vec4(position,1.)).xyz;');
    shader.fragmentShader=`
      varying vec3 tor;
      float stoneHash(vec2 p) {
        vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
        a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);
      }
      float grit(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(stoneHash(i),stoneHash(i+vec2(1.,0.)),f.x),
                   mix(stoneHash(i+vec2(0.,1.)),stoneHash(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uvRock=tor.xz+vec2(.67,-.97)*tor.y;
      float large=grit(uvRock*2.4);
      float spot=grit(uvRock*11.)+.57*grit(uvRock*37.);
      float strata=tor.y+.23*tor.x-.21*tor.z+.12*large;
      float line=smoothstep(.82,.98,sin(strata*17.+spot));
      float splits=grit(uvRock*1.38+large*.23+.027*spot);
      float fissure=1.-smoothstep(.004,.032,abs(splits-.47));
      float quartz=1.-smoothstep(.002,.025,abs(splits-.69));
      float lichen=smoothstep(.67,.93,large+.19*spot)*smoothstep(.32,1.32,tor.y);
      float rockRelief=.079*large+.016*spot-.017*line-.044*fissure+.009*quartz;
      diffuseColor.rgb *= .57+.41*large+.27*spot-.14*line;
      diffuseColor.rgb *= mix(.43,1.,smoothstep(.01,.72,tor.y));
      diffuseColor.rgb *= 1.+.27*quartz-.42*fissure;
      diffuseColor.rgb = mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.57,.84,.26),lichen*.89);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 dxRock=dFdx(-vViewPosition), dyRock=dFdy(-vViewPosition);
      vec3 tangentRock=cross(dyRock,normal),bitanRock=cross(normal,dxRock);
      float detRock=dot(dxRock,tangentRock);
      vec3 slopeRock=(dFdx(rockRelief)*tangentRock+dFdy(rockRelief)*bitanRock);
      normal=normalize(normal-sign(detRock)*slopeRock*(.44/max(abs(detRock),.000005)));
    `);
  };
  return mat;
}

// Ambient occlusion patches follow the actual editable terrain grid, including
// its triangle diagonals. Only vertices touched by a patch are sampled.
function groundShade(group,height) {
  const size=321, step=.375, pos=new Float32Array(size*size*3), alpha=new Float32Array(size*size*4);
  const g=new T.BufferGeometry();
  const index=[];
  for(let i=0;i<size*size;i++){
    pos[i*3]=(i%size)*step-60;pos[i*3+2]=floor(i/size)*step-60;
    alpha[i*4]=.022;alpha[i*4+1]=.031;alpha[i*4+2]=.019;
    if(i%size!==size-1&&i<size*(size-1))index.push(i,i+size,i+1,i+1,i+size,i+size+1);
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3)); g.setAttribute('color',new T.BufferAttribute(alpha,4));
  const idx=new Uint32Array(index.length);
  g.setIndex(new T.BufferAttribute(idx,1));
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const mesh=new T.Mesh(g,material); mesh.name='Root shade';mesh.frustumCulled=false;group.add(mesh);
  const active=[];
  return {
    reset(){for(const i of active)alpha[i*4+3]=0;active.length=0},
    dab(x,z,r,strength){
      x=(x+60)/step; z=(z+60)/step; r/=step;
      for(let a=max(0,floor(z-r));a<=min(320,z+r);a++)for(let b=max(0,floor(x-r));b<=min(320,x+r);b++){
        const i=a*size+b,d=1-((a-z)**2+(b-x)**2)/(r*r),k=i*4+3;
        if(d<=0)continue;
        if(!alpha[k])active.push(i);
        alpha[k]=max(alpha[k],d*d*strength);
      }
    },
    end(){
      let j=0;
      for(let i=0;i<size*size;i++){
        if(i%size===size-1||i>=size*(size-1))continue;
        const k=i*4+3;
        if(alpha[k]+alpha[k+4]+alpha[k+4*size]+alpha[k+4*size+4]<.012)continue;
        const from=(i-floor(i/size))*6;
        for(let b=0;b<6;b++){
          const n=index[from+b];
          idx[j++]=n;
          pos[3*n+1]=height(pos[3*n],pos[3*n+2])+.001;
        }
      }
      g.setDrawRange(0,j);
      for(const attr of [g.index,g.attributes.position,g.attributes.color])attr.needsUpdate=true;
    }
  };
}

export function createNature(scene,height,allowed,seed=1041) {
  const group=new T.Group();group.name='Windward woodlands';scene.add(group);
  const atlas=plantAtlas(),time={value:0},green=foliageMaterial(atlas,time),stone=graniteMaterial(),shadow=groundShade(group,height);
  const r=random(seed), terrainNoise=Float32Array.from({length:16384},r);
  const lerp=(a,b,k)=>a+(b-a)*k;
  function noise(x,z){
    const i=floor(x),j=floor(z),p=x-i,q=z-j;
    const k=(i&127)+128*(j&127),l=((i+1)&127)+128*(j&127);
    return lerp(lerp(terrainNoise[k],terrainNoise[l],p),lerp(terrainNoise[(k+128)&16383],terrainNoise[(l+128)&16383],p),q);
  }
  const matrix=new T.Matrix4(),tint=color(0xffffff),bins=[];
  function bin(name,g,cap,material=green,cast=true){
    const mesh=new T.InstancedMesh(g,material,cap);
    mesh.name=name;mesh.castShadow=cast;mesh.receiveShadow=true;mesh.count=0;
    mesh.boundingSphere=new T.Sphere(vec(0,6,0),94);
    mesh.setColorAt(0,tint);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);bins.push(mesh);return mesh;
  }
  const pines=[bin('Fir',pine(5312),480),bin('Spruce',pine(9210),480)];
  const oaks=[bin('Beech',oak(773),260),bin('Maple',oak(8723),260)];
  const crags=[bin('Tor',rocks(3589,true),900,stone),bin('Outcrop',rocks(8457,true),900,stone)];
  const boulder=bin('Boulder',rocks(732,false),1650,stone);
  const shrub=bin('Scrub',oak(44,true),700,green,false);
  const patches=Array.from({length:8},(_,i)=>bin(['Fern','Meadow','Fescue','Daisy','Lupine','Marigold','Reed','Poppy'][i],
    herbs(i+3),[1400,12500,6300,2200,2200,2200,1800,2200][i],green,false));
  function place(mesh,x,y,z,a,s,h,c,value=1){
    if(mesh.count>=mesh.instanceMatrix.count)return false;
    const u=sin(a)*s,v=cos(a)*s;
    matrix.set(v,0,u,x,0,h,0,y,-u,0,v,z,0,0,0,1);
    mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count,tint.setHex(c).multiplyScalar(value));mesh.count++;return true;
  }
  function sites(space,fn) {
    let id=0;
    for(let z=-59;z<59;z+=space)for(let x=-59;x<59;x+=space){
      const a=x+(.13+.74*r())*space,b=z+(.13+.74*r())*space;
      const habitat=.67*noise(a*.128,b*.128)+.33*noise(a*.37+8,b*.37);
      fn({id:id++,x:a,z:b,a:r()*TAU,h:habitat,k:r(),v:r(),s:r(),p:r(),u:r()});
    }
  }
  const forests=[],stones=[],grass=[];
  sites(1.44,pt=>{if(pt.k<.06+clamp((pt.h-.39)*2.85)*.89)forests.push(pt)});
  sites(.99,pt=>stones.push(pt));
  sites(.427,pt=>{
    if(pt.p>.85)return;
    const v=noise(pt.x*.47+35,pt.z*.47-8);
    pt.kind=v<.24?pick([3,4,5,7],noise(pt.x*.16,pt.z*.16+11)):v>.71?2:1;
    grass.push(pt);
  });
  const pinePalette=[0x315a3d,0x3b6a43,0x4d7847,0x3f7757,0x547d45,0x568957];
  const oakPalette=[0x6b9f33,0x87b333,0x90af40,0x6ba039,0x558f34,0x9cc64a,0x78a441];
  const maplePalette=[0xdb6a2c,0xd99332,0xe6ad3a,0xe39e47,0xc44d24,0xe68e82];
  const grasses=[0x91ad43,0xacc34f,0x73943a,0x86ae39,0xb3bd4a,0x93ad49];
  const stonesPalette=[0x897f72,0x716e63,0x999386,0x89847b,0x9c927e,0xa79e89];
  const slope=(x,z)=>Math.hypot(height(x+.32,z)-height(x-.32,z),height(x,z+.32)-height(x,z-.32))/.64;
  const cut=new Set(),trees=[];
  function refresh(){
    for(const mesh of bins)mesh.count=0;
    trees.length=0;shadow.reset();
    for(const pt of forests){
      const {x,z,id,a,k,p,u,s,v}=pt, y=height(x,z);
      if(y<.63||y>8.7-1.7*k||cut.has(id)||slope(x,z)>1.04||!allowed(x,z,.77))continue;
      const fir=p<.39+.16*(y-2)+.26*(pt.h-.5);
      const palette=fir?pinePalette:(noise(x*.12-32,z*.12)>.79||pt.k<.036)?maplePalette:oakPalette;
      const size=.57+.56*s;
      const mesh=pick(fir?pines:oaks,v);
      if(!place(mesh,x,y,z,a,size*(.91+.24*k),size*(.91+.12*v),pick(palette,u),.86+.31*v))continue;
      shadow.dab(x,z,size*(fir?1.52:1.89),.51);
      trees.push({x,y,z,id,mesh,index:mesh.count-1});
    }
    for(const {x,z,a,h,k,v,s,p,u} of stones){
      const y=height(x,z);
      if(y<-.74)continue;
      // Keep tidal channels visibly open so only raised land reads as a bridge.
      const steep=slope(x,z), cliff=y>5.4||(y>1.18&&steep>1.08), shore=y<.76;
      const wall=steep>1.14&&y>1.8;
      if(k>(wall?.89:cliff?.49:shore?.48:.032+.085*steep)*(.65+.76*h))continue;
      const size=wall?.79+s*.89:cliff?.48+s*.89:shore?.17+.55*s:.16+.31*s;
      if(!allowed(x,z,size*(wall?.53:.79)))continue;
      const m=cliff&&p<.71?pick(crags,u):boulder;
      const rise=size*(cliff?.86+.64*v:.62+.51*v);
      place(m,x,y-.09*size,z,a,size,rise,pick(stonesPalette,p),.86+.33*u);
      if(y>.15&&size>.34)shadow.dab(x,z,1.39*size,.52);
    }
    for(const {x,z,a,h,k,v,s,p,u,kind} of grass){
      const y=height(x,z);
      if(y<.14||y>7.52||slope(x,z)>1.11||!allowed(x,z,.28))continue;
      if(y<.59) {
        if(h>.43&&p<.58)place(patches[6],x,y,z,a,.54+.62*k,1.1+.84*s,0xbcbc62);
        continue;
      }
      if(v<.087&&h>.56&&y>.69&&allowed(x,z,.42)){
        place(shrub,x,y,z,a,.63+.58*s,.55+.73*k,pick(oakPalette,u),.78+.22*p);
      } else if(h>.51&&k<.19) {
        place(patches[0],x,y,z,a,.63+.58*s,.61+.68*u,pick(oakPalette,v),.88+.53*v);
      } else {
        const i=kind>=3&&k<.25?1:kind;
        const scale=.54+.74*s, high=(i>=3?.64:i===2?.56:.36)+.67*v;
        const c=i>=3?0xffffff:i===2?0xbfbb58:pick(grasses,u);
        place(patches[i],x,y,z,a,scale,high,c,i>=3?1:.87+.34*p);
      }
    }
    shadow.end();
    for(const mesh of bins) {
      mesh.visible=mesh.count>0;
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
        attr.clearUpdateRanges();if(mesh.count)attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true;
      }
    }
  }
  function nearestTree(x,z,range=2){
    let closest=null,best=range*range;
    for(const tree of trees) {
      const d=(x-tree.x)**2+(z-tree.z)**2;
      if(d<=best){best=d;closest=tree}
    }
    return closest;
  }
  function carry(id,p){
    let item=trees.find(t=>t.id===id);if(!item)return;
    let {mesh,index,x,y,z}=item;
    mesh.getMatrixAt(index,matrix);
    if(p)matrix.setPosition(p.x,p.y,p.z);else matrix.setPosition(x,y,z);
    mesh.setMatrixAt(index,matrix);mesh.instanceMatrix.needsUpdate=true;
  }
  function harvest(id) {
    if(cut.has(id)||!trees.some(t=>t.id===id))return false;
    cut.add(id); refresh(); return true;
  }
  function setHarvested(ids){cut.clear();for(const id of ids||[])cut.add(id);refresh()}
  function dispose(){
    group.removeFromParent();
    for(const obj of group.children) {
      obj.geometry.dispose();
      if(obj.isInstancedMesh)obj.dispose();else obj.material.dispose();
    }
    atlas.dispose();green.dispose();stone.dispose();
  }
  refresh();
  return {group,refresh,nearestTree,carry,harvest,getHarvested:()=>[...cut],setHarvested,
    update(t,camera){time.value=t},dispose};
}
