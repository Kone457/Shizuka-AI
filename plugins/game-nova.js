import crypto from 'crypto'

const NOVA_HTML = `
<div id="nvBox" style="width:100%;height:600px;background:#05030f;position:relative;overflow:hidden;font-family:'Trebuchet MS','Segoe UI',sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;">
<canvas id="nvC" width="360" height="600" style="width:100%;height:100%;display:block;"></canvas>
<button id="nvBomb" style="position:absolute;right:12px;bottom:80px;width:60px;height:60px;border-radius:50%;border:2px solid #ff9a3c;background:radial-gradient(circle at 35% 30%,#ffb55a,#c2410c 70%);color:#fff;font-size:24px;cursor:pointer;display:none;z-index:8;box-shadow:0 0 18px rgba(255,150,40,0.7);touch-action:none;">💣<span id="nvBn" style="position:absolute;top:-4px;right:-4px;background:#111;border:1px solid #ff9a3c;border-radius:10px;font-size:12px;padding:1px 6px;font-weight:bold;">2</span></button>
<button id="nvMute" style="position:absolute;right:8px;top:50px;width:32px;height:32px;border-radius:50%;border:1px solid #4a3a8a;background:rgba(20,10,50,0.7);color:#fff;font-size:15px;cursor:pointer;display:none;z-index:6;">🔊</button>
<style>.nvK{width:46px;height:46px;border-radius:14px;border:2px solid rgba(25,242,255,0.7);background:rgba(10,20,60,0.55);color:#19f2ff;font-size:22px;font-weight:900;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;box-shadow:0 0 12px rgba(25,242,255,0.35);padding:0;}.nvK:active,.nvK.on{background:rgba(25,242,255,0.45);color:#fff;transform:scale(0.94);}</style>
<div id="nvPad" style="position:absolute;left:8px;bottom:14px;display:none;gap:6px;z-index:6;">
<button class="nvK" data-k="l">◀</button><button class="nvK" data-k="u">▲</button><button class="nvK" data-k="d">▼</button><button class="nvK" data-k="r">▶</button>
</div>
<div id="nvUI" style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;background:radial-gradient(circle at 50% 40%,rgba(60,20,120,0.55),rgba(3,1,12,0.95));z-index:10;padding:20px;box-sizing:border-box;">
<div style="font-size:54px;margin-bottom:4px;filter:drop-shadow(0 0 14px #0ff);">🚀</div>
<h1 style="margin:0 0 6px;font-size:40px;letter-spacing:6px;font-weight:900;text-align:center;color:#fff;text-shadow:0 0 12px #0ff,0 0 30px #08f,0 0 50px #f0f;font-family:Impact,'Arial Black',sans-serif;">NEON NOVA</h1>
<p style="color:#a9b8ff;margin:0 0 22px;font-size:13px;text-align:center;line-height:1.8;">Arrastra el dedo para mover tu nave<br>Dispara automático · Encadena combos<br>Recoge poderes ✦ y derrota a los jefes</p>
<button id="nvSB" style="padding:15px 42px;background:linear-gradient(180deg,#19f2ff,#2563eb);border:2px solid #fff;border-radius:40px;color:#04122e;font-size:16px;font-weight:900;cursor:pointer;letter-spacing:3px;box-shadow:0 0 25px rgba(25,242,255,0.7);">DESPEGAR</button>
<div id="nvHi" style="margin-top:16px;color:#f0f;font-size:12px;letter-spacing:2px;"></div>
</div>
</div>
<script>
(function(){
var c=document.getElementById('nvC'),ctx=c.getContext('2d');
var ui=document.getElementById('nvUI'),sb=document.getElementById('nvSB'),bb=document.getElementById('nvBomb'),bn=document.getElementById('nvBn'),mb=document.getElementById('nvMute'),box=document.getElementById('nvBox'),hiT=document.getElementById('nvHi');
var W=360,H=600;
var dp=document.getElementById('nvPad');
var hi=0;try{hi=parseInt(localStorage.getItem('nv_hi')||'0')||0;}catch(e){}
hiT.innerText=hi>0?'RECORD: '+hi:'';
var ac=null,mute=false;
function snd(fr,d,ty,v,sl){
if(mute)return;
try{
if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();
var o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;
o.type=ty||'square';o.frequency.setValueAtTime(fr,n);
if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(20,sl),n+d);
g.gain.setValueAtTime(v||0.04,n);g.gain.exponentialRampToValueAtTime(0.0001,n+d);
o.connect(g);g.connect(ac.destination);o.start();o.stop(n+d);
}catch(e){}
}
var state='menu',t=0,f=1,last=0,shake=0,flash=0;
var P,bullets,eb,enemies,parts,pups,rings,texts,stars;
var score,combo,comboT,wave,left,spT,gap,banner,bannerT,kills,dieT;
var kx=0,ky=0,ptr=null,keys={};
stars=[];
for(var i=0;i<120;i++)stars.push({x:Math.random()*W,y:Math.random()*H,z:0.3+Math.random()*1.7,c:Math.random()});
function reset(){
P={x:W/2,y:H-110,tx:W/2,ty:H-110,hp:3,inv:90,shield:0,triple:0,rapid:0,fire:0,bombs:2};
bullets=[];eb=[];enemies=[];parts=[];pups=[];rings=[];texts=[];
score=0;combo=0;comboT=0;wave=0;left=0;spT=0;gap=60;banner=0;bannerT='';kills=0;dieT=0;shake=0;flash=0;
bn.innerText=P.bombs;
}
reset();
function spark(x,y,col,n,sp){
for(var i=0;i<n;i++){var a=Math.random()*6.283,s=Math.random()*(sp||5)+0.5;
parts.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:1,dl:0.015+Math.random()*0.03,c:col,s:1+Math.random()*3});}
}
function ring(x,y,mr,col){rings.push({x:x,y:y,r:4,mr:mr,c:col,l:1});}
function txt(x,y,s,col){texts.push({x:x,y:y,t:s,c:col,l:1});}
function shootE(x,y,a,sp,col){eb.push({x:x+0,y:y+0,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,c:col});}
function mult(){return Math.min(8,1+Math.floor(combo/5));}
function spawnEnemy(){
var r=Math.random(),ty='drone';
if(wave>=4&&r>0.82)ty='tank';
else if(wave>=3&&r>0.66)ty='kami';
else if(wave>=2&&r>0.4)ty='zig';
var e={type:ty,x:30+Math.random()*(W-60),y:-30,t:Math.random()*100,dead:false,hit:0,cd:60+Math.random()*80,vx:0};
if(ty=='drone'){e.hp=1;e.r=14;e.pts=100;e.vy=1.3+wave*0.07;}
if(ty=='zig'){e.hp=2;e.r=15;e.pts=180;e.vy=1.1+wave*0.05;e.vx=(Math.random()<0.5?-1:1)*2;}
if(ty=='tank'){e.hp=6+Math.floor(wave/3);e.r=23;e.pts=400;e.vy=0.6;}
if(ty=='kami'){e.hp=1;e.r=12;e.pts=150;e.vy=2;e.x=Math.random()*W;}
e.mhp=e.hp;
enemies.push(e);
}
function spawnBoss(){
var hp=50+wave*8;
enemies.push({type:'boss',x:W/2,y:-80,hp:hp,mhp:hp,r:42,pts:5000,t:0,cd:80,ph:0,rot:0,dead:false,hit:0,vx:0,vy:0});
snd(110,0.8,'sawtooth',0.08,60);
}
function nextWave(){
wave++;banner=130;
if(wave%5==0){bannerT='⚠ JEFE ⚠';left=0;spawnBoss();}
else{bannerT='OLEADA '+wave;left=5+wave*2;spT=20;}
snd(440,0.25,'triangle',0.05,880);
}
function drop(x,y,force){
if(!force&&Math.random()>0.13)return;
var k=['T','S','R','B','H'],w=[3,3,3,2,1.5],sum=12.5,r=Math.random()*sum,i=0;
while(i<4&&r>w[i]){r-=w[i];i++;}
pups.push({x:x,y:y,k:k[i],t:0});
}
function kill(e){
e.dead=true;kills++;
var col=e.type=='boss'?'#f0f':e.type=='tank'?'#f44':e.type=='zig'?'#fa0':e.type=='kami'?'#6f6':'#c6f';
spark(e.x,e.y,col,e.type=='boss'?90:20,e.type=='boss'?9:5);
spark(e.x,e.y,'#fff',8,4);
ring(e.x,e.y,e.type=='boss'?160:50,col);
combo++;comboT=150;
var pts=e.pts*mult();score+=pts;
txt(e.x,e.y-10,'+'+pts,'#ff0');
if(e.type=='boss'){
shake=30;flash=1;drop(e.x,e.y,true);drop(e.x-30,e.y,true);drop(e.x+30,e.y,true);
if(P.hp<5)P.hp++;
eb=[];snd(80,1,'sawtooth',0.1,30);
}else{shake=Math.max(shake,e.type=='tank'?9:4);drop(e.x,e.y,false);snd(240,0.2,'sawtooth',0.05,50);}
}
function dmg(e,n){
e.hp-=n;e.hit=4;
if(e.hp<=0)kill(e);else snd(300,0.04,'square',0.02,200);
}
function hurt(){
if(P.inv>0||state!='play')return;
if(P.shield>0){P.shield=0;P.inv=70;ring(P.x,P.y,70,'#4af');shake=8;snd(500,0.3,'triangle',0.06,100);return;}
P.hp--;P.inv=130;shake=18;combo=0;flash=0.6;
spark(P.x,P.y,'#f55',25,6);ring(P.x,P.y,80,'#f55');
snd(150,0.4,'sawtooth',0.08,40);
if(P.hp<=0)die();
}
function bomb(){
if(state!='play'||P.bombs<=0)return;
P.bombs--;bn.innerText=P.bombs;
eb=[];shake=26;flash=1;
ring(P.x,P.y,520,'#fa4');ring(P.x,P.y,360,'#fff');
for(var i=0;i<enemies.length;i++){var e=enemies[i];if(e.type=='boss'){dmg(e,22);}else{dmg(e,12);}}
spark(P.x,P.y,'#fa4',60,10);
snd(70,0.9,'sawtooth',0.1,25);
}
function die(){
state='dying';dieT=0;
spark(P.x,P.y,'#0ff',70,9);spark(P.x,P.y,'#fff',30,7);spark(P.x,P.y,'#f0f',30,8);
ring(P.x,P.y,200,'#0ff');shake=35;flash=1;
snd(100,1.2,'sawtooth',0.1,20);
bb.style.display='none';dp.style.display='none';keys={};
}
function showOver(){
if(score>hi){hi=score;try{localStorage.setItem('nv_hi',hi);}catch(e){}}
ui.style.display='flex';
ui.querySelector('h1').innerText='GAME OVER';
ui.querySelector('p').innerHTML='<b style="color:#ff0;font-size:20px">'+score+' puntos</b><br><span style="color:#0ff">Oleada alcanzada: '+wave+'</span><br><span style="color:#6f6">Enemigos destruidos: '+kills+'</span><br><span style="color:#f0f">Record: '+hi+'</span><br><br>'+(score>40000?'Leyenda galactica 🏆':score>15000?'Gran piloto 🌟':score>5000?'Buen vuelo 🚀':'El espacio es duro, reintenta');
sb.innerText='REINTENTAR';
hiT.innerText='';
mb.style.display='none';
}
function start(){
reset();state='play';ui.style.display='none';bb.style.display='block';mb.style.display='block';dp.style.display='flex';keys={};
snd(300,0.3,'triangle',0.05,900);
}
function updatePlay(){
if(P.inv>0)P.inv-=f;
if(P.triple>0)P.triple-=f;
if(P.rapid>0)P.rapid-=f;
if(comboT>0){comboT-=f;if(comboT<=0)combo=0;}
if(keys.l)P.tx-=6*f;if(keys.r)P.tx+=6*f;if(keys.u)P.ty-=6*f;if(keys.d)P.ty+=6*f;
P.tx=Math.max(18,Math.min(W-18,P.tx));P.ty=Math.max(60,Math.min(H-90,P.ty));
P.x+=(P.tx-P.x)*0.28*f;P.y+=(P.ty-P.y)*0.28*f;
P.fire-=f;
if(P.fire<=0){
P.fire=P.rapid>0?5:8;
bullets.push({x:P.x,y:P.y-20,vx:0,vy:-12});
if(P.triple>0){bullets.push({x:P.x-9,y:P.y-12,vx:-2.4,vy:-11.5});bullets.push({x:P.x+9,y:P.y-12,vx:2.4,vy:-11.5});}
snd(900,0.05,'square',0.012,450);
}
if(left>0){spT-=f;if(spT<=0){spawnEnemy();left--;spT=Math.max(16,55-wave*2.5);}}
else if(enemies.length==0){gap-=f;if(gap<=0){nextWave();gap=80;}}
else gap=80;
if(banner>0)banner-=f;
for(var i=bullets.length-1;i>=0;i--){var b=bullets[i];b.x+=b.vx*f;b.y+=b.vy*f;if(b.y<-20||b.x<-20||b.x>W+20)bullets.splice(i,1);}
for(i=eb.length-1;i>=0;i--){var q=eb[i];q.x+=q.vx*f;q.y+=q.vy*f;
if(q.y>H+20||q.y<-30||q.x<-20||q.x>W+20){eb.splice(i,1);continue;}
var dx=q.x-P.x,dy=q.y-P.y;
if(dx*dx+dy*dy<64){eb.splice(i,1);hurt();}
}
for(i=0;i<enemies.length;i++){
var e=enemies[i];e.t+=f;if(e.hit>0)e.hit-=f;
if(e.type=='drone'){e.y+=e.vy*f;e.x+=Math.sin(e.t*0.05)*1.6*f;e.cd-=f;
if(wave>=3&&e.cd<=0&&e.y>0&&e.y<H*0.6){e.cd=140;shootE(e.x,e.y,1.5708,3,'#f6f');}}
else if(e.type=='zig'){e.y+=e.vy*f;e.x+=e.vx*f;if(e.x<20||e.x>W-20)e.vx*=-1;e.cd-=f;
if(e.cd<=0&&e.y>0&&e.y<H*0.6){e.cd=110;shootE(e.x,e.y,Math.atan2(P.y-e.y,P.x-e.x),3.2,'#fa0');}}
else if(e.type=='tank'){e.y+=e.vy*f;if(e.y>110)e.y-=e.vy*f*0.85;e.x+=Math.sin(e.t*0.02)*0.8*f;e.cd-=f;
if(e.cd<=0&&e.y>0){e.cd=95;for(var k=-1;k<=1;k++)shootE(e.x,e.y+10,1.5708+k*0.28,3,'#f55');snd(200,0.1,'square',0.02,120);}}
else if(e.type=='kami'){var a=Math.atan2(P.y-e.y,P.x-e.x);e.vx+=(Math.cos(a)*3.2-e.vx)*0.04*f;e.vy+=(Math.sin(a)*3.2-e.vy)*0.04*f;if(e.y<40)e.vy+=0.3*f;e.x+=e.vx*f;e.y+=e.vy*f;e.ang=Math.atan2(e.vy,e.vx);}
else if(e.type=='boss'){
if(e.y<110)e.y+=1.2*f;
else{e.x=W/2+Math.sin(e.t*0.02)*115;e.cd-=f;
if(e.cd<=0){e.ph=(e.ph+1)%3;
if(e.ph==0){for(var j=0;j<18;j++)shootE(e.x,e.y,j/18*6.283+e.rot,2.5,'#f0f');e.rot+=0.17;e.cd=70;}
else if(e.ph==1){for(var j2=-3;j2<=3;j2++)shootE(e.x,e.y+25,1.5708+j2*0.2,3.4,'#ff0');e.cd=48;}
else{var aa=Math.atan2(P.y-e.y,P.x-e.x);for(var j3=-1;j3<=1;j3++)shootE(e.x,e.y+20,aa+j3*0.12,4,'#0ff');e.cd=34;}
snd(180,0.15,'sawtooth',0.04,90);}}}
if(e.y>H+50&&e.type!='boss')e.dead=true;
var dx2=e.x-P.x,dy2=e.y-P.y,rr=e.r+10;
if(!e.dead&&dx2*dx2+dy2*dy2<rr*rr){hurt();if(e.type=='kami'||e.type=='drone'){e.hp=0;kill(e);}}
}
for(i=0;i<bullets.length;i++){
var bl=bullets[i];
for(var m=0;m<enemies.length;m++){
var en=enemies[m];if(en.dead||en.y<-10)continue;
var ex=bl.x-en.x,ey=bl.y-en.y,r2=en.r+4;
if(ex*ex+ey*ey<r2*r2){bl.y=-999;spark(bl.x,bl.y>-900?bl.y:en.y,'#fff',3,3);dmg(en,1);break;}
}
}
enemies=enemies.filter(function(x){return !x.dead;});
bullets=bullets.filter(function(x){return x.y>-100;});
for(i=pups.length-1;i>=0;i--){
var p=pups[i];p.y+=1.6*f;p.t+=f;
if(p.y>H+20){pups.splice(i,1);continue;}
var px=p.x-P.x,py=p.y-P.y;
if(px*px+py*py<700){
pups.splice(i,1);snd(600,0.2,'triangle',0.06,1400);ring(p.x,p.y,50,'#fff');
if(p.k=='T'){P.triple=900;txt(p.x,p.y,'TRIPLE','#ff0');}
else if(p.k=='S'){P.shield=1;txt(p.x,p.y,'ESCUDO','#4af');}
else if(p.k=='R'){P.rapid=900;txt(p.x,p.y,'RAFAGA','#6f6');}
else if(p.k=='B'){if(P.bombs<5)P.bombs++;bn.innerText=P.bombs;txt(p.x,p.y,'+BOMBA','#fa4');}
else{if(P.hp<5)P.hp++;txt(p.x,p.y,'+VIDA','#f6a');}
}
}
}
function update(){
var sp=state=='play'?1:0.45;
for(var i=0;i<stars.length;i++){var s=stars[i];s.y+=s.z*1.6*f*sp;if(s.y>H){s.y=-2;s.x=Math.random()*W;}}
if(state=='play')updatePlay();
if(state=='dying'){dieT+=f;if(dieT>90){state='over';showOver();}}
for(i=parts.length-1;i>=0;i--){var p=parts[i];p.x+=p.vx*f;p.y+=p.vy*f;p.vx*=0.97;p.vy*=0.97;p.l-=p.dl*f;if(p.l<=0)parts.splice(i,1);}
for(i=rings.length-1;i>=0;i--){var r=rings[i];r.r+=(r.mr-r.r)*0.12*f+1;r.l-=0.04*f;if(r.l<=0)rings.splice(i,1);}
for(i=texts.length-1;i>=0;i--){var x=texts[i];x.y-=0.8*f;x.l-=0.02*f;if(x.l<=0)texts.splice(i,1);}
if(shake>0){shake*=Math.pow(0.9,f);if(shake<0.3)shake=0;}
if(flash>0)flash=Math.max(0,flash-0.04*f);
}
function glowPath(col,bl){ctx.shadowBlur=bl||14;ctx.shadowColor=col;}
function drawBG(){
var g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#05030f');g.addColorStop(0.6,'#0d0723');g.addColorStop(1,'#1a0a35');
ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
var o=[[80,0.15,'rgba(120,40,220,0.20)',200],[290,0.3,'rgba(0,160,255,0.14)',220],[180,0.5,'rgba(255,40,160,0.10)',200]];
for(var i=0;i<o.length;i++){
var yy=((t*0.25*(0.6+i*0.4)+o[i][1]*H*2)%(H+400))-200;
var rg=ctx.createRadialGradient(o[i][0],yy,0,o[i][0],yy,o[i][3]);
rg.addColorStop(0,o[i][2]);rg.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);
}
for(i=0;i<stars.length;i++){
var s=stars[i];ctx.globalAlpha=0.35+s.z*0.35;
ctx.fillStyle=s.c<0.2?'#9cf':s.c<0.35?'#fcf':'#fff';
var len=state=='play'?s.z*2.2:1;
ctx.fillRect(s.x,s.y,s.z>1.2?2:1,len+1);
}
ctx.globalAlpha=1;
}
function drawShip(){
if(state!='play'&&state!='menu')return;
if(state=='menu')return;
if(P.inv>0&&Math.floor(t/4)%2==0)return;
ctx.save();ctx.translate(P.x,P.y);
var tilt=(P.tx-P.x)*0.012;ctx.rotate(Math.max(-0.35,Math.min(0.35,tilt)));
var fl=10+Math.random()*9+(P.rapid>0?5:0);
var g=ctx.createLinearGradient(0,12,0,12+fl*1.4);
g.addColorStop(0,'#fff');g.addColorStop(0.35,'#0ff');g.addColorStop(1,'rgba(0,80,255,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-6,12);ctx.lineTo(0,12+fl*1.5);ctx.lineTo(6,12);ctx.fill();
glowPath('#0ff',20);
var bg=ctx.createLinearGradient(-18,0,18,0);bg.addColorStop(0,'#5a6cff');bg.addColorStop(0.5,'#eaf6ff');bg.addColorStop(1,'#5a6cff');
ctx.fillStyle=bg;
ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(7,0);ctx.lineTo(19,15);ctx.lineTo(7,11);ctx.lineTo(0,15);ctx.lineTo(-7,11);ctx.lineTo(-19,15);ctx.lineTo(-7,0);ctx.closePath();ctx.fill();
ctx.shadowBlur=0;
ctx.fillStyle='#f0f';ctx.fillRect(-16,12,5,2);ctx.fillRect(11,12,5,2);
ctx.fillStyle='#06224f';ctx.beginPath();ctx.ellipse(0,-4,3.5,7,0,0,6.283);ctx.fill();
ctx.fillStyle='rgba(80,220,255,0.8)';ctx.beginPath();ctx.ellipse(-0.5,-6,1.5,3.5,0,0,6.283);ctx.fill();
if(P.shield>0){
ctx.strokeStyle='rgba(80,170,255,'+(0.55+Math.sin(t*0.2)*0.25)+')';ctx.lineWidth=2.5;glowPath('#4af',16);
ctx.beginPath();ctx.arc(0,0,27,0,6.283);ctx.stroke();ctx.shadowBlur=0;
ctx.fillStyle='rgba(80,170,255,0.12)';ctx.fill();
}
ctx.restore();
}
function drawEnemy(e){
ctx.save();ctx.translate(e.x,e.y);
var col=e.hit>0?'#fff':null;
if(e.type=='drone'){
var c1=col||'#c06bff';glowPath(c1,14);ctx.fillStyle=c1;
ctx.beginPath();ctx.moveTo(0,15);ctx.lineTo(14,-10);ctx.lineTo(0,-4);ctx.lineTo(-14,-10);ctx.closePath();ctx.fill();
ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.fillRect(-2,-3,4,6);
}else if(e.type=='zig'){
var c2=col||'#ffa31a';glowPath(c2,14);ctx.fillStyle=c2;ctx.rotate(Math.sin(e.t*0.1)*0.3);
ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(15,0);ctx.lineTo(0,16);ctx.lineTo(-15,0);ctx.closePath();ctx.fill();
ctx.shadowBlur=0;ctx.fillStyle='#400';ctx.beginPath();ctx.arc(0,0,5,0,6.283);ctx.fill();
}else if(e.type=='tank'){
var c3=col||'#ff4d4d';glowPath(c3,16);ctx.fillStyle=c3;
ctx.beginPath();for(var i=0;i<6;i++){var a=i/6*6.283+0.52;ctx.lineTo(Math.cos(a)*24,Math.sin(a)*24);}ctx.closePath();ctx.fill();
ctx.shadowBlur=0;ctx.fillStyle='#300';ctx.beginPath();ctx.arc(0,0,11,0,6.283);ctx.fill();
ctx.fillStyle='#f55';ctx.beginPath();ctx.arc(0,0,5+Math.sin(e.t*0.2)*1.5,0,6.283);ctx.fill();
ctx.fillStyle='#222';ctx.fillRect(-18,-30,36,4);ctx.fillStyle='#f55';ctx.fillRect(-18,-30,36*e.hp/e.mhp,4);
}else if(e.type=='kami'){
var c4=col||'#5dff6a';glowPath(c4,14);ctx.fillStyle=c4;ctx.rotate((e.ang||1.57)-1.5708);
ctx.beginPath();ctx.moveTo(0,16);ctx.lineTo(7,-2);ctx.lineTo(13,-12);ctx.lineTo(0,-6);ctx.lineTo(-13,-12);ctx.lineTo(-7,-2);ctx.closePath();ctx.fill();
}else if(e.type=='boss'){
var c5=col||'#ff2bd6';glowPath(c5,26);
ctx.rotate(Math.sin(e.t*0.03)*0.05);
var bg2=ctx.createLinearGradient(-45,0,45,0);bg2.addColorStop(0,'#7a1066');bg2.addColorStop(0.5,col||'#ff5fe5');bg2.addColorStop(1,'#7a1066');
ctx.fillStyle=bg2;
ctx.beginPath();ctx.moveTo(0,40);ctx.lineTo(18,28);ctx.lineTo(46,34);ctx.lineTo(52,-4);ctx.lineTo(28,-30);ctx.lineTo(0,-22);ctx.lineTo(-28,-30);ctx.lineTo(-52,-4);ctx.lineTo(-46,34);ctx.lineTo(-18,28);ctx.closePath();ctx.fill();
ctx.shadowBlur=0;
ctx.fillStyle='#1a0020';ctx.beginPath();ctx.arc(0,0,17,0,6.283);ctx.fill();
var pu=0.6+Math.sin(e.t*0.15)*0.4;
ctx.fillStyle='rgba(255,60,60,'+pu+')';ctx.beginPath();ctx.arc(0,0,9,0,6.283);ctx.fill();
ctx.fillStyle='#fff';ctx.fillRect(-38,10,10,4);ctx.fillRect(28,10,10,4);
}
ctx.restore();
}
function drawPup(p){
var cols={T:'#ffe14d',S:'#4aa8ff',R:'#5dff6a',B:'#ff9a3c',H:'#ff6fae'};
var ico={T:'III',S:'O',R:'>>',B:'*',H:'+'};
ctx.save();ctx.translate(p.x,p.y+Math.sin(p.t*0.1)*3);
glowPath(cols[p.k],18);ctx.strokeStyle=cols[p.k];ctx.lineWidth=2.5;ctx.fillStyle='rgba(10,5,30,0.85)';
ctx.beginPath();ctx.arc(0,0,13,0,6.283);ctx.fill();ctx.stroke();ctx.shadowBlur=0;
ctx.fillStyle=cols[p.k];ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ico[p.k],0,1);
ctx.restore();
}
function drawHUD(){
ctx.textBaseline='top';
ctx.fillStyle='rgba(8,4,28,0.55)';ctx.fillRect(0,0,W,46);
ctx.textAlign='left';ctx.font='bold 10px monospace';ctx.fillStyle='#8fa';ctx.fillText('PUNTOS',10,6);
ctx.font='bold 20px monospace';ctx.fillStyle='#fff';ctx.fillText(String(score),10,19);
ctx.textAlign='center';ctx.font='bold 10px monospace';ctx.fillStyle='#fa4';ctx.fillText('OLEADA',W/2,6);
ctx.font='bold 20px monospace';ctx.fillStyle='#fff';ctx.fillText(String(Math.max(1,wave)),W/2,19);
ctx.textAlign='right';ctx.font='bold 10px monospace';ctx.fillStyle='#f6a';ctx.fillText('VIDAS',W-10,6);
ctx.font='16px sans-serif';var h='';for(var i=0;i<P.hp;i++)h+='\u2764';ctx.fillStyle='#ff4d6d';ctx.fillText(h,W-10,21);
if(combo>=3){
var m=mult();ctx.textAlign='left';
ctx.font='bold '+(16+Math.min(10,m*1.5))+'px Impact,sans-serif';ctx.fillStyle='#ff0';glowPath('#f80',12);
ctx.fillText('x'+m+'  COMBO '+combo,10,52);ctx.shadowBlur=0;
ctx.fillStyle='#331';ctx.fillRect(10,78,90,4);ctx.fillStyle='#fa0';ctx.fillRect(10,78,90*Math.max(0,comboT)/150,4);
}
var yy=H-84;ctx.textAlign='center';ctx.font='bold 10px monospace';
if(P.triple>0){ctx.fillStyle='#ffe14d';ctx.fillRect(W/2-60,yy,50*P.triple/900,4);ctx.fillText('TRIPLE',W/2-35,yy-12);}
if(P.rapid>0){ctx.fillStyle='#5dff6a';ctx.fillRect(W/2+10,yy,50*P.rapid/900,4);ctx.fillText('RAFAGA',W/2+35,yy-12);}
for(var j=0;j<enemies.length;j++){
var e=enemies[j];
if(e.type=='boss'){
ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(40,52,W-80,10);
var gr=ctx.createLinearGradient(40,0,W-40,0);gr.addColorStop(0,'#f0f');gr.addColorStop(1,'#f44');
ctx.fillStyle=gr;ctx.fillRect(42,54,(W-84)*Math.max(0,e.hp)/e.mhp,6);
ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.strokeRect(40,52,W-80,10);
}
}
}
function render(){
var sx=0,sy=0;
if(shake>0){sx=(Math.random()-0.5)*shake;sy=(Math.random()-0.5)*shake;}
ctx.setTransform(1,0,0,1,sx,sy);
drawBG();
ctx.setTransform(1,0,0,1,sx,sy);
for(var i=0;i<pups.length;i++)drawPup(pups[i]);
for(i=0;i<enemies.length;i++)drawEnemy(enemies[i]);
ctx.globalCompositeOperation='lighter';
for(i=0;i<bullets.length;i++){
var b=bullets[i];glowPath('#0ff',10);
var bg=ctx.createLinearGradient(0,b.y-12,0,b.y+8);bg.addColorStop(0,'rgba(255,255,255,1)');bg.addColorStop(1,'rgba(0,200,255,0)');
ctx.fillStyle=bg;ctx.fillRect(b.x-2,b.y-12,4,20);
}
for(i=0;i<eb.length;i++){
var q=eb[i];glowPath(q.c,12);ctx.fillStyle=q.c;ctx.beginPath();ctx.arc(q.x,q.y,5,0,6.283);ctx.fill();
ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(q.x,q.y,2,0,6.283);ctx.fill();
}
ctx.shadowBlur=0;
for(i=0;i<parts.length;i++){var p=parts[i];ctx.globalAlpha=Math.max(0,p.l);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.s*p.l+0.5,0,6.283);ctx.fill();}
ctx.globalAlpha=1;
for(i=0;i<rings.length;i++){var r=rings[i];ctx.globalAlpha=Math.max(0,r.l);ctx.strokeStyle=r.c;ctx.lineWidth=3*r.l+1;ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,6.283);ctx.stroke();}
ctx.globalAlpha=1;
ctx.globalCompositeOperation='source-over';
drawShip();
for(i=0;i<texts.length;i++){var x=texts[i];ctx.globalAlpha=Math.max(0,x.l);ctx.font='bold 16px Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.strokeText(x.t,x.x,x.y);ctx.fillStyle=x.c;ctx.fillText(x.t,x.x,x.y);}
ctx.globalAlpha=1;
if(state=='play'||state=='dying')drawHUD();
if(banner>0&&state=='play'){
var al=Math.min(1,banner/30,(130-banner)/20+0.1);
ctx.globalAlpha=Math.max(0,Math.min(1,al));ctx.textAlign='center';ctx.textBaseline='middle';
ctx.font='900 38px Impact,sans-serif';glowPath('#0ff',24);ctx.fillStyle='#fff';ctx.fillText(bannerT,W/2,H*0.32);
ctx.shadowBlur=0;ctx.globalAlpha=1;
}
if(flash>0){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(255,255,255,'+(flash*0.55)+')';ctx.fillRect(0,0,W,H);}
if(P&&P.hp==1&&state=='play'){
ctx.setTransform(1,0,0,1,0,0);
var vg=ctx.createRadialGradient(W/2,H/2,H*0.35,W/2,H/2,H*0.75);
vg.addColorStop(0,'rgba(255,0,0,0)');vg.addColorStop(1,'rgba(255,0,60,'+(0.25+Math.sin(t*0.15)*0.1)+')');
ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
ctx.setTransform(1,0,0,1,0,0);
}
function loop(ts){
if(!last)last=ts;
var dt=Math.min(50,ts-last);last=ts;f=dt/16.67;t+=f;
update();render();
requestAnimationFrame(loop);
}
function pos(e){
var r=c.getBoundingClientRect();
return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};
}
box.addEventListener('pointerdown',function(e){
if(state!='play')return;
if(e.target===bb||bb.contains(e.target)||e.target===mb)return;
var p=pos(e);ptr=p;kx=P.tx-p.x;ky=P.ty-p.y;
try{box.setPointerCapture(e.pointerId);}catch(x){}
});
box.addEventListener('pointermove',function(e){
if(state!='play'||!ptr)return;
var p=pos(e);P.tx=p.x+kx;P.ty=p.y+ky;
});
function endPtr(){ptr=null;}
box.addEventListener('pointerup',endPtr);
box.addEventListener('pointercancel',endPtr);
bb.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();bomb();});
var pb=dp.querySelectorAll('button');
for(var qi=0;qi<pb.length;qi++){(function(b){
var k=b.getAttribute('data-k');
function dn(e){e.preventDefault();e.stopPropagation();keys[k]=true;b.classList.add('on');try{b.setPointerCapture(e.pointerId);}catch(x){}}
function up(e){e.preventDefault();e.stopPropagation();keys[k]=false;b.classList.remove('on');}
b.addEventListener('pointerdown',dn);
b.addEventListener('pointerup',up);
b.addEventListener('pointercancel',up);
b.addEventListener('lostpointercapture',up);
b.addEventListener('contextmenu',function(e){e.preventDefault();});
})(pb[qi]);}
mb.addEventListener('click',function(e){e.stopPropagation();mute=!mute;mb.innerText=mute?'🔇':'🔊';});
document.addEventListener('keydown',function(e){
var k=e.key;
if(k=='ArrowLeft'||k=='a'){keys.l=true;e.preventDefault();}
else if(k=='ArrowRight'||k=='d'){keys.r=true;e.preventDefault();}
else if(k=='ArrowUp'||k=='w'){keys.u=true;e.preventDefault();}
else if(k=='ArrowDown'||k=='s'){keys.d=true;e.preventDefault();}
else if(k==' '||k=='b'){bomb();e.preventDefault();}
});
document.addEventListener('keyup',function(e){
var k=e.key;
if(k=='ArrowLeft'||k=='a')keys.l=false;
else if(k=='ArrowRight'||k=='d')keys.r=false;
else if(k=='ArrowUp'||k=='w')keys.u=false;
else if(k=='ArrowDown'||k=='s')keys.d=false;
});
sb.addEventListener('click',start);
requestAnimationFrame(loop);
})();
</script>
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
                                messageText: '🚀 NEON NOVA'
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
                                                    payload: NOVA_HTML,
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
handler.help = ['nova']
handler.tags = ['game']
handler.command = ['nova']
export default handler
