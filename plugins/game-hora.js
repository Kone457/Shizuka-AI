import crypto from 'crypto'

const ZONES = {
  mexico: 'America/Mexico_City',
  colombia: 'America/Bogota',
  peru: 'America/Lima',
  argentina: 'America/Argentina/Buenos_Aires',
  chile: 'America/Santiago',
  venezuela: 'America/Caracas',
  ecuador: 'America/Guayaquil',
  bolivia: 'America/La_Paz',
  espana: 'Europe/Madrid',
  usa: 'America/New_York',
  newyork: 'America/New_York',
  japon: 'Asia/Tokyo',
  tokio: 'Asia/Tokyo',
  londres: 'Europe/London',
  paris: 'Europe/Paris',
  brasil: 'America/Sao_Paulo'
}

const HTML = `
<div id="ck" style="position:relative;overflow:hidden;width:100%;box-sizing:border-box;padding:22px 14px 28px;font-family:'Segoe UI',Arial,sans-serif;color:#fff;background:linear-gradient(160deg,#0a0f1a,#1e3a5f,#2563eb);">
<style>
#ck *{box-sizing:border-box}
#ck .au{position:absolute;border-radius:50%;filter:blur(60px);opacity:.45;pointer-events:none}
#ck .in{position:relative;z-index:2;max-width:420px;margin:0 auto}
#ck .card{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:18px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#ck .st{position:absolute;background:#fff;border-radius:50%;animation:ckt 3s infinite ease-in-out}
#ck .sh{position:absolute;top:8%;left:100%;width:90px;height:2px;background:linear-gradient(90deg,#fff,transparent);transform:rotate(-30deg);opacity:0;animation:cks 9s infinite linear;z-index:1}
#ck .bar{height:7px;border-radius:7px;background:rgba(255,255,255,.12);overflow:hidden}
#ck .fill{height:100%;width:0;border-radius:7px;transition:width .8s ease}
#ck .wc{padding:10px 6px;text-align:center}
@keyframes ckt{0%,100%{opacity:.15;transform:scale(.7)}50%{opacity:1;transform:scale(1.2)}}
@keyframes cks{0%{opacity:0;transform:translate(0,0) rotate(-30deg)}4%{opacity:1}14%{opacity:0;transform:translate(-520px,300px) rotate(-30deg)}100%{opacity:0}}
@keyframes ckf{0%,100%{transform:translate(0,0)}50%{transform:translate(30px,-25px)}}
@keyframes ckb{0%,49%{opacity:1}50%,100%{opacity:.25}}
</style>

<div class="au" id="ck-a1" style="width:240px;height:240px;top:-60px;left:-60px;background:#3b82f6;animation:ckf 9s infinite ease-in-out"></div>
<div class="au" id="ck-a2" style="width:220px;height:220px;bottom:-50px;right:-60px;background:#8b5cf6;animation:ckf 12s infinite ease-in-out reverse"></div>
<div id="ck-stars" style="position:absolute;inset:0;opacity:0;transition:opacity 2s;pointer-events:none"></div>
<div class="sh"></div>

<div class="in">
<div style="text-align:center;font-size:24px;font-weight:900;letter-spacing:4px;text-shadow:0 0 18px rgba(147,197,253,.9)">⏰ RELOJ</div>
<div id="ck-greet" style="text-align:center;font-size:13px;opacity:.85;margin-top:4px;letter-spacing:1px">...</div>
<div id="ck-zone" style="text-align:center;font-size:10px;opacity:.55;letter-spacing:2px;margin-top:3px"></div>

<div class="card" style="margin-top:16px;padding:8px 10px 4px">
<svg viewBox="0 0 300 110" width="100%" style="display:block;overflow:visible">
<path d="M20 95 A130 75 0 0 1 280 95" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2" stroke-dasharray="4 6"/>
<line x1="10" y1="95" x2="290" y2="95" stroke="rgba(255,255,255,.3)" stroke-width="1"/>
<text id="ck-body" x="150" y="95" font-size="22" text-anchor="middle" dominant-baseline="middle">☀️</text>
<text x="20" y="108" font-size="9" fill="rgba(255,255,255,.55)" text-anchor="middle">06:00</text>
<text x="150" y="108" font-size="9" fill="rgba(255,255,255,.55)" text-anchor="middle">12:00</text>
<text x="280" y="108" font-size="9" fill="rgba(255,255,255,.55)" text-anchor="middle">18:00</text>
</svg>
</div>

<svg viewBox="0 0 300 300" width="100%" style="max-width:310px;display:block;margin:16px auto 0;overflow:visible">
<defs>
<linearGradient id="ck-g1" x1="0" y1="0" x2="1" y2="1"><stop id="ck-s1" offset="0" stop-color="#60a5fa"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
<radialGradient id="ck-face" cx=".35" cy=".3" r=".95"><stop offset="0" stop-color="rgba(255,255,255,.2)"/><stop offset="1" stop-color="rgba(0,0,0,.5)"/></radialGradient>
</defs>
<circle cx="150" cy="150" r="118" fill="url(#ck-face)" stroke="rgba(255,255,255,.3)" stroke-width="1.5"/>
<circle cx="150" cy="150" r="142" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="4"/>
<circle cx="150" cy="150" r="134" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="4"/>
<circle cx="150" cy="150" r="126" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="4"/>
<circle id="ck-r1" cx="150" cy="150" r="142" fill="none" stroke="url(#ck-g1)" stroke-width="4" stroke-linecap="round" transform="rotate(-90 150 150)"/>
<circle id="ck-r2" cx="150" cy="150" r="134" fill="none" stroke="url(#ck-g1)" stroke-width="4" stroke-linecap="round" transform="rotate(-90 150 150)" opacity=".8"/>
<circle id="ck-r3" cx="150" cy="150" r="126" fill="none" stroke="url(#ck-g1)" stroke-width="4" stroke-linecap="round" transform="rotate(-90 150 150)" opacity=".6"/>
<g id="ck-ticks"></g>
<g id="ck-nums"></g>
<text x="150" y="108" text-anchor="middle" font-size="9" letter-spacing="4" fill="rgba(255,255,255,.55)">TIEMPO</text>
<g style="filter:drop-shadow(0 0 5px rgba(147,197,253,.9))">
<g id="ck-hh"><line x1="150" y1="164" x2="150" y2="98" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>
<g id="ck-mm"><line x1="150" y1="168" x2="150" y2="68" stroke="#bfdbfe" stroke-width="4" stroke-linecap="round"/></g>
</g>
<g id="ck-ss" style="filter:drop-shadow(0 0 4px #f43f5e)"><line x1="150" y1="176" x2="150" y2="42" stroke="#f43f5e" stroke-width="1.8" stroke-linecap="round"/><circle cx="150" cy="176" r="4" fill="#f43f5e"/></g>
<circle cx="150" cy="150" r="9" fill="#fff"/>
<circle cx="150" cy="150" r="4" fill="#f43f5e"/>
</svg>

<div style="text-align:center;margin-top:18px;font-family:'Courier New',monospace;font-weight:900;text-shadow:0 0 22px rgba(96,165,250,.9)">
<span id="ck-hm" style="font-size:44px;letter-spacing:2px">00:00</span><span id="ck-sec" style="font-size:22px;opacity:.8;margin-left:4px">00</span>
</div>
<div id="ck-ampm" style="text-align:center;font-size:11px;font-weight:bold;color:#93c5fd;letter-spacing:5px;margin-top:2px">AM</div>
<div id="ck-date" style="text-align:center;font-size:13px;margin-top:8px;opacity:.9;text-transform:capitalize;letter-spacing:1px">...</div>

<div class="card" style="margin-top:18px;padding:14px 14px 6px" id="ck-bars"></div>

<div style="text-align:center;font-size:10px;letter-spacing:3px;opacity:.6;margin:18px 0 8px">RELOJES DEL MUNDO</div>
<div id="ck-world" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"></div>
</div>

<script>
(function(){
var TZ=__TZ__;
if(!TZ){try{TZ=Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){TZ=undefined}}
var $=function(i){return document.getElementById(i)};
var raf=window.requestAnimationFrame||function(f){return setTimeout(f,33)};
var fms={};
function parts(tz,ts){
var key=tz||'local';
if(!fms[key]){
var o={hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'};
if(tz)o.timeZone=tz;
fms[key]=new Intl.DateTimeFormat('en-GB',o);
}
var r={};
fms[key].formatToParts(new Date(ts)).forEach(function(p){if(p.type!=='literal')r[p.type]=parseInt(p.value,10)});
if(r.hour===24)r.hour=0;
return r;
}
function pad(n){return String(n).padStart(2,'0')}

var t='';
for(var i=0;i<60;i++){
var mj=i%5===0;
t+='<line x1="150" y1="38" x2="150" y2="'+(mj?52:45)+'" stroke="'+(mj?'#fff':'rgba(255,255,255,.4)')+'" stroke-width="'+(mj?2.5:1)+'" transform="rotate('+(i*6)+' 150 150)"/>';
}
$('ck-ticks').innerHTML=t;
var nm='';
for(var n=1;n<=12;n++){
var a=n*30*Math.PI/180;
nm+='<text x="'+(150+86*Math.sin(a)).toFixed(1)+'" y="'+(150-86*Math.cos(a)+5).toFixed(1)+'" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" opacity=".9">'+n+'</text>';
}
$('ck-nums').innerHTML=nm;

var st='';
for(var s=0;s<45;s++){
var z=Math.random()*2.5+.8;
st+='<div class="st" style="left:'+(Math.random()*100)+'%;top:'+(Math.random()*100)+'%;width:'+z+'px;height:'+z+'px;animation-delay:'+(Math.random()*3)+'s"></div>';
}
$('ck-stars').innerHTML=st;

var BARS=[['Día','#f59e0b'],['Semana','#10b981'],['Mes','#3b82f6'],['Año','#ec4899']];
var bh='';
BARS.forEach(function(b,i){
bh+='<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:11px;letter-spacing:1px;margin-bottom:5px"><span>'+b[0].toUpperCase()+'</span><span id="ck-bp'+i+'" style="font-weight:bold">0%</span></div><div class="bar"><div class="fill" id="ck-bf'+i+'" style="background:linear-gradient(90deg,'+b[1]+',#fff)"></div></div></div>';
});
$('ck-bars').innerHTML=bh;

var CITIES=[['México','America/Mexico_City'],['Bogotá','America/Bogota'],['Buenos Aires','America/Argentina/Buenos_Aires'],['Madrid','Europe/Madrid'],['Nueva York','America/New_York'],['Tokio','Asia/Tokyo']];
var wh='';
CITIES.forEach(function(c,i){
wh+='<div class="card wc"><div style="font-size:10px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+c[0]+'</div><div id="ck-w'+i+'" style="font-size:17px;font-weight:800;margin-top:3px;font-family:Courier New,monospace">--:--</div><div id="ck-we'+i+'" style="font-size:13px;margin-top:2px">☀️</div></div>';
});
$('ck-world').innerHTML=wh;

var PER={
n:{g:'Madrugada tranquila',e:'🌌',a:'#04050d',b:'#0a1030',c:'#1a1f4d',k:'#818cf8'},
d:{g:'Amanece un nuevo día',e:'🌅',a:'#2d1b4e',b:'#c2410c',c:'#fbbf24',k:'#fdba74'},
m:{g:'Buenos días',e:'☀️',a:'#0c4a8f',b:'#1d7fd6',c:'#7dd3fc',k:'#fde68a'},
t:{g:'Buenas tardes',e:'🌞',a:'#0e5aa7',b:'#2b8be0',c:'#a5d8ff',k:'#fef08a'},
s:{g:'Qué atardecer',e:'🌇',a:'#1e1b4b',b:'#be185d',c:'#fb923c',k:'#fda4af'},
o:{g:'Buenas noches',e:'🌙',a:'#050816',b:'#10204a',c:'#2b3a8f',k:'#93c5fd'}
};
function per(h){return h<5?PER.n:h<7?PER.d:h<12?PER.m:h<18?PER.t:h<20?PER.s:PER.o}

function setArc(id,p){
var el=$(id),r=parseFloat(el.getAttribute('r')),c=2*Math.PI*r;
el.setAttribute('stroke-dasharray',c);
el.setAttribute('stroke-dashoffset',c*(1-p));
}
function rot(id,d){$(id).setAttribute('transform','rotate('+d+' 150 150)')}

var base=null,last=-1;
function slow(b,ts){
var P=per(b.hour+b.minute/60);
var root=$('ck');
root.style.background='linear-gradient(160deg,'+P.a+','+P.b+','+P.c+')';
$('ck-s1').setAttribute('stop-color',P.k);
$('ck-a1').style.background=P.k;
$('ck-greet').textContent=P.e+' '+P.g;
$('ck-zone').textContent=(TZ||'LOCAL').replace(/_/g,' ').toUpperCase();
var night=b.hour<6||b.hour>=19;
$('ck-stars').style.opacity=night?1:0;

$('ck-hm').textContent=pad(b.hour)+':'+pad(b.minute);
$('ck-sec').textContent=pad(b.second);
$('ck-ampm').textContent=b.hour>=12?'PM':'AM';
try{
var o={weekday:'long',day:'numeric',month:'long',year:'numeric'};
if(TZ)o.timeZone=TZ;
$('ck-date').textContent=new Date(ts).toLocaleDateString('es-ES',o);
}catch(e){}

var hf=b.hour+b.minute/60;
var tt,isDay=hf>=6&&hf<18;
tt=isDay?(hf-6)/12:((hf>=18?hf-18:hf+6)/12);
var bx=150-130*Math.cos(Math.PI*tt),by=95-75*Math.sin(Math.PI*tt);
var body=$('ck-body');
body.setAttribute('x',bx.toFixed(1));
body.setAttribute('y',by.toFixed(1));
body.textContent=isDay?'☀️':'🌙';

var dayF=hf/24;
var dow=(new Date(Date.UTC(b.year,b.month-1,b.day)).getUTCDay()+6)%7;
var dim=new Date(Date.UTC(b.year,b.month,0)).getUTCDate();
var doy=Math.round((Date.UTC(b.year,b.month-1,b.day)-Date.UTC(b.year,0,0))/86400000);
var diy=((b.year%4===0&&b.year%100!==0)||b.year%400===0)?366:365;
var vals=[dayF,(dow+dayF)/7,(b.day-1+dayF)/dim,(doy-1+dayF)/diy];
vals.forEach(function(v,i){
var pc=Math.max(0,Math.min(100,v*100));
$('ck-bf'+i).style.width=pc+'%';
$('ck-bp'+i).textContent=pc.toFixed(1)+'%';
});

CITIES.forEach(function(c,i){
var p=parts(c[1],ts);
$('ck-w'+i).textContent=pad(p.hour)+':'+pad(p.minute);
$('ck-we'+i).textContent=(p.hour>=6&&p.hour<19)?'☀️':'🌙';
});
}

function frame(){
var now=Date.now(),sec=Math.floor(now/1000);
if(sec!==last){
last=sec;
base=parts(TZ,sec*1000);
slow(base,sec*1000);
}
var ms=now%1000;
var s=base.second+ms/1000;
var m=base.minute+s/60;
var h=(base.hour%12)+m/60;
rot('ck-ss',s*6);
rot('ck-mm',m*6);
rot('ck-hh',h*30);
setArc('ck-r1',s/60);
setArc('ck-r2',m/60);
setArc('ck-r3',(base.hour+m/60)/24);
raf(frame);
}
frame();
})();
</script>
</div>
`

const buildHtml = tz => HTML.replace('__TZ__', JSON.stringify(tz || null))

const resolveZone = input => {
  if (!input) return null
  const key = input.toLowerCase().replace(/\s+/g, '')
  const tz = ZONES[key] || input.trim()
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz })
    return tz
  } catch {
    return false
  }
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const jid = m.chat || m.key?.remoteJid
  if (!jid) return

  const tz = resolveZone(text)

  if (tz === false) {
    return conn.reply(
      m.chat,
      `《✧》 Zona horaria no válida.\nEjemplos: ${usedPrefix}${command} mexico\n${usedPrefix}${command} Asia/Tokyo\n\n✰ Atajos: ${Object.keys(ZONES).join(', ')}`,
      m
    )
  }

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
                messageText: '⏰ RELOJ'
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
                          payload: buildHtml(tz),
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

handler.help = ['hora']
handler.tags = ['tools']
handler.command = ['hora', 'reloj']

export default handler