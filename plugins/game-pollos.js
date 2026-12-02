import crypto from 'crypto'

const GAME_HTML = `
<div id="plBox" style="width:100%;height:600px;background:#050510;position:relative;overflow:hidden;font-family:'Trebuchet MS','Segoe UI',sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;">
<canvas id="plC" width="360" height="600" style="width:100%;height:100%;display:block;"></canvas>
<button id="plMis" style="position:absolute;right:12px;bottom:80px;width:60px;height:60px;border-radius:50%;border:2px solid #ff6a3c;background:radial-gradient(circle at 35% 30%,#ff9a5a,#b91c1c 70%);color:#fff;font-size:24px;cursor:pointer;display:none;z-index:8;box-shadow:0 0 18px rgba(255,90,40,0.75);touch-action:none;">🚀<span id="plMn" style="position:absolute;top:-4px;right:-4px;background:#111;border:1px solid #ff6a3c;border-radius:10px;font-size:12px;padding:1px 6px;font-weight:bold;">2</span></button>
<button id="plMute" style="position:absolute;right:8px;top:50px;width:32px;height:32px;border-radius:50%;border:1px solid #6a4a1a;background:rgba(40,20,5,0.7);color:#fff;font-size:15px;cursor:pointer;display:none;z-index:6;">🔊</button>
<style>.plK{width:46px;height:46px;border-radius:14px;border:2px solid rgba(255,190,40,0.8);background:rgba(50,25,5,0.55);color:#ffc233;font-size:22px;font-weight:900;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;box-shadow:0 0 12px rgba(255,170,30,0.35);padding:0;}.plK:active,.plK.on{background:rgba(255,170,30,0.5);color:#fff;transform:scale(0.94);}</style>
<div id="plPad" style="position:absolute;left:8px;bottom:14px;display:none;gap:6px;z-index:6;">
<button class="plK" data-k="l">◀</button><button class="plK" data-k="u">▲</button><button class="plK" data-k="d">▼</button><button class="plK" data-k="r">▶</button>
</div>
<div id="plUI" style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;background:radial-gradient(circle at 50% 40%,rgba(120,50,10,0.55),rgba(4,2,10,0.95));z-index:10;padding:20px;box-sizing:border-box;">
<div style="font-size:60px;margin-bottom:2px;filter:drop-shadow(0 0 16px #fa0);">🐔</div>
<h1 style="margin:0 0 8px;font-size:34px;line-height:1.05;letter-spacing:3px;font-weight:900;text-align:center;color:#ffd24a;text-shadow:0 0 14px #fa0,0 4px 0 #b91c1c,0 0 36px #f60;font-family:Impact,'Arial Black',sans-serif;">CHICKEN<br>INVADERS</h1>
<p style="color:#cdbb9a;margin:0 0 20px;font-size:13px;text-align:center;line-height:1.8;">Arrastra el dedo o usa las flechas<br>Dispara automático · Recoge 🍗 y regalos<br>Sobrevive a los meteoritos y al Pollo Jefe</p>
<button id="plSB" style="padding:15px 40px;background:linear-gradient(180deg,#ffd24a,#f0561a);border:2px solid #fff;border-radius:40px;color:#3a0a00;font-size:15px;font-weight:900;cursor:pointer;letter-spacing:2px;box-shadow:0 0 25px rgba(255,120,20,0.7);">SALVAR LA GALAXIA</button>
<div id="plHi" style="margin-top:16px;color:#ffb347;font-size:12px;letter-spacing:2px;"></div>
</div>
</div>
<script>
(function(){
var c=document.getElementById('plC'),ctx=c.getContext('2d');
var ui=document.getElementById('plUI'),sb=document.getElementById('plSB'),mb=document.getElementById('plMis'),mn=document.getElementById('plMn'),mu=document.getElementById('plMute'),dp=document.getElementById('plPad'),box=document.getElementById('plBox'),hiT=document.getElementById('plHi');
var W=360,H=600;
var hi=0;try{hi=parseInt(localStorage.getItem('pl_hi')||'0')||0;}catch(e){}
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
var state='menu',t=0,f=1,last=0,shake=0,flash=0,keys={},ptr=null,kx=0,ky=0;
var P,bl,eg,en,as,parts,rings,txts,gifts,legs,splats,stars=[];
var score,combo,comboT,wave,gap,banner,bannerT,kills,dieT,fo,pat,diveT,astLeft,astT;
for(var si=0;si<110;si++)stars.push({x:Math.random()*W,y:Math.random()*H,z:0.3+Math.random()*1.7,c:Math.random()});
var BC=['#4af','#0ff','#6f6','#ff0','#fa0','#f6f'];
function reset(){
P={x:W/2,y:H-120,tx:W/2,ty:H-120,hp:3,inv:90,shield:0,wl:1,fire:0,mis:2,legs:0};
bl=[];eg=[];en=[];as=[];parts=[];rings=[];txts=[];gifts=[];legs=[];splats=[];
score=0;combo=0;comboT=0;wave=0;gap=60;banner=0;bannerT='';kills=0;dieT=0;fo=0;pat=0;diveT=200;astLeft=0;astT=0;shake=0;flash=0;
mn.innerText=P.mis;
}
reset();
function mult(){return Math.min(5,1+Math.floor(combo/6));}
function spark(x,y,col,n,sp){for(var i=0;i<n;i++){var a=Math.random()*6.283,s=Math.random()*(sp||5)+0.5;parts.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:1,dl:0.015+Math.random()*0.03,c:col,s:1+Math.random()*3});}}
function feathers(x,y,n){for(var i=0;i<n;i++){parts.push({x:x,y:y,vx:(Math.random()-0.5)*5,vy:(Math.random()-0.7)*4,l:1,dl:0.006+Math.random()*0.008,ft:true,rot:Math.random()*6.28,vr:(Math.random()-0.5)*0.3,s:3+Math.random()*3});}}
function ring(x,y,mr,col){rings.push({x:x,y:y,r:4,mr:mr,c:col,l:1});}
function txt(x,y,s,col){txts.push({x:x,y:y,t:s,c:col,l:1});}
function egg(x,y,vx,vy){eg.push({x:x,y:y,vx:vx,vy:vy,rot:Math.random()*6.28});}
function genForm(){
pat=(wave+Math.floor(wave/5))%4;fo=0;
var list=[],i,R=Math.min(4,2+Math.floor(wave/4));
if(pat==0){for(var r=0;r<R;r++)for(var cc=0;cc<6;cc++)list.push({fx:W/2+(cc-2.5)*46,fy:80+r*42,ring:0});}
else if(pat==1){var vs=wave<4?1:2;for(var v=0;v<vs;v++)for(i=-4;i<=4;i++)list.push({fx:W/2+i*36,fy:70+(4-Math.abs(i))*24+v*52,ring:0});}
else if(pat==2){for(i=0;i<12;i++)list.push({ring:1,a:i/12*6.283,R:105});for(i=0;i<6;i++)list.push({ring:2,a:i/6*6.283,R:50});}
else{var rs=wave<4?1:2;for(var r2=0;r2<rs;r2++)for(i=0;i<9;i++)list.push({fx:30+i*37,fy:80+r2*50,ring:3,a:i*0.7+r2});}
for(i=0;i<list.length;i++){
var L=list[i],ty='n',rr=Math.random();
if(wave>=3&&rr>0.7)ty='b';else if(wave>=2&&rr>0.85)ty='r';
var hp=ty=='n'?1+Math.floor((wave-1)/4):ty=='r'?3+Math.floor(wave/3):2+Math.floor(wave/4);
en.push({type:ty,x:Math.random()*W,y:-40,fx:L.fx||0,fy:L.fy||0,ring:L.ring,a:L.a||0,R:L.R||0,hp:hp,mhp:hp,r:15,wing:Math.random()*6,hit:0,cd:100+Math.random()*250,mode:'enter',dead:false,delay:i*4,dt:0});
}
}
function spawnBoss(){
var hp=80+wave*12;
en.push({type:'boss',x:W/2,y:-90,hp:hp,mhp:hp,r:50,t:0,cd:80,ph:0,wing:0,hit:0,dead:false,delay:0,mode:'boss'});
snd(110,0.8,'sawtooth',0.08,60);
}
function spawnAst(){
var r=14+Math.random()*14,vt=[],n=9;
for(var i=0;i<n;i++)vt.push(0.75+Math.random()*0.35);
as.push({x:20+Math.random()*(W-40),y:-30,vx:(Math.random()-0.5)*1.3,vy:1.4+Math.random()*1.2+wave*0.05,r:r,hp:Math.ceil(r/9),rot:0,vr:(Math.random()-0.5)*0.08,vt:vt,dead:false});
}
function nextWave(){
wave++;banner=130;
if(wave%5==0){bannerT='JEFE POLLO';spawnBoss();}
else if(wave%5==4){bannerT='LLUVIA DE METEORITOS';astLeft=10+wave;astT=20;}
else{bannerT='OLEADA '+wave;genForm();}
snd(440,0.25,'triangle',0.05,880);
}
function dropGift(x,y){
var r=Math.random(),k=r<0.4?'W':r<0.65?'S':r<0.9?'M':'H';
gifts.push({x:x,y:y,k:k,t:0});
}
function killE(e){
e.dead=true;kills++;
var boss=e.type=='boss';
var col=e.type=='r'?'#ff7a6a':e.type=='b'?'#7ab8ff':'#fff';
feathers(e.x,e.y,boss?70:9);spark(e.x,e.y,boss?'#fa0':col,boss?80:14,boss?9:5);spark(e.x,e.y,'#ff0',boss?30:6,4);
ring(e.x,e.y,boss?170:50,boss?'#fa0':'#fff');
combo++;comboT=130;
var pts=(boss?5000:e.type=='r'?80:e.type=='b'?60:40)*mult();score+=pts;
txt(e.x,e.y-10,'+'+pts,'#ffd24a');
if(boss){
shake=30;flash=1;eg=[];
for(var i=0;i<10;i++)legs.push({x:e.x+(Math.random()-0.5)*90,y:e.y+(Math.random()-0.5)*40,vy:1+Math.random(),t:Math.random()*6});
dropGift(e.x-30,e.y);dropGift(e.x+30,e.y);
if(P.hp<5)P.hp++;
snd(80,1,'sawtooth',0.1,30);
}else{
shake=Math.max(shake,3);
if(Math.random()<0.28)legs.push({x:e.x,y:e.y,vy:1.2,t:Math.random()*6});
if(Math.random()<0.07)dropGift(e.x,e.y);
snd(720,0.18,'square',0.04,260);
}
}
function dmgE(e,n){
e.hp-=n;e.hit=4;
if(e.hp<=0)killE(e);else snd(300,0.04,'square',0.02,200);
}
function killA(a){
a.dead=true;score+=20*mult();
spark(a.x,a.y,'#c9a074',12,4);spark(a.x,a.y,'#fff',4,3);ring(a.x,a.y,a.r*2.2,'#c9a074');
if(a.r>20){for(var i=0;i<2;i++)as.push({x:a.x,y:a.y,vx:(i?1:-1)*(1+Math.random()),vy:a.vy*0.8,r:11,hp:1,rot:0,vr:(Math.random()-0.5)*0.12,vt:[1,0.9,1.1,0.85,1,1.1,0.9,1,0.95],dead:false});}
if(Math.random()<0.2)legs.push({x:a.x,y:a.y,vy:1.2,t:0});
snd(130,0.15,'sawtooth',0.04,50);
}
function hurt(){
if(P.inv>0||state!='play')return;
if(P.shield>0){P.shield=0;P.inv=70;ring(P.x,P.y,70,'#4af');shake=8;snd(500,0.3,'triangle',0.06,100);return;}
P.hp--;P.inv=130;shake=18;combo=0;flash=0.6;if(P.wl>1)P.wl--;
spark(P.x,P.y,'#f55',25,6);ring(P.x,P.y,80,'#f55');
snd(150,0.4,'sawtooth',0.08,40);
if(P.hp<=0)die();
}
function missile(){
if(state!='play'||P.mis<=0)return;
P.mis--;mn.innerText=P.mis;
eg=[];shake=26;flash=1;
ring(P.x,P.y,520,'#ff6a3c');ring(P.x,P.y,360,'#fff');
for(var i=0;i<en.length;i++){var e=en[i];if(e.delay>0||e.y<-20)continue;dmgE(e,e.type=='boss'?30:8);}
for(i=0;i<as.length;i++)if(!as[i].dead)killA(as[i]);
spark(P.x,P.y,'#fa4',60,10);
snd(70,0.9,'sawtooth',0.1,25);
}
function die(){
state='dying';dieT=0;
spark(P.x,P.y,'#ffb347',70,9);spark(P.x,P.y,'#fff',30,7);feathers(P.x,P.y,12);
ring(P.x,P.y,200,'#fa0');shake=35;flash=1;
snd(100,1.2,'sawtooth',0.1,20);
mb.style.display='none';dp.style.display='none';keys={};
}
function showOver(){
if(score>hi){hi=score;try{localStorage.setItem('pl_hi',hi);}catch(e){}}
ui.style.display='flex';
ui.querySelector('h1').innerHTML='GAME<br>OVER';
ui.querySelector('p').innerHTML='<b style="color:#ffd24a;font-size:20px">'+score+' puntos</b><br><span style="color:#fa4">Oleada alcanzada: '+wave+'</span><br><span style="color:#6f6">Pollos derrotados: '+kills+'</span><br><span style="color:#ff6">Record: '+hi+'</span><br><br>'+(score>40000?'Leyenda galáctica 🏆':score>15000?'Gran piloto 🌟':score>5000?'Buen vuelo 🚀':'Los pollos ganaron esta vez 🐔');
sb.innerText='REINTENTAR';hiT.innerText='';mu.style.display='none';
}
function start(){
reset();state='play';ui.style.display='none';mb.style.display='block';mu.style.display='block';dp.style.display='flex';keys={};
snd(300,0.3,'triangle',0.05,900);
}
function fireShot(){
var wl=P.wl;
function B(dx,vx,d){bl.push({x:P.x+dx,y:P.y-18,vx:vx,vy:-12,d:d||1});}
if(wl==1)B(0,0);
else if(wl==2){B(-7,0);B(7,0);}
else if(wl==3){B(0,0);B(-9,-1.8);B(9,1.8);}
else if(wl==4){B(-6,0);B(6,0);B(-12,-2);B(12,2);}
else if(wl==5){B(0,0,2);B(-9,-1.6);B(9,1.6);B(-16,-3.2);B(16,3.2);}
else{B(-5,0,2);B(5,0,2);B(-12,-1.8);B(12,1.8);B(-18,-3.4);B(18,3.4);}
P.fire=wl>=6?6:wl>=4?7:9;
snd(700+wl*60,0.05,'square',0.01,350);
}
function tgt(e){
var creep=Math.min(50,fo*0.015),x,y;
if(e.ring==0){x=e.fx+Math.sin(fo*0.025)*22;y=e.fy+creep+Math.sin(fo*0.04+e.fx*0.02)*4;}
else if(e.ring==1){var a=e.a+fo*0.012;x=W/2+Math.cos(a)*e.R;y=190+creep+Math.sin(a)*e.R*0.75;}
else if(e.ring==2){var a2=e.a-fo*0.02;x=W/2+Math.cos(a2)*e.R;y=190+creep+Math.sin(a2)*e.R*0.75;}
else{x=e.fx+Math.sin(fo*0.03+e.a)*18;y=e.fy+creep+Math.sin(fo*0.05+e.a)*24;}
return [x,y];
}
function updatePlay(){
fo+=f;
if(P.inv>0)P.inv-=f;
if(comboT>0){comboT-=f;if(comboT<=0)combo=0;}
if(keys.l)P.tx-=6*f;if(keys.r)P.tx+=6*f;if(keys.u)P.ty-=6*f;if(keys.d)P.ty+=6*f;
P.tx=Math.max(18,Math.min(W-18,P.tx));P.ty=Math.max(70,Math.min(H-90,P.ty));
P.x+=(P.tx-P.x)*0.28*f;P.y+=(P.ty-P.y)*0.28*f;
P.fire-=f;if(P.fire<=0)fireShot();
var alive=en.length+as.length;
if(astLeft>0){astT-=f;if(astT<=0){spawnAst();astLeft--;astT=Math.max(14,40-wave);}}
else if(alive==0){gap-=f;if(gap<=0){nextWave();gap=80;}}
else gap=80;
if(banner>0)banner-=f;
var i,j;
for(i=bl.length-1;i>=0;i--){var b=bl[i];b.x+=b.vx*f;b.y+=b.vy*f;if(b.y<-20||b.x<-20||b.x>W+20)bl.splice(i,1);}
for(i=eg.length-1;i>=0;i--){
var q=eg[i];q.x+=q.vx*f;q.y+=q.vy*f;q.rot+=0.08*f;
if(q.y>H-6){splats.push({x:q.x,l:1});eg.splice(i,1);continue;}
if(q.x<-20||q.x>W+20||q.y<-40){eg.splice(i,1);continue;}
var dx=q.x-P.x,dy=q.y-P.y;
if(dx*dx+dy*dy<190){eg.splice(i,1);spark(q.x,q.y,'#ffd',8,3);hurt();}
}
diveT-=f;
if(diveT<=0&&wave>=2){
var cand=[];for(i=0;i<en.length;i++)if(en[i].mode=='form')cand.push(en[i]);
if(cand.length){var d=cand[Math.floor(Math.random()*cand.length)];d.mode='dive';d.dt=0;snd(500,0.3,'square',0.03,900);}
diveT=Math.max(80,260-wave*10);
}
for(i=0;i<en.length;i++){
var e=en[i];
if(e.delay>0){e.delay-=f;continue;}
e.wing+=0.25*f;if(e.hit>0)e.hit-=f;
if(e.type=='boss'){
e.t+=f;
if(e.y<120)e.y+=1.2*f;
else{
e.x=W/2+Math.sin(e.t*0.02)*105;
var rage=e.hp<e.mhp*0.5?0.65:1;
e.cd-=f;
if(e.cd<=0){
e.ph=(e.ph+1)%3;
if(e.ph==0){for(j=-4;j<=4;j++)egg(e.x,e.y+40,j*0.7,3);e.cd=90*rage;}
else if(e.ph==1){for(j=0;j<14;j++){var an=j/14*6.283+e.t*0.01;egg(e.x,e.y+20,Math.cos(an)*2.6,Math.sin(an)*2.6);}e.cd=70*rage;}
else{var aa=Math.atan2(P.y-e.y,P.x-e.x);for(j=-1;j<=1;j++)egg(e.x,e.y+30,Math.cos(aa+j*0.14)*4,Math.sin(aa+j*0.14)*4);e.cd=45*rage;}
snd(180,0.15,'sawtooth',0.04,90);
}
}
}else if(e.mode=='enter'){
var tg=tgt(e);e.x+=(tg[0]-e.x)*0.07*f;e.y+=(tg[1]-e.y)*0.07*f;
if(Math.abs(tg[0]-e.x)+Math.abs(tg[1]-e.y)<10)e.mode='form';
}else if(e.mode=='form'){
var tg2=tgt(e);e.x=tg2[0];e.y=tg2[1];
e.cd-=f;
if(e.cd<=0&&e.y>0){
var base=Math.max(150,400-wave*20)*(e.type=='r'?0.6:1);
e.cd=base*(0.6+Math.random()*0.8);
var sp=2.6+wave*0.08;
if(e.type=='b'){egg(e.x-6,e.y+12,-0.6,sp);egg(e.x+6,e.y+12,0.6,sp);}
else egg(e.x,e.y+12,0,sp);
}
}else{
e.dt+=f;e.y+=3.4*f;e.x+=Math.sin(e.dt*0.09)*2.4*f+(P.x-e.x)*0.008*f;
if(e.y>H+30){e.mode='enter';e.y=-30;}
}
if(!e.dead){var ex=e.x-P.x,ey=e.y-P.y,rr=e.r+9;
if(ex*ex+ey*ey<rr*rr&&e.y>-10){hurt();if(e.type!='boss'){e.hp=0;killE(e);}}}
}
for(i=0;i<as.length;i++){
var a=as[i];a.x+=a.vx*f;a.y+=a.vy*f;a.rot+=a.vr*f;
if(a.x<a.r){a.x=a.r;a.vx=Math.abs(a.vx);}if(a.x>W-a.r){a.x=W-a.r;a.vx=-Math.abs(a.vx);}
if(a.y>H+40)a.dead=true;
if(!a.dead){var ax=a.x-P.x,ay=a.y-P.y,ar=a.r+9;if(ax*ax+ay*ay<ar*ar){hurt();killA(a);}}
}
for(i=0;i<bl.length;i++){
var bu=bl[i];
for(j=0;j<en.length;j++){
var ee=en[j];if(ee.dead||ee.delay>0||ee.y<-10)continue;
var bx=bu.x-ee.x,by=bu.y-ee.y,r2=ee.r+4;
if(bx*bx+by*by<r2*r2){spark(bu.x,bu.y,'#fff',3,3);var dd=bu.d;bu.y=-999;dmgE(ee,dd);break;}
}
if(bu.y<-900)continue;
for(j=0;j<as.length;j++){
var aa2=as[j];if(aa2.dead)continue;
var cx=bu.x-aa2.x,cy=bu.y-aa2.y,r3=aa2.r+3;
if(cx*cx+cy*cy<r3*r3){spark(bu.x,bu.y,'#fff',3,3);aa2.hp-=bu.d;bu.y=-999;if(aa2.hp<=0)killA(aa2);break;}
}
}
en=en.filter(function(x){return !x.dead;});
as=as.filter(function(x){return !x.dead;});
bl=bl.filter(function(x){return x.y>-100;});
for(i=gifts.length-1;i>=0;i--){
var g=gifts[i];g.y+=1.6*f;g.t+=f;
if(g.y>H+20){gifts.splice(i,1);continue;}
var gx=g.x-P.x,gy=g.y-P.y;
if(gx*gx+gy*gy<700){
gifts.splice(i,1);snd(600,0.2,'triangle',0.06,1400);ring(g.x,g.y,50,'#fff');
if(g.k=='W'){if(P.wl<6){P.wl++;txt(g.x,g.y,'ARMA NIVEL '+P.wl,'#fa0');}else{score+=500;txt(g.x,g.y,'+500','#fa0');}}
else if(g.k=='S'){P.shield=1;txt(g.x,g.y,'ESCUDO','#4af');}
else if(g.k=='M'){if(P.mis<6)P.mis++;mn.innerText=P.mis;txt(g.x,g.y,'+MISIL','#f66');}
else{if(P.hp<5)P.hp++;txt(g.x,g.y,'+VIDA','#f6a');}
}
}
for(i=legs.length-1;i>=0;i--){
var lg=legs[i];lg.y+=lg.vy*f;lg.t+=f;
if(lg.y>H+20){legs.splice(i,1);continue;}
var lx=lg.x-P.x,ly=lg.y-P.y;
if(lx*lx+ly*ly<600){
legs.splice(i,1);P.legs++;score+=25;snd(900,0.08,'triangle',0.04,1300);spark(lg.x,lg.y,'#ffb347',6,3);
if(P.legs%10==0){if(P.mis<6)P.mis++;mn.innerText=P.mis;txt(lg.x,lg.y,'+MISIL','#f66');ring(lg.x,lg.y,70,'#f66');}
else txt(lg.x,lg.y,'+25','#ffb347');
}
}
}
function update(){
var sp=state=='play'?1:0.45,i;
for(i=0;i<stars.length;i++){var s=stars[i];s.y+=s.z*1.6*f*sp;if(s.y>H){s.y=-2;s.x=Math.random()*W;}}
if(state=='play')updatePlay();
if(state=='dying'){dieT+=f;if(dieT>90){state='over';showOver();}}
for(i=parts.length-1;i>=0;i--){
var p=parts[i];p.x+=p.vx*f;p.y+=p.vy*f;
if(p.ft){p.vy+=0.04*f;p.vx*=0.985;p.vx+=Math.sin(t*0.1+p.rot)*0.06;p.rot+=p.vr*f;}else{p.vx*=0.97;p.vy*=0.97;}
p.l-=p.dl*f;if(p.l<=0)parts.splice(i,1);
}
for(i=rings.length-1;i>=0;i--){var r=rings[i];r.r+=(r.mr-r.r)*0.12*f+1;r.l-=0.04*f;if(r.l<=0)rings.splice(i,1);}
for(i=txts.length-1;i>=0;i--){var x=txts[i];x.y-=0.8*f;x.l-=0.02*f;if(x.l<=0)txts.splice(i,1);}
for(i=splats.length-1;i>=0;i--){splats[i].l-=0.004*f;if(splats[i].l<=0)splats.splice(i,1);}
if(shake>0){shake*=Math.pow(0.9,f);if(shake<0.3)shake=0;}
if(flash>0)flash=Math.max(0,flash-0.04*f);
}
function glow(col,bl2){ctx.shadowBlur=bl2||14;ctx.shadowColor=col;}
function drawBG(){
var g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#04030c');g.addColorStop(0.6,'#12081f');g.addColorStop(1,'#2a1005');
ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
var o=[[70,0.15,'rgba(200,80,20,0.16)',200],[290,0.3,'rgba(120,40,200,0.15)',220],[180,0.5,'rgba(255,170,40,0.09)',200]];
for(var i=0;i<o.length;i++){
var yy=((t*0.25*(0.6+i*0.4)+o[i][1]*H*2)%(H+400))-200;
var rg=ctx.createRadialGradient(o[i][0],yy,0,o[i][0],yy,o[i][3]);
rg.addColorStop(0,o[i][2]);rg.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);
}
for(i=0;i<stars.length;i++){
var s=stars[i];ctx.globalAlpha=0.35+s.z*0.35;
ctx.fillStyle=s.c<0.2?'#9cf':s.c<0.35?'#fdb':'#fff';
ctx.fillRect(s.x,s.y,s.z>1.2?2:1,(state=='play'?s.z*2.2:1)+1);
}
ctx.globalAlpha=1;
}
function drawChicken(x,y,s,col,wing,hit,boss){
ctx.save();ctx.translate(x,y);ctx.scale(s,s);
var fl=Math.sin(wing)*0.55,body=hit>0?'#fff':col,dark=hit>0?'#fff':shade(col);
ctx.fillStyle=dark;
ctx.save();ctx.translate(-12,2);ctx.rotate(-0.5-fl);ctx.beginPath();ctx.ellipse(-4,0,7,11,0,0,6.283);ctx.fill();ctx.restore();
ctx.save();ctx.translate(12,2);ctx.rotate(0.5+fl);ctx.beginPath();ctx.ellipse(4,0,7,11,0,0,6.283);ctx.fill();ctx.restore();
ctx.fillStyle='#ff9a1a';ctx.fillRect(-6,13,2,6);ctx.fillRect(4,13,2,6);ctx.fillRect(-8,18,6,2);ctx.fillRect(2,18,6,2);
ctx.fillStyle=body;ctx.beginPath();ctx.ellipse(0,4,13,12,0,0,6.283);ctx.fill();
ctx.fillStyle=hit>0?'#fff':'rgba(255,255,255,0.35)';ctx.beginPath();ctx.ellipse(0,8,8,7,0,0,6.283);ctx.fill();
ctx.fillStyle=body;ctx.beginPath();ctx.arc(0,-8,8.5,0,6.283);ctx.fill();
ctx.fillStyle='#e11d2e';ctx.beginPath();ctx.arc(-4,-17,3.2,0,6.283);ctx.arc(0,-19,3.6,0,6.283);ctx.arc(4,-17,3.2,0,6.283);ctx.fill();
ctx.fillStyle='#ffb21a';ctx.beginPath();ctx.moveTo(-3.5,-7);ctx.lineTo(3.5,-7);ctx.lineTo(0,-1);ctx.closePath();ctx.fill();
ctx.fillStyle='#e11d2e';ctx.beginPath();ctx.ellipse(0,0.5,2,2.6,0,0,6.283);ctx.fill();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-4,-10,2.6,0,6.283);ctx.arc(4,-10,2.6,0,6.283);ctx.fill();
ctx.fillStyle=boss?'#f11':'#111';ctx.beginPath();ctx.arc(-4,-9.6,1.3,0,6.283);ctx.arc(4,-9.6,1.3,0,6.283);ctx.fill();
if(boss){
ctx.strokeStyle='#111';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-8,-14);ctx.lineTo(-2,-11.5);ctx.moveTo(8,-14);ctx.lineTo(2,-11.5);ctx.stroke();
ctx.fillStyle='#ffd24a';ctx.beginPath();ctx.moveTo(-7,-24);ctx.lineTo(-7,-30);ctx.lineTo(-3.5,-26);ctx.lineTo(0,-32);ctx.lineTo(3.5,-26);ctx.lineTo(7,-30);ctx.lineTo(7,-24);ctx.closePath();ctx.fill();
}
ctx.restore();
}
function shade(col){
if(col=='#fff')return '#d8d8e6';
if(col=='#ff7a6a')return '#c4483c';
if(col=='#7ab8ff')return '#4a84c4';
return '#bbb';
}
function drawAst(a){
ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.rot);
var g=ctx.createRadialGradient(-a.r*0.3,-a.r*0.3,2,0,0,a.r);g.addColorStop(0,'#c9ab88');g.addColorStop(1,'#5b4630');
ctx.fillStyle=g;ctx.strokeStyle='#e9d2b2';ctx.lineWidth=1.5;
ctx.beginPath();
for(var i=0;i<a.vt.length;i++){var an=i/a.vt.length*6.283;ctx.lineTo(Math.cos(an)*a.r*a.vt[i],Math.sin(an)*a.r*a.vt[i]);}
ctx.closePath();ctx.fill();ctx.stroke();
ctx.fillStyle='rgba(0,0,0,0.25)';ctx.beginPath();ctx.arc(a.r*0.25,a.r*0.2,a.r*0.22,0,6.283);ctx.arc(-a.r*0.3,a.r*0.35,a.r*0.14,0,6.283);ctx.fill();
ctx.restore();
}
function drawShip(){
if(state!='play')return;
if(P.inv>0&&Math.floor(t/4)%2==0)return;
ctx.save();ctx.translate(P.x,P.y);
ctx.rotate(Math.max(-0.35,Math.min(0.35,(P.tx-P.x)*0.012)));
var fl=10+Math.random()*9+(P.wl>=4?4:0);
var g=ctx.createLinearGradient(0,12,0,12+fl*1.4);
g.addColorStop(0,'#fff');g.addColorStop(0.35,'#ffc233');g.addColorStop(1,'rgba(255,60,0,0)');
ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-6,12);ctx.lineTo(0,12+fl*1.5);ctx.lineTo(6,12);ctx.fill();
glow('#fa4',18);
var bg=ctx.createLinearGradient(-18,0,18,0);bg.addColorStop(0,'#c4301c');bg.addColorStop(0.5,'#fff3e6');bg.addColorStop(1,'#c4301c');
ctx.fillStyle=bg;
ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(7,0);ctx.lineTo(19,15);ctx.lineTo(7,11);ctx.lineTo(0,15);ctx.lineTo(-7,11);ctx.lineTo(-19,15);ctx.lineTo(-7,0);ctx.closePath();ctx.fill();
ctx.shadowBlur=0;
ctx.fillStyle='#ffc233';ctx.fillRect(-16,12,5,2);ctx.fillRect(11,12,5,2);
ctx.fillStyle='#06224f';ctx.beginPath();ctx.ellipse(0,-4,3.5,7,0,0,6.283);ctx.fill();
ctx.fillStyle='rgba(90,220,255,0.85)';ctx.beginPath();ctx.ellipse(-0.5,-6,1.5,3.5,0,0,6.283);ctx.fill();
if(P.shield>0){
ctx.strokeStyle='rgba(80,170,255,'+(0.55+Math.sin(t*0.2)*0.25)+')';ctx.lineWidth=2.5;glow('#4af',16);
ctx.beginPath();ctx.arc(0,0,27,0,6.283);ctx.stroke();ctx.shadowBlur=0;
ctx.fillStyle='rgba(80,170,255,0.12)';ctx.fill();
}
ctx.restore();
}
function drawGift(g){
var cols={W:'#ffa31a',S:'#4aa8ff',M:'#ff5a5a',H:'#ff6fae'},ico={W:'★',S:'O',M:'M',H:'+'};
ctx.save();ctx.translate(g.x,g.y+Math.sin(g.t*0.1)*3);
glow(cols[g.k],18);ctx.strokeStyle=cols[g.k];ctx.lineWidth=2.5;ctx.fillStyle='rgba(15,8,25,0.88)';
ctx.beginPath();ctx.arc(0,0,13,0,6.283);ctx.fill();ctx.stroke();ctx.shadowBlur=0;
ctx.fillStyle=cols[g.k];ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ico[g.k],0,1);
ctx.restore();
}
function drawEgg(q){
ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.rot);
ctx.fillStyle='rgba(255,230,160,0.25)';ctx.beginPath();ctx.arc(0,0,11,0,6.283);ctx.fill();
ctx.fillStyle='#fffbe8';ctx.beginPath();ctx.ellipse(0,0,5.5,7.5,0,0,6.283);ctx.fill();
ctx.fillStyle='rgba(255,255,255,0.9)';ctx.beginPath();ctx.ellipse(-1.8,-2.5,1.5,2.6,0,0,6.283);ctx.fill();
ctx.restore();
}
function drawHUD(){
ctx.textBaseline='top';
ctx.fillStyle='rgba(20,8,4,0.55)';ctx.fillRect(0,0,W,46);
ctx.textAlign='left';ctx.font='bold 10px monospace';ctx.fillStyle='#fc8';ctx.fillText('PUNTOS',10,6);
ctx.font='bold 20px monospace';ctx.fillStyle='#fff';ctx.fillText(String(score),10,19);
ctx.textAlign='center';ctx.font='bold 10px monospace';ctx.fillStyle='#ffd24a';ctx.fillText('OLEADA',W/2,6);
ctx.font='bold 20px monospace';ctx.fillStyle='#fff';ctx.fillText(String(Math.max(1,wave)),W/2,19);
ctx.textAlign='right';ctx.font='bold 10px monospace';ctx.fillStyle='#f6a';ctx.fillText('VIDAS',W-10,6);
var h='';for(var i=0;i<P.hp;i++)h+='\u2764';ctx.font='16px sans-serif';ctx.fillStyle='#ff4d6d';ctx.fillText(h,W-10,21);
ctx.textAlign='left';ctx.font='bold 13px sans-serif';ctx.fillStyle='#ffb347';ctx.fillText('\uD83C\uDF57 '+(P.legs%10)+'/10',10,52);
if(combo>=3){
var m=mult();ctx.font='bold '+(15+Math.min(10,m*2))+'px Impact,sans-serif';ctx.fillStyle='#ffd24a';glow('#f60',12);
ctx.fillText('x'+m+'  COMBO '+combo,10,72);ctx.shadowBlur=0;
ctx.fillStyle='#331';ctx.fillRect(10,98,90,4);ctx.fillStyle='#fa0';ctx.fillRect(10,98,90*Math.max(0,comboT)/130,4);
}
ctx.textAlign='center';ctx.font='bold 10px monospace';ctx.fillStyle='#ffc233';
var wy=H-84,ws='ARMA ';for(i=0;i<6;i++)ws+=i<P.wl?'\u25CF':'\u25CB';
ctx.fillText(ws,W/2,wy);
for(var j=0;j<en.length;j++){
var e=en[j];
if(e.type=='boss'){
ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(80,54,W-130,10);
var gr=ctx.createLinearGradient(80,0,W-50,0);gr.addColorStop(0,'#fa0');gr.addColorStop(1,'#f33');
ctx.fillStyle=gr;ctx.fillRect(82,56,(W-134)*Math.max(0,e.hp)/e.mhp,6);
ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.strokeRect(80,54,W-130,10);
}
}
}
function render(){
var sx=0,sy=0,i;
if(shake>0){sx=(Math.random()-0.5)*shake;sy=(Math.random()-0.5)*shake;}
ctx.setTransform(1,0,0,1,sx,sy);
drawBG();
ctx.setTransform(1,0,0,1,sx,sy);
for(i=0;i<splats.length;i++){var sp=splats[i];ctx.globalAlpha=Math.min(1,sp.l*1.5);ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(sp.x,H-5,13,4,0,0,6.283);ctx.fill();ctx.fillStyle='#ffc21a';ctx.beginPath();ctx.arc(sp.x,H-6,4,0,6.283);ctx.fill();}
ctx.globalAlpha=1;
for(i=0;i<gifts.length;i++)drawGift(gifts[i]);
for(i=0;i<legs.length;i++){var lg=legs[i];ctx.save();ctx.translate(lg.x,lg.y);ctx.rotate(Math.sin(lg.t*0.08)*0.5);ctx.font='24px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('\uD83C\uDF57',0,0);ctx.restore();}
for(i=0;i<as.length;i++)drawAst(as[i]);
if(state=='menu'){
for(i=0;i<5;i++)drawChicken(60+i*60,130+Math.sin(t*0.05+i)*14+(i%2)*30,1.2,i%3==0?'#ff7a6a':i%3==1?'#fff':'#7ab8ff',t*0.25+i,0,false);
}
for(i=0;i<en.length;i++){
var e=en[i];if(e.delay>0)continue;
var col=e.type=='r'?'#ff7a6a':e.type=='b'?'#7ab8ff':'#fff';
if(e.type=='boss')drawChicken(e.x,e.y,3.6,'#ffb347',e.wing,e.hit,true);
else{
drawChicken(e.x,e.y,1.05,col,e.wing,e.hit,false);
if(e.mhp>2&&e.hp<e.mhp){ctx.fillStyle='#222';ctx.fillRect(e.x-12,e.y-26,24,3);ctx.fillStyle='#f55';ctx.fillRect(e.x-12,e.y-26,24*e.hp/e.mhp,3);}
}
}
for(i=0;i<eg.length;i++)drawEgg(eg[i]);
ctx.globalCompositeOperation='lighter';
for(i=0;i<bl.length;i++){
var b=bl[i],bc=BC[Math.min(5,P.wl-1)];
ctx.globalAlpha=0.35;ctx.fillStyle=bc;ctx.fillRect(b.x-4,b.y-12,8,22);
ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.fillRect(b.x-1.5,b.y-10,3,16);
}
for(i=0;i<parts.length;i++){
var p=parts[i];ctx.globalAlpha=Math.max(0,p.l);
if(p.ft){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(0,0,p.s,p.s*0.35,0,0,6.283);ctx.fill();ctx.restore();}
else{ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.s*p.l+0.5,0,6.283);ctx.fill();}
}
ctx.globalAlpha=1;
for(i=0;i<rings.length;i++){var r=rings[i];ctx.globalAlpha=Math.max(0,r.l);ctx.strokeStyle=r.c;ctx.lineWidth=3*r.l+1;ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,6.283);ctx.stroke();}
ctx.globalAlpha=1;
ctx.globalCompositeOperation='source-over';
drawShip();
for(i=0;i<txts.length;i++){var x=txts[i];ctx.globalAlpha=Math.max(0,x.l);ctx.font='bold 16px Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.strokeText(x.t,x.x,x.y);ctx.fillStyle=x.c;ctx.fillText(x.t,x.x,x.y);}
ctx.globalAlpha=1;
if(state=='play'||state=='dying')drawHUD();
if(banner>0&&state=='play'){
var al=Math.min(1,banner/30,(130-banner)/20+0.1);
ctx.globalAlpha=Math.max(0,Math.min(1,al));ctx.textAlign='center';ctx.textBaseline='middle';
ctx.font='900 32px Impact,sans-serif';glow('#f80',24);ctx.fillStyle='#ffe9a8';ctx.fillText(bannerT,W/2,H*0.34);
ctx.shadowBlur=0;ctx.globalAlpha=1;
}
if(flash>0){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(255,240,210,'+(flash*0.55)+')';ctx.fillRect(0,0,W,H);}
if(state=='play'&&P.hp==1){
ctx.setTransform(1,0,0,1,0,0);
var vg=ctx.createRadialGradient(W/2,H/2,H*0.35,W/2,H/2,H*0.75);
vg.addColorStop(0,'rgba(255,0,0,0)');vg.addColorStop(1,'rgba(255,0,40,'+(0.25+Math.sin(t*0.15)*0.1)+')');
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
function pos(e){var r=c.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};}
box.addEventListener('pointerdown',function(e){
if(state!='play')return;
if(e.target===mb||mb.contains(e.target)||e.target===mu)return;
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
mb.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();missile();});
mu.addEventListener('click',function(e){e.stopPropagation();mute=!mute;mu.innerText=mute?'🔇':'🔊';});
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
document.addEventListener('keydown',function(e){
var k=e.key;
if(k=='ArrowLeft'||k=='a'){keys.l=true;e.preventDefault();}
else if(k=='ArrowRight'||k=='d'){keys.r=true;e.preventDefault();}
else if(k=='ArrowUp'||k=='w'){keys.u=true;e.preventDefault();}
else if(k=='ArrowDown'||k=='s'){keys.d=true;e.preventDefault();}
else if(k==' '||k=='b'){missile();e.preventDefault();}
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
                                messageText: '🐔 CHICKEN INVADERS'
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
                                                    payload: GAME_HTML,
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
handler.help = ['pollos']
handler.tags = ['game']
handler.command = ['pollos']
export default handler
