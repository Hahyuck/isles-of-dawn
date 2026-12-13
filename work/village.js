import * as T from 'three';

// All ornaments are geometry. Structures share at most three batches (masonry,
// polished metal and luminous glass), even when displaying hundreds of tiles.
const pi = Math.PI, tau = 2 * pi, {sin, cos} = Math;
const cedar=0x74422b, oak=0xa7663d, bark=0x422b27, pine=0xc28a50,
      stone=0x998a73, ash=0x72675c, ivory=0xe5d4ad, cream=0xffefcd,
      brass=0xb1712b, gold=0xf5b947, gilt=0xffdc7b, honey=0xffcb67;
const banners = [
  {tile:0x19788d, ridge:0x53b1b1, shade:0x154055, flag:0x1299bd, gem:0x86ffff, dark:0x163549},
  {tile:0xb54128, ridge:0xf18342, shade:0x692a26, flag:0xe53b24, gem:0xff9676, dark:0x542128},
  {tile:0x667367, ridge:0xa6a98a, shade:0x474e45, flag:0xb89d72, gem:0xffdd95, dark:0x38403b}
];
const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
const cross = ([x,y,z],[u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u];
const norm = a => mul(a,1/(Math.hypot(...a)||1));
const radial = (r,y,t) => [r*sin(t), y, r*cos(t)];
const colors = new Map();
function pigment(c) {
  if (Array.isArray(c)) return c;
  if (!colors.has(c)) colors.set(c,new T.Color(c).toArray());
  return colors.get(c);
}
const tint = (c,k) => mul(pigment(c),k);
const ico = new T.IcosahedronGeometry(1).attributes.position.array;
function createBuilder(materials,seed,team) {
  const group = new T.Group(), p = banners[team];
  const batches = materials.map(() => ({positions:[], colors:[]}));
  let ox=0,oy=0,oz=0,cs=1,sn=0;
  function rand() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed/4294967296;
  }
  function point(x,y,z) {
    return [ox+cs*x+sn*z,oy+y,oz+cs*z-sn*x];
  }
  function frame(x,y,z,theta,draw) {
    const state=[ox,oy,oz,cs,sn];
    [ox,oy,oz]=point(x,y,z);
    [cs,sn]=[cs*cos(theta)-sn*sin(theta),sn*cos(theta)+cs*sin(theta)];
    draw();
    [ox,oy,oz,cs,sn]=state;
  }
  function around(n,draw,phase=0) {
    for(let i=0;i<n;i++) frame(0,0,0,phase+i*tau/n,()=>draw(i));
  }
  function tri(a,b,c,col,channel=0) {
    const bin=batches[channel], tone=pigment(col);
    bin.positions.push(...point(...a),...point(...b),...point(...c));
    bin.colors.push(...tone,...tone,...tone);
  }
  function quad(a,b,c,d,col,k) {
    tri(a,b,c,col,k);
    tri(a,c,d,col,k);
  }
  // Connect two counter-clockwise outlines. A singleton forms an apex.
  function shell(lo,hi,col,k,caps=true) {
    const n=Math.max(lo.length,hi.length);
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      if(lo.length===1) tri(lo[0],hi[j],hi[i],col,k);
      else if(hi.length===1) tri(lo[i],lo[j],hi[0],col,k);
      else quad(lo[i],lo[j],hi[j],hi[i],col,k);
      if(caps && i>0 && i<n-1) {
        if(lo.length>1) tri(lo[0],lo[j],lo[i],col,k);
        if(hi.length>1) tri(hi[0],hi[i],hi[j],col,k);
      }
    }
  }
  function box(x,y,z,w,h,d,col,k) {
    const ring = v => [[x-w/2,v,z+d/2],[x+w/2,v,z+d/2],[x+w/2,v,z-d/2],[x-w/2,v,z-d/2]];
    shell(ring(y-h/2),ring(y+h/2),col,k);
  }
  function beam(a,b,width,col,k,depth=width) {
    const direction=norm(sub(b,a));
    const axis=norm(cross(Math.abs(direction[2])<.97?[0,0,1]:[0,1,0],direction));
    const u=mul(axis,.5*width),v=mul(cross(direction,axis),.5*depth);
    const corners=m=>[sub(sub(m,u),v),add(sub(m,v),u),add(add(m,u),v),add(sub(m,u),v)];
    shell(corners(a),corners(b),col,k);
  }
  function cyl(x,y,z,r0,r1,h,col,n=8,k=0,phase=-pi/n) {
    const ring=(r,v)=>r===0?[[x,v,z]]:Array.from({length:n},(_,i)=>add([x,0,z],radial(r,v,phase+tau*i/n)));
    shell(ring(r0,y),ring(r1,y+h),col,k);
  }
  function crystal(x,y,z,r,h,col,k=2,n=6) {
    const ring=Array.from({length:n},(_,i)=>add([x,y,z],radial(r,0,tau*i/n-.38)));
    for(let i=0;i<n;i++) {
      const a=ring[i],b=ring[(i+1)%n];
      tri(a,b,[x,y+h*.55,z],tint(col,i%3===1?.8:1),k);
      tri(b,a,[x,y-h*.45,z],tint(col,i%3===2?.7:.49),k);
    }
  }
  function lump(x,y,z,w,h,d,col,k) {
    const vertex=i=>[x+ico[i]*w,y+ico[i+1]*h,z+ico[i+2]*d];
    for(let i=0;i<ico.length;i+=9) tri(vertex(i),vertex(i+3),vertex(i+6),col,k);
  }
  function hoop(x,y,z,r,thickness,col,k=1,n=16,tilt=0) {
    // Goldsmith's work. A slight back tilt keeps votive halos legible from above.
    const rim=(s,t,f)=>[x+s*cos(t),y+s*sin(t)*cos(tilt)+f*sin(tilt),z-s*sin(t)*sin(tilt)+f*cos(tilt)];
    for(let i=0;i<n;i++) {
      const a=tau*i/n,b=tau*(i+1)/n,d=thickness/2;
      const section=t=>[rim(r+d,t,0),rim(r,t,-d),rim(r-d,t,0),rim(r,t,d)];
      shell(section(a),section(b),col,k,false);
    }
  }
  function pennant(x,y,z,len,h,color=p.flag) {
    const at=(u,v)=>[x+u*len,y-v*h-.04*sin(5*u),z+.12*len*sin(7*u)];
    for(let i=0;i<5;i++) {
      const a=i/5,b=(i+1)/5,top=u=>at(u,u*.49),bot=u=>at(u,1-u*.51);
      const v=tint(color,.86+.2*cos(8*a));
      if(i===4) {
        tri(bot(a),top(b),top(a),v);
        tri(top(a),top(b),bot(a),v);
      } else {
        quad(bot(a),bot(b),top(b),top(a),v);
        quad(top(a),top(b),bot(b),bot(a),v);
      }
      beam(top(a),top(b),.022,gilt,1);
    }
  }
  function finish() {
    for(let i=0;i<materials.length;i++) {
      const bin=batches[i];
      if(!bin.positions.length) continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(bin.positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(bin.colors,3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,materials[i]);
      mesh.castShadow=mesh.receiveShadow=i!==2;
      mesh.name=['stone & timber','goldwork','votive light'][i];
      group.add(mesh);
    }
    return group;
  }
  return {p,group,rand,frame,around,tri,quad,shell,box,beam,cyl,crystal,lump,hoop,pennant,finish};
}

function cottage(b,v,level) {
  const {p,rand,frame,around,tri,quad,box,beam,cyl,lump,hoop,pennant}=b;
  const X=[.798,.715,.77,.74][v], Z=[.605,.657,.615,.64][v];
  const eave=1.02+.16*(level-1)+(v===3?.11:0), peak=eave+[.89,1,.93,.88][v];
  const lime=[ivory,0xffdfa1,0xeec197,cream][v], w=X+.153, d=Z+.162;
  box(0,-.074,0,X*2+.105,.475,Z*2+.105,ash);
  box(0,eave*.5+.08,0,X*2,eave-.16,Z*2,lime);
  box(0,.213,0,2*X+.082,.095,2*Z+.08,cedar);
  around(2,()=>{
    for(let i=0;i<6;i++) box((i-2.5)*X/3,.075,Z+.054,X/3-.012,.174,.033,tint(stone,.75+rand()*.6));
    box(0,eave-.045,Z,2*X+.093,.115,.117,bark);
    for(const x of [-X,-.229,.229,X]) box(x,eave*.5+.08,Z,.078,eave-.12,.088,cedar);
    for(const k of [-1,1]) {
      const x=(X+.22)*.5*k,y=eave*.60;
      beam([X*k,eave-.32,Z+.028],[(X-.24)*k,eave-.07,Z+.028],.058,cedar);
      box(x,y,Z+.024,.297,.406,.062,bark);
      box(x,y,Z+.062,.229,.306,.018,honey,2);
      box(x,y,Z+.079,.027,.34,.022,oak);
      box(x,y+.038,Z+.08,.25,.027,.023,oak);
      box(x,y-.214,Z+.075,.35,.061,.164,oak);
      for(let j of [-1,1]) box(x+j*.187,y,Z+.046,.073,.337,.049,p.shade);
    }
    box(0,.473,Z+.031,.411,.767,.064,bark);
    for(let i=-1;i<=1;i++) box(.082*i,.464,Z+.069,.075,.653,.04,oak);
    box(0,.672,Z+.099,.21,.136,.025,honey,2);
    box(0,.667,Z+.114,.032,.155,.021,bark);
    box(0,.301,Z+.092,.286,.044,.034,cedar);
    box(0,.842,Z+.128,.507,.074,.297,p.shade);
    box(0,.887,Z+.077,.44,.043,.186,p.tile);
    box(0,.098,Z+.16,.54,.15,.33,stone);
    box(0,.022,Z+.356,.608,.074,.128,ash);
  });
  // Gables, crossed trusses, and the small round panes under the ridge.
  around(2,()=>{
    tri([-Z,eave,X],[Z,eave,X],[0,peak,X],lime);
    box(0,eave,X+.024,2*Z,.091,.074,bark);
    for(let k of [-1,1]) {
      beam([k*Z,.19,X+.036],[k*.29,eave,X+.036],.082,cedar);
      beam([k*.5,eave,X+.018],[k*.082,peak-.17,X+.018],.065,cedar);
    }
    box(0,.604,X+.034,.38,.539,.056,bark);
    box(0,.615,X+.071,.294,.43,.032,honey,2);
    box(0,.604,X+.099,.041,.445,.035,oak);
    box(0,.656,X+.099,.31,.038,.035,oak);
    box(0,.341,X+.083,.442,.092,.177,oak);
    lump(0,eave+.268,X+.024,.15,.15,.029,honey,2);
    hoop(0,eave+.268,X+.041,.136,.049,bark,0,9);
  },pi/2);
  // Individually overlapped, slightly uneven shingle courses.
  const roofAt=(x,t,dy)=>[x,peak-t*(peak-eave+.042)+dy+.077*(x/w)**6,d*t];
  around(2,()=>{
    for(let i=-4;i<4;i++) {
      const a=i*w/4,z=(i+1)*w/4;
      quad(roofAt(a,1,-.023),roofAt(z,1,-.023),roofAt(z,0,-.023),roofAt(a,0,-.023),p.shade);
      quad(roofAt(a,1,-.103),roofAt(z,1,-.103),roofAt(z,1,0),roofAt(a,1,0),bark);
      quad(roofAt(a,0,-.074),roofAt(z,0,-.074),roofAt(z,1,-.103),roofAt(a,1,-.103),cedar);
    }
    for(let j=0;j<7;j++) {
      const end=(j+1)/7, start=j/7-.011, shift=(j%2)*.5;
      for(let i=0;i<9+shift;i++) {
        const left=w*Math.max(-1,2*(i-shift)/9-1)+.003, right=w*Math.min(1,2*(i+1-shift)/9-1)-.003;
        const y=.045+rand()*.022;
        const l=roofAt(left,end,y),r=roofAt(right,end,y);
        const c=tint(p.tile,.77+.42*rand()+.12*(1-end));
        quad(l,r,roofAt(right,start,.022),roofAt(left,start,.022),c);
        quad(roofAt(left,end,.003),roofAt(right,end,.003),r,l,tint(c,.47));
      }
    }
    for(let k of [-1,1]) {
      beam(roofAt(k*w,1.054,.012),roofAt(k*w,-.041,.012),.108,cedar,0,.105);
      beam(roofAt(k*w,1.031,.066),roofAt(k*w,-.035,.066),.034,level>1?gold:pine,level>1?1:0);
      for(let j=0;j<2;j++) {
        const x=k*(.51+j*.18);
        beam([x,eave-.201,Z],[x,eave+.05,Z+.163],.066,cedar);
      }
    }
  });
  box(0,peak+.067,0,w*1.66,.106,.156,p.shade);
  box(0,peak+.124,0,w*1.66,.032,.125,level===1?p.ridge:gold,level===1?0:1);
  for(let k of [-1,1]) {
    beam([k*w*.78,peak+.067,0],[k*(w+.07),peak+.19,0],.113,p.shade,0,.157);
    beam([k*w*.8,peak+.115,0],[k*(w+.1),peak+.236,0],.052,level===1?pine:gold,1,.113);
    cyl(k*w,peak+.158,0,.067,0,.142,gold,5,1);
  }
  const sx=-X*.69,sz=-.253;
  box(sx,peak-.094,sz,.237,.767,.242,ash);
  for(let j=0;j<5;j++) box(sx,peak+.203-j*.095,sz,.242-j%2*.011,.08,.253+j%2*.007,j%2?0xad6850:0xc5845d);
  box(sx,peak+.294,sz,.298,.104,.286,stone);
  box(sx,peak+.349,sz,.195,.009,.175,bark);
  b.group.userData.smoke=[sx,peak+.38,sz];
  if(level>1) {
    // Projecting roof window above the porch.
    const r=.235, y=eave+.423, z=d*.814;
    box(.068,y-.13,z-.162,.39,.28,.35,ivory);
    box(.068,y-.113,z+.023,.203,.208,.049,p.shade);
    box(.068,y-.113,z+.053,.141,.151,.023,honey,2);
    tri([.068-r,y,z+.026],[.068+r,y,z+.026],[.068,y+.209,z+.026],cedar);
    for(let s of [-1,1]) {
      const x=.068+s*(r+.052);
      beam([x,y-.023,z-.175],[.068,y+.208,z-.175],.069,p.tile,0,.497);
      beam([x,y-.023,z+.069],[.068,y+.208,z+.069],.058,gold,1);
    }
  }
  if(level>2) {
    cyl(.376,peak+.095,0,.028,.018,.66,brass,6,1);
    pennant(.376,peak+.708,0,.614,.316);
    lump(.376,peak+.767,0,.056,.08,.056,gilt,1);
  }
  frame(0,0,0,v%2?pi:0,()=>{
    for(let i=0;i<5;i++) {
      const x=.484+.107*i,z=Z+.121+rand()*.11,y=.089+rand()*.103;
      lump(x,y,z,.184,y+.083,.167,i%2?0x618643:0x83a543);
      lump(x+.045,y*2+.045,z,.051,.067,.058,i%2?0xff8046:cream);
    }
    for(let j=0;j<2;j++) {
      const x=-X-.142,z=j*.309-.294;
      cyl(x,0,z,.107,.129,.246,oak,7);
      for(const y of [.043,.184]) cyl(x,y,z,.135,.135,.025,bark,7);
    }
  });
}

function sanctuary(b) {
  const {group,p,rand,frame,around,tri,quad,beam,box,cyl,crystal,lump,hoop,pennant}=b;
  function tier(y,r,s,h,c,m=0,n=8) { cyl(0,y,0,r,s,h,c,n,m); }
  function portal(x,y,z,w,h,color,k) {
    const r=w/2, shoulder=h-r*1.34;
    const a=[x-r,y+shoulder,z],d=[x+r,y+shoulder,z];
    quad([x-r,y,z],[x+r,y,z],d,a,color,k);
    tri(a,d,[x,y+h,z],color,k);
  }
  tier(-.47,2.44,2.44,.57,ash);
  tier(.1,2.47,2.4,.136,stone);
  tier(.236,2.35,2.3,.135,ivory);
  tier(.371,2.22,2.18,.088,stone);
  tier(.459,1.95,1.94,1.54,ivory);
  tier(.485,1.995,1.954,.152,stone);
  tier(.636,1.962,1.962,.061,gold,1);
  tier(1.83,1.992,2.058,.139,p.shade);
  tier(1.963,2.055,2.074,.071,gold,1);
  around(8,i=>{
    const w=i%2?.645:.86;
    portal(0,.454,1.806,w+.17,1.398,brass,1);
    portal(0,.454,1.813,w+.108,1.349,p.dark,0);
    portal(0,.457,1.819,w-.044,1.211,p.gem,2);
    portal(0,.457,1.83,w-.173,1.089,i%2?p.shade:bark,0);
    for(let j of [-1,1]) {
      portal(j*(w-.205)*.243,.553,1.847,(w-.222)*.356,.736,i%2?honey:oak,i%2?2:0);
      box(j*(w+.099)/2,.986,1.824,.074,1.036,.064,cream);
    }
    if(i%2===0) {
      for(let j=0;j<4;j++) box(0,.381-.109*j,2.017+j*.197,1.23+j*.11,.153,.295,ivory);
      box(0,.99,1.867,.029,.92,.03,gold,1);
      for(let j of [-1,1]) {
        const x=.693*j,z=2.146;
        beam([x,.498,z-.132],[x*1.197,.127,z+.514],.124,stone,0,.163);
        cyl(x,.369,z,.156,.095,.532,p.shade,6);
        cyl(x,.87,z,.084,.171,.145,gold,6,1);
        crystal(x,1.162,z,.108,.329,honey);
      }
    } else {
      for(const k of [-1,1]) {
        const x=.37*k,z=2.161;
        box(x,.461,z,.323,.13,.258,stone);
        lump(x,.628,z,.218,.287,.224,0x58793c);
      }
    }
    box(0,1.927,1.964,1.204,.113,.178,p.shade);
    crystal(0,1.839,1.991,.104,.281,gilt,1);
  });
  around(8,()=>{
    const z=2.018;
    cyl(0,.416,z,.217,.217,.141,stone,8);
    cyl(0,.558,z,.194,.159,.169,ivory,8);
    cyl(0,.724,z,.164,.164,.079,gold,8,1);
    cyl(0,.8,z,.129,.108,.954,cream,10);
    cyl(0,1.726,z,.164,.164,.077,gold,8,1);
    cyl(0,1.802,z,.146,.249,.179,ivory,8);
    cyl(0,1.979,z,.24,.24,.098,brass,8,1);
    box(0,1.314,z+.13,.059,1.028,.034,p.tile);
  },pi/8);

  // Curved tiled hips. Each of the eight eaves rises to a hand-gilded corner.
  function canopy(y,h,r,s,courses,cols,factor) {
    const e=cos(pi/8),f=sin(pi/8);
    tier(y-.135*factor,r*.888,r,.137*factor,p.dark);
    tier(y-.042*factor,r*1.016,r*1.016,.079*factor,gold,1);
    tier(y+.037*factor,r*1.011,r*1.011,.111*factor,p.shade);
    const tile=(u,t,dh=0)=>{
      const k=2*u-1,a=r-(r-s)*t;
      return [k*a*f,y+.115*factor+h*(.63*t+.37*t*t)+factor*(dh+.113*(1-t)**2*k**6),a*e];
    };
    around(8,()=>{
      for(let j=0;j<courses;j++) {
        const t=j/courses,v=(j+1)/courses;
        for(let l=0;l<4;l++) {
          const a=l/4,z=(l+1)/4;
          quad(tile(a,t,-.043),tile(z,t,-.043),tile(z,v,-.043),tile(a,v,-.043),p.shade);
        }
        for(let k=0;k<cols;k++) {
          const a=k/cols+.003,z=(k+1)/cols-.003,dy=.018+rand()*.025;
          const al=tile(a,t,dy),ar=tile(z,t,dy);
          const hue=tint(p.tile,.84+.34*rand()+.167*t);
          quad(al,ar,tile(z,v,-.004),tile(a,v,-.004),hue);
          quad(tile(a,t,-.05),tile(z,t,-.05),ar,al,tint(hue,.5));
        }
      }
      for(let j=0;j<4;j++) {
        const a=j/4,z=(j+1)/4;
        beam(tile(0,a,.047),tile(0,z,.047),.092*factor,gold,1);
        beam(tile(.5,a,.023),tile(.5,z,.023),.057*factor,p.ridge);
        beam(tile(a,0,.04),tile(z,0,.04),.057*factor,gilt,1);
      }
      const [x,high,z]=tile(0,0,.041);
      cyl(x,high-.177*factor,z,.092*factor,.137*factor,.179*factor,brass,6,1);
      cyl(x,high,z,.133*factor,.035*factor,.286*factor,gold,6,1);
      lump(x,high+.296*factor,z,.063*factor,.107*factor,.063*factor,gilt,1);
    });
  }
  canopy(2.127,1.102,2.555,1.01,7,8,1);
  tier(3.13,1.226,1.226,.189,ivory);
  tier(3.31,1.232,1.247,.074,gold,1);
  tier(3.378,1.169,1.123,.091,p.shade);
  tier(3.465,1.077,.995,.113,ivory);
  tier(3.573,.827,.82,.895,p.dark);
  around(8,i=>{
    portal(0,3.626,.78,.458,.755,brass,1);
    portal(0,3.648,.792,.344,.657,i%2?honey:p.gem,2);
    box(0,3.891,.812,.042,.525,.053,p.shade);
    box(0,3.987,.81,.346,.048,.054,p.shade);
    box(0,3.611,.917,.484,.096,.271,stone);
    if(i%2===1) {
      const z=2.161;
      box(0,1.689,z,.43,.765,.067,p.flag);
      tri([-.214,1.307,z+.034],[0,1.083,z+.121],[.214,1.307,z+.034],p.flag);
      beam([-.208,2.007,z+.058],[-.208,1.307,z+.058],.033,gold,1);
      beam([.208,2.007,z+.058],[.208,1.307,z+.058],.033,gold,1);
      crystal(0,1.574,z+.05,.111,.443,gilt,1,4);
    }
  });
  around(8,()=>{
    cyl(0,3.509,1.012,.154,.092,.233,ivory);
    cyl(0,3.732,1.012,.094,.079,.567,cream);
    cyl(0,4.269,1.012,.101,.158,.161,gold,8,1);
  },pi/8);
  tier(4.361,1.142,1.198,.137,ivory);
  canopy(4.515,.918,1.326,.286,6,5,.759);
  tier(5.434,.362,.313,.181,brass,1);
  tier(5.596,.313,.137,.256,gold,1);
  tier(5.782,.137,.128,.24,p.shade);
  hoop(0,6.126,0,.354,.089,gold,1,24,.32);
  crystal(0,6.122,0,.176,.56,p.gem);
  tier(6.448,.096,0,.324,gilt,1,6);
  group.userData.glow=[0,6.13,0];
  // Paired festival standards at opposing roof corners.
  for(const k of [-1,1]) frame(0,0,0,pi/2+k*pi/8,()=>{
    const z=k*2.55;
    cyl(0,2.62,z,.043,.021,1.293,brass,6,1);
    lump(0,3.912,z,.071,.129,.07,gold,1);
    frame(0,3.892,z,-pi/2,()=>pennant(0,0,0,1.047,.531));
  });
}

function waystone(b,team) {
  const {group,p,around,cyl,lump,tri,beam,crystal,hoop,box}=b;
  const iron=team===2?ash:p.shade, border=team===2?0xb5965e:gold;
  cyl(0,-.394,0,1.29,1.297,.461,ash,12);
  cyl(0,.067,0,1.313,1.254,.168,stone,12);
  cyl(0,.235,0,1.155,1.079,.102,ivory,12);
  cyl(0,.337,0,1.009,.996,.058,iron,12);
  cyl(0,.395,0,.863,.816,.054,border,12,1);
  cyl(0,.449,0,.722,.667,.188,stone);
  cyl(0,.633,0,.538,.437,.183,ivory);
  cyl(0,.811,0,.436,.318,1.156,iron,6);
  cyl(0,1.889,0,.34,.492,.279,border,6,1);
  cyl(0,2.157,0,.497,.396,.092,ivory,6);
  around(6,()=>{
    beam([0,1.029,.365],[0,1.759,.293],.063,p.gem,2);
    crystal(0,1.403,.342,.07,.206,p.gem);
    const z=1.156;
    cyl(0,.222,z,.161,.127,.399,stone,5);
    cyl(0,.611,z,.141,.141,.084,border,5,1);
    cyl(0,.694,z,.093,0,.205,p.gem,5,2);
    for(let j=0;j<3;j++) {
      const x=.214+.104*j;
      lump(x,.068,z,.15,.15,.169,j%2?0x728340:0x829954);
    }
  });
  around(2,()=>{
    const z=.121;
    beam([.667,.31,0],[.79,1.89,0],.268,stone,0,.468);
    beam([.789,1.832,0],[1.014,2.61,0],.272,ivory,0,.466);
    beam([1.016,2.59,0],[1.029,3.071,0],.269,ivory,0,.451);
    cyl(1.024,3.062,0,.159,.227,.139,border,4,1);
    cyl(1.024,3.196,0,.21,0,.527,iron,4);
    beam([.641,1.21,z+.117],[.675,1.81,z+.117],.063,border,1);
    tri([.665,1.883,z+.116],[.913,1.883,z+.116],[.848,2.431,z+.116],p.flag);
    for(let j=0;j<3;j++) box(.733+j*.081,2.197+j*.11,.242,.063,.059,.042,p.gem,2);
  });
  hoop(0,2.886,0,.876,.111,border,1,24,.345);
  hoop(0,2.886,0,.713,.036,p.gem,2,24,.345);
  cyl(0,3.68,-.281,.159,0,.503,border,5,1);
  crystal(0,2.856,.023,.371,1.182,p.gem);
  group.userData.glow=[0,2.89,0];
}

function farmland(b,v) {
  const {p,rand,box,beam,around,cyl,lump,tri,quad}=b;
  const rows=6,ripeness=[0xe2aa34,0xc19a38,0xdf952d,0xd6b949][v];
  box(0,-.157,0,2.929,.41,2.185,0x72412a);
  for(let j=0;j<rows;j++) {
    const z=(j-2.5)*.318;
    box(0,.052,z,2.625,.105,.227,0x99512b);
    for(let i=0;i<22;i++) {
      const x=(i-10.5)*.114+.04*rand(), y=.286+rand()*.136+.027*sin(i*.6+j);
      const t=z+rand()*.125-.064,hue=tint(ripeness,.7+.711*rand());
      // Wind-bent grain heads with two crossed leaves and a full ear.
      const col=tint(hue,.677);
      const reach=.049+.023*rand();
      quad([x-.061,.095,t],[x+.061,.095,t],[x+reach+.041,y,t-.031],[x+reach-.041,y,t-.031],col);
      quad([x-.014,.095,t-.086],[x-.014,.095,t+.086],[x+reach,y-.028,t+.051],[x+reach,y-.028,t-.082],col);
      tri([x-.051,.133,t],[x+.067,.149,t],[x-.114,y+.042,t+.087],hue);
      const ear=[x+reach+.034,y+.133,t-.041];
      const rim=[[x+reach-.045,y-.063,t+.029],[x+reach+.047,y-.063,t+.029],[x+reach+.046,y-.063,t-.067],[x+reach-.044,y-.063,t-.067]];
      for(let m=0;m<4;m++) tri(rim[m],rim[(m+1)%4],ear,hue);
    }
  }
  around(2,n=>{
    for(let j=0;j<5;j++) {
      const x=(j-2)*.697;
      box(x,.173,1.025,.085,.412+rand()*.083,.096,oak);
      if(j>0 && (n===1||j!==3)) beam([x-.704,.206,1.074],[x,.228,1.074],.063,pine);
    }
    for(let j=0;j<2;j++) box(1.394,.21,(j-.5)*.669,.085,.487,.083,oak);
    box(1.447,.212,0,.054,.074,2.095,pine);
  });
  for(let i=0;i<3;i++) {
    const x=-1.303+i*.165,z=.846-.122*i;
    lump(x,.157,z,.166,.171,.164,0xe68523);
    cyl(x,.279,z,.037,.021,.079,0x667632,4);
  }
  if(v%2===0) {
    const x=1.14,z=-.752;
    cyl(x,.062,z,.047,.034,.969,cedar,5);
    box(x,.676,z,.643,.071,.07,pine);
    cyl(x,.414,z,.194,.114,.321,p.flag,7);
    lump(x,.815,z,.137,.133,.136,0xe0b25b);
    cyl(x,.897,z,.231,.173,.042,oak,8);
    cyl(x,.932,z,.129,.079,.096,pine,8);
  }
}

function pilgrim(b,v) {
  const {p,cyl,lump,beam,box,tri}=b;
  const skin=[0xf1ad70,0xc87945,0xf3be8c,0xd4875f][v];
  for(let k of [-1,1]) {
    const z=.039*k;
    box(k*.066,.121,z,.077,.153,.088,bark);
    box(k*.066,.043,z+.022,.092,.082,.147,cedar);
    beam([k*.112,.506,0],[k*.176,.359,.044-k*.087],.087,v===1?ivory:p.tile);
    lump(k*.176,.328,.056-k*.087,.051,.064,.062,skin);
  }
  cyl(0,.168,0,.169,.112,.211,v===2?ivory:p.tile,7);
  cyl(0,.363,0,.118,.159,.164,p.flag,7);
  cyl(0,.326,0,.142,.137,.052,cedar,7);
  box(0,.356,.131,.062,.06,.035,gilt);
  cyl(0,.506,0,.178,.113,.081,v===3?p.dark:ivory,7);
  lump(0,.682,-.011,.19,.191,.182,v===1?pine:p.shade);
  lump(0,.666,.086,.14,.147,.121,skin);
  for(let k of [-1,1]) box(k*.049,.679,.194,.026,.038,.021,bark);
  if(v===1) {
    cyl(0,.756,.016,.239,.16,.056,0xe0ac51,9);
    cyl(0,.806,.015,.144,.098,.093,0xf5c979,9);
    cyl(0,.812,.014,.152,.141,.033,p.flag,8);
    cyl(0,.216,-.17,.112,.136,.24,oak,6);
    cyl(0,.436,-.17,.144,.144,.041,pine,6);
  } else {
    cyl(0,.74,0,.181,.096,.103,v===2?ivory:p.flag,7);
    if(v===3) {
      cyl(0,.826,.012,.111,.102,.057,gold,7);
      lump(0,.914,0,.065,.093,.073,p.flag);
    }
    tri([-.148,.494,-.062],[0,.138,-.232],[.145,.498,-.06],p.flag);
    tri([.145,.498,-.06],[0,.138,-.232],[-.148,.494,-.062],p.flag);
  }
}

export function makeVillageKit() {
  const materials = [
    new T.MeshStandardMaterial({vertexColors:true,roughness:.86}),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:.32}),
    new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  ];
  const cache=new Map();
  function fetch(label,draw,team=0,variant=0,level=1) {
    team=Math.max(0,Math.min(2,team|0));
    variant=(variant|0)&3;
    level=Math.min(3,Math.max(1,level|0));
    const key=[label,team,variant,level].join('-');
    if(!cache.has(key)) {
      const b=createBuilder(materials,193+97*variant+level*353,team);
      draw(b,variant,level);
      const group=b.finish();
      group.name=key;
      cache.set(key,group);
    }
    return cache.get(key).clone();
  }
  return {
    house:(t,v,l)=>fetch('house',cottage,t,v,l),
    temple:t=>fetch('temple',sanctuary,t),
    field:(t,v)=>fetch('field',farmland,t,v),
    beacon:(t=2)=>fetch('beacon',b=>waystone(b,t),t),
    villager:(t,v)=>fetch('villager',pilgrim,t,v)
  };
}
