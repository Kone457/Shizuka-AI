import crypto from 'crypto'

const GARDEN_HTML = `
<div id="pzBox" style="width:100%;position:relative;padding-bottom:60.42%;height:0;background:#1d3a14;overflow:hidden;font-family:'Trebuchet MS','Segoe UI',sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;">
<canvas id="pzC" width="480" height="290" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none;"></canvas>
</div>
<script>
(function(){
var c=document.getElementById('pzC'),ctx=c.getContext('2d');
var W=480,H=290,GX=40,GY=54,CW=45,CH=43,COLS=8,ROWS=5,TAU=6.2832;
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
{id:'sun',name:'Girasol',cost:50,cd:5,hp:60,st:0,cl:['#ffd21a','#8a4b14'],ds:'Produce soles extra'},
{id:'shoot',name:'Tirador',cost:100,cd:5,hp:60,st:0,cl:['#5fd04a','#3fa534'],ds:'Dispara guisantes'},
{id:'repeat',name:'Doble',cost:200,cd:6,hp:60,st:3,cl:['#3fb83a','#2a8a28'],ds:'Dispara dos guisantes seguidos'},
{id:'frost',name:'Escarcha',cost:175,cd:6,hp:60,st:2,cl:['#7fd6ff','#4aa8d8'],ds:'Guisantes helados que ralentizan'},
{id:'lob',name:'Repollo',cost:100,cd:5,hp:60,st:2,cl:['#8fd16a','#4e9a33'],ds:'Lanza repollos con mas daño'},
{id:'chomp',name:'Carnivora',cost:150,cd:10,hp:80,st:6,cl:['#8a4fc7','#5a2d8a'],ds:'Se traga un zombi, digiere lento'},
{id:'spike',name:'Espinas',cost:100,cd:8,hp:9999,st:3,cl:['#9ab36a','#5a7a3a'],ds:'Daña a los zombis que la pisan'},
{id:'wall',name:'Nuez',cost:50,cd:12,hp:600,st:0,cl:['#b8802e','#7a5220'],ds:'Muro resistente'},
{id:'tall',name:'Nuez alta',cost:125,cd:14,hp:1400,st:6,cl:['#b8802e','#7a5220'],ds:'Muro muy resistente'},
{id:'mine',name:'Mina',cost:25,cd:18,hp:30,st:8,cl:['#c9a66b','#6b4a2c'],ds:'Se arma y explota al contacto'},
{id:'squash',name:'Aplasta',cost:50,cd:18,hp:60,st:4,cl:['#7acb4a','#4e9a33'],ds:'Aplasta al zombi que se acerque'},
{id:'cherry',name:'Cereza',cost:150,cd:25,hp:9999,st:10,cl:['#e3262e','#a01820'],ds:'Explosion enorme en area'},
{id:'chili',name:'Chile',cost:125,cd:22,hp:9999,st:10,cl:['#e8341c','#a01820'],ds:'Quema toda la fila'}
];
var ZT={
normal:{hp:10,spd:9},
cone:{hp:24,spd:9},
bucket:{hp:50,spd:8.5},
runner:{hp:8,spd:18},
paper:{hp:20,spd:9},
football:{hp:80,spd:17}
};
var bank=[0,1,7,3,9,11,2];
try{var sv=JSON.parse(localStorage.getItem('pz_bank')||'null');if(sv&&sv.length&&sv.length<=7)bank=sv.filter(function(i){return i>=0&&i<PT.length;});}catch(e){}
var state='menu',t=0,last=0,paused=false,shake=0,flash=0,lastPick=-1,pickShake=0;
var sun,plants,zombies,peas,lobs,suns,mowers,parts,rings,txts,cards,sel,shovel,wave,queue,spawnT,waveTotal,restT,startT,sunT,banner,bannerMax,bannerT,kills,score,loseT,lastRow,scorch,amb,sunBump,stepT;
function reset(){
sun=100;plants=[];for(var r=0;r<ROWS;r++){plants.push([]);for(var cc=0;cc<COLS;cc++)plants[r].push(null);}
zombies=[];peas=[];lobs=[];suns=[];parts=[];rings=[];txts=[];scorch=[];
mowers=[];for(r=0;r<ROWS;r++)mowers.push({r:r,x:18,act:false,used:false});
cards=[];for(var i=0;i<bank.length;i++)cards.push({cd:PT[bank[i]].st||0,shake:0});
amb=[];for(i=0;i<9;i++)amb.push({x:Math.random()*W,y:GY+Math.random()*(H-GY),vx:8+Math.random()*10,ph:Math.random()*6,c:Math.random()<0.5?'#ffd6e8':'#fff'});
sel=-1;shovel=false;wave=0;queue=[];spawnT=0;waveTotal=1;restT=0;startT=16;sunT=4;banner=4;bannerMax=4;bannerT='PLANTA TUS DEFENSAS';
kills=0;score=0;loseT=0;lastRow=-1;shake=0;flash=0;paused=false;sunBump=0;stepT=0;
}
reset();
function rr(x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);}
function spark(x,y,col,n,sp){for(var i=0;i<n;i++){var a=Math.random()*TAU,s=Math.random()*(sp||60)+10;parts.push({k:'dot',x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:0,l:1,dl:1.5+Math.random()*1.5,c:col,s:1+Math.random()*2.5,rot:0,vr:0});}}
function chunk(k,x,y,vx,vy,col,sz){parts.push({k:k,x:x,y:y,vx:vx,vy:vy,g:520,l:1,dl:0.9,c:col,s:sz||7,rot:0,vr:(Math.random()-0.5)*10});}
function smoke(x,y,n){for(var i=0;i<n;i++)parts.push({k:'smoke',x:x+(Math.random()-0.5)*14,y:y,vx:(Math.random()-0.5)*24,vy:-20-Math.random()*34,g:0,l:1,dl:0.7,c:'#555',s:4+Math.random()*5,rot:0,vr:0});}
function ring(x,y,mr,col){rings.push({x:x,y:y,r:4,mr:mr,c:col,l:1});}
function txt(x,y,s,col){txts.push({x:x,y:y,t:s,c:col,l:1});}
function rowY(r){return GY+r*CH+CH/2;}
function colX(cc){return GX+cc*CW+CW/2;}
function addSun(x,y,ty,vy,v){suns.push({x:x,y:y,ty:ty,vy:vy,g:vy<0,landed:false,v:v||25,life:14,col:false,rot:Math.random()*6});}
function pickType(){
var w=wave,o=[['normal',1]];
if(w>=3)o.push(['cone',Math.min(1,0.3+0.05*w)]);
if(w>=5)o.push(['runner',0.25]);
if(w>=6)o.push(['paper',0.3]);
if(w>=7)o.push(['bucket',Math.min(1,0.15+0.04*w)]);
if(w>=10)o.push(['football',0.2]);
var sum=0,i;for(i=0;i<o.length;i++)sum+=o[i][1];
var r=Math.random()*sum;
for(i=0;i<o.length;i++){r-=o[i][1];if(r<=0)return o[i][0];}
return 'normal';
}
function startWave(){
wave++;
var n=Math.min(36,2+Math.floor(wave*1.5)),i;
var big=(wave%5==4),boss=(wave%5==0);
if(big)n=Math.floor(n*1.5);
queue=[];for(i=0;i<n;i++)queue.push(pickType());
if(boss)queue.splice(Math.floor(queue.length/2),0,'boss');
waveTotal=queue.length;
spawnT=1.5;
banner=3.5;bannerMax=3.5;bannerT=boss?'¡LLEGA EL GIGANTE!':big?'¡OLEADA ENORME!':'OLEADA '+wave;
snd(120,0.6,'sawtooth',0.06,80);
}
function spawnZ(type){
var r;do{r=Math.floor(Math.random()*ROWS);}while(r==lastRow&&Math.random()<0.8);
lastRow=r;
var m=1+0.02*wave,z;
if(type=='boss'){var hp=120+wave*9;z={type:'boss',row:r,x:W+34,hp:hp,mhp:hp,spd:6,t:Math.random()*6,slow:0,hit:0,dying:0,dead:false,arm:false,eat:null,smash:1.2,mowed:false,biteT:0,fire:false,enr:false};}
else{var d=ZT[type];var hp2=Math.round(d.hp*m);z={type:type,row:r,x:W+14,hp:hp2,mhp:hp2,spd:d.spd*(0.9+Math.random()*0.2),t:Math.random()*6,slow:0,hit:0,dying:0,dead:false,arm:false,eat:null,smash:0,mowed:false,biteT:0,fire:false,enr:false};}
zombies.push(z);
if(Math.random()<0.4)snd(90+Math.random()*40,0.5,'sawtooth',0.03,60);
}
function killZ(z){
if(z.dying>0||z.dead)return;
z.dying=0.0001;kills++;
score+=z.type=='boss'?500:10;
var y=rowY(z.row);
chunk('head',z.x,y-14,(Math.random()-0.5)*80,-170,z.fire?'#2a1a10':'#a9c58a');
spark(z.x,y,z.fire?'#ff8a1a':'#6a8f4a',10,70);
ring(z.x,y+14,z.type=='boss'?60:22,'rgba(200,180,140,1)');
if(z.fire)smoke(z.x,y,6);
if(z.type=='boss'){
shake=0.6;flash=0.8;ring(z.x,y,120,'#fa0');smoke(z.x,y,10);
for(var i=0;i<6;i++)addSun(z.x+(Math.random()-0.5)*80,y-20,y+(Math.random()-0.5)*50,-90,25);
txt(z.x,y-30,'+500','#ffd24a');
snd(70,0.9,'sawtooth',0.1,25);
}else{
if(Math.random()<0.1)addSun(z.x,y-6,y+6,-70,25);
snd(260,0.2,'sawtooth',0.04,60);
}
}
function hitZ(z,d,slow,fire){
if(z.dying>0)return;
z.hp-=d;z.hit=0.1;
if(slow){z.slow=3;for(var i=0;i<4;i++)parts.push({k:'dot',x:z.x,y:rowY(z.row)-6,vx:(Math.random()-0.5)*70,vy:-30-Math.random()*50,g:200,l:1,dl:1.6,c:'#c8f2ff',s:1.5+Math.random()*1.5,rot:0,vr:0});}
if(fire)z.fire=true;
if(z.type=='paper'&&!z.enr&&z.hp<=10&&z.hp>0){z.enr=true;z.spd*=2.4;chunk('paper',z.x-14,rowY(z.row),-60,-130,'#f4f0e0',9);chunk('paper',z.x-10,rowY(z.row)-4,40,-110,'#e0dccb',8);txt(z.x,rowY(z.row)-26,'¡GRRR!','#ff5a4a');snd(300,0.3,'sawtooth',0.05,500);}
if(!z.arm&&z.hp<z.mhp*0.5&&z.hp>0&&z.type!='boss'){z.arm=true;chunk('arm',z.x-8,rowY(z.row)-4,-60,-120,'#9bb87a');}
if(z.hp<=0)killZ(z);
}
function boomAt(x,y,rad,dmg,col){
ring(x,y,rad*1.3,col);ring(x,y,rad*0.8,'#fff');ring(x,y,rad*0.45,'#ff0');
spark(x,y,col,34,180);spark(x,y,'#ffd21a',22,140);smoke(x,y,9);
scorch.push({x:x,y:y+6,r:rad*0.55,l:1});
shake=Math.max(shake,0.5);flash=Math.max(flash,0.55);
for(var i=0;i<zombies.length;i++){
var z=zombies[i];if(z.dying>0)continue;
var dx=z.x-x,dy=rowY(z.row)-y;
if(dx*dx+dy*dy<rad*rad)hitZ(z,dmg,false,true);
}
snd(80,0.7,'sawtooth',0.1,30);
}
function placePlant(r,cc,slot){
var d=PT[bank[slot]];
var p={id:d.id,r:r,c:cc,x:colX(cc),y:rowY(r),hp:d.hp,mhp:d.hp,t:0,cd:1,arm:0,fuse:0,sh:0,hitT:0,pt:d.id=='sun'?4+Math.random()*3:0,burst:0,bt:0,dig:0,bite:0,st:0,jt:0,tx:0,jx:0,jy:0,biteFx:0};
if(d.id=='mine')p.arm=7;
if(d.id=='cherry')p.fuse=1.1;
if(d.id=='chili')p.fuse=0.9;
plants[r][cc]=p;
sun-=d.cost;cards[slot].cd=d.cd;sel=-1;
spark(p.x,p.y+12,'#7a5230',12,60);spark(p.x,p.y+12,'#6cc04a',6,50);ring(p.x,p.y+14,24,'rgba(200,170,120,1)');
snd(300,0.12,'triangle',0.05,520);
}
function plantDie(p){
var d=null;for(var i=0;i<PT.length;i++)if(PT[i].id==p.id)d=PT[i];
var cl=d?d.cl:['#4a8f2a','#2f7a2a'];
for(i=0;i<9;i++)chunk('bit',p.x,p.y,(Math.random()-0.5)*130,-60-Math.random()*110,cl[i%2],3+Math.random()*3);
ring(p.x,p.y+10,32,'rgba(200,180,140,1)');smoke(p.x,p.y+8,3);
plants[p.r][p.c]=null;
}
function bitePlant(p,z){
var d=null;for(var i=0;i<PT.length;i++)if(PT[i].id==p.id)d=PT[i];
var cl=d?d.cl:['#4a8f2a','#2f7a2a'];
p.hitT=0.18;
for(i=0;i<4;i++)chunk('bit',p.x+8,p.y-2+Math.random()*10,-30-Math.random()*60,-70-Math.random()*60,cl[i%2],2+Math.random()*2.5);
parts.push({k:'dot',x:z.x-8,y:rowY(z.row)-6,vx:-10,vy:10,g:240,l:1,dl:1.4,c:'#7fa832',s:1.8,rot:0,vr:0});
snd(130+Math.random()*50,0.09,'square',0.028,70);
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
function start(){
try{localStorage.setItem('pz_bank',JSON.stringify(bank));}catch(e){}
reset();state='play';snd(300,0.3,'triangle',0.05,900);
}
function seeAhead(p,range){
for(var j=0;j<zombies.length;j++){var z=zombies[j];if(z.row==p.r&&z.dying==0&&z.x>p.x-6&&z.x<p.x+range)return z;}
return null;
}
function updatePlants(dt){
var r,cc,j,k;
for(r=0;r<ROWS;r++)for(cc=0;cc<COLS;cc++){
var p=plants[r][cc];if(!p)continue;
p.t+=dt;if(p.sh>0)p.sh-=dt;if(p.hitT>0)p.hitT-=dt;if(p.bite>0)p.bite-=dt;
if(p.hp<=0){plantDie(p);continue;}
var id=p.id;
if(id=='sun'){
p.pt-=dt;
if(p.pt<=0){p.pt=7.5;addSun(p.x+(Math.random()-0.5)*8,p.y-4,p.y+12,-85,25);}
}else if(id=='shoot'||id=='frost'||id=='repeat'){
p.cd-=dt;
if(p.burst>0){p.bt-=dt;if(p.bt<=0){p.burst=0;peas.push({x:p.x+16,y:p.y-6,row:r,frost:false});p.sh=0.12;snd(560,0.06,'sine',0.025,280);}}
if(p.cd<=0){
var seen=false;
for(j=0;j<zombies.length;j++){var z=zombies[j];if(z.row==r&&z.dying==0&&z.x>p.x&&z.x<W+4){seen=true;break;}}
if(seen){
peas.push({x:p.x+16,y:p.y-6,row:r,frost:id=='frost'});p.cd=1.4;p.sh=0.12;
if(id=='repeat'){p.burst=1;p.bt=0.16;}
spark(p.x+18,p.y-6,id=='frost'?'#c8f2ff':'#d8ff9a',3,40);
snd(id=='frost'?700:520,0.07,'sine',0.03,260);
}
}
}else if(id=='lob'){
p.cd-=dt;
if(p.cd<=0){
var tz=null;
for(j=0;j<zombies.length;j++){var zl=zombies[j];if(zl.row==r&&zl.dying==0&&zl.x>p.x&&zl.x<W-6){if(!tz||zl.x<tz.x)tz=zl;}}
if(tz){lobs.push({x:p.x+8,y:p.y-8,x0:p.x+8,y0:p.y-8,u:0,z:tz,row:r});p.cd=1.9;p.sh=0.25;snd(300,0.15,'triangle',0.04,600);}
}
}else if(id=='chomp'){
if(p.dig>0){p.dig-=dt;if(Math.random()<dt*2)parts.push({k:'dot',x:p.x,y:p.y-8,vx:(Math.random()-0.5)*20,vy:-30,g:0,l:1,dl:1,c:'#d9b0ff',s:2,rot:0,vr:0});}
else{
var cz=seeAhead(p,58);
if(cz){
p.bite=0.5;
if(cz.type=='boss'){hitZ(cz,60,false,false);p.dig=10;txt(p.x+20,p.y-20,'-60','#ff5a4a');}
else{cz.dead=true;kills++;score+=10;p.dig=22;spark(cz.x,rowY(cz.row),'#8aa84a',12,90);chunk('bit',p.x+14,p.y-6,40,-90,'#a9c58a',4);txt(p.x+16,p.y-22,'¡ÑAM!','#d9b0ff');}
shake=Math.max(shake,0.12);ring(p.x+20,p.y-4,26,'#d9b0ff');snd(200,0.25,'sawtooth',0.07,60);
}
}
}else if(id=='spike'){
p.cd-=dt;
if(p.cd<=0){
var hit=false;
for(j=0;j<zombies.length;j++){var zs=zombies[j];if(zs.row==r&&zs.dying==0&&Math.abs(zs.x-p.x)<CW/2+6){hitZ(zs,2,false,false);spark(zs.x,rowY(zs.row)+12,'#b9d08a',3,50);hit=true;}}
if(hit){p.cd=0.5;snd(420,0.05,'square',0.02,300);}
}
}else if(id=='squash'){
if(p.st==0){var sz=seeAhead(p,62);if(sz){p.st=1;p.jt=0;p.tx=sz.x;snd(250,0.2,'sawtooth',0.04,500);}}
else if(p.st==1){p.jt+=dt;p.jx=Math.sin(p.jt*60)*1.5;if(p.jt>=0.3){p.st=2;p.jt=0;p.jx=0;}}
else{
p.jt+=dt;var u=Math.min(1,p.jt/0.32);
p.jx=(p.tx-p.x)*u;p.jy=-Math.sin(u*Math.PI)*46;
if(u>=1){
for(k=0;k<zombies.length;k++){var zq=zombies[k];if(zq.row==r&&zq.dying==0&&Math.abs(zq.x-p.tx)<32)hitZ(zq,150,false,false);}
ring(p.tx,p.y+12,46,'rgba(200,180,140,1)');spark(p.tx,p.y+12,'#8a6a42',16,90);shake=Math.max(shake,0.35);
snd(70,0.3,'sawtooth',0.09,35);
plants[r][cc]=null;
}
}
}else if(id=='mine'){
if(p.arm>0){p.arm-=dt;}
else{
var mz=seeAhead(p,30);
if(mz&&mz.x>p.x-14){
plants[r][cc]=null;
ring(p.x,p.y,62,'#fa4');spark(p.x,p.y,'#ffb347',26,150);smoke(p.x,p.y,5);shake=Math.max(shake,0.35);
scorch.push({x:p.x,y:p.y+8,r:20,l:1});
for(k=0;k<zombies.length;k++){var q=zombies[k];if(q.dying>0)continue;var ddx=q.x-p.x,ddy=rowY(q.row)-p.y;if(ddx*ddx+ddy*ddy<2800)hitZ(q,70,false,true);}
snd(90,0.5,'sawtooth',0.09,35);
}
}
}else if(id=='cherry'){
p.fuse-=dt;
if(p.fuse<=0){plants[r][cc]=null;boomAt(p.x,p.y,76,95,'#ff3b30');}
}else if(id=='chili'){
p.fuse-=dt;
if(p.fuse<=0){
plants[r][cc]=null;
ring(p.x,p.y,50,'#ff8a1a');flash=Math.max(flash,0.4);shake=Math.max(shake,0.4);
for(k=0;k<70;k++){var fx=p.x+k*6.5+Math.random()*10,fc=['#ff3b00','#ff8a00','#ffd21a'][k%3];parts.push({k:'dot',x:fx,y:p.y+(Math.random()-0.5)*18,vx:(Math.random()-0.2)*40,vy:-30-Math.random()*70,g:0,l:1,dl:1.1+Math.random(),c:fc,s:2+Math.random()*3,rot:0,vr:0});}
for(k=0;k<9;k++)smoke(p.x+k*40,p.y,1);
for(k=0;k<zombies.length;k++){var zc=zombies[k];if(zc.row==r&&zc.dying==0)hitZ(zc,150,false,true);}
for(k=0;k<6;k++)scorch.push({x:p.x+k*60,y:p.y+8,r:24,l:1});
snd(120,0.8,'sawtooth',0.09,40);
}
}
}
}
function updatePlay(dt){
var i,j,r,cc;
if(banner>0)banner-=dt;
if(sunBump>0)sunBump-=dt;
if(startT>0){startT-=dt;if(startT<=0)startWave();}
else{
if(queue.length>0){
spawnT-=dt;
if(spawnT<=0){spawnZ(queue.shift());spawnT=Math.max(1.3,6.2-wave*0.25)*(0.7+Math.random()*0.6);}
}else if(zombies.length==0){
restT+=dt;if(restT>8){restT=0;startWave();}
}else restT=0;
}
sunT-=dt;
if(sunT<=0){addSun(50+Math.random()*(W-100),-12,90+Math.random()*160,38,25);sunT=6+Math.random()*3;}
for(i=0;i<cards.length;i++){if(cards[i].cd>0)cards[i].cd=Math.max(0,cards[i].cd-dt);if(cards[i].shake>0)cards[i].shake-=dt;}
updatePlants(dt);
for(i=peas.length-1;i>=0;i--){
var pe=peas[i];pe.x+=170*dt;
var gone=pe.x>W+10;
if(!gone){
for(j=0;j<zombies.length;j++){
var zz=zombies[j];if(zz.row!=pe.row||zz.dying>0)continue;
var rad=zz.type=='boss'?24:10;
if(pe.x>zz.x-rad&&pe.x<zz.x+8){
hitZ(zz,1,pe.frost,false);
spark(pe.x,pe.y,pe.frost?'#9fe6ff':'#8fe04a',6,60);
ring(pe.x,pe.y,10,pe.frost?'#c8f2ff':'#d8ff9a');
snd(220,0.04,'square',0.015,120);gone=true;break;
}
}
}
if(gone)peas.splice(i,1);
}
for(i=lobs.length-1;i>=0;i--){
var lb=lobs[i];lb.u+=dt/0.75;
var tz=lb.z,tx=tz.dying>0?lb.x:tz.x,ty=rowY(lb.row)-6;
lb.x=lb.x0+(tx-lb.x0)*Math.min(1,lb.u);
lb.y=lb.y0+(ty-lb.y0)*Math.min(1,lb.u)-Math.sin(Math.min(1,lb.u)*Math.PI)*42;
if(lb.u>=1){
if(tz.dying==0){hitZ(tz,3,false,false);txt(tz.x,rowY(lb.row)-26,'-3','#8fd16a');}
spark(lb.x,lb.y,'#8fd16a',10,80);ring(lb.x,lb.y,14,'#c8f09a');snd(160,0.1,'square',0.03,90);
lobs.splice(i,1);
}
}
for(i=0;i<mowers.length;i++){
var m=mowers[i];
if(m.act){
m.x+=300*dt;
if(Math.random()<0.7)parts.push({k:'bit',x:m.x-10,y:rowY(m.r)+12,vx:-40-Math.random()*60,vy:-40-Math.random()*60,g:420,l:1,dl:1.6,c:Math.random()<0.5?'#4e9a33':'#7a5a38',s:2+Math.random()*2,rot:0,vr:6});
for(j=0;j<zombies.length;j++){
var zm=zombies[j];if(zm.row!=m.r||zm.dying>0)continue;
if(Math.abs(zm.x-m.x)<26){
if(zm.type=='boss'){if(!zm.mowed){zm.mowed=true;hitZ(zm,120,false,false);}}
else{killZ(zm);}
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
if(pl&&pl.id!='spike'){var px=colX(cc);if(z3.x-10<px+12&&z3.x-10>px-26){tp=pl;break;}}
}
z3.eat=tp;
if(tp){
if(z3.type=='boss'){z3.smash-=dt;if(z3.smash<=0){z3.smash=1.2;tp.hp=0;shake=Math.max(shake,0.3);ring(tp.x,tp.y,44,'#fa0');spark(tp.x,tp.y,'#ffb347',12,90);snd(70,0.3,'sawtooth',0.07,40);}}
else{
tp.hp-=20*dt*(z3.slow>0?0.6:1);
z3.biteT-=dt;if(z3.biteT<=0){z3.biteT=0.42;bitePlant(tp,z3);}
}
}else{
z3.x-=z3.spd*(z3.slow>0?0.5:1)*dt;
if(z3.type=='boss'){stepT-=dt;if(stepT<=0){stepT=0.8;shake=Math.max(shake,0.12);ring(z3.x,rowY(z3.row)+16,34,'rgba(200,180,140,1)');}}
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
if(d<10){sun+=s.v;sunBump=0.25;suns.splice(i,1);spark(22,28,'#ffe14d',8,60);continue;}
s.x+=dx/d*440*dt;s.y+=dy/d*440*dt;
if(Math.random()<0.8)parts.push({k:'dot',x:s.x,y:s.y,vx:0,vy:0,g:0,l:1,dl:3,c:'#ffe14d',s:2,rot:0,vr:0});
}else{
if(s.g){s.vy+=260*dt;s.y+=s.vy*dt;if(s.vy>0&&s.y>=s.ty){s.y=s.ty;s.vy=0;s.g=false;s.landed=true;}}
else if(!s.landed){s.y+=s.vy*dt;if(s.y>=s.ty){s.y=s.ty;s.landed=true;}}
else{s.life-=dt;if(s.life<=0)suns.splice(i,1);}
}
}
}
function update(dt){
t+=dt;
var i;
if(state=='play'&&!paused)updatePlay(dt);
if(state=='losing'){
loseT+=dt;
for(i=0;i<zombies.length;i++){var z=zombies[i];if(z.dying==0){z.t+=dt;z.x-=z.spd*dt*0.5;}}
if(loseT>2.2)showOver();
}
if(pickShake>0)pickShake-=dt;
if(!paused){
for(i=0;i<amb.length;i++){var a=amb[i];a.x+=a.vx*dt;a.y+=Math.sin(t*1.5+a.ph)*10*dt+6*dt;if(a.x>W+10){a.x=-10;a.y=GY+Math.random()*(H-GY);}if(a.y>H)a.y=GY;}
for(i=parts.length-1;i>=0;i--){var p=parts[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.rot+=p.vr*dt;p.l-=p.dl*dt;if(p.l<=0)parts.splice(i,1);}
for(i=rings.length-1;i>=0;i--){var r=rings[i];r.r+=(r.mr-r.r)*8*dt+30*dt;r.l-=2.4*dt;if(r.l<=0)rings.splice(i,1);}
for(i=txts.length-1;i>=0;i--){var x=txts[i];x.y-=30*dt;x.l-=1.2*dt;if(x.l<=0)txts.splice(i,1);}
for(i=scorch.length-1;i>=0;i--){scorch[i].l-=dt/9;if(scorch[i].l<=0)scorch.splice(i,1);}
if(shake>0)shake=Math.max(0,shake-dt*1.2);
if(flash>0)flash=Math.max(0,flash-dt*2.2);
}
}
function drawLawn(){
var g=ctx.createLinearGradient(0,0,0,GY);g.addColorStop(0,'#5db8f0');g.addColorStop(1,'#bfe8ff');
ctx.fillStyle=g;ctx.fillRect(0,0,W,GY);
ctx.fillStyle='rgba(255,255,255,0.8)';
for(var i=0;i<3;i++){var cx=((t*6+i*190)%(W+120))-60,cy=14+i*9;ctx.beginPath();ctx.ellipse(cx,cy,26,8,0,0,TAU);ctx.ellipse(cx+14,cy-4,16,8,0,0,TAU);ctx.fill();}
for(var r=0;r<ROWS+1;r++){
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
ctx.save();ctx.translate(x,y);
var k=1;
if(p&&p.t<0.3){var u=Math.min(1,p.t/0.28);k=1+2.70158*Math.pow(u-1,3)+1.70158*Math.pow(u-1,2);}
ctx.scale(s*k,s*k);
if(p&&p.hp!==undefined&&p.mhp<5000){var hr=Math.max(0,p.hp/p.mhp);if(hr<0.5)ctx.scale(1,0.9+hr*0.2);}
var tt=p?p.t:t,sw=Math.sin(tt*2+(p?(p.r||0)+(p.c||0):0))*1.2;
if(p&&p.hitT>0)ctx.translate(Math.sin(t*90)*1.6,0);
if(p&&p.jx)ctx.translate(p.jx,p.jy||0);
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
}else if(id=='shoot'||id=='frost'||id=='repeat'){
var fr=id=='frost',rp=id=='repeat',rc=(p&&p.sh>0)?-3:0;
ctx.strokeStyle='#2f7a2a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,16);ctx.lineTo(sw*0.4,2);ctx.stroke();
ctx.fillStyle='#43a038';ctx.beginPath();ctx.ellipse(-7,10,6,3,-0.5,0,TAU);ctx.ellipse(6,12,6,3,0.5,0,TAU);ctx.fill();
ctx.save();ctx.translate(sw+rc,-5);
ctx.fillStyle=fr?'#7fd6ff':rp?'#3fb83a':'#5fd04a';ctx.beginPath();ctx.arc(0,0,10,0,TAU);ctx.fill();
ctx.fillStyle=fr?'#4aa8d8':rp?'#2a8a28':'#3fa534';rr(7,-5,10,10,3);ctx.fill();
if(rp){rr(7,-9,8,5,2);ctx.fill();}
ctx.fillStyle='#14320e';ctx.beginPath();ctx.ellipse(17,0,2,3.4,0,0,TAU);ctx.fill();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-1,-4,3,0,TAU);ctx.fill();
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(0,-4,1.5,0,TAU);ctx.fill();
if(rp){ctx.strokeStyle='#14320e';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-5,-8);ctx.lineTo(3,-6);ctx.stroke();}
ctx.fillStyle=fr?'#4aa8d8':rp?'#2a8a28':'#3fa534';ctx.beginPath();ctx.moveTo(-4,-8);ctx.lineTo(-10,-14);ctx.lineTo(0,-10);ctx.fill();
if(fr){ctx.fillStyle='#e8faff';ctx.beginPath();ctx.moveTo(-6,-8);ctx.lineTo(-4,-15);ctx.lineTo(-1,-9);ctx.lineTo(2,-16);ctx.lineTo(4,-9);ctx.lineTo(8,-14);ctx.lineTo(7,-6);ctx.fill();}
if(p&&p.sh>0.08){ctx.fillStyle='rgba(255,255,200,0.9)';ctx.beginPath();ctx.arc(19,0,4,0,TAU);ctx.fill();}
ctx.restore();
}else if(id=='lob'){
var ang=(p&&p.sh>0)?-0.9:0.2;
ctx.strokeStyle='#2f7a2a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,16);ctx.lineTo(0,2);ctx.stroke();
ctx.fillStyle='#43a038';ctx.beginPath();ctx.ellipse(-7,12,6,3,-0.5,0,TAU);ctx.fill();
ctx.fillStyle='#7a5a38';ctx.beginPath();ctx.ellipse(0,5,9,6,0,0,TAU);ctx.fill();
ctx.save();ctx.translate(2,2);ctx.rotate(ang);
ctx.fillStyle='#8a6a42';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(16,-5);ctx.lineTo(18,4);ctx.closePath();ctx.fill();
if(!(p&&p.sh>0.05)){ctx.fillStyle='#8fd16a';ctx.beginPath();ctx.arc(14,-8,7,0,TAU);ctx.fill();ctx.strokeStyle='#4e9a33';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(14,-8,4,0.5,4);ctx.moveTo(14,-14);ctx.lineTo(14,-2);ctx.stroke();}
ctx.restore();
ctx.fillStyle='#8fd16a';ctx.beginPath();ctx.arc(-3,-5,9,0,TAU);ctx.fill();
ctx.strokeStyle='#4e9a33';ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(-3,-5,5.5,0.5,4.2);ctx.arc(-3,-5,2.5,1,5);ctx.stroke();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-6,-7,2.2,0,TAU);ctx.arc(0,-7,2.2,0,TAU);ctx.fill();
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-5.5,-7,1,0,TAU);ctx.arc(0.5,-7,1,0,TAU);ctx.fill();
}else if(id=='chomp'){
var dig=p&&p.dig>0,bt=p&&p.bite>0,op=dig||bt?0.05:0.55+Math.sin(t*5)*0.15;
ctx.strokeStyle='#2f7a2a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,16);ctx.lineTo(-2,2);ctx.stroke();
ctx.fillStyle='#43a038';ctx.beginPath();ctx.ellipse(-8,12,6,3,-0.5,0,TAU);ctx.ellipse(7,13,6,3,0.5,0,TAU);ctx.fill();
ctx.save();ctx.translate(-1+(bt?8:0),-6);
ctx.fillStyle='#8a4fc7';
ctx.save();ctx.rotate(-op);ctx.beginPath();ctx.arc(0,0,12,Math.PI,TAU);ctx.lineTo(12,0);ctx.lineTo(-12,0);ctx.fill();ctx.restore();
ctx.save();ctx.rotate(op);ctx.fillStyle='#6a35a3';ctx.beginPath();ctx.arc(0,0,12,0,Math.PI);ctx.fill();ctx.restore();
if(op>0.2){ctx.fillStyle='#b02a4a';ctx.beginPath();ctx.ellipse(0,0,10,op*9,0,0,TAU);ctx.fill();
ctx.fillStyle='#fff';for(var q=-8;q<=8;q+=4){ctx.beginPath();ctx.moveTo(q-2,-op*9*0.7);ctx.lineTo(q,-op*9*0.1);ctx.lineTo(q+2,-op*9*0.7);ctx.fill();ctx.beginPath();ctx.moveTo(q-2,op*9*0.7);ctx.lineTo(q,op*9*0.1);ctx.lineTo(q+2,op*9*0.7);ctx.fill();}}
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-4,-9-op*8,3,0,TAU);ctx.fill();
ctx.fillStyle='#111';if(dig){ctx.fillRect(-7,-9-op*8,6,1.5);}else{ctx.beginPath();ctx.arc(-3.5,-9-op*8,1.4,0,TAU);ctx.fill();}
ctx.fillStyle='#ffd6f0';ctx.beginPath();ctx.arc(5,-12-op*8,2.2,0,TAU);ctx.arc(8,-8-op*8,1.6,0,TAU);ctx.fill();
ctx.restore();
}else if(id=='spike'){
ctx.fillStyle='#4e9a33';ctx.beginPath();ctx.ellipse(0,13,19,6,0,0,TAU);ctx.fill();
for(var sp=-14;sp<=14;sp+=7){ctx.fillStyle='#9ab36a';ctx.beginPath();ctx.moveTo(sp-3.5,13);ctx.lineTo(sp,2+Math.sin(sp)*1.5);ctx.lineTo(sp+3.5,13);ctx.fill();ctx.fillStyle='#e8f2c8';ctx.beginPath();ctx.moveTo(sp-1,6);ctx.lineTo(sp,2+Math.sin(sp)*1.5);ctx.lineTo(sp+1,6);ctx.fill();}
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-4,12,1.2,0,TAU);ctx.arc(4,12,1.2,0,TAU);ctx.fill();
}else if(id=='wall'||id=='tall'){
var tl=id=='tall',hpr2=p?p.hp/p.mhp:1,ry=tl?25:17,cy=tl?-4:2;
ctx.fillStyle='#b8802e';ctx.beginPath();ctx.ellipse(0,cy,tl?13:14,ry,0,0,TAU);ctx.fill();
ctx.fillStyle='rgba(255,220,150,0.35)';ctx.beginPath();ctx.ellipse(-5,cy-6,5,tl?14:9,0.3,0,TAU);ctx.fill();
var ey=tl?-14:-4;
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-5,ey,3.2,0,TAU);ctx.arc(5,ey,3.2,0,TAU);ctx.fill();
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-4.5,ey,1.5,0,TAU);ctx.arc(5.5,ey,1.5,0,TAU);ctx.fill();
ctx.strokeStyle='#5a3a10';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,ey+10,4,0.3,2.8);ctx.stroke();
if(hpr2<0.66){ctx.beginPath();ctx.moveTo(-8,ey-6);ctx.lineTo(-3,ey+2);ctx.lineTo(-7,ey+7);ctx.stroke();}
if(hpr2<0.33){ctx.beginPath();ctx.moveTo(8,ey-4);ctx.lineTo(4,ey+6);ctx.lineTo(9,ey+12);ctx.moveTo(-6,ey+14);ctx.lineTo(0,ey+18);ctx.stroke();}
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
}else if(id=='squash'){
var wu=p&&p.st==1;
ctx.fillStyle='#7acb4a';ctx.beginPath();ctx.ellipse(0,4,12,14,0,0,TAU);ctx.fill();
ctx.fillStyle='#5fb03a';ctx.beginPath();ctx.ellipse(-6,5,3,11,0.2,0,TAU);ctx.ellipse(6,5,3,11,-0.2,0,TAU);ctx.fill();
ctx.fillStyle='#4e8a2a';rr(-2,-12,4,6,1);ctx.fill();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-4.5,-1,3.2,0,TAU);ctx.arc(4.5,-1,3.2,0,TAU);ctx.fill();
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-4,-1,1.5,0,TAU);ctx.arc(5,-1,1.5,0,TAU);ctx.fill();
ctx.strokeStyle='#14320e';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-8,-6);ctx.lineTo(-2,-3);ctx.moveTo(8,-6);ctx.lineTo(2,-3);ctx.stroke();
ctx.beginPath();ctx.arc(0,8,4,3.4,6);ctx.stroke();
if(wu){ctx.fillStyle='rgba(255,60,60,0.25)';ctx.beginPath();ctx.ellipse(0,4,13,15,0,0,TAU);ctx.fill();}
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
}else if(id=='chili'){
var pc=p?1+Math.max(0,(0.6-p.fuse))*0.3*Math.sin(t*40):1;
ctx.scale(pc,pc);
ctx.fillStyle=(p&&p.fuse<0.4&&Math.floor(t*14)%2==0)?'#ff9a7a':'#e8341c';
ctx.beginPath();ctx.moveTo(-9,-8);ctx.quadraticCurveTo(-13,12,2,17);ctx.quadraticCurveTo(12,14,9,-6);ctx.quadraticCurveTo(0,-14,-9,-8);ctx.fill();
ctx.fillStyle='rgba(255,255,255,0.35)';ctx.beginPath();ctx.ellipse(-5,0,2.5,8,0.15,0,TAU);ctx.fill();
ctx.fillStyle='#3f9a2a';ctx.beginPath();ctx.moveTo(-9,-8);ctx.lineTo(-3,-18);ctx.lineTo(3,-8);ctx.lineTo(9,-12);ctx.lineTo(8,-6);ctx.quadraticCurveTo(0,-14,-9,-8);ctx.fill();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-3,-1,3,0,TAU);ctx.arc(5,-1,3,0,TAU);ctx.fill();
ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-2.5,-1,1.3,0,TAU);ctx.arc(5.5,-1,1.3,0,TAU);ctx.fill();
ctx.strokeStyle='#14320e';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-7,-5);ctx.lineTo(-1,-3);ctx.moveTo(9,-5);ctx.lineTo(3,-3);ctx.stroke();
ctx.beginPath();ctx.arc(1,8,3.5,3.4,6);ctx.stroke();
}
if(p&&p.hitT>0){ctx.fillStyle='rgba(255,70,50,0.28)';ctx.beginPath();ctx.arc(0,0,17,0,TAU);ctx.fill();}
ctx.restore();
}
function drawZombie(z){
var y=rowY(z.row)+6,s=z.type=='boss'?1.8:1;
ctx.save();ctx.translate(z.x,y);
if(z.dying>0){var fa=Math.min(1.5,z.dying*3);ctx.translate(0,12*s);ctx.rotate(fa);ctx.translate(0,-12*s);ctx.globalAlpha=Math.max(0,1-z.dying/0.9);}
ctx.scale(s,s);
var spd=(z.type=='runner'||z.enr)?15:z.type=='football'?13:8,ph=z.t*spd*(z.slow>0?0.5:1),bob=Math.abs(Math.sin(ph))*1.6;
var mun=z.eat?Math.abs(Math.sin(z.t*9)):0;
if(z.eat)bob=Math.sin(z.t*16)*1.2;
var hx=-1-mun*3,hy=-15-bob*0.5+mun*2;
ctx.fillStyle='rgba(0,0,0,0.25)';ctx.beginPath();ctx.ellipse(0,15,11,3,0,0,TAU);ctx.fill();
ctx.fillStyle='#3f4a68';
ctx.save();ctx.translate(-3,6);ctx.rotate(Math.sin(ph)*0.5);rr(-2.5,0,5,10,2);ctx.fill();ctx.fillStyle='#222';ctx.fillRect(-4.5,9,8,3);ctx.restore();
ctx.save();ctx.translate(3,6);ctx.rotate(-Math.sin(ph)*0.5);ctx.fillStyle='#3f4a68';rr(-2.5,0,5,10,2);ctx.fill();ctx.fillStyle='#222';ctx.fillRect(-4.5,9,8,3);ctx.restore();
var sh=z.type=='runner'?'#b83a3a':z.type=='boss'?'#5a2d6e':z.type=='football'?'#c0392b':z.type=='paper'?'#6a8a9a':'#8b5e3c';
ctx.fillStyle=sh;rr(-8,-8-bob*0.3,16,16,3);ctx.fill();
if(z.type=='football'){ctx.fillStyle='#333';rr(-11,-9,22,6,3);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 8px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('7',0,3);}
ctx.fillStyle='rgba(0,0,0,0.25)';ctx.beginPath();ctx.moveTo(-8,5);ctx.lineTo(-5,8);ctx.lineTo(-2,5);ctx.lineTo(1,8);ctx.lineTo(4,5);ctx.lineTo(8,8);ctx.lineTo(8,5);ctx.fill();
if(z.type=='boss'){ctx.fillStyle='#d4a017';ctx.beginPath();ctx.moveTo(-9,-8);ctx.lineTo(-13,-14);ctx.lineTo(-5,-9);ctx.fill();ctx.beginPath();ctx.moveTo(9,-8);ctx.lineTo(13,-14);ctx.lineTo(5,-9);ctx.fill();}
var ar=z.eat?Math.sin(z.t*16)*3+mun*4:Math.sin(ph)*2.5;
ctx.fillStyle='#9bb87a';
if(!z.arm){ctx.save();ctx.translate(-5,-3);ctx.rotate(-0.1+ar*0.04);rr(-17,-2,17,4.5,2);ctx.fill();ctx.restore();}
ctx.save();ctx.translate(-4,-1);ctx.rotate(0.05-ar*0.04);rr(-15,-1,15,4.5,2);ctx.fill();ctx.restore();
if(z.type=='paper'&&!z.enr){ctx.save();ctx.translate(-19,-2);ctx.rotate(-0.08);ctx.fillStyle='#f4f0e0';ctx.fillRect(-8,-10,15,20);ctx.strokeStyle='#8a8576';ctx.lineWidth=0.8;for(var ln=-7;ln<8;ln+=3){ctx.beginPath();ctx.moveTo(-6,ln);ctx.lineTo(5,ln);ctx.stroke();}ctx.fillStyle='#555';ctx.fillRect(-6,-9,11,3);ctx.restore();}
ctx.fillStyle='#a9c58a';ctx.beginPath();ctx.arc(hx,hy,8,0,TAU);ctx.fill();
ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(hx-4,hy-1,2.8,0,TAU);ctx.arc(hx+3,hy-1,2.4,0,TAU);ctx.fill();
ctx.fillStyle=(z.type=='boss'||z.enr)?'#f11':'#111';ctx.beginPath();ctx.arc(hx-4.8,hy-1,1.3,0,TAU);ctx.arc(hx+2.2,hy-1,1.1,0,TAU);ctx.fill();
if(z.eat){ctx.fillStyle='#4a1010';ctx.beginPath();ctx.ellipse(hx-3,hy+5,4.5,1+mun*3.2,0,0,TAU);ctx.fill();ctx.fillStyle='#e8e8d0';ctx.fillRect(hx-6,hy+4-mun*1.5,2,2);ctx.fillRect(hx-1,hy+4-mun*1.5,2,2);}
else{ctx.strokeStyle='#3a1a1a';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(hx-5,hy+4);ctx.lineTo(hx+1,hy+3.5);ctx.stroke();}
ctx.strokeStyle='#33261a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(hx-2,hy-8);ctx.lineTo(hx-4,hy-12);ctx.moveTo(hx+1,hy-8);ctx.lineTo(hx+1,hy-13);ctx.moveTo(hx+4,hy-8);ctx.lineTo(hx+6,hy-12);ctx.stroke();
if(z.type=='cone'){ctx.fillStyle='#ff8a1a';ctx.beginPath();ctx.moveTo(hx-9,hy-6);ctx.lineTo(hx+7,hy-6);ctx.lineTo(hx-1,hy-21);ctx.closePath();ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(hx-6,hy-11);ctx.lineTo(hx+4,hy-11);ctx.lineTo(hx+2,hy-14);ctx.lineTo(hx-4,hy-14);ctx.fill();}
if(z.type=='bucket'){ctx.fillStyle='#9aa3ae';ctx.beginPath();ctx.moveTo(hx-9,hy-19);ctx.lineTo(hx+7,hy-19);ctx.lineTo(hx+9,hy-5);ctx.lineTo(hx-11,hy-5);ctx.closePath();ctx.fill();ctx.fillStyle='#c9d1da';ctx.fillRect(hx-9,hy-19,16,3);}
if(z.type=='football'){ctx.fillStyle='#c0392b';ctx.beginPath();ctx.arc(hx,hy-1,9.5,Math.PI,TAU);ctx.lineTo(hx+9.5,hy+2);ctx.lineTo(hx-9.5,hy+2);ctx.fill();ctx.strokeStyle='#ddd';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(hx-8,hy+1);ctx.lineTo(hx-2,hy+4);ctx.lineTo(hx-8,hy+5);ctx.stroke();}
if(z.slow>0){ctx.fillStyle='rgba(110,200,255,0.35)';rr(-12,-30,24,46,8);ctx.fill();ctx.fillStyle='rgba(230,250,255,0.85)';for(var ic=-8;ic<=8;ic+=8){ctx.beginPath();ctx.moveTo(ic-2,16);ctx.lineTo(ic,8);ctx.lineTo(ic+2,16);ctx.fill();}}
if(z.hit>0){ctx.fillStyle='rgba(255,255,255,0.5)';rr(-12,-30,24,46,8);ctx.fill();}
if(z.fire){ctx.fillStyle='rgba(25,12,5,'+(z.dying>0?0.7:0.35)+')';rr(-12,-30,24,46,8);ctx.fill();if(z.dying==0&&Math.floor(t*12)%2==0){ctx.fillStyle='rgba(255,140,30,0.7)';ctx.beginPath();ctx.moveTo(-6,-24);ctx.lineTo(-2,-34);ctx.lineTo(2,-24);ctx.fill();}}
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
var bp=sunBump>0?1+sunBump*0.8:1;
ctx.fillStyle='rgba(60,30,10,0.85)';rr(3,3,40,48,6);ctx.fill();
ctx.strokeStyle='#d4a017';ctx.lineWidth=1.5;rr(3,3,40,48,6);ctx.stroke();
ctx.save();ctx.translate(23,19);ctx.scale(bp,bp);
var gg=ctx.createRadialGradient(-2,-2,1,0,0,9);gg.addColorStop(0,'#fffbd0');gg.addColorStop(1,'#f59e0b');
ctx.fillStyle=gg;ctx.beginPath();ctx.arc(0,0,9,0,TAU);ctx.fill();ctx.restore();
ctx.fillStyle='#fff';ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(sun),23,40);
for(var i=0;i<bank.length;i++){
var x=46+i*40,y=4+(cards[i].shake>0?Math.sin(t*60)*2:0),d=PT[bank[i]],ok=sun>=d.cost&&cards[i].cd<=0;
ctx.fillStyle=sel==i?'#ffe9a0':'#d9b36a';rr(x,y,38,46,5);ctx.fill();
ctx.fillStyle='#7ab648';rr(x+2,y+2,34,30,4);ctx.fill();
ctx.save();ctx.beginPath();ctx.rect(x+2,y+2,34,30);ctx.clip();drawPlant(d.id,x+19,y+17,d.id=='tall'?0.5:0.6,null);ctx.restore();
ctx.fillStyle='#3a2410';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(d.cost),x+19,y+39);
if(!ok){ctx.fillStyle='rgba(0,0,0,0.45)';rr(x,y,38,46,5);ctx.fill();}
if(cards[i].cd>0){ctx.fillStyle='rgba(0,0,0,0.5)';var hh=46*cards[i].cd/d.cd;rr(x,y,38,hh,5);ctx.fill();}
if(sel==i){ctx.strokeStyle='#fff';ctx.lineWidth=2.5;rr(x-1,y-1,40,48,6);ctx.stroke();}
}
var prog=wave>0?1-(queue.length+zombies.length)/waveTotal:0;
if(wave>0&&queue.length+zombies.length==0)prog=1;
ctx.fillStyle='rgba(0,0,0,0.45)';rr(332,24,60,9,4);ctx.fill();
var pg=ctx.createLinearGradient(332,0,392,0);pg.addColorStop(0,'#7be04a');pg.addColorStop(1,'#d4ff3a');
ctx.fillStyle=pg;rr(332,24,Math.max(2,60*Math.max(0,Math.min(1,prog))),9,4);ctx.fill();
ctx.fillStyle='#fff';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.strokeStyle='rgba(0,0,0,0.6)';ctx.lineWidth=2.5;
var wt=wave>0?'OLEADA '+wave:'PREPARADOS';ctx.strokeText(wt,362,12);ctx.fillText(wt,362,12);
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
for(i=0;i<scorch.length;i++){var sc=scorch[i];ctx.fillStyle='rgba(20,10,5,'+(0.45*Math.min(1,sc.l*2))+')';ctx.beginPath();ctx.ellipse(sc.x,sc.y,sc.r,sc.r*0.45,0,0,TAU);ctx.fill();}
ctx.fillStyle='rgba(255,255,255,0.85)';
for(i=0;i<amb.length;i++){var a=amb[i];ctx.fillStyle=a.c;ctx.save();ctx.translate(a.x,a.y);ctx.rotate(t+a.ph);ctx.beginPath();ctx.ellipse(0,0,3,1.6,0,0,TAU);ctx.fill();ctx.restore();}
if(sel>=0||shovel){
for(r=0;r<ROWS;r++)for(cc=0;cc<COLS;cc++){
var has=plants[r][cc];
if(sel>=0&&!has){ctx.fillStyle='rgba(255,255,255,0.12)';ctx.fillRect(GX+cc*CW+1,GY+r*CH+1,CW-2,CH-2);}
if(shovel&&has){ctx.fillStyle='rgba(255,80,60,0.25)';ctx.fillRect(GX+cc*CW+1,GY+r*CH+1,CW-2,CH-2);}
}
}
for(r=0;r<ROWS;r++){
drawMower(mowers[r]);
for(cc=0;cc<COLS;cc++){
var p=plants[r][cc];if(!p)continue;
drawPlant(p.id,p.x,p.y,p.id=='squash'&&p.st==2?1.1:1,p);
if(p.hp<p.mhp&&p.mhp<5000){ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(p.x-11,p.y-24,22,3);ctx.fillStyle=p.hp/p.mhp>0.5?'#7be04a':p.hp/p.mhp>0.25?'#ffd21a':'#ff4d4d';ctx.fillRect(p.x-11,p.y-24,22*Math.max(0,p.hp/p.mhp),3);}
}
for(i=0;i<zombies.length;i++)if(zombies[i].row==r)drawZombie(zombies[i]);
for(i=0;i<peas.length;i++){
var pe=peas[i];if(pe.row!=r)continue;
ctx.fillStyle=pe.frost?'#9fe6ff':'#8fd04a';ctx.beginPath();ctx.arc(pe.x,pe.y,4.2,0,TAU);ctx.fill();
ctx.fillStyle='rgba(255,255,255,0.6)';ctx.beginPath();ctx.arc(pe.x-1,pe.y-1.3,1.3,0,TAU);ctx.fill();
ctx.fillStyle=pe.frost?'rgba(159,230,255,0.3)':'rgba(143,208,74,0.3)';ctx.beginPath();ctx.ellipse(pe.x-7,pe.y,6,2.4,0,0,TAU);ctx.fill();
}
}
for(i=0;i<lobs.length;i++){var lb=lobs[i];ctx.fillStyle='rgba(0,0,0,0.2)';ctx.beginPath();ctx.ellipse(lb.x,rowY(lb.row)+8,5,2,0,0,TAU);ctx.fill();ctx.fillStyle='#8fd16a';ctx.beginPath();ctx.arc(lb.x,lb.y,6,0,TAU);ctx.fill();ctx.strokeStyle='#4e9a33';ctx.lineWidth=1;ctx.beginPath();ctx.arc(lb.x,lb.y,3,0.5,4);ctx.stroke();}
}
function drawFX(){
var i;
for(i=0;i<parts.length;i++){
var p=parts[i];ctx.globalAlpha=Math.max(0,Math.min(1,p.l));
if(p.k=='dot'){ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,TAU);ctx.fill();}
else if(p.k=='smoke'){ctx.globalAlpha=Math.max(0,p.l*0.45);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.s*(2-p.l),0,TAU);ctx.fill();}
else if(p.k=='head'){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(0,0,7,0,TAU);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-2.5,-1,2,0,TAU);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-3,-1,1,0,TAU);ctx.fill();ctx.restore();}
else if(p.k=='bit'){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.fillRect(-p.s/2,-p.s/2,p.s,p.s);ctx.restore();}
else if(p.k=='paper'){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.fillRect(-6,-4,12,8);ctx.restore();}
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
function button(label,y,off){
var bx=W/2-62,bw=124,bh=34,pu=off?1:1+Math.sin(t*4)*0.03;
ctx.save();ctx.translate(W/2,y+bh/2);ctx.scale(pu,pu);ctx.translate(-W/2,-(y+bh/2));
var g=ctx.createLinearGradient(0,y,0,y+bh);
if(off){g.addColorStop(0,'#8a8a8a');g.addColorStop(1,'#5a5a5a');}else{g.addColorStop(0,'#9be34a');g.addColorStop(1,'#3f9a2a');}
ctx.fillStyle=g;rr(bx,y,bw,bh,17);ctx.fill();
ctx.strokeStyle='#fff';ctx.lineWidth=2;rr(bx,y,bw,bh,17);ctx.stroke();
ctx.fillStyle='#10300a';ctx.font='900 15px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,W/2,y+bh/2+1);
ctx.restore();
}
function drawMenu(){
drawLawn();
ctx.fillStyle='rgba(8,25,5,0.6)';ctx.fillRect(0,0,W,H);
drawPlant('sun',60,190,1.6,{t:t,r:0,c:0,pt:5,hitT:0,hp:1,mhp:1});
drawPlant('shoot',120,205,1.5,{t:t,r:1,c:0,sh:Math.sin(t*3)>0.9?0.1:0,hitT:0,hp:1,mhp:1});
drawPlant('chomp',180,205,1.5,{t:t,r:0,c:2,hitT:0,hp:1,mhp:1,dig:0,bite:0});
var zs=[{type:'normal',x:330,row:2},{type:'cone',x:385,row:3},{type:'bucket',x:440,row:2},{type:'runner',x:290,row:4}];
for(var i=0;i<zs.length;i++){var z=zs[i];z.t=t+i;z.hp=1;z.mhp=1;z.slow=0;z.hit=0;z.dying=0;z.arm=false;z.eat=null;z.fire=false;z.enr=false;ctx.save();ctx.translate(0,45);drawZombie(z);ctx.restore();}
title('JARDÍN ZOMBI',W/2,62+Math.sin(t*2)*2,44);
ctx.font='bold 12px sans-serif';ctx.fillStyle='#e9ffd0';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillText('Elige tus plantas · Toca una carta y luego una casilla',W/2,104);
ctx.fillText('Recoge los soles ☀ y defiende tu jardín del Gigante',W/2,120);
button('JUGAR',232);
if(hi>0){ctx.font='bold 11px sans-serif';ctx.fillStyle='#ffd24a';ctx.fillText('RECORD: '+hi,W/2,280);}
}
function pickPos(i){var row=i<7?0:1,col=row?i-7:i,x0=row?57:26;return {x:x0+col*62,y:46+row*72};}
function drawPick(){
drawLawn();
ctx.fillStyle='rgba(8,25,5,0.78)';ctx.fillRect(0,0,W,H);
title('ELIGE TUS PLANTAS',W/2,20,22);
ctx.font='bold 11px sans-serif';ctx.fillStyle=pickShake>0?'#ff6a5a':'#e9ffd0';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillText('Seleccionadas: '+bank.length+' / 7',W/2,38);
for(var i=0;i<PT.length;i++){
var q=pickPos(i),on=bank.indexOf(i)>=0,d=PT[i];
ctx.fillStyle=on?'#ffe9a0':'#cdb27a';rr(q.x,q.y,56,66,6);ctx.fill();
ctx.fillStyle='#7ab648';rr(q.x+3,q.y+3,50,38,4);ctx.fill();
ctx.save();ctx.beginPath();ctx.rect(q.x+3,q.y+3,50,38);ctx.clip();drawPlant(d.id,q.x+28,q.y+23,d.id=='tall'?0.72:0.85,null);ctx.restore();
ctx.fillStyle='#3a2410';ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(d.name,q.x+28,q.y+50);
ctx.font='bold 10px sans-serif';ctx.fillText('\u2600 '+d.cost,q.x+28,q.y+60);
if(!on){ctx.fillStyle='rgba(0,0,0,0.3)';rr(q.x,q.y,56,66,6);ctx.fill();}
else{ctx.strokeStyle='#fff';ctx.lineWidth=2.5;rr(q.x-1,q.y-1,58,68,7);ctx.stroke();ctx.fillStyle='#3f9a2a';ctx.beginPath();ctx.arc(q.x+48,q.y+8,8,0,TAU);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(q.x+44,q.y+8);ctx.lineTo(q.x+47,q.y+11);ctx.lineTo(q.x+53,q.y+5);ctx.stroke();}
}
ctx.textAlign='center';ctx.textBaseline='middle';
if(lastPick>=0){ctx.font='bold 12px sans-serif';ctx.fillStyle='#ffd24a';ctx.fillText(PT[lastPick].name+' · '+PT[lastPick].cost+' soles',W/2,196);ctx.font='11px sans-serif';ctx.fillStyle='#e9ffd0';ctx.fillText(PT[lastPick].ds,W/2,212);}
else{ctx.font='11px sans-serif';ctx.fillStyle='#cfe9c0';ctx.fillText('Toca una planta para elegirla o quitarla',W/2,204);}
button('A JUGAR',236,bank.length==0);
}
function drawOver(){
ctx.fillStyle='rgba(20,0,0,0.65)';ctx.fillRect(0,0,W,H);
title('LOS ZOMBIS LLEGARON',W/2,58,30,'#ff6a5a');
title('A TU CASA',W/2,92,34,'#ff6a5a');
ctx.font='bold 14px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillText('Oleada alcanzada: '+wave+'   ·   Zombis derrotados: '+kills,W/2,136);
ctx.fillStyle='#ffd24a';ctx.fillText('Puntos: '+score+'   ·   Record: '+hi,W/2,158);
ctx.fillStyle='#cfe9c0';ctx.font='12px sans-serif';
ctx.fillText(score>4000?'¡Jardinero legendario! 🏆':score>1500?'¡Buena defensa! 🌻':'Los zombis te ganaron esta vez 🧟',W/2,184);
button('REINTENTAR',222);
}
function render(){
var sx=0,sy=0;
if(shake>0){sx=(Math.random()-0.5)*shake*14;sy=(Math.random()-0.5)*shake*14;}
ctx.setTransform(1,0,0,1,sx,sy);
if(state=='menu'){drawMenu();}
else if(state=='pick'){drawPick();}
else{
drawWorld();drawFX();drawUI();
ctx.setTransform(1,0,0,1,0,0);
if(banner>0&&state=='play'){
var al=Math.max(0,Math.min(1,(bannerMax-banner)*3,banner*2));
ctx.globalAlpha=al;title(bannerT,W/2,GY+CH*2.5,26,'#ffe9a8');ctx.globalAlpha=1;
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
var i;
if(state=='menu'){if(inBtn(x,y,232)){state='pick';snd(500,0.08,'triangle',0.04,800);}return;}
if(state=='pick'){
if(inBtn(x,y,236)){if(bank.length>0)start();else{pickShake=0.5;snd(160,0.12,'square',0.03,100);}return;}
for(i=0;i<PT.length;i++){
var q=pickPos(i);
if(x>=q.x&&x<=q.x+56&&y>=q.y&&y<=q.y+66){
var k=bank.indexOf(i);lastPick=i;
if(k>=0){bank.splice(k,1);snd(300,0.06,'triangle',0.04,250);}
else if(bank.length<7){bank.push(i);snd(600,0.08,'triangle',0.05,900);}
else{pickShake=0.5;snd(160,0.12,'square',0.03,100);}
return;
}
}
return;
}
if(state=='over'){if(inBtn(x,y,222)){state='pick';}return;}
if(state!='play')return;
if(y>=10&&y<=34){
if(x>=422&&x<=446){paused=!paused;return;}
if(x>=448&&x<=472){mute=!mute;return;}
if(x>=396&&x<=420&&!paused){shovel=!shovel;sel=-1;return;}
}
if(paused)return;
for(i=suns.length-1;i>=0;i--){
var s=suns[i];if(s.col)continue;
var dx=x-s.x,dy=y-s.y;
if(dx*dx+dy*dy<26*26){s.col=true;snd(900,0.12,'triangle',0.05,1500);return;}
}
if(y<GY){
for(i=0;i<bank.length;i++){
var cx=46+i*40;
if(x>=cx&&x<=cx+38&&y<=52){
var d=PT[bank[i]];
if(sun>=d.cost&&cards[i].cd<=0){sel=sel==i?-1:i;shovel=false;snd(500,0.06,'triangle',0.04,700);}
else{cards[i].shake=0.25;snd(160,0.12,'square',0.03,100);}
return;
}
}
return;
}
if(x>=GX&&x<GX+COLS*CW){
var cc=Math.floor((x-GX)/CW),r=Math.floor((y-GY)/CH);
if(r<0||r>=ROWS)return;
if(sel>=0&&!plants[r][cc]&&sun>=PT[bank[sel]].cost&&cards[sel].cd<=0){placePlant(r,cc,sel);return;}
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
