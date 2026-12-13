// Divine glove. All drawing coordinates are relative to the index fingertip.
// The pointer stays on that pivot even as the hand turns and closes.
let sequence=0;
export function createHand(){
  const el=document.createElement('div'), id='divine-glove-'+(++sequence)+'-';
  el.setAttribute('aria-hidden','true');
  el.style.cssText='display:none;position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:1;transform-origin:0 0;will-change:transform;user-select:none';
  const shapes=[];
  function morph(a,b){
    const re=/-?(?:\d+\.)?\d+/g;
    const from=a.match(re).map(Number),to=b.match(re).map(Number),parts=a.split(re);
    const k=shapes.push(q=>parts.reduce((out,s,j)=>j===0?s:out+' '+(from[j-1]+q*(to[j-1]-from[j-1])).toFixed(2)+s,''))-1;
    return `d="${a}" data-bend="${k}"`;
  }
  const glint='<path d="M0-10 Q1-1 7 0 Q1 1 0 10 Q-1 1-7 0 Q-1-1 0-10" fill="#fff9c2"/>';
  function finger(x,y,scale,angle){
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
      <path d="M-9 42 C-10 30-11 14-9 8 C-8 2-4-1 2 0 C9 .7 11 8 11 15 L10 37 Q9 47 6 54 L-8 53Z" fill="url(#finger)" stroke="#635343" stroke-width="1.65"/>
      <path d="M-8 16 C-7 4-4 0 2 1.7 Q7 3 7 8 C1 6-3 7-8 16" fill="#fffef2"/>
      <path d="M-8 16 Q-2 11 6 15 Q0 13-8 18 M-6 21 Q1 18 5 20 Q0 19-6 21 M8 13 Q10 24 7 36 L4 24Z" fill="#a88366" opacity=".58"/>
      <path d="M-6 20 Q-4 15 4 17 M-5 26 L-4 33" stroke="#fffdf0" stroke-width="1.5" fill="none"/>
    </g>`;
  }
  const html=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-64 -96 320 320" style="position:absolute;left:-64px;top:-96px;width:320px;height:320px;overflow:visible;pointer-events:none">
  <defs>
   <linearGradient id="finger">
    <stop stop-color="#b69472"/><stop offset=".17" stop-color="#ffedc5"/><stop offset=".42" stop-color="#fffcf1"/><stop offset=".69" stop-color="#e8dfd5"/><stop offset=".86" stop-color="#b6b2ad"/><stop offset="1" stop-color="#6d777c"/>
   </linearGradient>
   <radialGradient id="palm" cx=".42" cy=".14" r=".84">
    <stop stop-color="#fffeef"/><stop offset=".32" stop-color="#f9f2e3"/><stop offset=".62" stop-color="#ebe0cb"/><stop offset=".83" stop-color="#b7b8b1"/><stop offset="1" stop-color="#768991"/>
   </radialGradient>
   <linearGradient id="gold" x1="0" x2=".93" y1=".05" y2=".13">
    <stop stop-color="#905c27"/><stop offset=".1" stop-color="#f6bd55"/><stop offset=".26" stop-color="#fff8b7"/><stop offset=".41" stop-color="#efb856"/><stop offset=".56" stop-color="#b0712a"/><stop offset=".72" stop-color="#ffe599"/><stop offset="1" stop-color="#976122"/>
   </linearGradient>
   <linearGradient id="silk"><stop stop-color="#042f3e"/><stop offset=".28" stop-color="#158b92"/><stop offset=".55" stop-color="#0b5e69"/><stop offset="1" stop-color="#061a2c"/></linearGradient>
   <radialGradient id="stone" cx=".3" cy=".22" r=".78">
    <stop stop-color="#effff6"/><stop offset=".29" stop-color="#96fff0"/><stop offset=".7" stop-color="#02bbbd"/><stop offset="1" stop-color="#064b61"/>
   </radialGradient>
   <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="white"/><stop offset=".28" stop-color="white" stop-opacity=".8"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
   <mask id="sleeve" maskUnits="userSpaceOnUse" x="-20" y="136" width="112" height="63"><rect x="-20" y="136" width="112" height="63" fill="url(#fade)"/></mask>
   <radialGradient id="halo">
    <stop stop-color="#fffdf5"/><stop offset=".09" stop-color="#fff2ab" stop-opacity=".92"/><stop offset=".3" stop-color="#ffd06c" stop-opacity=".58"/><stop offset="1" stop-color="#ffc35f" stop-opacity="0"/>
   </radialGradient>
   <radialGradient id="mist"><stop stop-color="#7cfff9" stop-opacity=".62"/><stop offset="1" stop-color="#19f7e2" stop-opacity="0"/></radialGradient>
  </defs>
  <g data-axis>
   <g data-shift>
    <ellipse fill="url(#mist)" cx="34" cy="147" rx="65" ry="53"/>
    <g mask="url(#sleeve)">
     <path d="M4 140 L-6 198 L77 198 L60 140Z" fill="url(#silk)"/>
     <path d="M10 144 L3 195 L16 171 L24 152 L28 195 L35 158 L53 184 L51 148Z" fill="#9ff6ec" opacity=".28"/>
     <path d="M10 149 L2 197 M59 148 L68 197 M15 159 L28 185 L51 159" stroke="url(#gold)" stroke-width="4" fill="none"/>
    </g>
   </g>
   <g style="filter:drop-shadow(1px 4px 3px #0c192887) drop-shadow(0 0 1px #291906)" stroke-linecap="round" stroke-linejoin="round">
    <path ${morph('M19 125 C-6 114-16 108-25 96 Q-36 85-45 76 C-56 62-43 52-32 62 Q-23 70-11 73 C-3 75 1 67 1 57 L31 73Z','M17 96 C-8 79-10 71-16 52 Q-21 38-20 18 C-20 1-6-3-5 9 Q-8 23-1 27 C3 32 7 33 8 30 L31 44Z')} fill="url(#palm)" stroke="#534e45" stroke-width="2.1"/>
    <path ${morph('M-46 66 Q-42 55-31 66 Q-22 74-10 76 Q-29 76-35 68 Q-40 64-46 66Z','M-18 19 Q-17 5-9 7 Q-14 16-6 29 Q-14 27-15 17 Q-16 16-18 19Z')} fill="#fffdf0"/>
    <path ${morph('M-42 77 Q-31 84-26 85 C-18 93-11 99-1 100 L16 121 Q-5 113-19 100Z','M-18 31 Q-16 43-12 45 C-10 59-4 66 5 72 L16 93 Q-5 75-12 56Z')} fill="#967956" opacity=".45"/>
    <path ${morph('M-32 89 Q-27 78-19 72 L-14 74 Q-24 82-28 94Z','M-18 41 Q-10 38-2 38 L0 43 Q-10 43-16 47Z')} fill="url(#gold)" stroke="#835220" stroke-width="1.2"/>
    <g data-shift>
     ${finger(61,46,.83,3)}
     ${finger(43,33,.97,-2)}
     ${finger(22.5,25,1.055,-3)}
     <path d="M35 54 Q44 50 55 54 L55 61 Q46 56 35 60Z" fill="url(#gold)" stroke="#7c4a1d" stroke-width="1.5"/>
     <path d="M35 54 Q42 51 51 53" fill="none" stroke="#fff6c4" stroke-width="1.8"/>
     <path d="M-2 61 Q6 52 14 61 Q26 52 34 62 Q44 58 52 66 Q61 64 70 74 C73 86 65 105 61 113 C57 120 60 132 61 138 L5 142 C7 129-1 115-7 105 Q-12 92-9 79 L-3 70Z" fill="url(#palm)"/>
     <path d="M70 73 C73 86 65 105 61 113 Q58 122 61 138 L5 142 C6 134 5 126-2 115" stroke="#504a40" stroke-width="2" fill="none"/>
     <path d="M67 74 C68 91 61 104 51 112 L50 127 L60 132 C54 113 71 106 67 74Z" fill="#5f7483" opacity=".48"/>
     <path d="M-8 83 C-8 99 15 104 15 127 L6 126 Q4 114-5 107 Q-12 92-8 83Z" fill="#ffe8b7"/>
     <path d="M18 65 Q25 59 32 64 M38 68 Q45 63 50 70 M55 73 Q61 69 64 76 M-4 89 Q0 101 8 105" stroke="#fffef6" stroke-width="3" fill="none"/>
     <path d="M14 62 Q19 73 21 88 L20 70 M33 63 Q36 72 34 85 L38 69 M53 67 Q55 77 46 95 L57 73 M12 108 Q20 115 22 128 L24 121 M-9 87 Q-11 78-2 71 L-5 81Z" fill="#aa8a60" opacity=".38"/>
     <g fill="none" stroke="#c18b42" stroke-width="1.6">
      <path d="M17 82 L30 94 L51 85 L35 104 L30 116 L27 104Z"/>
      <path d="M5 100 Q21 105 25 117 M56 100 Q39 104 35 117"/>
     </g>
     <path d="M30 85 L34 96 L43 98 L34 101 L30 109 L27 101 L17 98 L27 96Z" fill="url(#gold)"/>
    </g>
    <path ${morph('M-6 83 Q-6 72-7 60 L-10 25 C-11 9-7 1 0 0 C9 0 10 11 11 21 Q13 39 15 60 L18 77 Q9 96-6 83Z','M-6 56 Q-4 45-1 31 L1 18 C2 11-7 1 0 0 C10-1 17 8 18 16 Q19 24 15 33 L18 50 Q9 69-6 56Z')} fill="url(#finger)"/>
    <path ${morph('M-8 79 Q-6 69-7 60 L-10 25 C-11 9-7 1 0 0 C9 0 10 11 11 21 Q13 39 15 61','M-3 39 Q-2 36-1 31 L1 18 C2 11-7 1 0 0 C10-1 17 8 18 16 Q19 24 15 34')} stroke="#665445" stroke-width="2.05" fill="none"/>
    <path ${morph('M-7 23 Q-8 5-1 3 Q5 2 7 12 C1 8-1 15-2 32 L-1 55 Q-5 46-7 23Z','M3 19 Q2 8 0 3 Q4 2 13 11 C7 7 5 19 5 22 L4 29 Q1 24 3 19Z')} fill="#fffef3"/>
    <path ${morph('M-8 32 Q2 27 11 31 L12 40 Q2 36-7 40Z','M1 19 Q9 14 18 18 L18 25 Q9 22 0 26Z')} fill="url(#gold)" stroke="#815420" stroke-width="1.5"/>
    <path ${morph('M-6 33 Q1 30 8 31','M2 20 Q8 17 15 18')} stroke="#fff9c8" stroke-width="1.7" fill="none"/>
    <g data-shift>
     <path d="M-4 75 C3 71 11 71 17 66 L17 83 L-3 93Z" fill="#f9f1de"/>
     <path d="M-3 65 Q4 59 10 64 M-3 51 Q2 49 8 51" stroke="#fffef0" stroke-width="2.5" fill="none"/>
     <path d="M-3 121 Q28 133 62 116 L65 126 Q33 143-2 131Z" fill="url(#gold)" stroke="#684322" stroke-width="2"/>
     <path d="M-3 124 Q26 135 60 119" fill="none" stroke="#fff7bc" stroke-width="2.5"/>
     <path d="M0 128 Q30 141 63 123 L67 146 Q33 164-3 151Z" stroke="#563819" stroke-width="2" fill="url(#silk)"/>
     <path d="M2 131 L17 146 L31 132 L47 145 L62 127 M2 143 Q30 153 64 140" fill="none" stroke="url(#gold)" stroke-width="2.3"/>
     <path d="M-4 145 Q28 159 68 139 L69 148 Q31 167-4 154Z" fill="url(#gold)" stroke="#713e19" stroke-width="2"/>
     <path d="M-3 146 Q30 159 66 141" fill="none" stroke="#fff4ba" stroke-width="2"/>
     <path d="M30 112 Q36 128 55 136 Q40 141 31 160 Q24 146 8 140 Q24 132 30 112Z" fill="url(#gold)" stroke="#795226" stroke-width="1.8"/>
     <path d="M30 121 L45 137 L31 153 L17 139Z" fill="#103634" stroke="#fff5bf" stroke-width="1.7"/>
     <path d="M30 125 L41 137 L31 149 L21 139Z" fill="url(#stone)" stroke="#123338" stroke-width="1.5"/>
     <path d="M30 126 L31 138 L21 139Z" fill="#ccfff5"/>
     <path d="M31 138 L41 137 L31 149Z" fill="#048295"/>
     <path d="M29 126 L23 136" stroke="white" stroke-width="2"/>
     <g transform="translate(24 134) scale(.8)">${glint}</g>
    </g>
   </g>
   <g data-shift>
    <ellipse cx="29" cy="137" rx="28" ry="22" fill="url(#mist)" opacity=".44"/>
    <g data-sparks>${Array.from({length:6},()=>'<g>'+glint+'</g>').join('')}</g>
   </g>
   <g data-tip>
    <circle r="24" fill="url(#halo)"/>
    <path d="M0-13 Q.6-.6 10 0 Q.6 .6 0 13 Q-.6 .6-10 0 Q-.6-.6 0-13" fill="#fffced"/>
   </g>
  </g></svg>`;
  el.innerHTML=html.replaceAll('id="','id="'+id).replaceAll('url(#','url(#'+id);
  document.body.append(el);
  const axis=el.querySelector('[data-axis]'),tip=el.querySelector('[data-tip]');
  const shifted=el.querySelectorAll('[data-shift]'), bending=el.querySelectorAll('[data-bend]');
  const sparks=el.querySelector('[data-sparks]').children;
  let q=0,last=null,lastQ=0,shown=false;
  function update(x,y,visible,grip,t){
    if(!!visible!==shown){shown=!!visible;el.style.display=shown?'block':'none';}
    if(!shown){last=null;return;}
    const dt=last==null?1:Math.min(.1,Math.max(.01,Math.abs(t-last)));
    const target=grip?1:0;
    q+=(target-q)*(1-Math.exp(-25*dt));
    if(Math.abs(q-target)<.003)q=target;
    const scale=Math.max(.4,Math.min(.86,.58*Math.min(innerWidth/1600,innerHeight/900)));
    el.style.transform=`translate3d(${x}px,${y}px,0) scale(${scale})`;
    const bendingNow=lastQ!==q;
    if(bendingNow){
      for(const p of bending)p.setAttribute('d',shapes[p.dataset.bend](q));
      for(const g of shifted)g.setAttribute('transform','translate(0 '+(-27*q)+')');
      lastQ=q;
    }
    if(t!==last||bendingNow){
      axis.setAttribute('transform','rotate('+(-43+1.18*Math.sin(2.1*t)-q*9)+')');
      tip.setAttribute('transform','scale('+(.88+.11*Math.sin(5.6*t)+q*.22)+')');
      for(let j=0;j<sparks.length;j++){
        const u=(j*.337+t*(.69+.042*j))%1;
        const px=31+(j%2?1:-1)*(29+u*19+Math.sin(j*4+u*5)*6);
        const py=177-u*86+8*Math.cos(j);
        sparks[j].setAttribute('transform',`translate(${px} ${py}) scale(${Math.sin(u*Math.PI)*(.36+.1*(j%3))})`);
      }
    }
    last=t;
  }
  return {update};
}
