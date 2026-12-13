import * as T from 'three';
import {icon} from './icons.js';
import {powers,names} from './game.js';
import {clamp,dist} from './land.js';
const $=s=>document.querySelector(s),html=(id,v)=>{$(id).innerHTML=v};
const text=(id,v)=>{let e=$(id);if(e.textContent!==String(v))e.textContent=v};
export function makeHUD(game,land,camera,c){
 let {sites,state,player}=game,hover=null,noteTimer,returnFocus=null;
 const colors=['#4ffaff','#ff755b','#ffd382'];
 const narrow=matchMedia('(max-width: 650px)');
 $('#paused').onclick=()=>c.setSpeed(1);
 html('#clock',icon('sun'));html('#emblem',icon('sun'));html('#deer',icon('deer'));html('#close',icon('close'));html('#qicon',icon('shrine'));
 ['people','wheat','mana'].forEach((i,j)=>$(['#pop','#food','#power'][j]).insertAdjacentHTML('afterbegin',icon(i)));
 const actions=[['pause','일시 정지  (Space)'],['play','보통 속도'],['fast','두 배속'],['audio','소리 켜기 / 끄기  (M)'],['help','플레이 방법  (H)'],['gear','설정  (Esc)']];
 html('#timeTools',actions.map(([key,label],i)=>(i===3?'<i></i>':'')+'<button id="btn'+i+'" aria-label="'+label+'" title="'+label+'">'+icon(key)+'</button>').join(''));
 actions.forEach((a,i)=>$('#btn'+i).onclick=()=>[()=>c.setSpeed(c.speed?0:1),()=>c.setSpeed(1),()=>c.setSpeed(2),c.mute,()=>menu('help'),()=>menu('options')][i]());
 const tints=['#ffdf9e','#9becbe','#e7c6a9','#92d5ff','#e2b6fa','#ffbe9b'];
 html('#deck',powers.map(([key,label],i)=>'<button class="spellkey" aria-keyshortcuts="'+(i+1)+'" style="--keyColor:'+tints[i]+'" aria-label="'+label+'"><span class="orb">'+icon(key)+'</span><em>'+(i+1)+'</em><strong>'+label+'</strong></button>').join(''));
 let buttons=Array.from(document.querySelectorAll('.spellkey'));
 buttons.forEach((b,i)=>{
   b.onclick=()=>player.mana<powers[i][2]?note('신력이 부족합니다'):c.select(i);
   b.onfocus=()=>{if(b.matches(':focus-visible')){hover=i;hint()}};
   b.onpointerenter=e=>{if(e.pointerType!=='touch'){hover=i;hint()}};
   b.onblur=b.onpointerleave=()=>{hover=null;hint()};
   b.setAttribute('aria-description',powers[i][3]+(powers[i][2]?' 신력 '+powers[i][2]:''));
 });
 function hint(message){
  let idx=hover??c.power,el=$('#hint');el.hidden=!message&&hover===null&&idx===0;
  let [,label,cost,help]=powers[idx];
  el.innerHTML=message||'<b>'+label+'</b>'+help+(cost?'<span>신력 '+cost+'</span>':'');
 }
 function change(){
  buttons.forEach((b,i)=>{b.classList.toggle('on',c.power===i);b.setAttribute('aria-pressed',''+(c.power===i))});
  for(let i=0;i<3;i++){$('#btn'+i).classList.toggle('on',c.speed===i);$('#btn'+i).setAttribute('aria-pressed',String(c.speed===i))}
  $('#btn3').setAttribute('aria-pressed',String(c.audio));
  html('#btn0',icon(c.speed?'pause':'play'));$('#btn0').title=c.speed?'일시 정지 (Space)':'계속 (Space)';
  $('#btn0').setAttribute('aria-label',$('#btn0').title);
  html('#btn3',icon(c.audio?'audio':'mute'));$('#paused').hidden=!!c.speed||!!c.modal;
  hint();
 }
 function note(str){
  text('#toast',str);$('#toast').classList.add('show');clearTimeout(noteTimer);noteTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200);
 }
 $('#crest').onclick=c.home;$('#crest').title='신전으로 이동  (Home)';
 $('#companion').onclick=()=>{let g=game.guardians[0];c.fly(g.x,g.z,19);c.select(0);note('신의 손으로 아루를 쓰다듬어 유대를 높이세요')};
 $('#companion').title='수호신 아루에게 이동  ·  유대 50부터 축복을 내립니다';
 let guide=null;
 $('#quest').onclick=()=>{if(!guide){c.overview();return}
  let b=guide.s,h=game.home(guide.defend?1:0),yes=game.connected(0,b);
  let yaw=Math.atan2(h.z-b.z,b.x-h.x);
  if(camera.aspect<.82)c.fly((b.x+h.x)/2,(b.z+h.z)/2,Math.max(55,dist(b,h)*2.45),yaw-Math.PI/2,1.05);
  else c.fly((b.x+h.x)/2,(b.z+h.z)/2,Math.max(37,dist(b,h)*2.22/camera.aspect),yaw,.91);
  c.select(guide.defend?2:yes?5:1);
  if(guide.defend)note('붉은 신전과 성소 사이의 좁은 길을 가라앉히세요');
  else if(!yes)note('두 섬 사이의 바다를 드래그하세요');
 };
 $('#quest').title='목표 지점과 필요한 기적을 선택합니다';
 function quest(){
  const qty=game.owns(0),op=game.owns(1);
  let title=state.mode===2?'격전의 성소':'성소 두 곳 점령',n=Math.min(2,qty)+' / 2';
  let advice='',need=sites.filter(b=>b.team!==0||!game.connected(0,b));
  let ready=need.find(b=>game.connected(0,b));
  let b=need.find(b=>b.id===player.target)||ready||need[0];
  if(qty>=2){title='성소 수호';n=Math.max(0,Math.ceil(20-player.hold))+'초';advice='두 성소로 가는 길을 지키세요'}
  else if(b){
   let where=names[b.id]+' 성소';
   if(!game.connected(0,b))advice='융기로 '+where+'까지 길 잇기';
   else if(b.id!==player.target)advice='인도로 '+where+'에 주민 보내기';
   else advice=where+'  ·  '+(b.progress>0?'점령 중 '+Math.floor(b.progress)+'%':'순례대 이동 중');
  }
  if(state.free){title=state.mode===0?'평화의 군도':'자유 플레이';n=qty+' / 3';advice='섬을 넓혀 마을을 키우세요'}
  if(op>=2&&!state.free&&qty<2)advice='붉은 부족 승리까지 '+Math.ceil(20-state.teams[1].hold)+'초  ·  길 끊기';
  guide=b?{s:b}:null;
  if(op>=2&&!state.free&&qty<2)guide={s:sites.find(s=>s.team===1&&game.connected(1,s)),defend:true};
  text('#qtitle',title);text('#control',n);text('#task',advice);
 }
 const map=$('#map'),ctx=map.getContext('2d'),base=document.createElement('canvas');
 base.width=base.height=480;let stamp=-1;
 const mp=x=>240+x*4.44;
 function drawMap(){
  let g=ctx;
  if(stamp!==state.stamp){
   stamp=state.stamp;
   let b=base.getContext('2d'),pixels=b.createImageData(480,480);
   for(let j=0;j<480;j++)for(let i=0;i<480;i++){
    let x=(i-240)/4.44,z=(j-240)/4.44,y=land.height(x,z);
    let a=y<=0?clamp((4+y)/4):clamp(y/8);
    let col=y<0?[12+20*a,35+61*a,49+61*a]:y<.62?[202,185,127]:[83+81*a,133+42*a,84+55*a];
    let n=1+.048*Math.sin(i*37.81+j*16.29+i*j*3.93)+(y>0?.27*(land.height(x+.72,z+.72)-y):0);
    let k=(j*480+i)*4;
    for(let c=0;c<3;c++)pixels.data[k+c]=col[c]*n;pixels.data[k+3]=255;
   }
   b.putImageData(pixels,0,0);
  }
  g.drawImage(base,0,0);
  g.save();g.translate(240,240);
  for(let i=0;i<24;i++){
   g.rotate(Math.PI/12);g.strokeStyle=i%6?'#e4fdff70':'#f4ffff';g.lineWidth=i%6?2:4;
   g.beginPath();g.moveTo(0,-235);g.lineTo(0,i%6?-228:-219);g.stroke();
  }g.restore();
  let a=c.cam.yaw,w=c.cam.d*1.53*camera.aspect,h=c.cam.d*1.45/Math.sin(c.cam.tilt);
  g.save();g.translate(mp(c.cam.x),mp(c.cam.z));g.rotate(-a);g.fillStyle='#fffbd817';g.strokeStyle='#fffcdfbb';g.lineWidth=2.6;
  g.beginPath();g.moveTo(-w*1.14,-h*1.24);g.lineTo(w*1.14,-h*1.24);g.lineTo(.8*w,.82*h);g.lineTo(-.8*w,.82*h);g.closePath();g.fill();g.stroke();g.restore();
  for(let b of game.buildings){
   if(b.dead||b.kind==='field')continue;
   let x=mp(b.x),y=mp(b.z);
   g.save();g.translate(x,y);g.fillStyle=colors[b.team];g.strokeStyle='#102b30';g.lineWidth=4;
   if(b.kind==='beacon'){
    g.rotate(Math.PI/4);g.fillRect(-11,-11,22,22);g.strokeRect(-11,-11,22,22);
    g.fillStyle='#503e2c';g.fillRect(-4,-4,8,8);
   }else if(b.kind==='temple'){
    g.beginPath();g.moveTo(0,-22);g.lineTo(18,-4);g.lineTo(12,-4);g.lineTo(12,13);g.lineTo(-12,13);g.lineTo(-12,-4);g.lineTo(-18,-4);g.closePath();g.fill();g.stroke();
   }else {g.fillStyle=b.fire?'#ff572c':colors[b.team];g.fillRect(-3,-3,6,6)}
   g.restore();
  }
  game.guardians.forEach(b=>{g.fillStyle='#fffbce';g.beginPath();g.arc(mp(b.x),mp(b.z),7,0,6.3);g.fill()});
 }
 map.onpointerdown=e=>{
  let r=map.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5)*108,z=((e.clientY-r.top)/r.height-.5)*108;
  const b=sites.find(b=>dist(b,{x,z})<5);
  if(c.power===5&&b)c.send(b);
  c.fly(b?.x??x,b?.z??z,Math.max(36,c.cam.d));
 };
 map.title='클릭으로 이동 · 금색 마름모는 중립 성소';
 map.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();c.overview()}};
 const tags=new Map(),v=new T.Vector3();
 function tag(b,word,show,mode,amount){
  let el=tags.get(b);
  if(!el){
   if(!show)return;
   el=document.createElement('button');el.className='tag';$('#labels').append(el);tags.set(b,el);
   el.onclick=()=>{if(b.kind==='beacon')c.send(b);else if(b.fire)c.splash(b);else c.fly(b.x,b.z,33)};
  }
  if(!show){el.hidden=true;return}
  let y=b.kind==='temple'?7.55:b.kind==='beacon'?4.74:3.6;
  v.set(b.x,land.height(b.x,b.z)+y,b.z).project(camera);
  let x=(v.x*.5+.5)*innerWidth,z=(.5-.5*v.y)*innerHeight;
  const w=innerWidth,h=innerHeight,small=w<=845,short=h<=520;
  const avoidTop=small?(short?94:112):104;
  if(b.kind==='beacon'&&narrow.matches&&!short&&z>115&&z<256){x=Math.min(w-55,x+Math.min(114,w*.30));z+=Math.min(84,innerHeight*.108)}
  const blocked=(x<302&&z<(small&&!short?210:short?143:191))||(x>w-181&&z>h-(w<=710&&!short?208:163));
  el.hidden=v.z>1||v.z< -1||x<45||x>w-45||z<avoidTop||z>h-(short?77:116)||blocked;
  if(el.hidden)return;
  el.style.left=x+'px';el.style.top=z+'px';
  if(el.dataset.word!==word+mode+amount){
   el.dataset.word=word+mode+amount;el.className='tag '+mode;
   el.innerHTML=word+(amount?'<span class="meter"><i style="width:'+amount+'%"></i></span>':'');
  }
 }
 function labels(){
  const far=c.cam.d>51;
  for(let b of sites){
   let moving=player.target===b.id,frac=Math.round(Math.abs(b.progress));
   let word=(b.team===1?'적 · ':moving&&b.team!==0?'목표 · ':'')+names[b.id]+' 성소';
   let mode=b.team===1||b.progress<0?'enemy':b.team===0||moving?'active':'';
   tag(b,word,true,mode,frac<100?frac:0);
  }
  for(let b of game.buildings){
   if(b.kind==='temple')tag(b,b.team?'붉은 부족':'푸른 부족',far,b.team?'enemy':'active');
   if(b.kind==='house')tag(b,'화재  ·  단비',b.fire&&b.team===0,'enemy');
  }
 }
 function update(){
  let day=state.time/210;
  text('#daytime',(Math.floor(day)+1)+'일차  '+['아침','한낮','노을','밤'][Math.floor(day%1*4)]);
  text('#pop b',game.pop(0));$('#pop').title='수용 인구 '+game.pop(0)+' / '+game.cap(0)+'  ·  평지에 집을 더 짓습니다';
  text('#food b',Math.floor(player.food));$('#food').title='마을 성장과 건축에 쓰입니다. 밭에 단비를 내려 늘리세요.';
  text('#power b',Math.floor(player.mana));$('#power i').style.width=player.mana+'%';$('#power').title='주민의 기도와 성소에서 신력을 얻습니다. 최대 100';
  const trait=player.alignment>=25?'자비':player.alignment<=-25?'심판':'균형';
  text('#trait',trait);$('#trait').style.color=trait==='심판'?'#ff9c7e':trait==='자비'?'#8cfac5':'#e0cd95';
  text('#bond',Math.floor(player.spirit));$('#petText i').style.width=player.spirit+'%';
  buttons.forEach((b,i)=>{let low=player.mana<powers[i][2];b.classList.toggle('low',low);b.setAttribute('aria-disabled',String(low))});
  quest();drawMap();
 }
 function close(){if(c.modal==='end'||(c.modal==='reset'&&state.won>=0&&!state.free))return;c.modal='';$('#overlay').hidden=true;change();c.freeze();
  if(returnFocus?.isConnected&&returnFocus!==document.body)returnFocus.focus({preventScroll:true});else $('#world').focus({preventScroll:true});
  returnFocus=null;
 }
 $('#close').onclick=close;
 $('#overlay').onclick=e=>{if(e.target===$('#overlay'))close()};
 function menu(mode){
  if(!c.modal)returnFocus=document.activeElement;
  c.modal=mode;hover=null;c.freeze();change();$('#overlay').hidden=false;$('#close').hidden=mode==='end'||(mode==='reset'&&state.won>=0&&!state.free);
  let body='',title='',actions=[];
  if(mode==='help'){
   title='신의 길잡이';
   body='<p>당신은 푸른 부족의 신입니다. 세 성소 중 <b>두 곳을 본진과 연결한 채 20초</b> 동안 지키면 승리합니다.</p><h3>첫 번째 성소</h3><p>왼쪽 임무를 누르면 새벽 성소를 찾을 수 있습니다. <kbd>2</kbd> 융기로 두 섬 사이의 바다를 드래그한 뒤, 성소 이름을 클릭하세요. 아루와 주민이 길을 건너 점령합니다. 다음은 북녘으로 향하세요.</p><h3>기적과 마을</h3><p><kbd>1</kbd> 신의 손으로 아루를 쓰다듬거나 주민을 옮기세요. 나무를 신전으로 가져오면 신력을 얻습니다. 유대가 50 이상이면 아루가 주기적으로 축복합니다. 평지와 식량이 충분하면 주민이 집을 짓습니다.</p><p><kbd>3</kbd> 침강으로 상대의 길을 끊고 <kbd>4</kbd> 단비로 밭을 적시거나 불을 끄세요. <kbd>5</kbd> 벼락은 상대 집과 순례대에 효과적입니다. <kbd>6</kbd> 인도로 성소를 지정하거나 본진을 찍어 귀환하세요.</p><p>보살핌과 단비는 <b>자비</b>를 키워 식량 생산을 늘립니다. 적에게 벼락을 내리면 <b>심판</b>의 힘이 자라 성소 점령이 빨라집니다.</p><div class="sep"></div><p><b>이동</b>　WASD 또는 빈 땅 드래그　·　<b>확대</b>　휠<br><b>회전과 기울기</b>　오른쪽 드래그　·　<b>정지</b>　Space<br><b>본진</b>　Home　·　<b>전체 지도</b>　T　·　<b>화면 숨김</b>　F</p>';
   actions=[['돌아가기',close]];
  }else if(mode==='options'){
   title='게임 설정';
   body='<div class="flex">그래픽 품질<div class="row">'+['절약','높음','최상'].map((s,i)=>'<button class="btn '+(i===c.quality?'primary':'')+'" data-quality="'+i+'">'+s+'</button>').join('')+'</div></div><div class="flex">진행 속도<div class="row">'+['정지','기본','2배'].map((s,i)=>'<button class="btn '+(i===c.speed?'primary':'')+'" data-speed="'+i+'">'+s+'</button>').join('')+'</div></div><div class="flex">음악과 효과음<button id="sound" class="btn">'+(c.audio?'켜짐':'꺼짐')+'</button></div><div class="sep"></div><p>게임은 이 브라우저에 20초마다 자동 저장됩니다.</p>';
   actions=[['플레이 방법',()=>menu('help')],['지금 저장',()=>{c.save(true);close()}],['새 게임',()=>menu('reset')],['계속하기',close]];
  }else if(mode==='reset'){
   title='새로운 여명';body='<p>방식을 선택하면 현재 게임을 지우고 처음부터 시작합니다.</p><div id="modeOptions"><button data-mode="0"><b>평화의 군도</b><br>상대의 진격이나 화재 없이 마을을 키우고 자유롭게 섬을 빚습니다.</button><button data-mode="1"><b>성소의 주인</b>　기본<br>두 성소까지 길을 잇고 붉은 부족보다 먼저 점령하세요.</button><button data-mode="2"><b>격전의 물결</b>　어려움<br>붉은 부족이 새벽 성소부터 노립니다. 상대 신의 침강에 대비하세요.</button></div>';actions=[['취소',()=>menu(state.won>=0&&!state.free?'end':'options')]];
  }else{
   title=state.won===0?'여명의 수호자':'붉은 노을';
   body='<p style="text-align:center">'+(state.won===0?'푸른 부족이 두 성소를 지켜 군도에 새로운 아침이 밝았습니다.':'붉은 부족이 두 성소를 장악했습니다. 다음에는 상대의 길을 끊어 시간을 벌어보세요.')+'</p><div class="sep"></div><p style="text-align:center">경과 시간 '+Math.floor(state.time/60)+'분 '+Math.floor(state.time%60)+'초　·　인구 '+game.pop(0)+'명　·　유대 '+player.spirit+'</p>';
   actions=[['자유 플레이',()=>{state.free=true;c.modal='';c.setSpeed(1);close()}],['새 게임',()=>menu('reset')]];
  }
  text('.dialog h2',title);html('#text',body);html('#actions','');
  actions.forEach(([s,fn],i)=>{let btn=document.createElement('button');btn.className='btn'+(i===actions.length-1?' primary':'');btn.onclick=fn;btn.textContent=s;$('#actions').append(btn)});
  if(mode==='reset')document.querySelectorAll('[data-mode]').forEach(e=>e.onclick=()=>c.reset(+e.dataset.mode));
  if(mode==='options'){
   $('#sound').onclick=()=>{c.mute();menu('options');$('#sound').focus({preventScroll:true})};
   document.querySelectorAll('[data-speed]').forEach(el=>el.onclick=()=>{const n=+el.dataset.speed;c.setSpeed(n);menu('options');$('[data-speed="'+n+'"]').focus({preventScroll:true})});
   document.querySelectorAll('[data-quality]').forEach(el=>el.onclick=()=>{c.setQuality(+el.dataset.quality);menu('options');$('[data-quality="'+c.quality+'"]').focus({preventScroll:true})});
  }
  $('.dialog').scrollTop=0;$('.dialog').focus({preventScroll:true});
 }
 $('#overlay').addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const focusables=[...$('.dialog').querySelectorAll('button:not([hidden])')],k=focusables.indexOf(document.activeElement);
  e.preventDefault();
  const next=k<0?(e.shiftKey?focusables.length-1:0):(k+(e.shiftKey?-1:1)+focusables.length)%focusables.length;
  focusables[next]?.focus();
 });
 change();update();
 return {change,note,labels,update,hint,menu,close};
}
