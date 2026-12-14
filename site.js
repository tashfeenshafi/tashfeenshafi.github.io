{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const lerp=(a,b,t)=>a+(b-a)*t;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- simple view ---------- */
let simple=reduce;
try{const v=localStorage.getItem('simpleView');if(v!==null)simple=v==='1'}catch(e){}
const simpleBtn=$('#simple');
const setSimple=v=>{simple=v;root.classList.toggle('simple',v);simpleBtn.setAttribute('aria-pressed',v);simpleBtn.textContent=v?'Full view':'Simple view';try{localStorage.setItem('simpleView',v?'1':'0')}catch(e){}if(v)audio.stop()};

/* ---------- sound: a small chiptune loop, off by default ---------- */
const audio=(()=>{
  let ctx,timer,on=false,step=0,master;
  const bass=[45,45,41,41,48,48,43,43],lead=[69,72,76,72,65,69,72,69,72,76,79,76,67,71,74,71];
  const f=m=>440*Math.pow(2,(m-69)/12);
  const note=(freq,t,d,type,g)=>{const o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.value=freq;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(master);o.start(t);o.stop(t+d+.02)};
  const tick=()=>{const t=ctx.currentTime+.05,s=step++;
    if(s%4===0)note(f(bass[(s/4|0)%8]),t,.42,'triangle',.5);
    if(s%2===0)note(f(lead[(s/2|0)%16]),t,.16,'square',.12);
    if(s%8===4)note(2000,t,.03,'square',.05)};
  return{
    get on(){return on},
    start(){ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(!master){master=ctx.createGain();master.gain.value=.18;master.connect(ctx.destination)}ctx.resume();if(!timer)timer=setInterval(tick,136);on=true},
    stop(){clearInterval(timer);timer=null;on=false},
    sfx(kind){if(!on||!ctx)return;const t=ctx.currentTime;
      if(kind==='laser'){const o=ctx.createOscillator(),a=ctx.createGain();o.type='square';o.frequency.setValueAtTime(1400,t);o.frequency.exponentialRampToValueAtTime(300,t+.12);a.gain.setValueAtTime(.1,t);a.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(a).connect(master);o.start(t);o.stop(t+.14)}
      else{note(110,t,.25,'sawtooth',.25);note(70,t+.05,.3,'triangle',.3)}}
  };
})();
const sndBtn=$('#snd');
sndBtn.addEventListener('click',()=>{try{audio.on?audio.stop():audio.start()}catch(e){}sndBtn.setAttribute('aria-pressed',audio.on);sndBtn.textContent=audio.on?'Sound on':'Sound off'});
simpleBtn.addEventListener('click',()=>setSimple(!simple));
setSimple(simple);

/* ---------- clouds: line drawn cumulus spread over the first screens ---------- */
{const cl=$('#clouds'),puff=(w)=>{const h=w*.42;return`M0 ${h} Q${w*.02} ${h*.55} ${w*.18} ${h*.6} Q${w*.2} ${h*.15} ${w*.42} ${h*.25} Q${w*.55} 0 ${w*.7} ${h*.3} Q${w*.9} ${h*.25} ${w*.9} ${h*.6} Q${w} ${h*.62} ${w} ${h} Z`};
 const spots=[[6,18,260],[62,10,320],[30,42,220],[78,55,280],[12,78,300],[55,96,240],[85,120,260],[25,140,320],[65,170,220],[5,200,280],[45,225,300]];
 cl.innerHTML=spots.map(([x,y,w])=>`<svg style="left:${x}%;top:${y}vh;width:${w}px;height:${w*.42}px" viewBox="0 0 ${w} ${w*.42}"><path d="${puff(w)}"/></svg>`).join('')}

/* ---------- smooth scrolling ---------- */
let lenis=null;
if(!reduce&&window.Lenis){lenis=new Lenis({lerp:.09,wheelMultiplier:.9});}
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const t=$(a.getAttribute('href'));if(!t)return;e.preventDefault();lenis?lenis.scrollTo(t,{offset:-60,duration:1.6}):t.scrollIntoView()}));

/* ---------- reveals ---------- */
$$('section h2,section .intro,.card,.grid3 figure,.cols,.stream,.list li,.arena,.role').forEach(el=>el.classList.add('rv'));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -10% 0px'});
$$('.rv').forEach(el=>io.observe(el));

/* ---------- three.js scene in screen pixels ---------- */
const canvas=$('#gl');
let W=innerWidth,H=innerHeight;
let renderer=null,scene,cam,rocket,flame,car,plane;
const CY=0x5fe1ff,YL=0xffd23f,OR=0xff7a3d;
const fillMat=new (window.THREE?THREE.MeshBasicMaterial:Object)({color:0x081a2e,transparent:true,opacity:.92});
function wire(geo,color,thr=20){const g=new THREE.Group();g.add(new THREE.Mesh(geo,fillMat));g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,thr),new THREE.LineBasicMaterial({color})));return g}
function buildRocket(){
  const g=new THREE.Group();
  const prof=[[0,0],[9,0],[11,6],[12,40],[12,62],[10,74],[6,84],[0,92]].map(([r,y])=>new THREE.Vector2(r,y));
  g.add(wire(new THREE.LatheGeometry(prof,14),CY,8));
  const noz=wire(new THREE.CylinderGeometry(6,9,8,12,1,true),YL);noz.position.y=-4;g.add(noz);
  const win=new THREE.Mesh(new THREE.TorusGeometry(4.5,1.2,6,16),new THREE.MeshBasicMaterial({color:YL}));win.position.set(0,58,11.6);g.add(win);
  const fs=new THREE.Shape();fs.moveTo(0,0);fs.lineTo(12,-6);fs.lineTo(12,4);fs.lineTo(0,22);fs.lineTo(0,0);
  for(let i=0;i<4;i++){const fin=wire(new THREE.ExtrudeGeometry(fs,{depth:1.6,bevelEnabled:false}),OR);fin.position.y=6;const piv=new THREE.Group();fin.position.x=11;fin.position.z=-.8;piv.add(fin);piv.rotation.y=i*Math.PI/2+Math.PI/4;g.add(piv)}
  const band=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(12.3,12.3,3,14)),new THREE.LineBasicMaterial({color:OR}));band.position.y=36;g.add(band);
  flame=new THREE.Group();
  const fo=new THREE.Mesh(new THREE.ConeGeometry(7,34,12,1,true),new THREE.MeshBasicMaterial({color:OR,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));fo.rotation.x=Math.PI;fo.position.y=-17;
  const fi=new THREE.Mesh(new THREE.ConeGeometry(3.6,22,10,1,true),new THREE.MeshBasicMaterial({color:0xfff1b0,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));fi.rotation.x=Math.PI;fi.position.y=-11;
  flame.add(fo,fi);flame.position.y=-8;g.add(flame);
  const outer=new THREE.Group();outer.add(g);outer.userData.inner=g;return outer;
}
function buildCar(){
  const g=new THREE.Group();
  const s=new THREE.Shape();
  const pts=[[-50,4],[-50,14],[-46,18],[-30,20],[-14,30],[14,31],[30,22],[48,18],[52,12],[52,4]];
  s.moveTo(...pts[0]);pts.slice(1).forEach(p=>s.lineTo(...p));s.lineTo(-50,4);
  const body=wire(new THREE.ExtrudeGeometry(s,{depth:34,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:1}),CY,25);body.position.z=-17;g.add(body);
  const gl=new THREE.Shape();gl.moveTo(-26,21);gl.lineTo(-12,29);gl.lineTo(12,29.5);gl.lineTo(26,22);gl.lineTo(-26,21);
  const glass=wire(new THREE.ExtrudeGeometry(gl,{depth:28,bevelEnabled:false}),YL,25);glass.position.z=-14;glass.position.y=.6;g.add(glass);
  const spoiler=wire(new THREE.BoxGeometry(4,3,36),OR);spoiler.position.set(-48,22,0);g.add(spoiler);
  const wheels=[];
  for(const [x,z] of [[-30,19],[30,19],[-30,-19],[30,-19]]){const w=wire(new THREE.CylinderGeometry(9,9,7,12),CY,10);w.rotation.x=Math.PI/2;const p=new THREE.Group();p.position.set(x,4,z);p.add(w);g.add(p);wheels.push(p)}
  g.userData.wheels=wheels;
  const tilt=new THREE.Group();tilt.add(g);tilt.rotation.x=.9;tilt.userData.inner=g;return tilt;
}
function buildPlane(){
  const g=new THREE.Group();
  const fus=wire(new THREE.CylinderGeometry(7,5,120,10),CY,12);fus.rotation.z=Math.PI/2;g.add(fus);
  const nose=wire(new THREE.ConeGeometry(7,22,10),CY,12);nose.rotation.z=-Math.PI/2;nose.position.x=71;g.add(nose);
  const wing=wire(new THREE.BoxGeometry(34,2,150),YL);wing.position.x=8;g.add(wing);
  const tail=wire(new THREE.BoxGeometry(18,2,52),YL);tail.position.x=-52;g.add(tail);
  const fin=new THREE.Shape();fin.moveTo(0,0);fin.lineTo(-20,0);fin.lineTo(-24,26);fin.lineTo(-12,26);fin.lineTo(0,0);
  const f=wire(new THREE.ExtrudeGeometry(fin,{depth:2,bevelEnabled:false}),OR);f.position.set(-40,4,-1);g.add(f);
  const prop=new THREE.Group();prop.position.x=83;const bl=wire(new THREE.BoxGeometry(2,40,4),OR);prop.add(bl);g.add(prop);
  for(const z of [-40,40]){const e=wire(new THREE.CylinderGeometry(5,5,22,8),CY,12);e.rotation.z=Math.PI/2;e.position.set(14,-6,z);g.add(e)}
  const tilt=new THREE.Group();tilt.add(g);tilt.rotation.x=.45;const outer=new THREE.Group();outer.add(tilt);outer.userData.inner=g;outer.userData.prop=prop;return outer;
}
if(window.THREE){
  try{
    renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    scene=new THREE.Scene();
    cam=new THREE.OrthographicCamera(0,W,0,-H,-2000,2000);
    rocket=buildRocket();scene.add(rocket);
    car=buildCar();scene.add(car);
    plane=buildPlane();scene.add(plane);plane.visible=false;
  }catch(e){renderer=null}
}
function resize(){W=innerWidth;H=innerHeight;if(renderer){renderer.setSize(W,H,false);cam.right=W;cam.bottom=-H;cam.updateProjectionMatrix()}sizeCanvases()}
addEventListener('resize',resize);

/* ---------- 2D canvases ---------- */
const marks=$('#marks'),mctx=marks.getContext('2d');
const stream=$('#stream'),sctx=stream.getContext('2d');
const game=$('#game'),gctx=game.getContext('2d');
const dpr=()=>Math.min(devicePixelRatio,2);
function fit(c,ctx){const r=c.getBoundingClientRect(),d=dpr();if(c.width!==Math.round(r.width*d)||c.height!==Math.round(r.height*d)){c.width=Math.round(r.width*d);c.height=Math.round(r.height*d);ctx.setTransform(d,0,0,d,0,0);return true}return false}
function sizeCanvases(){fit(marks,mctx);fit(stream,sctx);fit(game,gctx)}

/* ---------- GE track path: a rounded rectangle around the project cards ---------- */
function trackPath(r){const inset=26,x0=inset,y0=inset,x1=r.width-inset,y1=r.height-inset,rad=Math.min(70,(x1-x0)/4,(y1-y0)/4);
  const segs=[];const L=(ax,ay,bx,by)=>segs.push({t:'l',ax,ay,bx,by,len:Math.hypot(bx-ax,by-ay)});const A=(cx,cy,a0)=>segs.push({t:'a',cx,cy,a0,len:Math.PI/2*rad});
  L(x0+rad,y0,x1-rad,y0);A(x1-rad,y0+rad,-Math.PI/2);L(x1,y0+rad,x1,y1-rad);A(x1-rad,y1-rad,0);L(x1-rad,y1,x0+rad,y1);A(x0+rad,y1-rad,Math.PI/2);L(x0,y1-rad,x0,y0+rad);A(x0+rad,y0+rad,Math.PI);
  const P=segs.reduce((s,g)=>s+g.len,0);
  return s=>{let d=((s%1)+1)%1*P;for(const g of segs){if(d<=g.len){const u=d/g.len;if(g.t==='l')return{x:lerp(g.ax,g.bx,u),y:lerp(g.ay,g.by,u),h:Math.atan2(g.by-g.ay,g.bx-g.ax),k:0};const a=g.a0+u*Math.PI/2;return{x:g.cx+rad*Math.cos(a),y:g.cy+rad*Math.sin(a),h:a+Math.PI/2,k:1}}d-=g.len}return{x:x0+rad,y:y0,h:0,k:0}};
}

/* ---------- robot gait (side view, 2 link IK on the active leg) ---------- */
const bot=$('#bot');
bot.innerHTML='<line class="ln2 gr" x1="0" y1="200" x2="1200" y2="200"/><g id="bg"><rect class="ln2" id="frame" width="110" height="34" rx="4"/><line class="ln2" id="br"/><line class="ln2" id="pl1"/><line class="ln2" id="pl2" style="opacity:.55"/><line class="ln2 act" id="th"/><line class="ln2 act" id="sh"/><circle id="hip" r="6"/><circle id="knee" r="5"/><circle id="ft" r="4"/></g><text x="12" y="20">GAIT: SWING, PLANT, HOP. ONE ACTIVE LEG, TWO PASSIVE</text>';
const B={};['frame','br','pl1','pl2','th','sh','hip','knee','ft'].forEach(i=>B[i]=bot.querySelector('#'+i));
const setL=(el,x1,y1,x2,y2)=>{el.setAttribute('x1',x1);el.setAttribute('y1',y1);el.setAttribute('x2',x2);el.setAttribute('y2',y2)};
function drawBot(p){
  const G=200,L1=62,L2=62,S=120,hipH=96,cycles=Math.floor((1200-260)/S);
  const c=p*cycles,n=Math.floor(c),ph=c-n;
  let bodyX=80+n*S,lift=0,foot;
  if(ph<.4){const u=ease(ph/.4);foot={x:bodyX+110-S/2+u*S,y:G-Math.sin(u*Math.PI)*34}}
  else{const u=ease((ph-.4)/.6);foot={x:bodyX+110+S/2,y:G};bodyX+=u*S;lift=Math.sin(u*Math.PI)*12}
  const hip={x:bodyX+110,y:G-hipH-lift};
  B.frame.setAttribute('x',bodyX-10);B.frame.setAttribute('y',hip.y-38);
  setL(B.br,bodyX+30,hip.y-4,hip.x,hip.y);
  const rear={x:bodyX+10,y:hip.y-6};
  setL(B.pl1,rear.x,rear.y,rear.x-26,G);setL(B.pl2,rear.x+16,rear.y,rear.x-8,G);
  let dx=foot.x-hip.x,dy=foot.y-hip.y,d=Math.min(Math.hypot(dx,dy),L1+L2-.01);
  const a=Math.atan2(dy,dx),b=Math.acos((L1*L1+d*d-L2*L2)/(2*L1*d));
  const knee={x:hip.x+L1*Math.cos(a-b),y:hip.y+L1*Math.sin(a-b)};
  const fx=hip.x+d*Math.cos(a),fy=hip.y+d*Math.sin(a);
  setL(B.th,hip.x,hip.y,knee.x,knee.y);setL(B.sh,knee.x,knee.y,fx,fy);
  [['hip',hip.x,hip.y],['knee',knee.x,knee.y],['ft',fx,fy]].forEach(([k,x,y])=>{B[k].setAttribute('cx',x);B[k].setAttribute('cy',y)});
}

/* ---------- SSP stream ---------- */
const noise=[...Array(400)].map((_,i)=>Math.sin(i*1.7)*.5+Math.sin(i*.37)*.3+(Math.sin(i*12.9898)*43758.5453%1));
function drawStream(p){
  const r=stream.getBoundingClientRect(),w=r.width,h=r.height;sctx.clearRect(0,0,w,h);
  const n=noise.length,cp=.62,show=Math.floor(n*clamp(p*1.25));
  sctx.strokeStyle='rgba(95,225,255,.15)';sctx.beginPath();for(let k=1;k<4;k++){sctx.moveTo(0,h*k/4);sctx.lineTo(w,h*k/4)}sctx.stroke();
  sctx.lineWidth=1.5;sctx.beginPath();
  for(let i=0;i<show;i++){const x=i/(n-1)*w,amp=i/n>cp?.24:.08;const y=h*.5-noise[i]*amp*h;i?sctx.lineTo(x,y):sctx.moveTo(x,y)}
  sctx.strokeStyle='#5fe1ff';sctx.stroke();
  if(show/n>cp){const x=cp*w;sctx.setLineDash([4,5]);sctx.strokeStyle='#ffd23f';sctx.beginPath();sctx.moveTo(x,8);sctx.lineTo(x,h-8);sctx.stroke();sctx.setLineDash([]);
    sctx.fillStyle='#ffd23f';sctx.font='600 12px "IBM Plex Mono",monospace';sctx.fillText('change point: component replaced',Math.min(x+8,w-250),20)}
}

/* ---------- game: saucers rise toward the rocket; three get past and it is over ---------- */
const G={state:'idle',score:0,lives:3,aliens:[],shots:[],bits:[],px:.5,spawn:0,t:0,clock:0,cool:0};
const scoreEl=$('#score'),msgEl=$('#msg'),arena=$('#arena');
const hud=()=>{scoreEl.textContent=G.score;msgEl.textContent=G.state==='play'?'Lives '+'♥'.repeat(G.lives):G.state==='over'?'Game over. Click to retry':'Click to start'};
arena.addEventListener('pointermove',e=>{const r=arena.getBoundingClientRect();G.px=clamp((e.clientX-r.left)/r.width)});
arena.addEventListener('pointerdown',e=>{const r=arena.getBoundingClientRect();G.px=clamp((e.clientX-r.left)/r.width);
  if(G.state!=='play'){Object.assign(G,{state:'play',score:0,lives:3,aliens:[],shots:[],clock:0,spawn:.6});hud();return}fire()});
let rocketArena={x:0,y:0};
function fire(){if(G.cool>0)return;G.cool=.16;G.shots.push({x:rocketArena.x,y:rocketArena.y-80,vy:-760});audio.sfx('laser')}
function boom(x,y,c){for(let i=0;i<16;i++){const t=Math.random()*6.28,v=60+Math.random()*170;G.bits.push({x,y,vx:Math.cos(t)*v,vy:Math.sin(t)*v,l:.7,c})}}
function stepGame(dt,w,h){
  gctx.clearRect(0,0,w,h);G.t+=dt;G.cool-=dt;
  if(G.state==='play'){
    G.clock+=dt;const lvl=Math.min(1,G.clock/75);
    G.spawn-=dt;if(G.spawn<=0){G.spawn=lerp(1.15,.32,lvl)*(.7+Math.random()*.6);
      G.aliens.push({x:40+Math.random()*(w-80),y:-30,ph:Math.random()*6,v:lerp(55,150,lvl)*(.8+Math.random()*.4),sw:lerp(40,120,lvl),s:1+Math.random()*.35})}
    for(const a of G.aliens){a.y+=a.v*dt;a.ph+=dt*2.2;a.x=clamp(a.x+Math.cos(a.ph)*a.sw*dt,30,w-30);
      if(a.y>rocketArena.y+10&&!a.dead){a.dead=true;G.lives--;boom(a.x,Math.min(a.y,h-8),'255,95,162');audio.sfx('boom');if(G.lives<=0){G.state='over';G.aliens.forEach(x=>{if(!x.dead)boom(x.x,x.y,'255,95,162')});G.aliens=[]}hud()}}
  }
  for(const s of G.shots)s.y+=s.vy*dt;
  for(const s of G.shots)for(const a of G.aliens){if(!a.dead&&!s.dead&&Math.abs(s.x-a.x)<24*a.s&&Math.abs(s.y-a.y)<14*a.s){a.dead=s.dead=true;G.score+=10;hud();audio.sfx('boom');boom(a.x,a.y,'255,122,61')}}
  G.aliens=G.aliens.filter(a=>!a.dead);G.shots=G.shots.filter(s=>!s.dead&&s.y>-20);
  for(const b of G.bits){b.x+=b.vx*dt;b.y+=b.vy*dt;b.l-=dt}G.bits=G.bits.filter(b=>b.l>0);
  gctx.lineWidth=2;
  for(const a of G.aliens){gctx.save();gctx.translate(a.x,a.y);gctx.scale(a.s,a.s);gctx.strokeStyle='#ff5fa2';gctx.beginPath();gctx.ellipse(0,0,24,8,0,0,6.28);gctx.stroke();gctx.beginPath();gctx.ellipse(0,-6,10,9,0,Math.PI,6.28);gctx.stroke();
    gctx.fillStyle='#ffd23f';for(let i=-2;i<=2;i++){if(((G.t*6|0)+i)%2===0)gctx.fillRect(i*8-1.5,-1.5,3,3)}gctx.restore()}
  gctx.strokeStyle='#ffd23f';gctx.lineWidth=3;for(const s of G.shots){gctx.beginPath();gctx.moveTo(s.x,s.y);gctx.lineTo(s.x,s.y+18);gctx.stroke()}
  for(const b of G.bits){gctx.fillStyle=`rgba(${b.c},${b.l/.7})`;gctx.fillRect(b.x,b.y,3,3)}
  if(G.state!=='play'){gctx.fillStyle='rgba(243,248,255,.9)';gctx.font='700 28px "IBM Plex Sans Condensed",sans-serif';gctx.textAlign='center';
    gctx.fillText(G.state==='over'?'Orbit lost. Score '+G.score:'Saucers are descending. Stop them getting past you.',w/2,h*.55);
    gctx.font='600 13px "IBM Plex Mono",monospace';gctx.fillStyle='#ffd23f';gctx.fillText(G.state==='over'?'Click to try again':'Click to start. Move to steer, click to fire. Three get past and it is over.',w/2,h*.55+30);gctx.textAlign='left'}
}
hud();

/* ---------- main loop ---------- */
const flyZone=$('#flyby'),altB=$('#alt b'),pad=$('#launchpad'),track=$('#track'),robotSec=$('#robot'),sspSec=$('#ssp');
const CS={mode:'road',t:0,spin:0},PS={armed:false,t:99,T:4.5,dir:-1};
let sway=0,path=null,pathW=0,pathH=0,last=performance.now(),slip=0,prevS=null,carA=0,rx=0;
const skyStops=[[0,[27,74,120]],[.3,[13,39,66]],[.55,[7,21,40]],[.75,[2,6,14]],[1,[1,3,8]]];
function sky(p){let i=0;while(i<skyStops.length-2&&p>skyStops[i+1][0])i++;const [a,ca]=skyStops[i],[b,cb]=skyStops[i+1],u=clamp((p-a)/(b-a));return`rgb(${ca.map((c,k)=>Math.round(lerp(c,cb[k],u))).join(',')})`}
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  lenis?.raf(now);
  const sy=scrollY,max=root.scrollHeight-H,p=max>0?clamp(sy/max):0;
  root.style.setProperty('--sky',simple?'#0d2742':sky(p));
  const s=$('#sky').style;
  s.setProperty('--gridA',simple?1:clamp(1-(p-.3)/.3));s.setProperty('--gy',(-sy)+'px');
  s.setProperty('--cloudA',clamp((.42-p)/.14));s.setProperty('--cy0',(-sy*.55)+'px');s.setProperty('--planetA',clamp((p-.7)/.15));s.setProperty('--py',(-(p-.7)*300)+'px');
  s.setProperty('--starA',clamp((p-.45)/.25));s.setProperty('--sy0',(-sy*.08)+'px');
  altB.textContent=(p*100).toFixed(1)+' km';

  const inView=el=>{const r=el.getBoundingClientRect();return r.bottom>-50&&r.top<H+50?r:null};
  if(!simple){
    let r;
    if(r=inView(sspSec))drawStream(clamp((H*.85-r.top)/(r.height*.7)));
    if(r=inView(robotSec))drawBot(clamp((H*.8-r.top)/(r.height+H*.2)));
  }

  // game canvas
  const ar=arena.getBoundingClientRect(),aw=ar.width,ah=ar.height,arenaOn=!simple&&ar.bottom>0&&ar.top<H;
  if(arenaOn){fit(game,gctx);stepGame(dt,aw,ah)}

  if(renderer&&!simple){
    canvas.style.display='';
    const wide=W>=760,t=now/1000;
    // rocket: pad -> climb anchor -> game
    const pr=pad.getBoundingClientRect(),hr=$('.hero').getBoundingClientRect();
    const padPos={x:pr.left+pr.width/2,y:pr.top-2};
    const climb={x:W-(W>=1180?Math.max(70,(W-1100)/4):46),y:H*.66};
    const L=ease(clamp(-hr.top/(hr.height*.55)));
    G.target=lerp(G.target??.5,G.px,1-Math.exp(-dt*8));
    const gpos={x:ar.left+G.target*aw,y:ar.bottom-46};
    rocketArena={x:gpos.x-ar.left,y:ah-46};
    const Gm=ease(clamp((H*.95-ar.top)/(H*.45)));
    let x=lerp(lerp(padPos.x,climb.x,L),gpos.x,Gm),y=lerp(lerp(padPos.y,climb.y,L),gpos.y,Gm);
    const vx=(x-rx)/Math.max(dt,.001);rx=x;
    rocket.position.set(x,-y,0);
    rocket.visible=wide||L<.98||Gm>.05;
    const sc=wide?1:.62;rocket.scale.setScalar(sc*(Gm>.5?.85:1));
    rocket.userData.inner.rotation.y=t*.7;
    sway=lerp(sway,clamp(-vx*.0009,-.35,.35)+Math.sin(t*1.3)*.03*L,1-Math.exp(-dt*6));rocket.rotation.z=sway;
    const burn=L>.01?1:0;flame.visible=burn>0;flame.scale.set(1,.8+Math.sin(t*40)*.12+L*.4,1);

    // car: plays on cue. It leaves the road once the hero is mostly scrolled past,
    // waits at the track, then runs one full timed drift lap when the cards are in view.
    car.visible=wide;
    if(wide){
      const tr=track.getBoundingClientRect(),gr=$('.ground').getBoundingClientRect();
      if(!path||pathW!==tr.width||pathH!==tr.height){path=trackPath(tr);pathW=tr.width;pathH=tr.height;fit(marks,mctx);mctx.clearRect(0,0,tr.width,tr.height)}
      const road={x:Math.max(90,(W-1100)/2+90),y:gr.top+34};
      const st=path(0),startV={x:tr.left+st.x,y:tr.top+st.y};
      if(CS.mode==='road'&&-hr.top>hr.height*.3){CS.mode='go';CS.t=0}
      if(CS.mode==='wait'&&(tr.top<H*.2||(tr.top<H*.5&&tr.bottom<H*.98))){CS.mode='lap';CS.t=0;CS.prev=null}
      CS.t+=dt;
      let cx,cy,hd,drifting=false,u=0;
      if(CS.mode==='road'){cx=road.x;cy=road.y;hd=0}
      else if(CS.mode==='go'){u=ease(clamp(CS.t/1.2));
        // a gentle S curve from the road down to the track corner
        const mx=lerp(road.x,startV.x,.5)+120,my=lerp(road.y,startV.y,.5);
        const qb=(a,m,b,v)=>(1-v)*(1-v)*a+2*(1-v)*v*m+v*v*b;
        cx=qb(road.x,mx,startV.x,u);cy=qb(road.y,my,startV.y,u);
        const v2=Math.min(1,u+.01);hd=Math.atan2(qb(road.y,my,startV.y,v2)-cy,qb(road.x,mx,startV.x,v2)-cx);
        if(CS.t>=1.2){CS.mode='wait'}}
      else if(CS.mode==='wait'){cx=startV.x;cy=startV.y;hd=0}
      else{const T=2.8;u=clamp(CS.t/T);const sNow=ease(u);const q=path(sNow);cx=tr.left+q.x;cy=tr.top+q.y;hd=q.h;drifting=q.k&&u<1;if(u>=1){CS.mode='done'}}
      if(CS.mode==='done'){cx=startV.x;cy=startV.y;hd=0}
      slip=lerp(slip,drifting?.55:0,1-Math.exp(-dt*(drifting?3:2)));
      let dh=((hd-carA+Math.PI*3)%(Math.PI*2))-Math.PI;carA+=dh*(1-Math.exp(-dt*10));
      const h=carA+slip;
      if(CS.mode==='lap'){
        const lx=cx-tr.left,ly=cy-tr.top,bx=-Math.cos(h)*28,by=-Math.sin(h)*28,nx=-Math.sin(h)*15,ny=Math.cos(h)*15;
        const L1={x:lx+bx+nx,y:ly+by+ny},R1={x:lx+bx-nx,y:ly+by-ny};
        if(CS.prev){mctx.lineCap='round';mctx.lineWidth=5;mctx.strokeStyle=`rgba(0,0,0,${.12+.6*clamp(slip/.55)})`;
          mctx.beginPath();mctx.moveTo(CS.prev[0].x,CS.prev[0].y);mctx.lineTo(L1.x,L1.y);mctx.moveTo(CS.prev[1].x,CS.prev[1].y);mctx.lineTo(R1.x,R1.y);mctx.stroke()}
        CS.prev=[L1,R1]}
      car.position.set(cx,-cy,0);
      const sa=Math.sin(car.rotation.x);
      car.userData.inner.rotation.y=Math.atan2(-Math.sin(h)/sa,Math.cos(h));
      CS.spin+=dt*(CS.mode==='go'||CS.mode==='lap'?14:0);car.userData.inner.userData.wheels.forEach(w=>w.rotation.z=-CS.spin);
    }
    // plane: one timed flyby each time the strip below the robot comes into view
    const fr=flyZone.getBoundingClientRect(),fvis=fr.top<H*.7&&fr.bottom>H*.2;
    if(fvis&&!PS.armed){PS.armed=true;PS.t=0;PS.dir=-PS.dir}
    if(!fvis&&PS.t>PS.T)PS.armed=false;
    PS.t+=dt;
    plane.visible=PS.armed&&PS.t<PS.T;
    if(plane.visible){const u=PS.t/PS.T,x0=PS.dir>0?-160:W+160,x1=PS.dir>0?W+160:-160;
      const px=lerp(x0,x1,u),py=fr.top+fr.height*.5-Math.sin(u*Math.PI)*40;
      plane.position.set(px,-py,0);plane.rotation.y=PS.dir>0?0:Math.PI;plane.userData.inner.rotation.x=Math.sin(t*2)*.18;plane.userData.prop.rotation.x=t*40}
    renderer.render(scene,cam);
  } else if(renderer) canvas.style.display='none';
  requestAnimationFrame(frame);
}
resize();
requestAnimationFrame(frame);
}
