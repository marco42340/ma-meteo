/* Survol 3D : photos aériennes IGN + relief + météo animée. window.Scene = {go, fx, demo} */
(()=>{
const pad=()=>({top:Math.round(document.getElementById('map').clientHeight*.66),bottom:0,left:0,right:0});
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let want=null,on3=false,map=null,ready=false,cur=null,t0=0,vis=true,F={rain:0,snow:0,fog:0,storm:0,cloud:0,wind:10,night:0,white:0};
const IGN='https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
function style(){
 if(window.DEMO){const D=window.DEMO_SCENE,s={},l=[];D.img.forEach((q,i)=>{s['i'+i]={type:'image',url:new URL(q.f,location.href).href,coordinates:q.c};l.push({id:'i'+i,type:'raster',source:'i'+i,paint:{'raster-fade-duration':0}})});
  maplibregl.addProtocol('dem',async p=>{const r=await fetch(p.url.slice(6));if(!r.ok)throw Error('dem');return{data:await r.arrayBuffer()}});
  s.dem={type:'raster-dem',tiles:['dem://dem-{z}-{x}-{y}.png'],tileSize:256,encoding:'terrarium',minzoom:9,maxzoom:9,bounds:D.b};return{version:8,transition:{duration:0,delay:0},sources:s,layers:l,terrain:{source:'dem',exaggeration:1.8}}}
 return{version:8,transition:{duration:0,delay:0},sources:{
  eox:{type:'raster',tiles:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg'],tileSize:256,maxzoom:14},
  ign:{type:'raster',tiles:[IGN],tileSize:256,minzoom:6,maxzoom:18,bounds:[-5.5,41.2,9.8,51.2]},
  dem:{type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],tileSize:256,encoding:'terrarium',maxzoom:12},
  osm:{type:'vector',url:'https://tiles.openfreemap.org/planet'}},
  layers:[{id:'eox',type:'raster',source:'eox'},{id:'ign',type:'raster',source:'ign'},
  {id:'halo',type:'line',source:'osm','source-layer':'transportation',minzoom:11,filter:['in',['get','class'],['literal',['motorway','trunk','primary','secondary','tertiary','minor']]],layout:{visibility:'none'},paint:{'line-color':'#ffb14a','line-width':['match',['get','class'],['motorway','trunk','primary'],9,['secondary','tertiary'],7,4],'line-blur':6,'line-opacity':.55}},
  {id:'rues',type:'line',source:'osm','source-layer':'transportation',minzoom:11,filter:['in',['get','class'],['literal',['motorway','trunk','primary','secondary','tertiary','minor']]],layout:{visibility:'none'},paint:{'line-color':'#ffe2a8','line-width':1.1,'line-dasharray':[1,3]}}],
  terrain:{source:'dem',exaggeration:1.8}}}
function set(p){want=p;if(on3)go(p)}
function mode(v){on3=v;if(v&&want)go(want)}
function go(p){
 const c=[p.lon,p.lat];if(cur&&cur[0]===c[0]&&cur[1]===c[1])return;cur=c;t0=performance.now();
 if(!window.maplibregl)return;
 try{if(map){$('map').classList.remove('on');ready=false;map.jumpTo({center:c,padding:pad()});map.once('idle',show);return}
  map=new maplibregl.Map({container:'map',style:style(),center:c,zoom:13.55,pitch:74,maxPitch:85,bearing:180,interactive:false,attributionControl:false,fadeDuration:0,pixelRatio:Math.min(devicePixelRatio||1,2),canvasContextAttributes:{antialias:true}});
  map.jumpTo({padding:pad()});map.on('error',e=>console.warn('carte',e.error?.message));map.once('idle',show);
  setTimeout(()=>{if(!ready&&map?.isStyleLoaded())show()},9000);
 }catch(e){console.warn('3D indisponible',e);map=null}}
function show(){if(ready)return;ready=true;t0=performance.now();$('map').classList.add('on');$('hero').classList.add('v3');night();ground()}
function night(){if(!map||window.DEMO)return;const v=F.night>.5?'visible':'none';for(const l of['halo','rues'])if(map.getLayer(l))map.setLayoutProperty(l,'visibility',v)}
function ground(){if(!map||!ready)return;const w=F.white;for(const l of map.getStyle().layers)if(l.type==='raster'){map.setPaintProperty(l.id,'raster-saturation',-.85*w);map.setPaintProperty(l.id,'raster-brightness-min',.5*w);map.setPaintProperty(l.id,'raster-contrast',.12*w)}
 const e=F.haut?1.15:1.8;if(map.getTerrain()?.exaggeration!==e)map.setTerrain({source:'dem',exaggeration:e})}
function fx(n){Object.assign(F,n);window.WX?.set({snow:Math.min(1,F.snow/2.2),rain:Math.min(1,F.rain/3),fog:F.fog,storm:F.storm,cloud:F.cloud,night:window.Photo?.on()&&Photo.cl()==='nuit'?F.night*.12:F.night,dusk:window.Photo?.on()&&['soir','matin','nuit'].includes(Photo.cl())?0:Math.max(0,1-Math.abs((F.al??30)-1)/8),wind:Math.max(F.wind,(F.gust||0)*.8),ground:F.white>.2?1:0});const b=1-F.night*.5-F.cloud*.18*(1-F.night)-F.storm*.12;
 $('map').style.filter=`brightness(${(b+F.white*.08).toFixed(2)}) saturate(${(1.15-F.night*.45-F.cloud*.3).toFixed(2)}) contrast(1.05)`;
 $('photo').style.filter=`brightness(${(1-F.night*.5-F.cloud*.12*(1-F.night)-F.storm*.15).toFixed(2)}) saturate(${(1.05-Math.max(0,F.cloud-.4)*.95-F.night*.3).toFixed(2)})`;
 $('tint').style.background=F.night>.05?`rgba(16,28,84,${F.night*.34})`:F.cloud>.7&&window.Photo?.on()?`linear-gradient(rgba(122,132,148,${(F.cloud-.6)*1.5}),rgba(122,132,148,${(F.cloud-.6)*.7}) 45%,transparent 80%)`:'none';if(ready){night();ground()}parts=[]}
/* nuages, pluie, neige, brouillard, éclairs */
let parts=[],cl=null,sprite=null,flash=0,nextF=0,lt=0;
function mkSprite(){const c=document.createElement('canvas');c.width=420;c.height=200;const g=c.getContext('2d');let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<46;i++){const a=r(),x=70+a*280,y=125-Math.sin(a*3.14)*50*r()+r()*16,R=22+Math.sin(a*3.14)*34*r()+12,q=g.createRadialGradient(x,y-R*.2,0,x,y,R);q.addColorStop(0,'rgba(255,255,255,.34)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x-R,y-R,2*R,2*R)}
 g.globalCompositeOperation='source-atop';const q=g.createLinearGradient(0,60,0,170);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(1,'rgba(90,104,130,.75)');g.fillStyle=q;g.fillRect(0,0,420,200);return c}
function frame(t){requestAnimationFrame(frame);if(!vis||document.hidden||t-lt<30)return;const dt=Math.min(.1,(t-lt)/1000);lt=t;
 if(on3&&ready&&!calm&&t-t0<90000){const s=(t-t0)/1000;map.jumpTo({center:cur,bearing:180+26*Math.sin(s/90*6.283),zoom:13.55+.25*Math.sin(s/45*6.283),pitch:74,padding:pad()})}
 const c=$('fx'),w=c.clientWidth,h=c.clientHeight,k=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(w*k)){c.width=Math.round(w*k);c.height=Math.round(h*k);cl=null}
 const g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,w,h);const hz=h*.4,sp=calm?0:dt;
 sprite??=mkSprite();const ph=window.Photo?.on(),n=ph||F.cloud<.12?0:Math.round(2+F.cloud*15);
 if(!cl||cl.length!==n)cl=[...Array(n)].map((_,i)=>({x:(i*.618%1)*(w+420)-300,d:(i*.37)%1,z:.45+((i*.73)%1)*.9}));
 for(const q of cl){q.x+=(4+F.wind*.5)*q.z*sp;if(q.x>w+160)q.x=-420*q.z;const y=20+((q.d*2.63)%1)*(hz-95);
  g.globalAlpha=(F.night>.5?.28:.92)*Math.min(1,.45+F.cloud*.6);if(F.storm||F.rain)g.filter='none';g.drawImage(sprite,q.x,y,420*q.z,170*q.z*.8);
  }
 g.globalAlpha=1;
 if(!ph&&(F.cloud>.8||F.rain)){g.fillStyle=F.night>.5?'rgba(10,14,30,.35)':`rgba(84,97,118,${.18+Math.min(.22,F.rain*.08)})`;g.fillRect(0,0,w,h)}
 if(window.WX?.ok)return;
 const m=F.snow?Math.min(170,60+F.snow*60):F.rain?Math.min(260,70+F.rain*60):0,sl=Math.min(.6,F.wind/70);
 while(parts.length<m)parts.push({x:Math.random()*(w+200)-100,y:Math.random()*h,z:.4+Math.random()*.9,p:Math.random()*6});
 if(F.snow){g.fillStyle='#fff';for(const p of parts){p.y+=52*p.z*sp;p.x+=(Math.sin(t/900+p.p)*16+F.wind*.9)*p.z*sp;if(p.y>h){p.y=-5;p.x=Math.random()*(w+200)-150}if(p.x>w+10)p.x=-10;g.globalAlpha=.55+p.z*.35;g.beginPath();g.arc(p.x,p.y,1+p.z*1.9,0,7);g.fill()}}
 else if(m){g.strokeStyle='#dcebff';for(const p of parts){const v=680*p.z;p.y+=v*sp;p.x+=v*sl*sp;if(p.y>h){p.y=-20;p.x=Math.random()*(w+200)-200}g.globalAlpha=.2+p.z*.32;g.lineWidth=.7+p.z*.7;const L=13+p.z*13;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-L*sl,p.y-L);g.stroke()}}
 g.globalAlpha=1;
 if(F.fog){const q=g.createLinearGradient(0,hz*.6,0,h);const a=F.night>.5?'70,78,98':'226,231,238';q.addColorStop(0,`rgba(${a},.55)`);q.addColorStop(.3,`rgba(${a},.93)`);q.addColorStop(1,`rgba(${a},.5)`);g.fillStyle=q;g.fillRect(0,0,w,h)}
 if(F.storm&&!calm){if(t>nextF){flash=1;nextF=t+5000+Math.random()*7000;F.bx=w*(.15+Math.random()*.7)}if(flash>.02){g.fillStyle=`rgba(215,225,255,${flash*.28})`;g.fillRect(0,0,w,h);g.strokeStyle=`rgba(255,255,255,${flash})`;g.lineWidth=2.2;g.beginPath();let x=F.bx,y=80;g.moveTo(x,y);for(let i=1;y<hz+18;i++){x+=Math.sin(i*2.7+F.bx)*15;y+=15;g.lineTo(x,y)}g.stroke();flash*=.86}}}
addEventListener('load',()=>{new IntersectionObserver(e=>vis=e[0].isIntersecting).observe($('hero'))});
requestAnimationFrame(frame);
window.Scene={set,mode,fx};
})();
