import crypto from 'crypto'

const WHACK_HTML = `
<div style="width:100%;height:600px;background:#2a3a10;position:relative;overflow:hidden;font-family:'Segoe UI',sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;">
<canvas id="wC" style="width:100%;height:100%;display:block;"></canvas>
<div id="wUI" style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;background:radial-gradient(circle at 50% 40%,rgba(40,20,5,0.5),rgba(15,8,2,0.92));z-index:10;padding:20px;box-sizing:border-box;">
<div style="font-size:66px;line-height:1;margin-bottom:8px;filter:drop-shadow(0 6px 8px rgba(0,0,0,0.6));">🐹</div>
<h1 id="wTt" style="color:#ffd700;text-shadow:0 4px 0 #8b4513,0 0 30px rgba(255,215,0,0.8);font-size:36px;margin:0 0 12px;letter-spacing:3px;font-weight:900;text-align:center;font-family:Impact,sans-serif;">WHACK-A-MOLE</h1>
<p id="wTx" style="color:#ffe8b0;margin:0 0 24px;font-size:13px;text-align:center;line-height:1.9;text-shadow:1px 1px 2px #000;">¡Aplasta a los topos con el mazo!<br>🐹 +10 · 🦔 rápido +25 · 👑 dorado +60<br>⏰ reloj +3s · 💣 bomba -50<br>Consigue rachas para multiplicar tus puntos</p>
<button id="wSB" style="padding:16px 46px;background:linear-gradient(180deg,#ffd633,#d98a00);border:3px solid #5a2a00;border-radius:16px;color:#3a1a00;font-size:17px;font-weight:900;cursor:pointer;text-transform:uppercase;letter-spacing:2px;box-shadow:0 6px 0 #5a2a00,0 10px 24px rgba(0,0,0,0.5);text-shadow:0 1px 0 rgba(255,255,255,0.45);">JUGAR</button>
</div>
<div id="wHU" style="position:absolute;top:0;left:0;width:100%;box-sizing:border-box;color:#fff;display:none;pointer-events:none;z-index:5;font-family:monospace;">
<div style="display:flex;justify-content:space-between;padding:10px 15px 6px;background:linear-gradient(180deg,rgba(40,20,5,0.88),rgba(40,20,5,0));">
<div><div style="font-size:9px;color:#ffd700;letter-spacing:2px;text-shadow:1px 1px 2px #000;">PUNTOS</div><div id="wSc" style="font-size:24px;font-weight:900;color:#fff;text-shadow:2px 2px 0 #000,0 0 10px #ffd700;">0</div></div>
<div style="text-align:center;"><div style="font-size:9px;color:#ffd700;letter-spacing:2px;text-shadow:1px 1px 2px #000;">RACHA</div><div id="wCb" style="font-size:20px;font-weight:900;color:#fa0;text-shadow:2px 2px 0 #000;padding-top:3px;">0 · x1</div></div>
<div style="text-align:right;"><div style="font-size:9px;color:#ffd700;letter-spacing:2px;text-shadow:1px 1px 2px #000;">TIEMPO</div><div id="wTm" style="font-size:24px;font-weight:900;color:#fff;text-shadow:2px 2px 0 #000;">60s</div></div>
</div>
<div style="padding:0 15px;"><div style="width:100%;height:11px;background:#1a0a00;border:2px solid #5a2a00;border-radius:6px;overflow:hidden;box-shadow:inset 0 2px 4px rgba(0,0,0,0.8);"><div id="wBr" style="width:100%;height:100%;background:linear-gradient(90deg,#ff2200,#ffaa00,#44ee44);border-radius:4px;"></div></div></div>
</div>
<button id="wMu" style="position:absolute;right:10px;top:68px;z-index:6;display:none;width:34px;height:34px;border-radius:50%;border:2px solid #5a2a00;background:rgba(40,20,5,0.75);color:#fff;font-size:15px;cursor:pointer;padding:0;">🔊</button>
<script>
(function(){
const c=document.getElementById('wC'),ctx=c.getContext('2d');
const uI=document.getElementById('wUI'),sB=document.getElementById('wSB'),hU=document.getElementById('wHU');
const tt=document.getElementById('wTt'),tx=document.getElementById('wTx'),mu=document.getElementById('wMu');
const scT=document.getElementById('wSc'),cbT=document.getElementById('wCb'),tmT=document.getElementById('wTm'),brT=document.getElementById('wBr');
const W=360,H=600,TAU=Math.PI*2;
const dpr=Math.min(2,window.devicePixelRatio||1);
c.width=W*dpr;c.height=H*dpr;
const COLS=3,ROWS=3,CW=W/COLS,TOP=125,CH=(H-TOP-26)/ROWS;
const R=Math.min(CW*0.3,CH*0.3);
const DUR=60;
const PAL={normal:['#8b5a2b','#5a3a1a','#b8814a','#e0b88a'],fast:['#d0662c','#7a3510','#f0a068','#f8d0a8'],gold:['#e8b400','#8a6200','#ffe45c','#fff4b0']};
let holes=[],clouds=[],particles=[],rings=[],bg=null,fg=null;
let state='menu',paused=false,sc=0,streak=0,maxStreak=0,timeLeft=DUR,cd=0,lastN=0,anim=0,lastTime=0,T=0,shake=0,flash=0,flashCol='#fff',spawnT=0,hits=0,misses=0,demoT=0,best=0,newRec=false,muted=false,AC=null;
const swing={p:1,x:0,y:0};
const ptr={x:W/2,y:H/2,has:false};
try{best=parseInt(localStorage.getItem('wam_best'),10)||0;}catch(e){best=0;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const ease=e=>e<0.5?2*e*e:1-Math.pow(-2*e+2,2)/2;
function mk(){
const o=document.createElement('canvas');
o.width=W*dpr;o.height=H*dpr;
const x=o.getContext('2d');
x.scale(dpr,dpr);
return x;
}
function audio(){
try{
if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();
if(AC.state==='suspended')AC.resume();
}catch(e){AC=null;}
}
function tone(f,d,t,v,s){
if(!AC||muted)return;
try{
const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime;
o.type=t||'sine';
o.frequency.setValueAtTime(f,n);
if(s)o.frequency.exponentialRampToValueAtTime(Math.max(30,s),n+d);
g.gain.setValueAtTime(v||0.1,n);
g.gain.exponentialRampToValueAtTime(0.001,n+d);
o.connect(g);g.connect(AC.destination);
o.start(n);o.stop(n+d+0.02);
}catch(e){}
}
function rr(g,x,y,w,h,r){
g.beginPath();
g.moveTo(x+r,y);
g.arcTo(x+w,y,x+w,y+h,r);
g.arcTo(x+w,y+h,x,y+h,r);
g.arcTo(x,y+h,x,y,r);
g.arcTo(x,y,x+w,y,r);
g.closePath();
}
function star(x,y,r,rot){
ctx.beginPath();
for(let i=0;i<10;i++){
const a=rot+i*Math.PI/5-Math.PI/2,q=i%2?r*0.45:r;
ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);
}
ctx.closePath();ctx.fill();
}
function initHoles(){
holes=[];
for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
const cx=CW*x+CW/2,cy=TOP+CH*y+CH*0.62;
holes.push({holeCX:cx,holeCY:cy,holeRX:CW*0.36,holeRY:CH*0.14,type:'none',was:'normal',time:0,dur:0,up:0,hitT:0,ph:Math.random()*3000});
}
}
function resetHoles(){
for(const h of holes){h.type='none';h.up=0;h.time=0;h.hitT=0;}
}
function buildBG(){
bg=mk();
const g=bg;
let s=g.createLinearGradient(0,0,0,TOP+20);
s.addColorStop(0,'#3d9be0');s.addColorStop(0.65,'#9fd8f5');s.addColorStop(1,'#e6f6e0');
g.fillStyle=s;g.fillRect(0,0,W,TOP+20);
s=g.createRadialGradient(W*0.8,46,4,W*0.8,46,80);
s.addColorStop(0,'rgba(255,255,210,0.95)');s.addColorStop(1,'rgba(255,255,210,0)');
g.fillStyle=s;g.fillRect(0,0,W,TOP);
g.fillStyle='#fff6a8';g.beginPath();g.arc(W*0.8,46,20,0,TAU);g.fill();
g.fillStyle='#8fcfa4';
g.beginPath();g.moveTo(0,TOP);
for(let i=0;i<=W;i+=10)g.lineTo(i,TOP-38-Math.sin(i*0.021+1)*14-Math.sin(i*0.05)*5);
g.lineTo(W,TOP);g.fill();
g.fillStyle='#5aa86c';
g.beginPath();g.moveTo(0,TOP);
for(let i=0;i<=W;i+=10)g.lineTo(i,TOP-20-Math.sin(i*0.03+3)*10-Math.sin(i*0.08)*3);
g.lineTo(W,TOP);g.fill();
for(const tx0 of[28,92,262,328]){
const th=26+(tx0%13);
g.fillStyle='#4a2e14';g.fillRect(tx0-3,TOP-th,6,th);
g.fillStyle='#2c7a3a';g.beginPath();g.arc(tx0,TOP-th-6,17,0,TAU);g.arc(tx0-11,TOP-th+3,12,0,TAU);g.arc(tx0+11,TOP-th+3,12,0,TAU);g.fill();
g.fillStyle='#3fa04c';g.beginPath();g.arc(tx0-4,TOP-th-10,10,0,TAU);g.arc(tx0+6,TOP-th-4,8,0,TAU);g.fill();
}
for(const ry of[TOP-26,TOP-12]){
g.fillStyle='#a8743c';g.fillRect(0,ry,W,5);
g.fillStyle='#d09a60';g.fillRect(0,ry,W,1.5);
g.fillStyle='rgba(0,0,0,0.25)';g.fillRect(0,ry+5,W,2);
}
for(let x=6;x<W;x+=30){
g.fillStyle='#8a5a2a';rr(g,x,TOP-36,9,36,2);g.fill();
g.fillStyle='#c48a50';g.fillRect(x+1,TOP-35,2.5,34);
g.fillStyle='#8a5a2a';g.beginPath();g.moveTo(x,TOP-36);g.lineTo(x+4.5,TOP-42);g.lineTo(x+9,TOP-36);g.fill();
}
s=g.createLinearGradient(0,TOP-4,0,H);
s.addColorStop(0,'#58a030');s.addColorStop(0.35,'#3f7d22');s.addColorStop(1,'#25470f');
g.fillStyle=s;g.fillRect(0,TOP-4,W,H-TOP+4);
for(let i=0;i<14;i++){
g.fillStyle=i%2?'rgba(255,255,255,0.045)':'rgba(0,0,0,0.05)';
g.fillRect(0,TOP+i*36,W,36);
}
g.fillStyle='#2d5a16';
for(let x=0;x<W;x+=5){
const hh=3+Math.random()*5;
g.beginPath();g.moveTo(x,TOP-3);g.lineTo(x+2,TOP-3-hh);g.lineTo(x+4,TOP-3);g.fill();
}
for(let i=0;i<260;i++){
g.globalAlpha=rnd(0.1,0.28);
g.fillStyle=Math.random()<0.6?'#3a2010':'#6a4a22';
g.beginPath();g.arc(rnd(0,W),rnd(TOP,H),rnd(0.5,1.8),0,TAU);g.fill();
}
g.globalAlpha=1;
for(let i=0;i<150;i++){
const x=rnd(0,W),y=rnd(TOP,H),l=rnd(3,8),a=rnd(-0.5,0.5);
g.strokeStyle=Math.random()<0.5?'#2a5a18':'#4a9a2c';g.lineWidth=1.2;
g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+a*3,y-l*0.6,x+a*7,y-l);g.stroke();
}
const fc=['#ff6b8a','#ffd93d','#ffffff','#c77dff'];
for(let i=0;i<34;i++){
const x=rnd(6,W-6),y=rnd(TOP+8,H-6);
g.fillStyle=fc[i%4];
for(let k=0;k<5;k++){g.beginPath();g.arc(x+Math.cos(k*1.256)*2.2,y+Math.sin(k*1.256)*2.2,1.6,0,TAU);g.fill();}
g.fillStyle='#ffb300';g.beginPath();g.arc(x,y,1.3,0,TAU);g.fill();
}
s=g.createRadialGradient(W/2,H*0.55,H*0.3,W/2,H*0.55,H*0.78);
s.addColorStop(0,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,15,0,0.42)');
g.fillStyle=s;g.fillRect(0,0,W,H);
for(const h of holes){
const cx=h.holeCX,cy=h.holeCY;
s=g.createRadialGradient(cx,cy-4,h.holeRX*0.5,cx,cy+2,h.holeRX*1.5);
s.addColorStop(0,'#74492a');s.addColorStop(0.65,'#58381b');s.addColorStop(1,'rgba(70,45,18,0)');
g.fillStyle=s;g.beginPath();g.ellipse(cx,cy+3,h.holeRX*1.5,h.holeRY*2.2,0,0,TAU);g.fill();
for(let i=0;i<14;i++){
const a=Math.random()*TAU,d=rnd(1.05,1.4);
g.fillStyle=Math.random()<0.5?'#3a2010':'#8a6236';
g.beginPath();g.arc(cx+Math.cos(a)*h.holeRX*d,cy+3+Math.sin(a)*h.holeRY*d*1.5,rnd(1,2.4),0,TAU);g.fill();
}
g.fillStyle='#000';g.beginPath();g.ellipse(cx,cy+3,h.holeRX+2,h.holeRY+2,0,0,TAU);g.fill();
s=g.createRadialGradient(cx,cy,2,cx,cy,h.holeRX);
s.addColorStop(0,'#000');s.addColorStop(0.75,'#140802');s.addColorStop(1,'#3a1f0a');
g.fillStyle=s;g.beginPath();g.ellipse(cx,cy,h.holeRX,h.holeRY,0,0,TAU);g.fill();
g.strokeStyle='rgba(150,100,50,0.5)';g.lineWidth=1.5;
g.beginPath();g.ellipse(cx,cy-1,h.holeRX-1,h.holeRY-1,0,Math.PI*1.05,Math.PI*1.95);g.stroke();
}
fg=mk();
const f=fg;
for(const h of holes){
const cx=h.holeCX,cy=h.holeCY;
f.beginPath();
f.ellipse(cx,cy,h.holeRX+8,h.holeRY+10,0,0,Math.PI);
f.ellipse(cx,cy,h.holeRX,h.holeRY,0,Math.PI,0,true);
f.closePath();
const lg=f.createLinearGradient(0,cy,0,cy+h.holeRY+10);
lg.addColorStop(0,'#8a5c34');lg.addColorStop(0.5,'#5e3b1d');lg.addColorStop(1,'#3a2210');
f.fillStyle=lg;f.fill();
f.strokeStyle='rgba(255,220,160,0.28)';f.lineWidth=1.5;
f.beginPath();f.ellipse(cx,cy,h.holeRX+7,h.holeRY+9,0,0.08*Math.PI,0.92*Math.PI);f.stroke();
f.strokeStyle='#120600';f.lineWidth=2.5;
f.beginPath();f.ellipse(cx,cy,h.holeRX,h.holeRY,0,0,Math.PI);f.stroke();
for(let i=0;i<9;i++){
const a=Math.PI*(0.08+0.84*i/8),x=cx+Math.cos(a)*(h.holeRX+8),y=cy+Math.sin(a)*(h.holeRY+10),l=rnd(5,9);
f.strokeStyle=i%2?'#2f6a1a':'#4fa82c';f.lineWidth=1.6;
f.beginPath();f.moveTo(x,y);f.quadraticCurveTo(x+rnd(-2,2),y-l*0.5,x+rnd(-4,4),y-l);f.stroke();
}
}
}
function moleY(h){
const hidden=h.holeCY+h.holeRY+R+8,shown=h.holeCY-R*0.45;
return hidden+(shown-hidden)*ease(clamp(h.up,0,1));
}
function drawMole(h){
if(h.up<=0.001)return;
const type=h.type==='hit'?h.was:h.type;
const mx=h.holeCX,my=moleY(h);
ctx.save();
ctx.beginPath();
ctx.rect(mx-h.holeRX*1.8,h.holeCY-CH*1.7,h.holeRX*3.6,CH*1.7);
ctx.ellipse(mx,h.holeCY,h.holeRX,h.holeRY,0,0,TAU);
ctx.clip();
if(h.type==='hit'){
const q=1-0.3*Math.min(1,h.hitT/80);
ctx.translate(mx,my+R);ctx.scale(1+(1-q)*0.7,q);ctx.translate(-mx,-(my+R));
}
if(type==='bomb')drawBomb(h,mx,my,R);
else if(type==='clock')drawClock(h,mx,my,R);
else drawMoleBody(h,type,mx,my,R,h.type==='hit');
ctx.restore();
}
function drawMoleBody(h,type,mx,my,r,dz){
const p=PAL[type]||PAL.normal,f=p[0],d=p[1],l=p[2],b=p[3];
ctx.save();
if(type==='gold'){ctx.shadowBlur=24;ctx.shadowColor='#ffd700';}
let g=ctx.createLinearGradient(mx-r,my,mx+r,my);
g.addColorStop(0,d);g.addColorStop(0.5,f);g.addColorStop(1,d);
ctx.fillStyle=g;
ctx.beginPath();ctx.ellipse(mx,my+r,r*0.98,r*1.25,0,0,TAU);ctx.fill();
ctx.restore();
ctx.fillStyle=b;
ctx.beginPath();ctx.ellipse(mx,my+r*1.05,r*0.55,r*0.7,0,0,TAU);ctx.fill();
for(const s of[-1,1]){
ctx.fillStyle=d;
ctx.beginPath();ctx.ellipse(mx+s*r*0.95,my+r*0.85,r*0.26,r*0.42,s*0.35,0,TAU);ctx.fill();
ctx.fillStyle='#f4e8d2';
for(let i=-1;i<=1;i++){ctx.beginPath();ctx.ellipse(mx+s*r*0.95+i*r*0.1+s*r*0.05,my+r*1.22,r*0.045,r*0.11,0,0,TAU);ctx.fill();}
}
ctx.fillStyle=d;
ctx.beginPath();ctx.ellipse(mx-r*0.78,my-r*0.6,r*0.3,r*0.38,-0.4,0,TAU);ctx.fill();
ctx.beginPath();ctx.ellipse(mx+r*0.78,my-r*0.6,r*0.3,r*0.38,0.4,0,TAU);ctx.fill();
ctx.fillStyle='#e9a3a3';
ctx.beginPath();ctx.ellipse(mx-r*0.78,my-r*0.62,r*0.15,r*0.22,-0.4,0,TAU);ctx.fill();
ctx.beginPath();ctx.ellipse(mx+r*0.78,my-r*0.62,r*0.15,r*0.22,0.4,0,TAU);ctx.fill();
g=ctx.createRadialGradient(mx-r*0.3,my-r*0.5,2,mx,my,r*1.05);
g.addColorStop(0,l);g.addColorStop(0.55,f);g.addColorStop(1,d);
ctx.fillStyle=g;
ctx.beginPath();ctx.ellipse(mx,my,r,r*0.94,0,0,TAU);ctx.fill();
if(type==='fast'){
ctx.save();
ctx.beginPath();ctx.ellipse(mx,my,r,r*0.94,0,0,TAU);ctx.clip();
ctx.fillStyle='#e11d1d';ctx.fillRect(mx-r,my-r*0.68,r*2,r*0.22);
ctx.fillStyle='rgba(255,255,255,0.35)';ctx.fillRect(mx-r,my-r*0.68,r*2,r*0.05);
ctx.restore();
const fl=Math.sin(T*0.02)*0.25;
ctx.fillStyle='#e11d1d';
ctx.save();ctx.translate(mx+r*0.95,my-r*0.57);
ctx.rotate(0.35+fl);ctx.beginPath();ctx.ellipse(r*0.28,0,r*0.3,r*0.08,0,0,TAU);ctx.fill();
ctx.rotate(-0.7-fl*2);ctx.beginPath();ctx.ellipse(r*0.28,0,r*0.3,r*0.08,0,0,TAU);ctx.fill();
ctx.restore();
}
if(type==='gold'){
const by=my-r*0.82;
const cg=ctx.createLinearGradient(0,by-r*0.6,0,by);
cg.addColorStop(0,'#fff17a');cg.addColorStop(1,'#e0a400');
ctx.fillStyle=cg;ctx.strokeStyle='#8a5a00';ctx.lineWidth=r*0.05;
ctx.beginPath();
ctx.moveTo(mx-r*0.5,by);ctx.lineTo(mx-r*0.54,by-r*0.52);ctx.lineTo(mx-r*0.27,by-r*0.28);
ctx.lineTo(mx,by-r*0.64);ctx.lineTo(mx+r*0.27,by-r*0.28);ctx.lineTo(mx+r*0.54,by-r*0.52);ctx.lineTo(mx+r*0.5,by);
ctx.closePath();ctx.fill();ctx.stroke();
ctx.fillStyle='#ff3b5c';
ctx.beginPath();ctx.arc(mx,by-r*0.14,r*0.07,0,TAU);ctx.fill();
ctx.fillStyle='#35c8ff';
ctx.beginPath();ctx.arc(mx-r*0.3,by-r*0.12,r*0.05,0,TAU);ctx.fill();
ctx.beginPath();ctx.arc(mx+r*0.3,by-r*0.12,r*0.05,0,TAU);ctx.fill();
const tw=(Math.sin(T*0.012+h.ph)+1)/2;
ctx.fillStyle='rgba(255,255,255,'+(0.4+tw*0.6)+')';
star(mx+r*0.85,my-r*0.9,r*0.16+tw*r*0.1,T*0.004);
star(mx-r*0.95,my-r*0.1,r*0.11+tw*r*0.06,-T*0.004);
}
const bl=((T+h.ph)%3300)<130;
const ox=clamp((ptr.x-mx)/160,-1,1)*r*0.05,oy=clamp((ptr.y-my)/160,-1,1)*r*0.04;
for(const s of[-1,1]){
const ex=mx+s*r*0.38,ey=my-r*0.26;
ctx.lineCap='round';
if(dz){
ctx.strokeStyle='#1a0a00';ctx.lineWidth=r*0.08;
ctx.beginPath();ctx.moveTo(ex-r*0.11,ey-r*0.11);ctx.lineTo(ex+r*0.11,ey+r*0.11);ctx.moveTo(ex+r*0.11,ey-r*0.11);ctx.lineTo(ex-r*0.11,ey+r*0.11);ctx.stroke();
}else if(bl){
ctx.strokeStyle='#1a0a00';ctx.lineWidth=r*0.07;
ctx.beginPath();ctx.moveTo(ex-r*0.13,ey);ctx.lineTo(ex+r*0.13,ey);ctx.stroke();
}else{
ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(ex,ey,r*0.17,r*0.2,0,0,TAU);ctx.fill();
ctx.fillStyle='#120700';ctx.beginPath();ctx.ellipse(ex+ox,ey+oy,r*0.1,r*0.13,0,0,TAU);ctx.fill();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ex+ox-r*0.03,ey+oy-r*0.05,r*0.035,0,TAU);ctx.fill();
}
}
ctx.fillStyle='rgba(255,120,140,0.28)';
ctx.beginPath();ctx.ellipse(mx-r*0.62,my+r*0.12,r*0.15,r*0.09,0,0,TAU);ctx.fill();
ctx.beginPath();ctx.ellipse(mx+r*0.62,my+r*0.12,r*0.15,r*0.09,0,0,TAU);ctx.fill();
ctx.strokeStyle='rgba(255,255,255,0.45)';ctx.lineWidth=r*0.02;
for(const s of[-1,1])for(let i=-1;i<=1;i++){
ctx.beginPath();ctx.moveTo(mx+s*r*0.3,my+r*0.2+i*r*0.05);ctx.lineTo(mx+s*r*0.88,my+r*0.15+i*r*0.13);ctx.stroke();
}
g=ctx.createRadialGradient(mx-r*0.05,my+r*0.06,1,mx,my+r*0.12,r*0.24);
g.addColorStop(0,'#ffc0c0');g.addColorStop(1,'#d86f7f');
ctx.fillStyle=g;
ctx.beginPath();ctx.ellipse(mx,my+r*0.14,r*0.22,r*0.16,0,0,TAU);ctx.fill();
ctx.fillStyle='rgba(255,255,255,0.7)';
ctx.beginPath();ctx.ellipse(mx-r*0.07,my+r*0.08,r*0.06,r*0.035,-0.4,0,TAU);ctx.fill();
if(dz){
ctx.fillStyle='#4a0a0a';
ctx.beginPath();ctx.ellipse(mx,my+r*0.46,r*0.14,r*0.12,0,0,TAU);ctx.fill();
ctx.fillStyle='#ff7a8a';
ctx.beginPath();ctx.ellipse(mx,my+r*0.5,r*0.08,r*0.06,0,0,TAU);ctx.fill();
for(let i=0;i<3;i++){
const a=T*0.012+i*2.094;
ctx.fillStyle='#ffe84a';
star(mx+Math.cos(a)*r*0.85,my-r*1.05+Math.sin(a)*r*0.22,r*0.17,a);
}
}else{
ctx.strokeStyle='#4a200c';ctx.lineWidth=r*0.06;
ctx.beginPath();ctx.moveTo(mx,my+r*0.3);ctx.lineTo(mx,my+r*0.37);ctx.stroke();
ctx.beginPath();ctx.moveTo(mx-r*0.22,my+r*0.37);ctx.quadraticCurveTo(mx,my+r*0.55,mx+r*0.22,my+r*0.37);ctx.stroke();
ctx.fillStyle='#fff';
ctx.beginPath();ctx.moveTo(mx-r*0.1,my+r*0.44);ctx.lineTo(mx-r*0.1,my+r*0.57);ctx.lineTo(mx,my+r*0.57);ctx.lineTo(mx,my+r*0.46);ctx.fill();
ctx.beginPath();ctx.moveTo(mx+r*0.1,my+r*0.44);ctx.lineTo(mx+r*0.1,my+r*0.57);ctx.lineTo(mx,my+r*0.57);ctx.lineTo(mx,my+r*0.46);ctx.fill();
}
ctx.fillStyle='rgba(255,255,255,0.14)';
ctx.beginPath();ctx.ellipse(mx-r*0.38,my-r*0.62,r*0.3,r*0.14,-0.5,0,TAU);ctx.fill();
}
function drawBomb(h,mx,my,r){
const near=h.time>h.dur*0.55,pulse=near?(Math.sin(T*0.03)+1)/2:0;
ctx.save();
let g=ctx.createRadialGradient(mx-r*0.4,my-r*0.4,2,mx,my,r);
g.addColorStop(0,'#666');g.addColorStop(0.55,'#232323');g.addColorStop(1,'#050505');
ctx.fillStyle=g;
ctx.beginPath();ctx.arc(mx,my,r,0,TAU);ctx.fill();
if(pulse>0){ctx.fillStyle='rgba(255,40,0,'+(pulse*0.45)+')';ctx.beginPath();ctx.arc(mx,my,r,0,TAU);ctx.fill();}
ctx.fillStyle='rgba(255,255,255,0.28)';
ctx.beginPath();ctx.ellipse(mx-r*0.42,my-r*0.46,r*0.26,r*0.15,-0.6,0,TAU);ctx.fill();
ctx.fillStyle='#777';
rr(ctx,mx-r*0.16,my-r*1.12,r*0.32,r*0.24,r*0.05);ctx.fill();
ctx.fillStyle='#555';ctx.fillRect(mx-r*0.16,my-r*0.98,r*0.32,r*0.05);
ctx.strokeStyle='#b08a4a';ctx.lineWidth=r*0.1;ctx.lineCap='round';
ctx.beginPath();ctx.moveTo(mx,my-r*1.1);ctx.quadraticCurveTo(mx+r*0.5,my-r*1.4,mx+r*0.25,my-r*1.7);ctx.stroke();
const fl=Math.sin(T*0.04)*0.3+0.75;
ctx.shadowBlur=18*fl;ctx.shadowColor='#ff9900';
ctx.fillStyle='#ff8a00';ctx.beginPath();ctx.arc(mx+r*0.25,my-r*1.74,r*0.2*fl+1,0,TAU);ctx.fill();
ctx.fillStyle='#ffe600';ctx.beginPath();ctx.arc(mx+r*0.25,my-r*1.74,r*0.11*fl,0,TAU);ctx.fill();
ctx.shadowBlur=0;
ctx.fillStyle='#fff';
for(const s of[-1,1]){
ctx.beginPath();ctx.ellipse(mx+s*r*0.3,my+r*0.02,r*0.16,r*0.18,0,0,TAU);ctx.fill();
}
ctx.fillStyle='#d00';
for(const s of[-1,1]){
ctx.beginPath();ctx.arc(mx+s*r*0.3,my+r*0.05,r*0.08,0,TAU);ctx.fill();
}
ctx.strokeStyle='#000';ctx.lineWidth=r*0.09;
ctx.beginPath();ctx.moveTo(mx-r*0.5,my-r*0.3);ctx.lineTo(mx-r*0.14,my-r*0.16);ctx.stroke();
ctx.beginPath();ctx.moveTo(mx+r*0.5,my-r*0.3);ctx.lineTo(mx+r*0.14,my-r*0.16);ctx.stroke();
ctx.beginPath();ctx.arc(mx,my+r*0.62,r*0.3,1.15*Math.PI,1.85*Math.PI);ctx.stroke();
ctx.restore();
}
function drawClock(h,mx,my,r){
const cy=my+r*0.1,cr=r*0.9;
ctx.save();
ctx.shadowBlur=22;ctx.shadowColor='#35d0ff';
ctx.fillStyle='#ff5a5a';
ctx.beginPath();ctx.arc(mx-cr*0.62,cy-cr*0.82,cr*0.26,0,TAU);ctx.fill();
ctx.beginPath();ctx.arc(mx+cr*0.62,cy-cr*0.82,cr*0.26,0,TAU);ctx.fill();
let g=ctx.createLinearGradient(mx-cr,cy-cr,mx+cr,cy+cr);
g.addColorStop(0,'#7fe0ff');g.addColorStop(1,'#1f7ad0');
ctx.fillStyle=g;ctx.beginPath();ctx.arc(mx,cy,cr,0,TAU);ctx.fill();
ctx.restore();
ctx.fillStyle='#fdfdf4';ctx.beginPath();ctx.arc(mx,cy,cr*0.8,0,TAU);ctx.fill();
ctx.strokeStyle='#223';ctx.lineWidth=r*0.05;ctx.lineCap='round';
for(let i=0;i<12;i++){
const a=i*Math.PI/6;
ctx.beginPath();ctx.moveTo(mx+Math.cos(a)*cr*0.62,cy+Math.sin(a)*cr*0.62);ctx.lineTo(mx+Math.cos(a)*cr*0.72,cy+Math.sin(a)*cr*0.72);ctx.stroke();
}
const a1=T*0.008,a2=T*0.0007;
ctx.lineWidth=r*0.07;
ctx.beginPath();ctx.moveTo(mx,cy);ctx.lineTo(mx+Math.cos(a1)*cr*0.58,cy+Math.sin(a1)*cr*0.58);ctx.stroke();
ctx.beginPath();ctx.moveTo(mx,cy);ctx.lineTo(mx+Math.cos(a2)*cr*0.4,cy+Math.sin(a2)*cr*0.4);ctx.stroke();
ctx.fillStyle='#e22';ctx.beginPath();ctx.arc(mx,cy,r*0.07,0,TAU);ctx.fill();
ctx.fillStyle='rgba(255,255,255,0.4)';
ctx.beginPath();ctx.ellipse(mx-cr*0.4,cy-cr*0.5,cr*0.25,cr*0.12,-0.6,0,TAU);ctx.fill();
}
function drawHammer(x,y,a,al){
ctx.save();
ctx.globalAlpha=al;
ctx.translate(x,y);ctx.rotate(a);
ctx.shadowColor='rgba(0,0,0,0.45)';ctx.shadowBlur=12;ctx.shadowOffsetY=7;
let g=ctx.createLinearGradient(-6,0,6,0);
g.addColorStop(0,'#6a431d');g.addColorStop(0.5,'#c28a50');g.addColorStop(1,'#6a431d');
ctx.fillStyle=g;rr(ctx,-6,-150,12,112,4);ctx.fill();
ctx.shadowBlur=0;ctx.shadowOffsetY=0;
g=ctx.createLinearGradient(-34,0,34,0);
g.addColorStop(0,'#7a4a1f');g.addColorStop(0.3,'#d29a5c');g.addColorStop(0.7,'#b57a3c');g.addColorStop(1,'#6a3f18');
ctx.fillStyle=g;rr(ctx,-34,-50,68,50,9);ctx.fill();
ctx.strokeStyle='#2a1406';ctx.lineWidth=2;rr(ctx,-34,-50,68,50,9);ctx.stroke();
g=ctx.createLinearGradient(0,0,0,50);
for(const bx of[-34,24]){
const bg2=ctx.createLinearGradient(bx,0,bx+10,0);
bg2.addColorStop(0,'#3a3a3a');bg2.addColorStop(0.5,'#9a9a9a');bg2.addColorStop(1,'#3a3a3a');
ctx.fillStyle=bg2;ctx.fillRect(bx,-50,10,50);
ctx.fillStyle='#222';ctx.beginPath();ctx.arc(bx+5,-38,1.6,0,TAU);ctx.arc(bx+5,-12,1.6,0,TAU);ctx.fill();
}
ctx.fillStyle='rgba(255,255,255,0.35)';rr(ctx,-20,-45,36,5,2);ctx.fill();
ctx.restore();
}
function drawHammerLayer(){
if(swing.p<1){
const p=swing.p,t=p<0.32?ease(p/0.32):1;
const a=0.95*(1-t)-0.08,lift=(1-t)*34;
const al=p<0.7?1:1-(p-0.7)/0.3;
drawHammer(swing.x,swing.y+16-lift,a,clamp(al,0,1));
}else if(ptr.has&&state==='play'){
drawHammer(ptr.x,ptr.y+4,0.95,0.5);
}
}
function drawRings(){
for(const o of rings){
ctx.globalAlpha=clamp(o.life,0,1);
ctx.strokeStyle=o.color;ctx.lineWidth=2+o.life*3;
ctx.beginPath();ctx.ellipse(o.x,o.y,o.r,o.r*0.42,0,0,TAU);ctx.stroke();
}
ctx.globalAlpha=1;
}
function drawParticles(){
for(const p of particles){
ctx.globalAlpha=clamp(p.life,0,1);
if(p.kind==='text'){
const q=1+Math.max(0,p.life-0.8)*2.5;
ctx.save();ctx.translate(p.x,p.y);ctx.scale(q,q);
ctx.font='900 '+p.fs+'px Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.lineJoin='round';ctx.strokeStyle='#000';ctx.lineWidth=5;ctx.strokeText(p.text,0,0);
ctx.fillStyle=p.color;ctx.fillText(p.text,0,0);
ctx.restore();
}else if(p.kind==='star'){
ctx.fillStyle=p.color;star(p.x,p.y,p.size*1.6,p.rot);
}else if(p.kind==='smoke'){
ctx.globalAlpha=clamp(p.life*0.5,0,1);
ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(2.2-p.life),0,TAU);ctx.fill();
}else{
ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size*Math.max(0.25,p.life),0,TAU);ctx.fill();
}
}
ctx.globalAlpha=1;
}
function drawClouds(){
ctx.fillStyle='rgba(255,255,255,0.88)';
for(const o of clouds){
const s=o.s;
ctx.beginPath();
ctx.moveTo(o.x+14*s,o.y);ctx.arc(o.x,o.y,14*s,0,TAU);
ctx.moveTo(o.x+34*s,o.y-6*s);ctx.arc(o.x+16*s,o.y-6*s,18*s,0,TAU);
ctx.moveTo(o.x+48*s,o.y);ctx.arc(o.x+34*s,o.y,14*s,0,TAU);
ctx.moveTo(o.x+32*s,o.y+4*s);ctx.arc(o.x+17*s,o.y+4*s,15*s,0,TAU);
ctx.fill();
}
}
function draw(){
ctx.setTransform(dpr,0,0,dpr,0,0);
ctx.fillStyle='#2a3a10';ctx.fillRect(0,0,W,H);
if(shake>0.3)ctx.translate((Math.random()-0.5)*shake,(Math.random()-0.5)*shake);
ctx.drawImage(bg.canvas,0,0,W,H);
drawClouds();
for(const h of holes)drawMole(h);
ctx.drawImage(fg.canvas,0,0,W,H);
drawRings();
drawParticles();
drawHammerLayer();
ctx.setTransform(dpr,0,0,dpr,0,0);
if(state==='play'&&timeLeft<10){
const a=0.12+0.16*Math.abs(Math.sin(T*0.006));
const g=ctx.createRadialGradient(W/2,H/2,H*0.25,W/2,H/2,H*0.7);
g.addColorStop(0,'rgba(255,0,0,0)');g.addColorStop(1,'rgba(255,0,0,'+a+')');
ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
if(flash>0){ctx.globalAlpha=clamp(flash,0,1);ctx.fillStyle=flashCol;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}
if(state==='count'){
const v=cd-0.4,frac=v>0?v-Math.floor(v):0;
const txt=v>0?String(Math.ceil(v)):'¡YA!';
const q=v>0?1+frac*0.6:1.1;
ctx.save();
ctx.globalAlpha=v>0?0.45+frac*0.55:1;
ctx.font='900 '+Math.round(110*q)+'px Impact,sans-serif';
ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
ctx.strokeStyle='#5a2a00';ctx.lineWidth=12;ctx.strokeText(txt,W/2,H*0.42);
ctx.fillStyle='#ffd700';ctx.fillText(txt,W/2,H*0.42);
ctx.restore();
}
}
function spawnMole(diff,demo){
const em=holes.filter(h=>h.type==='none');
if(!em.length)return;
const h=em[(Math.random()*em.length)|0];
const r=Math.random();
let t='normal';
if(demo){t=r<0.15?'gold':r<0.4?'fast':'normal';}
else{
const bc=0.12+diff*0.14;
if(r<bc)t='bomb';
else if(r<bc+0.07)t='gold';
else if(r<bc+0.11)t='clock';
else if(r<bc+0.11+0.2+diff*0.12)t='fast';
}
h.type=t;h.time=0;h.up=0;h.hitT=0;h.ph=Math.random()*3000;
const base=Math.max(650,1500-diff*800);
h.dur=t==='fast'?Math.max(450,base*0.6):t==='gold'?base*0.8:t==='clock'?base*0.9:base;
}
function updateHoles(dt){
for(const h of holes){
if(h.type==='none'){h.up=Math.max(0,h.up-dt/120);continue;}
if(h.type==='hit'){
h.hitT+=dt;
h.up=h.hitT<200?1:Math.max(0,1-(h.hitT-200)/260);
if(h.hitT>=460){h.type='none';h.up=0;}
continue;
}
h.time+=dt;
const t=h.time;
if(t<140)h.up=t/140;
else if(t>h.dur-140)h.up=Math.max(0,(h.dur-t)/140);
else h.up=1;
if(t>=h.dur){h.type='none';h.up=0;}
}
}
function burst(x,y,color,n,kind,spd,up){
for(let i=0;i<n;i++){
const a=Math.random()*TAU,s=rnd(0.3,1)*spd;
particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(up||0),g:0.35,life:1,decay:rnd(0.018,0.035),kind:kind||'dot',size:rnd(2,5),color,rot:Math.random()*6,vr:rnd(-0.3,0.3),text:'',fs:0});
}
}
function popText(x,y,text,color,fs){
particles.push({x,y,vx:0,vy:-1.4,g:0,life:1,decay:0.016,kind:'text',size:0,color,rot:0,vr:0,text,fs:fs||26});
}
function updateHUD(){
scT.innerText=sc;
const m=Math.min(5,1+Math.floor(streak/5));
cbT.innerText=streak+' · x'+m;
cbT.style.color=streak>=20?'#ff4dff':streak>=10?'#ff8a00':streak>=5?'#ffee33':'#ffaa00';
}
function updateTime(){
tmT.innerText=Math.ceil(timeLeft)+'s';
tmT.style.color=timeLeft<10?'#ff4444':'#fff';
brT.style.width=clamp(timeLeft/DUR*100,0,100)+'%';
}
function hitAt(px,py){
if(state!=='play')return;
swing.p=0;swing.x=px;swing.y=py;
let tgt=null,bd=1e9;
for(const h of holes){
if(h.type==='none'||h.type==='hit'||h.up<0.35)continue;
const dx=(px-h.holeCX)/(R*1.55),dy=(py-(h.holeCY-R*0.55))/(R*1.8),d=dx*dx+dy*dy;
if(d<1&&d<bd){bd=d;tgt=h;}
}
if(!tgt){
streak=0;misses++;
rings.push({x:px,y:py+10,r:6,life:1,sp:4,color:'rgba(255,255,255,0.8)'});
burst(px,py+10,'#6a4a22',7,'dot',3,2);
tone(150,0.1,'triangle',0.1,70);
updateHUD();
return;
}
const x=tgt.holeCX,y=moleY(tgt);
if(tgt.type==='bomb'){
tgt.type='none';tgt.up=0;
sc=Math.max(0,sc-50);streak=0;
burst(x,y,'#ff5a00',30,'dot',9,3);
burst(x,y,'#ffd000',22,'dot',7,2);
burst(x,y,'#333',12,'smoke',3,2);
burst(x,y,'#6a4a22',16,'dot',6,3);
rings.push({x,y:y+12,r:8,life:1,sp:9,color:'#ff7a20'});
rings.push({x,y:y+12,r:4,life:1.2,sp:6,color:'#ffd000'});
shake=28;flash=0.7;flashCol='#ff4020';
popText(x,y-34,'-50','#ff3030',32);
tone(90,0.55,'sawtooth',0.2,30);
tone(60,0.4,'square',0.15,25);
updateHUD();
return;
}
const mult=Math.min(5,1+Math.floor(streak/5));
let pts=10,col='#ffe14a';
if(tgt.type==='gold'){pts=60;col='#ffd700';}
else if(tgt.type==='fast'){pts=25;col='#ffa040';}
else if(tgt.type==='clock'){
pts=15;col='#6fe0ff';
timeLeft=Math.min(90,timeLeft+3);
popText(x,y-70,'+3s','#6fe0ff',26);
updateTime();
}
pts*=mult;
sc+=pts;hits++;streak++;
if(streak>maxStreak)maxStreak=streak;
tgt.was=tgt.type;tgt.type='hit';tgt.hitT=0;
burst(x,y,'#ffe14a',6,'star',6,3);
burst(x,y+16,'#6a4a22',12,'dot',5,3);
burst(x,y+16,'#ffffff',6,'dot',4,2);
rings.push({x,y:y+16,r:8,life:1,sp:5,color:'rgba(255,240,180,0.9)'});
popText(x,y-34,'+'+pts+(mult>1?' x'+mult:''),col,26);
shake=9;
tone(620+Math.random()*80,0.1,'square',0.09,1100);
tone(190,0.09,'triangle',0.16,70);
if(streak%5===0){
popText(W/2,H*0.5,'¡RACHA '+streak+'!','#ff9a1a',36);
flash=0.18;flashCol='#ffe08a';
tone(880,0.18,'square',0.08,1320);
}
updateHUD();
}
function startGame(){
audio();
resetHoles();
sc=0;streak=0;maxStreak=0;timeLeft=DUR;spawnT=0;hits=0;misses=0;shake=0;flash=0;newRec=false;lastN=0;
particles=[];rings=[];swing.p=1;
state='count';cd=3.4;
uI.style.display='none';hU.style.display='block';mu.style.display='block';
c.style.cursor='none';
updateHUD();updateTime();
}
function endGame(){
state='over';
c.style.cursor='default';
hU.style.display='none';mu.style.display='none';
newRec=sc>best&&sc>0;
if(newRec){best=sc;try{localStorage.setItem('wam_best',String(best));}catch(e){}}
const tot=hits+misses,rate=tot>0?Math.round(hits/tot*100):0;
tt.innerText='¡TIEMPO!';
tx.innerHTML='<b style="color:#ffd700;font-size:22px">'+sc+' puntos</b><br>'+(newRec?'<b style="color:#ff6bff">🏆 ¡NUEVO RÉCORD!</b>':'<span style="color:#ffe8b0">Récord: '+best+'</span>')+'<br><b style="color:#ffaa00">Mejor racha: '+maxStreak+'</b><br><b style="color:#6fe0ff">Precisión: '+rate+'%</b><br><br>'+(sc>1500?'¡Leyenda del mazo! 👑':sc>900?'¡Maestro del mazo! 🔨':sc>450?'¡Buen trabajo! 💪':'Sigue practicando 🐹');
sB.innerText='VOLVER A JUGAR';
uI.style.display='flex';
tone(523,0.15,'square',0.09);
setTimeout(()=>tone(659,0.15,'square',0.09),150);
setTimeout(()=>tone(784,0.3,'square',0.09),300);
}
function update(dt){
const k=dt/16.67;
for(const o of clouds){o.x+=o.v*dt;if(o.x>W+20)o.x=-80;}
if(state==='count'){
cd-=dt/1000;
const v=cd-0.4,n=v>0?Math.ceil(v):0;
if(n!==lastN){lastN=n;tone(n>0?520:880,0.14,'square',0.09);}
if(cd<=0){
state='play';
for(let i=0;i<3;i++)spawnMole(0,false);
}
}else if(state==='play'){
timeLeft-=dt/1000;
if(timeLeft<=0){timeLeft=0;updateTime();endGame();}
else{
updateTime();
const diff=clamp((DUR-timeLeft)/DUR,0,1);
spawnT+=dt;
const iv=Math.max(360,1050-diff*680),maxUp=2+Math.floor(diff*3);
if(spawnT>=iv){
spawnT=0;
const act=holes.filter(h=>h.type!=='none'&&h.type!=='hit').length;
if(act<maxUp)spawnMole(diff,false);
}
}
}else{
demoT+=dt;
if(demoT>850){demoT=0;spawnMole(0,true);}
}
updateHoles(dt);
for(const h of holes){
if(h.type==='bomb'&&h.up>0.7&&Math.random()<0.35*k){
const y=moleY(h);
particles.push({x:h.holeCX+R*0.25,y:y-R*1.74,vx:rnd(-1.2,1.2),vy:rnd(-2.5,-0.8),g:0.12,life:1,decay:0.06,kind:'dot',size:rnd(1.5,2.8),color:Math.random()<0.5?'#ffd000':'#ff7a00',rot:0,vr:0,text:'',fs:0});
}
}
for(let i=particles.length-1;i>=0;i--){
const p=particles[i];
p.x+=p.vx*k;p.y+=p.vy*k;p.vy+=p.g*k;p.rot+=p.vr*k;p.life-=p.decay*k;
if(p.life<=0)particles.splice(i,1);
}
for(let i=rings.length-1;i>=0;i--){
const o=rings[i];
o.r+=o.sp*k;o.life-=0.05*k;
if(o.life<=0)rings.splice(i,1);
}
if(swing.p<1)swing.p=Math.min(1,swing.p+dt/280);
shake*=Math.pow(0.86,k);
if(shake<0.3)shake=0;
if(flash>0)flash=Math.max(0,flash-0.04*k);
}
function tick(ts){
anim=requestAnimationFrame(tick);
if(paused){lastTime=ts;return;}
if(!lastTime)lastTime=ts;
const dt=Math.min(50,ts-lastTime);
lastTime=ts;T+=dt;
update(dt);
draw();
}
function setPtr(e){
const r=c.getBoundingClientRect();
ptr.x=(e.clientX-r.left)/r.width*W;
ptr.y=(e.clientY-r.top)/r.height*H;
}
c.addEventListener('pointerdown',e=>{
e.preventDefault();
setPtr(e);
if(e.pointerType==='mouse')ptr.has=true;
hitAt(ptr.x,ptr.y);
});
c.addEventListener('pointermove',e=>{
setPtr(e);
if(e.pointerType==='mouse')ptr.has=true;
});
c.addEventListener('pointerleave',()=>{ptr.has=false;});
c.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('keydown',e=>{
if(state!=='play')return;
if(e.key>='1'&&e.key<='9'){
const h=holes[parseInt(e.key,10)-1];
if(h)hitAt(h.holeCX,h.holeCY-R*0.5);
}
});
document.addEventListener('visibilitychange',()=>{paused=document.hidden;lastTime=0;});
sB.addEventListener('click',startGame);
mu.addEventListener('click',()=>{
muted=!muted;
mu.innerText=muted?'🔇':'🔊';
});
for(let i=0;i<5;i++)clouds.push({x:rnd(0,W),y:rnd(10,66),s:rnd(0.6,1.2),v:rnd(0.008,0.026)});
initHoles();
buildBG();
anim=requestAnimationFrame(tick);
})();
</script>
</div>
`

let handler = async (m, { conn }) => {
    const jid = m.chat || m.key?.remoteJid
    if (!jid) return
    await conn.relayMessage(
        jid,
        {
            messageContextInfo: {
                deviceListMetadata: {},
                deviceListMetadataVersion: 2
            },
            botForwardedMessage: {
                message: {
                    richResponseMessage: {
                        messageType: 1,
                        submessages: [
                            {
                                messageType: 2,
                                messageText: '🔨 WHACK-A-MOLE'
                            }
                        ],
                        unifiedResponse: {
                            data: Buffer.from(
                                JSON.stringify({
                                    response_id: crypto.randomUUID(),
                                    sections: [
                                        {
                                            view_model: {
                                                primitive: {
                                                    __typename: 'GenAIaeacdsnwHtmlPrimitive',
                                                    payload: WHACK_HTML,
                                                    trusted_sources: []
                                                },
                                                __typename: 'GenAISingleLayoutViewModel'
                                            }
                                        }
                                    ]
                                })
                            ).toString('base64')
                        },
                        contextInfo: {
                            forwardingScore: 1,
                            isForwarded: true,
                            forwardOrigin: 4
                        }
                    }
                }
            }
        },
        {}
    )
}
handler.help = ['topos']
handler.tags = ['game']
handler.command = ['topos']
export default handler
