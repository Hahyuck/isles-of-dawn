import * as T from 'three';

// The stag's neutral pose is modelled in world units, looking along +Z.
// Every contour below is bound to one shared skeleton, including its jewellery.
const {sin,cos,PI,abs,sqrt,max,min,pow} = Math;
const tau=2*PI, X=[1,0,0], Y=[0,1,0], Z=[0,0,1];
const V = (p)=>new T.Vector3(p[0],p[1],p[2]);
const clamp=(x,a,b)=>max(a,min(b,x));

export function createGuardian(team=0) {
  const dusk=team===1;
  const root=new T.Group();
  root.name=dusk?'Emberhart':'Dawnheart';
  const pearl=dusk?0x514868:0xfff6df, fur=dusk?0x383147:0xe7e6dd,
        silk=dusk?0x918092:0xfffbed, shade=dusk?0x211e33:0xb0c0ca,
        cream=dusk?0x706080:0xffebcb, grey=dusk?0x221a2c:0x8e969f,
        velvet=dusk?0x680f29:0x054654, cloth=dusk?0xc32d32:0x0c9394,
        trim=dusk?0xff8660:0x63e5c5, gold=dusk?0xf48d4a:0xf1b63d,
        brass=dusk?0xb3442c:0xb47829, light=dusk?0xffc896:0xffdf85,
        flame=dusk?0xff6031:0xffc544, hot=dusk?0xffdeb0:0xfffac7,
        gem=dusk?0xff3120:0x39ffef, dark=0x231f2b;
  const skeleton=[], origin=[];
  function bone(parent,x,y,z){
    const i=skeleton.length,b=new T.Bone();
    origin.push(new T.Vector3(x,y,z));
    b.position.copy(origin[i]);
    if(parent>=0)b.position.sub(origin[parent]);
    (parent<0?root:skeleton[parent]).add(b);
    skeleton.push(b);
    return i;
  }
  const body=bone(-1,0,1.96,0), neck=bone(body,0,2.10,1),
        head=bone(neck,0,3.44,1.66), tail=bone(body,0,2.37,-1.44),
        mane=bone(neck,0,3.26,1.23), sun=bone(head,0,4.62,1.34);
  const ears=[],bells=[],legs=[],wings=[],lightPoints=[];
  const vertices=[],colors=[],skin=[],weights=[],faces=[[],[],[]];
  const colorCache=new Map();
  function vertex(p,color,id,bake=1){
    let col=colorCache.get(color);
    if(!col){col=new T.Color(color);colorCache.set(color,col);}
    const k=vertices.length/3;
    vertices.push(p.x,p.y,p.z);
    colors.push(col.r*bake,col.g*bake,col.b*bake);
    if(Array.isArray(id)){
      skin.push(id[0],id[1],0,0);
      weights.push(id[2],1-id[2],0,0);
    }else{
      skin.push(id,0,0,0);
      weights.push(1,0,0,0);
    }
    return k;
  }
  function bridge(a,b,n,material,close=true){
    const f=faces[material];
    for(let j=0;j<n-(close?0:1);j++){
      const q=(j+1)%n;
      f.push(a+j,a+q,b+j,a+q,b+q,b+j);
    }
  }
  // Section = [x,y,z, radius in the reference direction, depth, tint, binding].
  function sweep(rows,c,id,n=10,mat=0,axis=X,fixed=null){
    let last,ref=V(axis);
    for(let k=0;k<rows.length;k++){
      const r=rows[k],p=V(r),w=r[3],h=r[4]??w;
      const tangent=fixed?V(fixed):V(rows[min(k+1,rows.length-1)]).sub(V(rows[max(0,k-1)])).normalize();
      const v=tangent.clone().cross(ref);
      if(v.lengthSq()<.0001)v.crossVectors(tangent,abs(tangent.y)<.8?V(Y):V(Z));
      v.normalize();
      const u=v.clone().cross(tangent);
      ref=u;
      const start=vertices.length/3;
      for(let j=0;j<n;j++){
        const a=tau*j/n, ca=cos(a),sa=sin(a);
        const pt=p.clone().addScaledVector(u,ca*w).addScaledVector(v,sa*h);
        vertex(pt,r[5]??c,r[6]??id,mat===2?1:.92+.14*(u.y*ca+v.y*sa));
      }
      if(k)bridge(last,start,n,mat);
      else for(let i=1;i<n-1;i++)faces[mat].push(start,start+i+1,start+i);
      last=start;
    }
    for(let i=1;i<n-1;i++)faces[mat].push(last,last+i,last+i+1);
  }
  const line=(a,w,c,id,mat=1,n=6)=>sweep(a.map(p=>[p[0],p[1],p[2],p[3]??w]),c,id,n,mat);
  function oval(p,r,c,id,mat=0,n=10,h=7){
    const a=[];
    for(let q=0;q<=h;q++){
      const t=(q/h-.5)*PI;
      a.push([p[0],p[1]+r[1]*sin(t),p[2],r[0]*cos(t),r[2]*cos(t)]);
    }
    sweep(a,c,id,n,mat,X,Y);
  }
  function jewel(x,y,z,r,h,c,id){
    sweep([[x,y-h,z,0],[x,y-.18*h,z,r],[x,y+.28*h,z,r*.82],[x,y+h,z,0]],c,id,6,2,X,Y);
  }
  function hoop(x,y,z,rx,ry,w,c,id,mat=1,a=0,b=tau,n=40){
    const path=[];
    for(let j=0;j<=n;j++){
      const t=a+(b-a)*j/n;
      path.push([x+sin(t)*rx,y+cos(t)*ry,z]);
    }
    line(path,w,c,id,mat,6);
  }

  // Barrel, tucked abdomen and deep brisket. Section coordinates are measured
  // at the same stations as the form-fitting textile on the withers.
  const barrel=[
    [0,2.02,-1.64,.05,.10],[0,2.03,-1.57,.26,.36],
    [0,2.05,-1.40,.41,.53],[0,2.04,-1.11,.51,.625],
    [0,2.03,-.83,.505,.60],[0,2.03,-.56,.46,.525],
    [0,1.99,-.32,.468,.54],[0,1.965,0,.51,.595],
    [0,1.955,.34,.556,.672],[0,1.955,.65,.561,.712],
    [0,1.978,.89,.532,.719],[0,2.02,1.11,.459,.664],
    [0,2.08,1.33,.38,.535],[0,2.15,1.47,.27,.407],
    [0,2.23,1.56,.11,.22],[0,2.27,1.59,.01,.03]];
  sweep(barrel,fur,body,24,0,X,Z);
  sweep([
    [0,1.84,1.00,.44,.455,shade,body],
    [0,2.12,1.03,.48,.56,fur,[neck,body,.24]],
    [0,2.33,1.066,.492,.583,fur,[neck,body,.55]],
    [0,2.51,1.108,.457,.549,pearl,[neck,body,.86]],
    [0,2.74,1.16,.374,.47],[0,2.98,1.265,.317,.408],
    [0,3.18,1.40,.278,.342],[0,3.40,1.56,.249,.271],
    [0,3.55,1.68,.219,.24],[0,3.67,1.74,.159,.169],
    [0,3.72,1.78,.04,.04]],pearl,neck,20,0,X,Y);
  // Layered flowing locks under the jaw, along the nape, and in the tail.
  for(let i=-3;i<=3;i++){
    const s=i/3,x=s*.29,a=abs(s),wave=sin(i*2.06)*.05;
    sweep([[x*.69,2.94,1.49,.074,.12],[x*.94,2.71,1.572-.10*a,.105,.11],
           [x,2.42+.12*a,1.67-.11*a,.107,.118],[x,2.22+.17*a,1.71-.123*a,.081,.071],
           [x*1.04,1.91+.33*a,1.636-.15*a,0]],i%2?fur:silk,neck,8);
    sweep([[x*.48,3.59,1.52,.091,.087],[x*.76,3.43,1.284,.098,.117],
           [x+.023,3.10,1.031+.14*a,.112,.154-.033*a,null,[mane,neck,.55]],
           [x*1.08+.02,2.98-.14*a,.852+.11*a,.112,.147-.049*a,null,mane],
           [x*1.22-.03,2.84-.16*a,.506+.18*a+wave,.085,.116-.04*a,null,mane],
           [x*1.29-.083,2.64-.14*a,.041+.449*a+wave*2,.002,.002,null,mane]],i%2?pearl:silk,neck,9);
    sweep([[x*.28,2.445,-1.385,.067,.075],
           [x*.38,2.45,-1.645,.074,.11],
           [x*.51,2.355,-1.847,.092,.111],
           [x*.58-.03,2.11,-1.998+.096*a,.083,.098],
           [x*.59+.012,1.885+.127*a,-2.067+.067*a+wave,.065,.063],
           [x*.51+.106,1.658+.206*a+wave,-2.276+.132*a,0]],i%2?fur:silk,tail,8);
  }
  // Color woven into the royal mantle. Downward tips trail the animal's motion.
  function contour(z){
    let i=1;
    while(i<barrel.length-1&&barrel[i][2]<z)i++;
    const p=barrel[i-1],q=barrel[i],u=(z-p[2])/(q[2]-p[2]);
    return [1,3,4].map(k=>p[k]*(1-u)+q[k]*u);
  }
  for(const s of [-1,1]){
    const wing=bone(body,.47*s,1.98,0);
    wings.push([wing,s]);
    const ns=26, nt=18;
    const drape=(u,v,bias=0)=>{
      const z=-.93+u*1.52+.08*v*v;
      const [center,rx,ry]=contour(z);
      const phi=-.055+v*(2.02+.59*(1-abs(u*2-1))+.14*cos(4*PI*u));
      const hem=max(0,phi-PI/2);
      const frill=.014*cos(10*PI*u+.75*v)*v*v;
      const x=s*((rx+.054+bias+frill)*sin(min(PI/2,phi))+.065*hem);
      return [x,center+(ry+.05+bias)*cos(phi)-.063*hem,z];
    };
    let prev;
    for(let j=0;j<=nt;j++){
      const v=j/nt,start=vertices.length/3;
      for(let i=0;i<=ns;i++){
        const u=i/ns;
        vertex(V(drape(u,v)),v<.32?velvet:v<.72?cloth:velvet,[wing,body,max(0,(v-.64)/.36)],.91+.089*cos(10*PI*u+.75*v));
      }
      if(j)bridge(s===1?prev:start,s===1?start:prev,ns+1,0,false);
      prev=start;
    }
    for(const v of [.36,.85,1]){
      const path=[];
      for(let i=0;i<=ns;i++)path.push(drape(i/ns,v,.014));
      line(path,v===1?.027:.014,v===.85?trim:gold,v===1?wing:body);
    }
    for(const u of [0,1]){
      const path=[];
      for(let j=0;j<=nt;j++)path.push(drape(u,j/nt,.012));
      line(path,.022,gold,body);
    }
    for(const u of [.2,.5,.8]){
      const p=drape(u,.647,.019),r=u===.5?.127:.07;
      const [x,y,z]=p;
      line([[x,y+r*1.59,z],[x,y,z+r],[x,y-r*1.59,z],[x,y,z-r],[x,y+r*1.59,z]],.018,light,body);
      jewel(x,y,z,r*.42,r*.85,gem,body);
    }
    for(const u of [0,.5,1]){
      const [x,y,z]=drape(u,1,.02);
      oval([x,y,z],[.048,.053,.048],gold,wing,1,7,4);
      jewel(x,y-.109,z,.045,.086,gem,wing);
    }
    for(let i=0;i<8;i++){
      const z=-.82-i*.079,[y,rx,ry]=contour(z),a=1.19+sin(i*3.81)*.31;
      const p=[s*(rx+.013)*sin(a),y+ry*cos(a),z];
      oval(p,[.025,.042,.043],silk,body,0,7,4);
    }
  }
  // Celestial embroidery remains visible from the overhead command view.
  const crest=(x,z)=>{
    const [y,rx,ry]=contour(z);
    return [x,y+(ry+.064)*sqrt(1-(x/(rx+.06))**2),z];
  };
  for(const s of [-1,1]){
    line([crest(0,.095),crest(.115*s,-.13),crest(.244*s,-.323),
          crest(.115*s,-.51),crest(0,-.766)],.018,gold,body,1);
    line([crest(.086*s,-.116),crest(.201*s,-.145),crest(.31*s,-.329),
          crest(.196*s,-.538),crest(.086*s,-.557)],.012,light,body,1);
  }
  oval(crest(0,-.328),[.138,.078,.166],gold,body,1,12,5);
  oval([0,crest(0,-.328)[1]+.059,-.328],[.093,.051,.112],gem,body,2,8,4);

  // Torc, pectoral, and a suspended drop cut from the same stone as the crown.
  sweep([[0,2.60,1.123,.475,.583],[0,2.65,1.142,.477,.565],
         [0,2.82,1.208,.412,.501],[0,2.87,1.224,.388,.476]],velvet,neck,24,0,X,Y);
  for(const [y,z,r,d] of [[2.598,1.123,.493,.593],[2.836,1.219,.415,.51]]){
    sweep([[0,y-.025,z,r-.01,d-.012],[0,y,z,r,d],[0,y+.031,z,r-.018,d-.019]],gold,neck,24,1,X,Y);
  }
  oval([0,2.594,1.753],[.235,.25,.075],brass,neck,1,14,8);
  hoop(0,2.598,1.817,.201,.221,.025,light,neck,1,0,tau,20);
  jewel(0,2.598,1.846,.123,.178,gem,neck);
  jewel(0,2.205,1.796,.073,.145,light,neck);

  // The wrist and hock hinge in opposite directions. Two bone IK keeps the
  // cloven hooves flat through the supporting half of each step.
  for(const side of [-1,1])for(const front of [true,false]){
    const x=side*.329;
    const [hy,hz,ky,kz,fy,fz]=front?
      [1.52,.839,.80,1.16,.19,1.105]:[1.45,-.74,.834,-1.325,.19,-1.129];
    const thigh=bone(body,x,hy,hz), leg=bone(thigh,x,ky,kz), hoof=bone(leg,x,fy,fz);
    const upper=Math.hypot(hy-ky,kz-hz),lower=Math.hypot(ky-fy,fz-kz);
    const a0=Math.atan2(kz-hz,hy-ky),a1=Math.atan2(fz-kz,ky-fy);
    legs.push((phase,speed,bob)=>{
      const t=(phase+((side===1)?.5:0)+(front?.26:0))%1;
      const fly=max(0,(t-.61)/.39),air=sin(fly*PI);
      const stride=(fly>0?-cos(PI*fly):1-2*t/.61)*speed*.387;
      const lift=air*speed*(front?.194:.178);
      const offz=.58*stride,offy=-bob*.76-.028*speed*speed-.007;
      const z=fz+stride-hz-offz,y=hy+offy+ bob-fy-lift;
      const distance=Math.hypot(z,y);
      const a=Math.atan2(z,y)+(front?1:-1)*Math.acos(clamp((upper*upper+distance*distance-lower*lower)/(2*upper*distance),-1,1));
      const b=Math.atan2(z-upper*sin(a),y-upper*cos(a));
      skeleton[thigh].position.set(x,hy-origin[body].y+offy,hz+offz);
      skeleton[thigh].rotation.x=a0-a;
      skeleton[leg].rotation.x=a1-b-(a0-a);
      skeleton[hoof].rotation.x=-(a1-b)+air*speed*.47;
    });
    const limb=front?[
      [x*.86,2.53,.82,.075,.085,fur,body],
      [x*.91,2.30,.92,.189,.34,fur,body],
      [x,2.073,.972,.224,.38,pearl,[thigh,body,.16]],
      [x,1.779,.942,.196,.319,fur,[thigh,body,.47]],
      [x,1.555,.913,.173,.25,fur,[thigh,body,.83]],
      [x,1.347,.938,.131,.18,fur],
      [x,1.08,1.056,.095,.129],[x,.91,1.119,.089,.107]
    ]:[
      [x*.77,2.537,-1.13,.08,.105,fur,body],
      [x*.88,2.359,-1.112,.194,.346,pearl,body],
      [x,2.039,-1.081,.241,.477,pearl,[thigh,body,.16]],
      [x,1.819,-1.02,.24,.434,fur,[thigh,body,.35]],
      [x,1.513,-.911,.203,.319,fur,[thigh,body,.8]],
      [x,1.36,-.885,.174,.248,fur],
      [x,1.193,-1.011,.141,.187],[x,.962,-1.229,.091,.131]
    ];
    limb.push([x,ky,kz,.098,.121,shade,[leg,thigh,.48]],
              [x,ky-.106,kz+(front?-.018:.034),.08,.095,shade,leg],
              [x,.421,fz+(front?.008:-.062),.063,.076,grey,leg],
              [x,.274,fz-(front?.031:.053),.083,.094,grey,[hoof,leg,.25]],
              [x,fy,fz,.082,.10,dark,hoof],
              [x,.128,fz+.059,.081,.097,dark,hoof]);
    sweep(limb,shade,thigh,12,0,X,[0,-1,0]);
    for(const split of [-1,1]){
      const h=x+split*.052;
      sweep([[h,.006,fz+.088,.056,.144],[h,.059,fz+.101,.063,.147],
             [h,.139,fz+.06,.056,.107],[h,.181,fz+.029,.036,.069]],dark,hoof,8,0,X,Y);
    }
    const bandz=kz+(fz-kz)*.351;
    sweep([[x,.484,bandz+(front?-.009:.038),.091,.099,gold],
           [x,.526,bandz+(front?-.005:.022),.084,.097,brass],
           [x,.598,bandz,.097,.108,gold],
           [x,.625,bandz+(front?.004:-.018),.093,.108,light]],gold,leg,10,1,X,Y);
    jewel(x+side*.084,.556,bandz,.031,.083,gem,leg);
  }
  // Head, sloped nasal bridge, muzzle, eyelids and leaf-shaped ears.
  sweep([[0,3.565,1.351,.066,.089],[0,3.566,1.427,.222,.213],
         [0,3.567,1.58,.286,.316],[0,3.568,1.748,.312,.326],
         [0,3.548,1.91,.289,.303],[0,3.519,2.032,.246,.269],
         [0,3.477,2.14,.205,.219],[0,3.415,2.271,.162,.162],
         [0,3.364,2.407,.143,.127,cream],
         [0,3.352,2.497,.126,.108,silk],[0,3.353,2.553,.081,.06,grey]],pearl,head,20,0,X,Z);
  sweep([[0,3.371,1.69,.18,.157],[0,3.313,1.874,.208,.132],
         [0,3.266,2.078,.153,.088],[0,3.239,2.34,.139,.078],
         [0,3.237,2.45,.109,.069],[0,3.248,2.504,.069,.042]],cream,head,14,0,X,Z);
  oval([0,3.378,2.505],[.141,.096,.088],dark,head,0,14,8);
  for(const s of [-1,1]){
    line([[s*.153,3.307,2.247,.002],[s*.143,3.284,2.369,.013],[s*.1,3.286,2.494,.01],[s*.05,3.284,2.527,.006]],.01,dark,head,0);
    oval([s*.08,3.401,2.571],[.029,.018,.016],0x060713,head,0,7,5);
    const ear=bone(head,s*.223,3.688,1.596);
    ears.push([ear,s]);
    sweep([[s*.196,3.68,1.611,.061,.07],[s*.304,3.747,1.578,.108,.084],
           [s*.468,3.798,1.516,.152,.083],[s*.643,3.858,1.47,.105,.062],
           [s*.804,3.962,1.436,.006,.008]],fur,ear,12,0,Y);
    sweep([[s*.291,3.754,1.656,.039,.026],[s*.464,3.81,1.59,.092,.027],
           [s*.62,3.86,1.531,.071,.012],[s*.751,3.935,1.475,0]],dusk?0xb56979:0xddbaa2,ear,9,0,Y);
    oval([s*.518,3.69,1.547],[.041,.042,.041],gold,ear,1,8,5);
    jewel(s*.517,3.607,1.548,.031,.064,gem,ear);
    oval([s*.258,3.584,1.999],[.062,.079,.121],dark,head,0,12,7);
    oval([s*.289,3.582,2.028],[.043,.055,.084],dusk?0xf75426:0x12bcb5,head,2,10,6);
    oval([s*.328,3.58,2.029],[.015,.031,.066],0x10131e,head,0,10,5);
    oval([s*.338,3.608,2.053],[.011,.016,.018],hot,head,2,7,5);
    sweep([[s*.307,3.698,1.768,.003],[s*.308,3.666,1.914,.027,.028],
           [s*.268,3.649,2.012,.025,.026],[s*.228,3.602,2.105,0]],dark,head,8,0,Y);
    line([[s*.29,3.70,1.739,.007],[s*.284,3.702,1.90,.031],
          [s*.212,3.699,2.029,.029],[s*.088,3.708,2.127,.008]],.019,gold,head);
    line([[s*.301,3.495,1.896,.002],[s*.272,3.474,2.005,.019],
          [s*.221,3.432,2.095,.008],[s*.153,3.394,2.301,.004]],.017,gold,head);
    for(let j=0;j<3;j++){
      const x=s*(.27-.037*j),z=1.76-.096*j;
      sweep([[x,3.452,z,.078,.09],[x+s*.051,3.335,z-.064,.064,.067],
             [x+s*.107,3.215+.025*j,z-.203,0]],j%2?fur:pearl,head,8);
    }
    line([[s*.24,3.799,1.792],[s*.173,3.817,1.93],[0,3.717,2.108]],.035,gold,head);
  }
  jewel(0,3.737,2.115,.068,.138,gem,head);

  // Branched racks taper from hammered metal to translucent amber tips.
  for(const s of [-1,1]){
    function branch(path){
      const rings=path.map(([x,y,z,r],i)=>[s*x,y,z,r,r*.885,i===0?gold:i>=path.length-2?light:flame]);
      sweep(rings,light,head,9,1);
      const q=rings[rings.length-1];
      if(q[3]===0){
        const end=rings.slice(-2);
        sweep(end.map(([x,y,z,r])=>[x,y,z,.007+r*1.05]),hot,head,7,2);
        lightPoints.push([q[0],q[1],q[2],.52]);
      }
    }
    branch([[.169,3.765,1.707,.123],[.251,3.999,1.637,.122],[.426,4.169,1.469,.104],
      [.719,4.286,1.282,.091],[1.048,4.448,1.059,.079],[1.294,4.757,.886,.065],
      [1.389,5.069,.746,.051],[1.351,5.328,.675,.038],[1.429,5.578,.595,0]]);
    branch([[.293,4.026,1.588,.085],[.417,4.201,1.701,.074],[.497,4.381,1.926,.06],
      [.448,4.644,2.013,.043],[.32,4.843,2.015,0]]);
    branch([[.427,4.257,1.786,.056],[.666,4.369,1.824,.039],[.808,4.559,1.862,0]]);
    branch([[.718,4.283,1.281,.072],[.853,4.611,1.235,.061],[.802,4.935,1.305,.056],
      [.649,5.172,1.363,.041],[.616,5.425,1.362,0]]);
    branch([[.798,4.88,1.295,.051],[.99,5.081,1.251,.044],[1.071,5.417,1.149,.035],
      [1.021,5.699,1.068,0]]);
    branch([[1.06,4.456,1.084,.073],[1.317,4.485,1.233,.062],[1.547,4.596,1.393,.053],
      [1.708,4.819,1.403,.04],[1.786,5.078,1.374,0]]);
    branch([[1.361,5.047,.743,.048],[1.59,5.18,.669,.036],[1.719,5.415,.668,0]]);
    branch([[1.334,5.211,.691,.048],[1.189,5.571,.538,.041],[1.225,5.819,.43,0]]);
    for(let j=0;j<3;j++){
      oval([s*(.197+.034*j),3.853+.075*j,1.698-.039*j],[.136-.007*j,.048,.124-.007*j],j===1?brass:light,head,1,10,5);
    }
    // Woven charms pivot separately to retain their weight during head turns.
    for(const [xx,y,z,len] of [[1.531,4.58,1.374,.477],[1.071,4.459,1.042,.544],[.629,4.229,1.358,.311]]){
      const x=s*xx,k=bone(head,x,y,z);
      bells.push([k,s,xx]);
      line([[x,y,z],[x,y-len,z]],.009,light,k,1,5);
      oval([x,y-len*.58,z],[.032,.037,.032],light,k,1,7,4);
      jewel(x,y-len,z,.051,.121,gem,k);
      jewel(x,y-len-.127,z,.021,.044,hot,k);
    }
  }
  hoop(0,4.62,1.34,.42,.42,.018,light,sun);
  for(let j=0;j<4;j++){
    const a=j*PI/2;
    hoop(0,4.62,1.34,.475,.475,.01,hot,sun,2,a+.21,a+PI/2-.21,11);
    const x=sin(a),y=cos(a);
    line([[x*.26,4.62+y*.26,1.34,.002],[x*.414,4.62+y*.414,1.34,.051],
          [x*.59,4.62+y*.59,1.34,.002]],.04,hot,sun,2,5);
  }
  jewel(0,4.62,1.34,.135,.286,gem,sun);
  lightPoints.push([0,4.62,1.34,1.72]);

  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(faces.flat());
  let offset=0;
  faces.forEach((f,i)=>{ geo.addGroup(offset,f.length,i);offset+=f.length; });
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const uniform={vertexColors:true,side:T.DoubleSide};
  const jewels=new T.MeshStandardMaterial({...uniform,roughness:.31,metalness:.27,emissive:dusk?0xf52c05:0xffaf26,emissiveIntensity:.27});
  const fire=new T.MeshBasicMaterial({...uniform,toneMapped:false});
  const mesh=new T.SkinnedMesh(geo,[new T.MeshStandardMaterial({...uniform,roughness:.79}),jewels,fire]);
  root.add(mesh);
  root.updateMatrixWorld(true);
  const rig=new T.Skeleton(skeleton);
  mesh.bind(rig);
  mesh.frustumCulled=false;
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  // Soft billboards work with both the close-up perspective and the map view.
  const motes=24,lights=new T.BufferGeometry();
  const pbuffer=new T.Float32BufferAttribute(new Float32Array((motes+lightPoints.length)*3),3);
  const radii=new T.Float32BufferAttribute(new Float32Array(motes+lightPoints.length),1);
  lightPoints.forEach(([x,y,z,r],i)=>{
    pbuffer.setXYZ(i,x,y-3.44,z-1.66);
    radii.setX(i,r);
  });
  lights.setAttribute('position',pbuffer);
  lights.setAttribute('radius',radii);
  const fx=new T.ShaderMaterial({
    uniforms:{res:{value:800},energy:{value:0},tint:{value:new T.Color(dusk?0xff5c29:0xffcc5c)}},
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float res;
      uniform float energy;
      attribute float radius;
      varying float bead;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(radius*res*.5*projectionMatrix[1][1]/gl_Position.w*(1.+energy*.55),1.,200.);
        bead=1.-step(.3,radius);
      }`,
    fragmentShader:`
      uniform float energy;
      uniform vec3 tint;
      varying float bead;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        float k=max(0.,1.-d);
        float a=k*k*k*(.68+energy*.55)+bead*(1.-smoothstep(.05,.36,d));
        gl_FragColor=vec4(tint+bead*.36,a);
      }`
  });
  const glow=new T.Points(lights,fx), size=new T.Vector2();
  glow.frustumCulled=false;
  glow.onBeforeRender=(renderer)=>{fx.uniforms.res.value=renderer.getDrawingBufferSize(size).y;};
  skeleton[head].add(glow);
  let time=null, phase=0, pace=0, pulse=0;
  function update(t=0,speed=0,act=0){
    const dt=time===null?.016:clamp(t-time,0,.09); time=t;
    pace+=(clamp(speed,0,1)-pace)*(1-Math.exp(-12*dt));
    pulse+=(clamp(act,0,1)-pulse)*(1-Math.exp(-9*dt));
    phase=(phase+dt*(.57+.91*pace))%1;
    const bob=.014*sin(t*2.21)+.046*pace*sin(phase*tau*2-.6);
    skeleton[body].position.y=1.96+bob;
    skeleton[body].rotation.z=pace*.019*sin(phase*tau);
    legs.forEach(step=>step(phase,pace,bob));
    skeleton[neck].rotation.x=.039*sin(1.43*t)+.049*pace*sin(phase*tau*2)-pulse*.235;
    const tilt=.058*sin(t*.92)+.041*pace*sin(phase*tau*2+.9)-pulse*.111;
    const turn=(.195*sin(t*.67)+.064*sin(1.76*t))*(1-pace*.76)*(1-.55*pulse);
    skeleton[head].rotation.set(tilt,turn,.04*sin(t*1.282));
    skeleton[mane].rotation.x=.039*sin(2.43*t)+.067*pace*cos(phase*tau*2);
    skeleton[mane].rotation.z=.07*sin(t*1.77);
    skeleton[tail].rotation.set(.086*sin(3.85*t)+pace*.4,.254*sin(2.92*t)+.18*pace*cos(phase*tau),.019);
    ears.forEach(([i,s])=>{
      skeleton[i].rotation.y=.109*sin(t*2+s)+.414*pow(max(0,cos(t*2.17+s*1.73)),32);
      skeleton[i].rotation.z=s*(.048*sin(t*3.1+s)-.11*pace);
    });
    bells.forEach(([i,s,q])=>{
      skeleton[i].rotation.x=-tilt-skeleton[neck].rotation.x+.111*sin(t*4.5+q)+.22*pace*sin(phase*tau*2+q);
      skeleton[i].rotation.z=s*.076*cos(t*3.5+q);
    });
    wings.forEach(([i,s])=>{skeleton[i].rotation.z=s*(.04+.043*sin(2.9*t)+.121*pace*abs(sin(phase*tau)));});
    skeleton[sun].rotation.z=t*.29+pulse*.58;
    fx.uniforms.energy.value=pulse;
    jewels.emissiveIntensity=.265+.033*sin(t*2)+pulse*.59;
    for(let j=0;j<motes;j++){
      const k=lightPoints.length+j, u=(j*.618034+t*(.174+.009*(j%6)))%1;
      const a=j*2.4+t*.69,r=1.423+.52*sin(j*3.71+t*.94)+pulse*.423;
      pbuffer.setXYZ(k,cos(a)*r,-1.755+u*3.819,sin(a)*r-1.119);
      radii.setX(k,.011+.23*sin(PI*u)*(.59+.41*sin(5*t+j)));
    }
    pbuffer.needsUpdate=true;radii.needsUpdate=true;
  }
  update();
  function influence(amount){
    if(dusk)return;
    jewels.emissive.setHex(amount<=-25?0xff3114:amount>=25?0x32ffca:0xffaf26);
    mesh.material[0].color.setHex(amount<=-25?0xc1a2b3:amount>=25?0xe7ffff:0xffffff);
    fire.color.setHex(amount<=-25?0xff5533:amount>=25?0x9dfff4:0xffffff);
  }
  return {root,update,influence};
}
