// Original modal score, sea ambience and interface foley. No downloaded samples.
// createAudio() is inert until enable(true) is called from a user gesture.
export function createAudio() {
  let ctx,master,send,noise,harp,bow,reed;
  let enabled=false,paused=false,scheduler,nap;
  let bar=0,nextBar=0,nextBird=0;
  const last=new Map();
  const chance=Math.random;
  const hz=midi=>440*2**((midi-69)/12);
  const rand=(min,max)=>min+chance()*(max-min);

  function init() {
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Audio) return false;
    ctx=new Audio({latencyHint:'interactive'});
    master=ctx.createGain();
    master.gain.value=0;
    const limit=ctx.createDynamicsCompressor();
    limit.threshold.value=-13;
    limit.knee.value=9;
    limit.ratio.value=5;
    limit.attack.value=.004;
    limit.release.value=.23;
    master.connect(limit).connect(ctx.destination);

    // A shared diffuse stereo tail and four short early reflections.
    const sr=ctx.sampleRate;
    const ir=ctx.createBuffer(2,Math.floor(sr*2.14),sr);
    for(let ch=0;ch<2;ch++) {
      const data=ir.getChannelData(ch);
      let smoothed=0;
      for(let i=Math.floor(.025*sr);i<data.length;i++) {
        smoothed=.65*smoothed+rand(-.35,.35);
        data[i]=smoothed*(1-i/data.length)**3.5;
      }
      for(const t of [.032,.047,.084,.123]) data[Math.floor((t+ch*.003)*sr)]+=1.32;
    }
    send=ctx.createGain();
    send.gain.value=.32;
    const room=ctx.createConvolver();
    room.buffer=ir;
    send.connect(room).connect(master);
    noise=ctx.createBuffer(1,sr*6,sr);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=rand(-1,1);
    const shape=partials=>ctx.createPeriodicWave(new Float32Array(partials.length),Float32Array.from(partials));
    harp=shape([0,1,.45,.13,.08,.026,.035,.018,.009]);
    bow=shape([0,1,.41,.21,.09,.089,.043,.02,.012,.01,.006]);
    reed=shape([0,1,.061,.134,.024,.03,.007]);
    shore(348,.021,.091,-.63);
    shore(592,.014,.118,.68);
    shore(1490,.005,.057,.18);
    nextBar=ctx.currentTime+.08;
    nextBird=ctx.currentTime+rand(4,9);
    return true;
  }
  function panOut(source,pan,wet=true) {
    const panner=ctx.createStereoPanner();
    panner.pan.value=pan;
    source.connect(panner);
    panner.connect(master);
    if(wet) panner.connect(send);
  }
  function noisyNode() {
    const node=ctx.createBufferSource();
    node.buffer=noise;
    node.loop=true;
    return node;
  }
  function shore(hz,volume,speed,pan) {
    const source=noisyNode(),filter=ctx.createBiquadFilter(),level=ctx.createGain();
    filter.type='lowpass';
    filter.frequency.value=hz;
    filter.Q.value=.21;
    level.gain.value=volume;
    const lfo=ctx.createOscillator(),depth=ctx.createGain();
    lfo.frequency.value=speed;
    depth.gain.value=volume*.64;
    lfo.connect(depth).connect(level.gain);
    source.connect(filter).connect(level);
    panOut(level,pan,false);
    lfo.start();
    source.start(0,rand(0,5.9));
  }
  function voice(src,t,duration,attack,volume,pan,body=0) {
    const g=ctx.createGain(),env=g.gain;
    env.setValueAtTime(0,t);
    env.linearRampToValueAtTime(volume,t+attack);
    if(body) env.linearRampToValueAtTime(volume*.7,t+body);
    env.exponentialRampToValueAtTime(.000045,t+duration);
    env.linearRampToValueAtTime(0,t+duration+.014);
    src.connect(g);
    panOut(g,pan);
  }
  function tone(t,from,to,duration,attack,volume,pan=0,wave='sine',body=0) {
    const osc=ctx.createOscillator();
    if(typeof wave==='string') osc.type=wave;
    else osc.setPeriodicWave(wave);
    osc.frequency.setValueAtTime(from,t);
    if(from!==to) osc.frequency.exponentialRampToValueAtTime(to,t+duration*.77);
    voice(osc,t,duration,attack,volume,pan,body);
    osc.start(t);
    osc.stop(t+duration+.04);
    return osc;
  }
  function wash(t,from,to,duration,attack,volume,pan=0,q=.62,body=0) {
    const source=noisyNode(),filter=ctx.createBiquadFilter();
    filter.type='bandpass';
    filter.frequency.setValueAtTime(from,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+duration);
    filter.Q.value=q;
    source.connect(filter);
    voice(filter,t,duration,attack,volume,pan,body);
    source.start(t,rand(0,5.9));
    source.stop(t+duration+.04);
  }
  function pluck(t,midi,volume,pan=0,d=2.86) {
    const f=hz(midi);
    tone(t,f*1.003,f,d,.008,volume,pan,harp);
    tone(t+.004,f*2.013,f*1.998,.63,.005,.235*volume,pan);
    wash(t,1500,504,.091,.003,.21*volume,pan);
  }
  function strings(t,midi,d,vol,pan) {
    const f=hz(midi);
    for(let i of [-1,1]) {
      const detune=1+i*.0027;
      tone(t,f*detune,f*(detune-i*.0011),d,d*.259,vol*.52,pan+i*.134,bow,d*.64);
    }
  }
  function whistle(t,midi,d,pan) {
    const f=hz(midi);
    const o=tone(t,f*.98,f,d,.106,.021,pan,reed,d*.606);
    o.frequency.setTargetAtTime(f,t+.041,.033);
    const vib=ctx.createOscillator(),depth=ctx.createGain();
    vib.frequency.value=rand(4.7,5.19);
    depth.gain.value=3.5;
    vib.connect(depth).connect(o.detune);
    vib.start(t); vib.stop(t+d+.08);
    wash(t,f*3,f*2,d,.106,.005,pan,1.14,d*.63);
  }
  // D Dorian, in groups of three. Voices take turns carrying the melody.
  const chords=[
    [38,45,50,57,62,65,69,74,76],[34,41,50,53,60,65,70,72,74],
    [41,48,53,57,60,65,69,72,79],[36,43,48,55,62,64,67,72,76],
    [38,45,50,57,60,65,69,74,77],[43,50,55,59,62,67,69,74,79],
    [36,43,48,55,60,64,67,74,76],[38,45,50,57,62,65,69,72,74]
  ];
  const phrases=[
    [[0,2],[2,4],[3,6],[6,5],[9,4],[11,3]],
    [[0,3],[1,4],[3,5],[5,7],[6,6],[9,4]],
    [[0,2],[3,5],[6,4],[7,6],[9,7],[11,6]],
    [[0,3],[3,4],[4,6],[6,5],[9,2]]
  ];
  const air=[
    [[0,69,4.8],[5,72,1.1],[6,74,5.4]],
    [[0,77,3],[3,74,2.4],[6,72,4.7]],
    [[2,69,4],[6,67,3],[9,65,2.5]],
    [[0,64,6],[6,62,4.6]],
    [[0,62,3],[3,65,2],[5,67,1],[6,69,5.3]],
    [[0,71,3.3],[4,69,1.8],[6,67,5.6]],
    [[0,67,3.2],[3,72,2.8],[6,69,3.1],[9,67,2.5]],
    [[0,65,4.8],[5,64,1],[6,62,5.8]]
  ];
  function score(t) {
    const i=bar%8, chord=chords[i],part=Math.floor(bar/8)%4;
    const beat=.388+.009*Math.sin(bar*.772),len=beat*12;
    strings(t,chord[0],len*1.41,.047,-.116);
    strings(t+.1,chord[1],len*1.32,.023,.192);
    if(part!==2) strings(t+.286,chord[4],len*1.18,.011,-.363);
    const pattern=phrases[(i+part*3+(chance()<.26?1:0))%4];
    for(const [step,index] of pattern) {
      if(step!==0&&chance()<(part===2?.43:.14)) continue;
      const time=t+step*beat+rand(.001,.035);
      pluck(time,chord[index],(step%3===0?.043:.027)*rand(.81,1.09),rand(-.39,.29));
    }
    if(part===1||(part===3&&i<4)) {
      for(const [step,midi,span] of air[i]) whistle(t+step*beat,midi,beat*span,.25);
    }
    if(part===2&&(i&1)===0) pluck(t+beat*6,chord[8],.023,.47,4.36);
    nextBar=t+len;
    bar++;
  }
  function birds(t) {
    const pan=rand(-.82,.82),f=rand(1730,2640);
    for(let i=0,n=2+Math.floor(chance()*3);i<n;i++) {
      const f0=f*rand(.91,1.3);
      const osc=tone(t,f0,f0*.93,.203,.017,.007,pan);
      osc.frequency.exponentialRampToValueAtTime(f0*1.24,t+.067);
      t+=rand(.122,.27);
    }
    nextBird=t+rand(11,29);
  }
  function tick() {
    if(!enabled||paused||!ctx) return;
    const now=ctx.currentTime;
    if(nextBar<now+.83) score(Math.max(now+.05,nextBar));
    if(nextBird<now+.67) birds(Math.max(now+.05,nextBird));
  }
  function update() {
    clearInterval(scheduler);
    clearTimeout(nap);
    if(!ctx) return;
    const active=enabled&&!paused,level=master.gain,t=ctx.currentTime;
    level.cancelScheduledValues(t);
    level.setTargetAtTime(active?.55:0,t,active?.126:.044);
    if(active) {
      if(ctx.state!=='running') ctx.resume().catch(()=>{});
      tick();
      scheduler=setInterval(tick,350);
    } else {
      nap=setTimeout(()=>{ if(!enabled||paused) ctx.suspend().catch(()=>{}); },325);
    }
  }
  function enable(on) {
    if(on&&!ctx) {
      try { if(!init()) return false; }
      catch { ctx?.close?.().catch(()=>{}); ctx=null; return false; }
    }
    enabled=!!on;
    update();
    return enabled;
  }
  function pause(value) {
    if(!!value===paused) return;
    paused=!!value;
    update();
  }
  function play(name) {
    if(!ctx||!enabled||paused) return;
    const t=ctx.currentTime+.008;
    const gap=({alarm:2.5,rain:.69,bolt:.41,claim:.8,build:.3,up:.122,down:.122})[name]??.061;
    if(t-(last.get(name)??-10)<gap) return;
    last.set(name,t);
    const pan=rand(-.16,.16);
    const chime=(notes,step,volume)=>notes.forEach((note,i)=>pluck(t+step*i,note,volume,pan+.06*i,2.15));
    switch(name) {
      case 'button':
        tone(t,696,553,.112,.004,.064,0,harp);
        wash(t,3140,920,.078,.002,.027);
        break;
      case 'hand':
        wash(t,522,1315,.37,.061,.076,pan);
        tone(t,274,427,.295,.016,.058,pan,reed);
        break;
      case 'up':
      case 'down': {
        const raise=name==='up';
        wash(t,raise?193:640,raise?607:133,.623,.035,.211,pan,.72);
        tone(t,raise?66:148,raise?128:52,.493,.018,.092,pan,bow);
        for(let i=0;i<4;i++) wash(t+rand(.018,.222),rand(819,2048),399,.124,.003,.061,rand(-.29,.29),2);
        break;
      }
      case 'rain':
        wash(t,2800,1570,4.16,.264,.075,-.64,.34,1.73);
        wash(t+.01,1820,3840,3.83,.215,.068,.64,.43,1.97);
        for(let i=0;i<18;i++) {
          const f=rand(537,1444);
          tone(t+rand(.02,2.45),f,f*1.38,.133,.006,rand(.008,.021),rand(-.8,.8));
        }
        chime([81,79,76,74],.143,.035);
        break;
      case 'bolt':
        wash(t,5170,213,.502,.006,.214,pan,.48);
        wash(t+.094,473,87,2.95,.053,.332,-.44,.867,.429);
        wash(t+.159,362,119,2.68,.098,.303,.38,.73,.383);
        tone(t,93,32,1.988,.013,.171,pan,bow);
        break;
      case 'flag':
        wash(t,414,1274,.285,.037,.094,pan);
        chime([57,69],.095,.065);
        break;
      case 'build':
        for(let i=0;i<3;i++) {
          tone(t+i*.107,206+i*41,126,.173,.005,.073,pan,harp);
          wash(t+i*.107,924,408,.159,.002,.111,pan);
        }
        pluck(t+.35,74,.069,pan);
        break;
      case 'bless': chime([62,69,74,77,81],.102,.057); break;
      case 'claim':
        strings(t,50,2.74,.074,-.2);
        chime([57,62,69,74,81],.086,.083);
        break;
      case 'alarm':
        tone(t,196,185,.912,.062,.097,-.18,bow,.267);
        tone(t+.313,146,143,1.262,.075,.103,.18,bow,.48);
        break;
      case 'win':
        [38,45,54,62,69].forEach((n,i)=>strings(t+i*.145,n,5.38,.047,-.34+i*.16));
        chime([50,57,62,66,69,74,81,86],.148,.084);
        break;
      case 'lose':
        [38,45,53].forEach((n,i)=>strings(t+i*.208,n,5.38,.064,-.31+i*.23));
        chime([65,64,60,57,53,50],.349,.066);
        break;
    }
  }
  return {enable,pause,play};
}
