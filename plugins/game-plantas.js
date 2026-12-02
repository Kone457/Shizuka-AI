import crypto from 'crypto'

const GARDEN_HTML = `
<div id="pzBox" style="width:100%;position:relative;padding-bottom:56.25%;height:0;background:#1d3a14;overflow:hidden;font-family:'Trebuchet MS','Segoe UI',sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;">
<canvas id="pzC" width="480" height="270" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none;"></canvas>
</div>
<script>
(function(){
var c=document.getElementById('pzC'),ctx=c.getContext('2d');
var W=480,H=270,GX=40,GY=54,CW=45,CH=43,COLS=8,ROWS=5,TAU=6.2832;
var hi=0;try{hi=parseInt(localStorage.getItem('pz_hi')||'0')||0;}catch(e){}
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
var PT=[
{id:'sun',name:'Girasol',cost:50,cd:5,hp:60},
{id:'shoot',name:'Tirador',cost:100,cd:5,hp:60},
{id:'wall',name:'Nuez',cost:50,cd:12,hp:320},
{id:'frost',name:'Escarcha',cost:175,cd:6,hp:60},
{id:'mine',name:'Mina',cost:25,cd:18,hp:30},
{id:'cherry',name:'Cereza',cost:150,cd:25,hp:9999}
];
var ZT={
normal:{hp:10,spd:14,w:1},
cone:{hp:24,spd:14,w:1},
bucket:{hp:50,spd:13,w:1},
runner:{hp:8,spd:30,w:1}
};
var state='menu',t=0,last=0,paused=false,shake=0,flash=0;
var sun,plants,zombies,peas,suns,mowers,parts,rings,txts,cards,sel,shovel,wave,queue,spawnT,waveTotal,waveLeft,restT,startT,sunT,banner,bannerT,kills,score,loseT,lastRow,boom;
function reset(){
sun=100;plants=[];for(var r=0;r<ROWS;r++){plants.push([]);for(var cc=0;cc<COLS;cc++)plants[r].push(null);}
zombies=[];peas=[];suns=[];parts=[];rings=[];txts=[];
mowers=[];for(r=0;r<ROWS;r++)mowers.push({r:r,x:18,act:false,used:false});
cards=[];for(var i=0;i<PT.length;i++)cards.push({cd:i==4?8:i==5?10:0,shake:0});
sel=-1;shovel=false;wave=0;queue=[];spawnT=0;waveTotal=1;waveLeft=0;restT=0;startT=10;sunT=4;banner=4;bannerT='PLANTA TUS DEFENSAS';
kills=0;score=0;loseT=0;lastRow=-1;shake=0;flash=0;paused=false;
}
reset();
function rr(x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);}
function spark(x,y,col,n,sp){for(var i=0;i<n;i++){var a=Math.random()*TAU,s=Math.random()*(sp||60)+10;parts.push({k:'dot',x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:0,l:1,dl:1.5+Math.random()*1.5,c:col,s:1+Math.random()*2.5,rot:0,vr:0});}}
function chunk(k,x,y,vx,vy,col){parts.push({k:k,x:x,y:y,vx:vx,vy:vy,g:520,l:1,dl:0.9,c:col,s:7,rot:0,vr:(Math.random()-0.5)*10});}
function ring(x,y,mr,col){rings.push({x:x,y:y,r:4,mr:mr,c:col,l:1});}
function txt(x,y,s,col){txts.push({x:x,y:y,t:s,c:col,l:1});}
function rowY(r){return GY+r*CH+CH/2;}
function colX(cc){return GX+cc*CW+CW/2;}
function addSun(x,y,ty,vy,v){suns.push({x:x,y:y,ty:ty,vy:vy,g:vy<0,landed:false,v:v||25,life:14,col:false,rot:Math.random()*6});}
function pickType(){
var w=wave,o=[['normal',1]];
if(w>=2)o.push(['cone',Math.min(1,0.35+0.06*w)]);
if(w>=3)o.push(['runner',0.3]);
if(w>=5)o.push(['bucket',Math.min(1,0.2+0.04*w)]);
var sum=0,i;for(i=0;i<o.length;i++)sum+=o[i][1];
var r=Math.random()*sum;
for(i=0;i<o.length;i++){r-=o[i][1];if(r<=0)return o[i][0];}
return 'normal';
}
function startWave(){
wave++;
var n=Math.min(40,3+wave*2),i;
var big=(wave%5==4),boss=(wave%5==0);
if(big)n=Math.floor(n*1.5);
queue=[];for(i=0;i<n;i++)queue.push(pickType());
if(boss)queue.splice(Math.floor(queue.length/2),0,'boss');
waveTotal=queue.length;waveLeft=queue.length;
spawnT=1.5;
banner=3.5;bannerT=boss?'¡LLEGA EL GIGANTE!':big?'¡OLEADA ENORME!':'OLEADA '+wave;
snd(120,0.6,'sawtooth',0.06,80);
}
function spawnZ(type){
var r;do{r=Math.floor(Math.random()*ROWS);}while(r==lastRow&&ROWS>1&&Math.random()<0.8);
lastRow=r;
var m=1+0.035*wave,z;
if(type=='boss'){var hp=380+wave*22;z={type:'boss',row:r,x:W+34,hp:hp,mhp:hp,spd:8,t:Math.random()*6,slow:0,hit:0,dying:0,dead:false,arm:false,eat:null,smash:1.2,mowed:false};}
else{var d=ZT[type];var hp2=Math.round(d.hp*m);z={type:type,row:r,x:W+14,hp:hp2,mhp:hp2,spd:d.spd*(0.9+Math.random()*0.2),t:Math.random()*6,slow:0,hit:0,dying:0,dead:false,arm:false,eat:null,smash:0,mowed:false};}
zombies.push(z);
if(Math.random()<0.4)snd(90+Math.random()*40,0.5,'sawtooth',0.03,60);
}
function killZ(z,byMower){
if(z.dying>0||z.dead)return;
z.dying=0.0001;kills++;
score+=z.type=='boss'?500:10;
chunk('head',z.x,rowY(z.row)-14,(Math.random()-0.5)*80,-170,'#a9c58a');
spark(z.x,rowY(z.row),'#6a8f4a',10,70);
if(z.type=='boss'){
shake=0.6;flash=0.8;ring(z.x,rowY(z.row),120,'#fa0');
for(var i=0;i<6;i++)addSun(z.x+(Math.random()-0.5)*80,rowY(z.row)-20,rowY(z.row)+(Math.random()-0.5)*50,-90,25);
txt(z.x,rowY(z.row)-30,'+500','#ffd24a');
snd(70,0.9,'sawtooth',0.1,25);
}else{
if(Math.random()<0.1)addSun(z.x,rowY(z.row)-6,rowY(z.row)+6,-70,25);
snd(260,0.2,'sawtooth',0.04,60);
}
}
function hitZ(z,d,slow){
if(z.dying>0)return;
z.hp-=d;z.hit=0.1;if(slow)z.slow=3;
if(!z.arm&&z.hp<z.mhp*0.5&&z.type!='boss'){z.arm=true;chunk('arm',z.x-8,rowY(z.row)-4,-60,-120,'#9bb87a');}
if(z.hp<=0)killZ(z,false);
}
function boomAt(x,y,rad,dmg,col){
ring(x,y,rad*1.2,col);ring(x,y,rad*0.7,'#fff');spark(x,y,col,30,160);spark(x,y,'#ff0',16,120);
shake=Math.max(shake,0.45);flash=Math.max(flash,0.5);
for(var i=0;i<zombies.length;i++){
var z=zombies[i];if(z.dying>0)continue;
var dx=z.x-x,dy=rowY(z.row)-y;
if(dx*dx+dy*dy<rad*rad)hitZ(z,dmg,false);
}
snd(80,0.7,'sawtooth',0.1,30);
}
function placePlant(r,cc,idx){
var d=PT[idx];
var p={id:d.id,r:r,c:cc,x:colX(cc),y:rowY(r),hp:d.hp,mhp:d.hp,t:0,cd:1,arm:0,fuse:0,sh:0,hitT:0,pt:d.id=='sun'?4+Math.random()*3:0};
if(d.id=='mine')p.arm=7;
if(d.id=='cherry')p.fuse=1.1;
plants[r][cc]=p;
sun-=d.cost;cards[idx].cd=d.cd;sel=-1;
spark(p.x,p.y+10,'#7a5230',10,50);
snd(300,0.12,'triangle',0.05,520);
}
function lose(){
if(state!='play')return;
state='losing';loseT=0;shake=0.6;flash=0.6;
snd(100,1.2,'sawtooth',0.1,20);
}
function showOver(){
score=kills*10+wave*50;
if(score>hi){hi=score;try{localStorage.setItem('pz_hi',hi);}catch(e){}}
state='over';
}
function start(){reset();state='play';snd(300,0.3,'triangle',0.05,900);}
function updatePlay(dt){
var i,j,r,cc;
if(banner>0)banner-=dt;
if(startT>0){startT-=dt;if(startT<=0)startWave();}
else{
if(queue.length>0){
spawnT-=dt;
if(spawnT<=0){spawnZ(queue.shift());spawnT=Math.max(0.9,4.6-wave*0.22)*(0.7+Math.random()*0.6);}
}else if(zombies.length==0){
restT+=dt;if(restT>5){restT=0;startWave();}
}else restT=0;
}
sunT-=dt;
if(sunT<=0){addSun(50+Math.random()*(W-100),-12,90+Math.random()*160,38,25);sunT=6+Math.random()*3;}
for(i=0;i<cards.length;i++){if(cards[i].cd>0)cards[i].cd=Math.max(0,cards[i].cd-dt);if(cards[i].shake>0)cards[i].shake-=dt;}
for(r=0;r<ROWS;r++)for(cc=0;cc<COLS;cc++){
var p=plants[r][cc];if(!p)continue;
p.t+=dt;if(p.sh>0)p.sh-=dt;if(p.hitT>0)p.hitT-=dt;
if(p.hp<=0){plants[r][cc]=null;spark(p.x,p.y,'#4a8f2a',12,70);continue;}
if(p.id=='sun'){
p.pt-=dt;
if(p.pt<=0){p.pt=7.5;addSun(p.x+(Math.random()-0.5)*8,p.y-4,p.y+12,-85,25);}
}else if(p.id=='shoot'||p.id=='frost'){
p.cd-=dt;
if(p.cd<=0){
var seen=false;
for(j=0;j<zombies.length;j++){var z=zombies[j];if(z.row==r&&z.dying==0&&z.x>p.x&&z.x<W+4){seen=true;break;}}
if(seen){peas.push({x:p.x+16,y:p.y-6,row:r,frost:p.id=='frost'});p.cd=1.4;p.sh=0.12;snd(p.id=='frost'?700:520,0.07,'sine',0.03,260);}
}
}else if(p.id=='mine'){
if(p.arm>0){p.arm-=dt;}
else{
for(j=0;j<zombies.length;j++){
var z2=zombies[j];
if(z2.row==r&&z2.dying==0&&z2.x>p.x-14&&z2.x<p.x+30){
plants[r][cc]=null;
ring(p.x,p.y,60,'#fa4');spark(p.x,p.y,'#ffb347',24,140);shake=Math.max(shake,0.35);
for(var k=0;k<zombies.length;k++){var q=zombies[k];if(q.dying>0)continue;var ddx=q.x-p.x,ddy=rowY(q.row)-p.y;if(ddx*ddx+ddy*ddy<2800)hitZ(q,70,false);}
snd(90,0.5,'sawtooth',0.09,35);
break;
}
}
}
}else if(p.id=='cherry'){
p.fuse-=dt;
if(p.fuse<=0){plants[r][cc]=null;boomAt(p.x,p.y,72,90,'#ff3b30');}
}
}
for(i=peas.length-1;i>=0;i--){
var pe=peas[i];pe.x+=170*dt;
var gone=pe.x>W+10;
if(!gone){
for(j=0;j<zombies.length;j++){
var zz=zombies[j];if(zz.row!=pe.row||zz.dying>0)continue;
var rad=zz.type=='boss'?24:10;
if(pe.x>zz.x-rad&&pe.x<zz.x+8){hitZ(zz,1,pe.frost);spark(pe.x,pe.y,pe.frost?'#9fe6ff':'#8fe04a',5,50);snd(220,0.04,'square',0.015,120);gone=true;break;}
}
}
if(gone)peas.splice(i,1);
}
for(i=0;i<mowers.length;i++){
var m=mowers[i];
if(m.act){
m.x+=300*dt;
for(j=0;j<zombies.length;j++){
var zm=zombies[j];if(zm.row!=m.r||zm.dying>0)continue;
if(Math.abs(zm.x-m.x)<26){
if(zm.type=='boss'){if(!zm.mowed){zm.mowed=true;hitZ(zm,120,false);}}
else{killZ(zm,true);}
}
}
if(m.x>W+30){m.act=false;m.used=true;}
}
}
var lost=false;
for(i=0;i<zombies.length;i++){
var z3=zombies[i];
z3.t+=dt;if(z3.hit>0)z3.hit-=dt;if(z3.slow>0)z3.slow-=dt;
if(z3.dying>0){z3.dying+=dt;if(z3.dying>0.9)z3.dead=true;continue;}
var tp=null;
for(cc=COLS-1;cc>=0;cc--){
var pl=plants[z3.row][cc];
if(pl){var px=colX(cc);if(z3.x-10<px+12&&z3.x-10>px-26){tp=pl;break;}}
}
z3.eat=tp;
if(tp){
if(z3.type=='boss'){z3.smash-=dt;if(z3.smash<=0){z3.smash=1.2;tp.hp=0;shake=Math.max(shake,0.3);ring(tp.x,tp.y,40,'#fa0');snd(70,0.3,'sawtooth',0.07,40);}}
else{tp.hp-=20*dt*(z3.slow>0?0.6:1);tp.hitT=0.1;if(Math.random()<dt*3)snd(160,0.08,'square',0.02,100);}
}else{
z3.x-=z3.spd*(z3.slow>0?0.5:1)*dt;
var mw=mowers[z3.row];
if(z3.x<GX-6&&!mw.act&&!mw.used){mw.act=true;snd(200,0.5,'sawtooth',0.05,500);}
if(z3.x<6&&!mw.act)lost=true;
}
}
zombies=zombies.filter(function(x){return !x.dead;});
if(lost)lose();
for(i=suns.length-1;i>=0;i--){
var s=suns[i];s.rot+=dt*1.5;
if(s.col){
var dx=22-s.x,dy=28-s.y,d=Math.sqrt(dx*dx+dy*dy);
if(d<10){sun+=s.v;suns.splice(i,1);spark(22,28,'#ffe14d',6,50);continue;}
s.x+=dx/d*420*dt;s.y+=dy/d*420*dt;
}else{
if(s.g){s.vy+=260*dt;s.y+=s.vy*dt;if(s.vy>0&&s.y>=s.ty){s.y=s.ty;s.vy=0;s.g=false;s.landed=true;}}
else if(!s.landed){s.y+=s.vy*dt;if(s.y>=s.ty){s.y=s.ty;s.landed=true;}}
else{s.life-=dt;if(s.life<=0)suns.splice(i,1);}
}
}
}
function update(dt){
t+=dt;
if(state=='play'&&!paused)updatePlay(dt);
if(state=='losing'){
loseT+=dt;
for(var i=0;i<zombies.length;i++){var z=zombies[i];if(z.dying==0){z.t+=dt;z.x-=z.spd*dt*0.5;}}
if(loseT>2.2)showOver();
}
if(state=='menu'||state=='over'){}
if(!paused){
for(i=parts.length-1;i>=0;i--){var p=parts[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.rot+=p.vr*dt;p.l-=p.dl*dt;if(p.l<=0)parts.splice(i,1);}
for(i=rings.length-1;i>=0;i--){var r=rings[i];r.r+=(r.mr-r.r)*8*dt+30*dt;r.l-=2.4*dt;if(r.l<=0)rings.splice(i,1);}
for(i=txts.length-1;i>=0;i--){var x=txts[i];x.y-=30*dt;x.l-=1.2*dt;if(x.l<=0)txts.splice(i,1);}
if(shake>0)shake=Math.max(0,shake-dt*1.2);
if(flash>0)flash=Math.max(0,flash-dt*2.2);
}
}
function drawLawn(){
var g=ctx.createLinearGradient(0,0,0,GY);g.addColorStop(0,'#5db8f0');g.addColorStop(1,'#bfe8ff');
ctx.fillStyle=g;ctx.fillRect(0,0,W,GY);
ctx.fillStyle='rgba(255,255,255,0.8)';
for(var i=0;i<3;i++){var cx=((t*6+i*190)%(W+120))-60,cy=14+i*9;ctx.beginPath();ctx.ellipse(cx,cy,26,8,0,0,TAU);ctx.ellipse(cx+14,cy-4,16,8,0,0,TAU);ctx.fill();}
for(var r=0;r<ROWS;r++){
for(var cc=-1;cc<Math.ceil((W-GX)/CW);cc++){
ctx.fillStyle=((r+cc)%2==0)?'#5aa83c':'#4e9a33';
if(cc<0)ctx.fillStyle='#3d7a2a';
ctx.fillRect(GX+cc*CW,GY+r*CH,CW,CH);
}
}
ctx.fillStyle='#6b4423';ctx.fillRect(0,GY-8,W,8);
ctx.fillStyle='#8a5a2f';for(var x=0;x<W;x+=12)ctx.fillRect(x+1,GY-12,9,12);
ctx.fillStyle='#a8723b';for(x=0;x<W;x+=12)ctx.fillRect(x+1,GY-12,9,2);
}
function drawPlant(id,x,y,s,p){
ctx.save();ctx.translate(x,y);ctx.scale(s,s);
var tt=p?p.t:t,sw=Math.sin(tt*2+(p?p.r+p.c:0))*1.2;
if(p&&p.hitT>0)ctx.translate(Math.sin(t*80)*1.2,0);
ctx.fillStyle='rgba(0,0,0,0.2)';ctx.beginPath();ctx.ellipse(0,16,11,3,0,0,TAU);ctx.fill();
if(id=='sun'){
ctx.strokeStyle='#2f7a2a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,16);ctx.lineTo(sw*0.5,2);ctx.stroke();
ctx.fillStyle='#43a038';ctx.beginPath();ctx.ellipse(-7,10,6,3,-0.5,0,TAU);ctx.ellipse(7,12,6,3,0.5,0,TAU);ctx.fill();
var pulse=(p&&p.pt<1.2)?1+Math.sin(t*30)*0.06:1;
ctx.save();ctx.translate(sw,-6);ctx.scale(pulse,pulse);
ctx.fillStyle=(p&&p.pt<1.2)?'#fff27a':'#ffd21a';
for(var i=0;i<12;i++){var a=i/12*TAU+tt*0.4;ctx.save();ctx.translate(Math.cos(a)*11,Math.sin(a)*11);ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,0,5.5,3,0,0,TAU);ctx.fill();ctx.restore();}
ctx.fillStyle='#8a4b14';ctx.beginPath();ctx.arc(0,0,8,0,TAU);ctx.fill();
ctx.fillStyle='#5a2e0a';ctx.beginPath();ctx.arc(-3,-2,1.3,0,TAU);ctx.arc(3,-2,1.3,0,TAU);ctx.fill();
ctx.strokeStyle='#5a2e0a';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,1,3,0.2,2.9);ctx.stroke();
ctx.restore();
}else if(id=='shoot'||id=='frost'){
var fr=id=='frost',rc=(p&&p.sh>0)?-3:0;
ctx.strokeStyle='#2f7a2a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,16);ctx.lineTo(sw*0.4,2);ctx.stroke();
ctx.fillStyle='#43a038';ctx.beginPath();ctx.ellipse(-7,10,6,3,-0.5,0,TAU);ctx.ellipse(6,12,6,3,0.5,0,TAU);ctx.fill();
ctx.save();ctx.translate(sw+rc,-5);
ctx.fillStyle=fr?'#7fd6ff':'#5fd04a';ctx.beginPath();ctx.arc(0,0,10,0,TAU);ctx.fill();
ctx.fillStyle=fr?'#4aa8d8':'#3fa534';rr(7,-5,10,10,3);ctx.fill();
ctx.fillStyle='#14320e';ctx.beginPath();ctx.ellipse(17,0,2,3.4,0,0,TAU);ctx.fill();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-1,-4,3,0,TAU);ctx.fill();
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(0,-4,1.5,0,TAU);ctx.fill();
ctx.fillStyle=fr?'#4aa8d8':'#3fa534';ctx.beginPath();ctx.moveTo(-4,-8);ctx.lineTo(-10,-14);ctx.lineTo(0,-10);ctx.fill();
if(fr){ctx.fillStyle='#e8faff';ctx.beginPath();ctx.moveTo(-6,-8);ctx.lineTo(-4,-15);ctx.lineTo(-1,-9);ctx.lineTo(2,-16);ctx.lineTo(4,-9);ctx.lineTo(8,-14);ctx.lineTo(7,-6);ctx.fill();}
ctx.restore();
}else if(id=='wall'){
var hpr=p?p.hp/p.mhp:1;
ctx.fillStyle='#b8802e';ctx.beginPath();ctx.ellipse(0,2,14,17,0,0,TAU);ctx.fill();
ctx.fillStyle='rgba(255,220,150,0.35)';ctx.beginPath();ctx.ellipse(-5,-4,5,9,0.3,0,TAU);ctx.fill();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-5,-4,3.2,0,TAU);ctx.arc(5,-4,3.2,0,TAU);ctx.fill();
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-4.5,-4,1.5,0,TAU);ctx.arc(5.5,-4,1.5,0,TAU);ctx.fill();
ctx.strokeStyle='#5a3a10';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,6,4,0.3,2.8);ctx.stroke();
if(hpr<0.66){ctx.beginPath();ctx.moveTo(-8,-10);ctx.lineTo(-3,-2);ctx.lineTo(-7,3);ctx.stroke();}
if(hpr<0.33){ctx.beginPath();ctx.moveTo(8,-8);ctx.lineTo(4,2);ctx.lineTo(9,8);ctx.moveTo(-6,10);ctx.lineTo(0,14);ctx.stroke();}
}else if(id=='mine'){
var armed=p?p.arm<=0:true;
ctx.fillStyle='#6b4a2c';ctx.beginPath();ctx.ellipse(0,12,15,6,0,0,TAU);ctx.fill();
if(armed){
ctx.fillStyle='#c9a66b';ctx.beginPath();ctx.ellipse(0,5,10,9,0,0,TAU);ctx.fill();
ctx.strokeStyle='#4a3a20';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(0,-10);ctx.stroke();
ctx.fillStyle=(Math.floor(t*4)%2==0)?'#ff3b30':'#7a1010';ctx.beginPath();ctx.arc(0,-11,3,0,TAU);ctx.fill();
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-3,4,1.4,0,TAU);ctx.arc(3,4,1.4,0,TAU);ctx.fill();
}else{
ctx.fillStyle='#8a6a42';ctx.beginPath();ctx.ellipse(0,10,8,4,0,0,TAU);ctx.fill();
}
}else if(id=='cherry'){
var pu=p?1+Math.max(0,(0.6-p.fuse))*0.35*Math.sin(t*40):1;
ctx.scale(pu,pu);
ctx.strokeStyle='#2f7a2a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-7,-2);ctx.quadraticCurveTo(-4,-14,0,-16);ctx.moveTo(7,0);ctx.quadraticCurveTo(4,-14,0,-16);ctx.stroke();
ctx.fillStyle='#43a038';ctx.beginPath();ctx.ellipse(4,-17,6,3,-0.4,0,TAU);ctx.fill();
ctx.fillStyle=(p&&p.fuse<0.5&&Math.floor(t*14)%2==0)?'#ff8a7a':'#e3262e';
ctx.beginPath();ctx.arc(-8,5,9,0,TAU);ctx.arc(8,7,9,0,TAU);ctx.fill();
ctx.fillStyle='rgba(255,255,255,0.45)';ctx.beginPath();ctx.ellipse(-11,1,2.5,4,0.4,0,TAU);ctx.ellipse(5,3,2.5,4,0.4,0,TAU);ctx.fill();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-10,5,2.6,0,TAU);ctx.arc(-4,6,2.6,0,TAU);ctx.arc(6,7,2.6,0,TAU);ctx.arc(12,6,2.6,0,TAU);ctx.fill();
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-9,5.4,1.2,0,TAU);ctx.arc(-5,5.8,1.2,0,TAU);ctx.arc(7,7.2,1.2,0,TAU);ctx.arc(11,6.6,1.2,0,TAU);ctx.fill();
}
ctx.restore();
}
function drawZombie(z){
var y=rowY(z.row)+6,s=z.type=='boss'?1.8:1;
ctx.save();ctx.translate(z.x,y);
if(z.dying>0){var fa=Math.min(1.5,z.dying*3);ctx.translate(0,12*s);ctx.rotate(fa);ctx.translate(0,-12*s);ctx.globalAlpha=Math.max(0,1-z.dying/0.9);}
ctx.scale(s,s);
var spd=z.type=='runner'?15:8,ph=z.t*spd*(z.slow>0?0.5:1),bob=Math.abs(Math.sin(ph))*1.6;
if(z.eat)bob=Math.sin(z.t*16)*1.2;
ctx.fillStyle='rgba(0,0,0,0.25)';ctx.beginPath();ctx.ellipse(0,15,11,3,0,0,TAU);ctx.fill();
ctx.fillStyle='#3f4a68';
ctx.save();ctx.translate(-3,6);ctx.rotate(Math.sin(ph)*0.5);rr(-2.5,0,5,10,2);ctx.fill();ctx.fillStyle='#222';ctx.fillRect(-4.5,9,8,3);ctx.restore();
ctx.save();ctx.translate(3,6);ctx.rotate(-Math.sin(ph)*0.5);ctx.fillStyle='#3f4a68';rr(-2.5,0,5,10,2);ctx.fill();ctx.fillStyle='#222';ctx.fillRect(-4.5,9,8,3);ctx.restore();
var sh=z.type=='runner'?'#b83a3a':z.type=='boss'?'#5a2d6e':'#8b5e3c';
ctx.fillStyle=sh;rr(-8,-8-bob*0.3,16,16,3);ctx.fill();
ctx.fillStyle='rgba(0,0,0,0.25)';ctx.beginPath();ctx.moveTo(-8,5);ctx.lineTo(-5,8);ctx.lineTo(-2,5);ctx.lineTo(1,8);ctx.lineTo(4,5);ctx.lineTo(8,8);ctx.lineTo(8,5);ctx.fill();
if(z.type=='boss'){ctx.fillStyle='#d4a017';ctx.beginPath();ctx.moveTo(-9,-8);ctx.lineTo(-13,-14);ctx.lineTo(-5,-9);ctx.fill();ctx.beginPath();ctx.moveTo(9,-8);ctx.lineTo(13,-14);ctx.lineTo(5,-9);ctx.fill();}
var ar=z.eat?Math.sin(z.t*16)*3:Math.sin(ph)*2.5;
ctx.fillStyle='#9bb87a';
if(!z.arm){ctx.save();ctx.translate(-5,-3);ctx.rotate(-0.1+ar*0.04);rr(-17,-2,17,4.5,2);ctx.fill();ctx.restore();}
ctx.save();ctx.translate(-4,-1);ctx.rotate(0.05-ar*0.04);rr(-15,-1,15,4.5,2);ctx.fill();ctx.restore();
ctx.fillStyle='#a9c58a';ctx.beginPath();ctx.arc(-1,-15-bob*0.5,8,0,TAU);ctx.fill();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-5,-16-bob*0.5,2.8,0,TAU);ctx.arc(2,-16-bob*0.5,2.4,0,TAU);ctx.fill();
ctx.fillStyle=z.type=='boss'?'#f11':'#111';ctx.beginPath();ctx.arc(-5.8,-16-bob*0.5,1.3,0,TAU);ctx.arc(1.2,-16-bob*0.5,1.1,0,TAU);ctx.fill();
ctx.strokeStyle='#3a1a1a';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-6,-11-bob*0.5);ctx.lineTo(0,-11.5-bob*0.5);ctx.stroke();
ctx.strokeStyle='#33261a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-3,-23-bob*0.5);ctx.lineTo(-5,-27-bob*0.5);ctx.moveTo(0,-23-bob*0.5);ctx.lineTo(0,-28-bob*0.5);ctx.moveTo(3,-23-bob*0.5);ctx.lineTo(5,-27-bob*0.5);ctx.stroke();
if(z.type=='cone'){ctx.fillStyle='#ff8a1a';ctx.beginPath();ctx.moveTo(-9,-21-bob*0.5);ctx.lineTo(7,-21-bob*0.5);ctx.lineTo(-1,-36-bob*0.5);ctx.closePath();ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(-6,-26-bob*0.5);ctx.lineTo(4,-26-bob*0.5);ctx.lineTo(2,-29-bob*0.5);ctx.lineTo(-4,-29-bob*0.5);ctx.fill();}
if(z.type=='bucket'){ctx.fillStyle='#9aa3ae';ctx.beginPath();ctx.moveTo(-9,-34-bob*0.5);ctx.lineTo(7,-34-bob*0.5);ctx.lineTo(9,-20-bob*0.5);ctx.lineTo(-11,-20-bob*0.5);ctx.closePath();ctx.fill();ctx.fillStyle='#c9d1da';ctx.fillRect(-9,-34-bob*0.5,16,3);}
if(z.slow>0){ctx.fillStyle='rgba(110,200,255,0.35)';rr(-12,-30,24,46,8);ctx.fill();}
if(z.hit>0){ctx.fillStyle='rgba(255,255,255,0.5)';rr(-12,-30,24,46,8);ctx.fill();}
ctx.restore();
if(z.type=='boss'&&z.dying==0){
ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(z.x-24,y-58,48,5);
ctx.fillStyle='#ff4d4d';ctx.fillRect(z.x-23,y-57,46*Math.max(0,z.hp)/z.mhp,3);
}
}
function drawMower(m){
var y=rowY(m.r)+8;
if(m.used)return;
ctx.save();ctx.translate(m.x,y);
if(m.act&&Math.random()<0.5)ctx.translate(0,Math.random()-0.5);
ctx.fillStyle='#d62828';rr(-11,-8,22,12,3);ctx.fill();
ctx.fillStyle='#8f1a1a';ctx.fillRect(-11,0,22,3);
ctx.fillStyle='#bbb';ctx.fillRect(9,-4,5,9);
ctx.fillStyle='#222';ctx.beginPath();ctx.arc(-6,6,3.5,0,TAU);ctx.arc(7,6,3.5,0,TAU);ctx.fill();
ctx.strokeStyle='#555';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-9,-8);ctx.lineTo(-15,-14);ctx.stroke();
ctx.restore();
}
function drawSun(s){
ctx.save();ctx.translate(s.x,s.y);
var fade=s.life<3&&!s.col?(Math.floor(t*8)%2?0.5:1):1;ctx.globalAlpha=fade;
ctx.rotate(s.rot);
ctx.fillStyle='rgba(255,220,60,0.35)';
for(var i=0;i<8;i++){ctx.save();ctx.rotate(i/8*TAU);ctx.beginPath();ctx.moveTo(-3,9);ctx.lineTo(0,17);ctx.lineTo(3,9);ctx.fill();ctx.restore();}
ctx.rotate(-s.rot);
var g=ctx.createRadialGradient(-2,-2,1,0,0,10);g.addColorStop(0,'#fffbd0');g.addColorStop(0.6,'#ffd21a');g.addColorStop(1,'#f59e0b');
ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,10,0,TAU);ctx.fill();
ctx.restore();
}
function drawUI(){
ctx.fillStyle='rgba(60,30,10,0.85)';rr(3,3,40,48,6);ctx.fill();
ctx.strokeStyle='#d4a017';ctx.lineWidth=1.5;rr(3,3,40,48,6);ctx.stroke();
var gg=ctx.createRadialGradient(21,17,1,23,19,9);gg.addColorStop(0,'#fffbd0');gg.addColorStop(1,'#f59e0b');
ctx.fillStyle=gg;ctx.beginPath();ctx.arc(23,19,9,0,TAU);ctx.fill();
ctx.fillStyle='#fff';ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(sun),23,40);
for(var i=0;i<PT.length;i++){
var x=46+i*43,y=4+(cards[i].shake>0?Math.sin(t*60)*2:0),d=PT[i],ok=sun>=d.cost&&cards[i].cd<=0;
ctx.fillStyle=sel==i?'#ffe9a0':'#d9b36a';rr(x,y,40,46,5);ctx.fill();
ctx.fillStyle='#5a3a1a';rr(x+2,y+2,36,30,4);ctx.fill();
ctx.fillStyle='#7ab648';rr(x+2,y+2,36,30,4);ctx.fill();
ctx.save();ctx.beginPath();ctx.rect(x+2,y+2,36,30);ctx.clip();drawPlant(d.id,x+20,y+16,0.62,null);ctx.restore();
ctx.fillStyle='#3a2410';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(d.cost),x+20,y+39);
if(!ok){ctx.fillStyle='rgba(0,0,0,0.45)';rr(x,y,40,46,5);ctx.fill();}
if(cards[i].cd>0){ctx.fillStyle='rgba(0,0,0,0.5)';var hh=46*cards[i].cd/d.cd;rr(x,y,40,hh,5);ctx.fill();}
if(sel==i){ctx.strokeStyle='#fff';ctx.lineWidth=2.5;rr(x-1,y-1,42,48,6);ctx.stroke();}
}
var prog=waveTotal>0&&wave>0?1-(waveLeft>0?(queue.length+zombies.length)/waveTotal:0):0;
if(wave>0&&queue.length+zombies.length==0)prog=1;
ctx.fillStyle='rgba(0,0,0,0.45)';rr(314,24,76,9,4);ctx.fill();
var pg=ctx.createLinearGradient(314,0,390,0);pg.addColorStop(0,'#7be04a');pg.addColorStop(1,'#d4ff3a');
ctx.fillStyle=pg;rr(314,24,Math.max(2,76*Math.min(1,prog)),9,4);ctx.fill();
ctx.fillStyle='#fff';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.strokeStyle='rgba(0,0,0,0.6)';ctx.lineWidth=2.5;
var wt=wave>0?'OLEADA '+wave:'PREPARADOS';ctx.strokeText(wt,352,12);ctx.fillText(wt,352,12);
var ic=[['\u26CF',396,shovel],[paused?'\u25B6':'\u23F8',422,paused],[mute?'\uD83D\uDD07':'\uD83D\uDD0A',448,false]];
for(i=0;i<3;i++){
ctx.fillStyle=ic[i][2]?'rgba(255,230,120,0.9)':'rgba(40,20,5,0.7)';rr(ic[i][1],10,24,24,6);ctx.fill();
ctx.strokeStyle='#d4a017';ctx.lineWidth=1.2;rr(ic[i][1],10,24,24,6);ctx.stroke();
ctx.font='13px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ic[i][0],ic[i][1]+12,23);
}
}
function drawWorld(){
var i,r,cc;
drawLawn();
if(sel>=0||shovel){
for(r=0;r<ROWS;r++)for(cc=0;cc<COLS;cc++){
var has=plants[r][cc];
if(sel>=0&&!has){ctx.fillStyle='rgba(255,255,255,0.12)';ctx.fillRect(GX+cc*CW+1,GY+r*CH+1,CW-2,CH-2);}
if(shovel&&has){ctx.fillStyle='rgba(255,80,60,0.25)';ctx.fillRect(GX+cc*CW+1,GY+r*CH+1,CW-2,CH-2);}
}
}
for(r=0;r<ROWS;r++){
drawMower(mowers[r]);
for(cc=0;cc<COLS;cc++){var p=plants[r][cc];if(p)drawPlant(p.id,p.x,p.y,1,p);}
for(i=0;i<zombies.length;i++)if(zombies[i].row==r)drawZombie(zombies[i]);
for(i=0;i<peas.length;i++){
var pe=peas[i];if(pe.row!=r)continue;
ctx.fillStyle=pe.frost?'#9fe6ff':'#8fe04a';ctx.beginPath();ctx.arc(pe.x,pe.y,4.2,0,TAU);ctx.fill();
ctx.fillStyle='rgba(255,255,255,0.6)';ctx.beginPath();ctx.arc(pe.x-1,pe.y-1.3,1.3,0,TAU);ctx.fill();
}
}
}
function drawFX(){
var i;
for(i=0;i<parts.length;i++){
var p=parts[i];ctx.globalAlpha=Math.max(0,Math.min(1,p.l));
if(p.k=='dot'){ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,TAU);ctx.fill();}
else if(p.k=='head'){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(0,0,7,0,TAU);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-2.5,-1,2,0,TAU);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-3,-1,1,0,TAU);ctx.fill();ctx.restore();}
else{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;rr(-7,-2,14,4,2);ctx.fill();ctx.restore();}
}
ctx.globalAlpha=1;
for(i=0;i<rings.length;i++){var r=rings[i];ctx.globalAlpha=Math.max(0,r.l);ctx.strokeStyle=r.c;ctx.lineWidth=3*r.l+1;ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,TAU);ctx.stroke();}
ctx.globalAlpha=1;
for(i=0;i<suns.length;i++)drawSun(suns[i]);
for(i=0;i<txts.length;i++){var x=txts[i];ctx.globalAlpha=Math.max(0,x.l);ctx.font='bold 13px Impact,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.strokeText(x.t,x.x,x.y);ctx.fillStyle=x.c;ctx.fillText(x.t,x.x,x.y);}
ctx.globalAlpha=1;
}
function title(s,x,y,sz,col){
ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+sz+'px Impact,"Arial Black",sans-serif';
ctx.lineJoin='round';ctx.strokeStyle='#3a1200';ctx.lineWidth=sz*0.22;ctx.strokeText(s,x,y);
ctx.fillStyle=col||'#ffd24a';ctx.fillText(s,x,y);
}
function button(label,y){
var bx=W/2-62,bw=124,bh=34,pu=1+Math.sin(t*4)*0.03;
ctx.save();ctx.translate(W/2,y+bh/2);ctx.scale(pu,pu);ctx.translate(-W/2,-(y+bh/2));
var g=ctx.createLinearGradient(0,y,0,y+bh);g.addColorStop(0,'#9be34a');g.addColorStop(1,'#3f9a2a');
ctx.fillStyle=g;rr(bx,y,bw,bh,17);ctx.fill();
ctx.strokeStyle='#fff';ctx.lineWidth=2;rr(bx,y,bw,bh,17);ctx.stroke();
ctx.fillStyle='#10300a';ctx.font='900 15px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,W/2,y+bh/2+1);
ctx.restore();
}
function drawMenu(){
drawLawn();
ctx.fillStyle='rgba(8,25,5,0.6)';ctx.fillRect(0,0,W,H);
drawPlant('sun',60,170,1.6,{t:t,r:0,c:0,pt:5,hitT:0,hp:1,mhp:1});
drawPlant('shoot',120,185,1.5,{t:t,r:1,c:0,sh:Math.sin(t*3)>0.9?0.1:0,hitT:0,hp:1,mhp:1});
drawPlant('wall',180,185,1.4,{t:t,r:0,c:2,hitT:0,hp:300,mhp:320});
var zs=[{type:'normal',x:330,row:2},{type:'cone',x:390,row:3},{type:'bucket',x:440,row:2},{type:'runner',x:300,row:4}];
for(var i=0;i<zs.length;i++){var z=zs[i];z.t=t+i;z.hp=1;z.mhp=1;z.slow=0;z.hit=0;z.dying=0;z.arm=false;z.eat=null;ctx.save();ctx.translate(0,(z.row-2)*0+ 25);drawZombie(z);ctx.restore();}
title('JARDÍN ZOMBI',W/2,62+Math.sin(t*2)*2,44);
ctx.font='bold 12px sans-serif';ctx.fillStyle='#e9ffd0';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillText('Toca una planta y luego una casilla · Recoge los soles',W/2,102);
ctx.fillText('Defiende tu jardín de las oleadas y del Gigante',W/2,118);
button('JUGAR',212);
if(hi>0){ctx.font='bold 11px sans-serif';ctx.fillStyle='#ffd24a';ctx.fillText('RECORD: '+hi,W/2,260);}
}
function drawOver(){
ctx.fillStyle='rgba(20,0,0,0.65)';ctx.fillRect(0,0,W,H);
title('LOS ZOMBIS LLEGARON',W/2,58,30,'#ff6a5a');
title('A TU CASA',W/2,90,34,'#ff6a5a');
ctx.font='bold 14px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillText('Oleada alcanzada: '+wave+'   ·   Zombis derrotados: '+kills,W/2,130);
ctx.fillStyle='#ffd24a';ctx.fillText('Puntos: '+score+'   ·   Record: '+hi,W/2,152);
ctx.fillStyle='#cfe9c0';ctx.font='12px sans-serif';
ctx.fillText(score>4000?'¡Jardinero legendario! 🏆':score>1500?'¡Buena defensa! 🌻':'Los zombis te ganaron esta vez 🧟',W/2,176);
button('REINTENTAR',204);
}
function render(){
var sx=0,sy=0;
if(shake>0){sx=(Math.random()-0.5)*shake*14;sy=(Math.random()-0.5)*shake*14;}
ctx.setTransform(1,0,0,1,sx,sy);
if(state=='menu'){drawMenu();}
else{
drawWorld();drawFX();drawUI();
ctx.setTransform(1,0,0,1,0,0);
if(banner>0&&state=='play'){
var al=Math.max(0,Math.min(1,banner,(bannerT.length?3.5-banner:0)+0.2));
ctx.globalAlpha=Math.min(1,al);title(bannerT,W/2,GY+CH*2.5,26,'#ffe9a8');ctx.globalAlpha=1;
}
if(paused){ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(0,0,W,H);title('PAUSA',W/2,H/2,38);}
if(state=='losing'){ctx.fillStyle='rgba(120,0,0,'+Math.min(0.5,loseT*0.3)+')';ctx.fillRect(0,0,W,H);if(loseT>0.5)title('¡LOS ZOMBIS ENTRARON!',W/2,H/2,28,'#ff6a5a');}
if(state=='over')drawOver();
}
ctx.setTransform(1,0,0,1,0,0);
if(flash>0){ctx.fillStyle='rgba(255,245,220,'+(flash*0.5)+')';ctx.fillRect(0,0,W,H);}
}
function loop(ts){
if(!last)last=ts;
var dt=Math.min(0.05,(ts-last)/1000);last=ts;
update(dt);render();
requestAnimationFrame(loop);
}
function pos(e){var r=c.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};}
function inBtn(x,y,by){return x>W/2-70&&x<W/2+70&&y>by-4&&y<by+38;}
function tap(x,y){
if(state=='menu'){if(inBtn(x,y,212))start();return;}
if(state=='over'){if(inBtn(x,y,204))start();return;}
if(state!='play')return;
if(y>=10&&y<=34){
if(x>=422&&x<=446){paused=!paused;return;}
if(x>=448&&x<=472){mute=!mute;return;}
if(x>=396&&x<=420&&!paused){shovel=!shovel;sel=-1;return;}
}
if(paused)return;
var i;
for(i=suns.length-1;i>=0;i--){
var s=suns[i];if(s.col)continue;
var dx=x-s.x,dy=y-s.y;
if(dx*dx+dy*dy<26*26){s.col=true;snd(900,0.12,'triangle',0.05,1500);return;}
}
if(y<GY){
for(i=0;i<PT.length;i++){
var cx=46+i*43;
if(x>=cx&&x<=cx+40&&y<=52){
if(sun>=PT[i].cost&&cards[i].cd<=0){sel=sel==i?-1:i;shovel=false;snd(500,0.06,'triangle',0.04,700);}
else{cards[i].shake=0.25;snd(160,0.12,'square',0.03,100);}
return;
}
}
return;
}
if(x>=GX&&x<GX+COLS*CW){
var cc=Math.floor((x-GX)/CW),r=Math.floor((y-GY)/CH);
if(r<0||r>=ROWS)return;
if(sel>=0&&!plants[r][cc]&&sun>=PT[sel].cost&&cards[sel].cd<=0){placePlant(r,cc,sel);return;}
if(shovel&&plants[r][cc]){var pp=plants[r][cc];spark(pp.x,pp.y,'#7a5230',10,60);plants[r][cc]=null;shovel=false;snd(200,0.1,'square',0.04,100);return;}
}
}
c.addEventListener('pointerdown',function(e){e.preventDefault();var p=pos(e);tap(p.x,p.y);});
c.addEventListener('contextmenu',function(e){e.preventDefault();});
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
                                messageText: '🌻 JARDÍN ZOMBI'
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
                                                    payload: GARDEN_HTML,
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
handler.help = ['plantas']
handler.tags = ['game']
handler.command = ['plantas']
export default handler
