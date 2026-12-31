/* Vraies photos du lieu (Wikimedia Commons, ou celle de l'utilisateur) en image principale */
(()=>{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}},del(k){try{localStorage.removeItem(k)}catch{}}};
const NON=/\b(plan|carte|map|logo|blason|coat|int[ée]rieur|interior|livres|cadran|alambic|[ée]cus?|escalier|plaque|portrait|christmas|crepes|leffe|race|racers?|skieurs?|glissement|signature|vitrail|cloche|statue|tombe|monument aux morts|affiche|panneau|timbre|banner|diagram|locator|location|wappen)\b/i;
const MOIS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const PREF=[[45.0116,6.1255,/^(2 alpes pano|Les 2 Alpes, Mont-de-Lans)/i],[45.5633,4.2919,/^(Pont de Veauchette|Verrerie de Veauche|Château de Bouthéon - panoramio \(1\))/i]];
let L=[],i=0,p0=null,slot='jour',jr=0,mk='',cl='',seq=0,mode='photo',im=null,neige=false;
const nm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const txt=h=>{const d=new DOMParser().parseFromString(h||'','text/html');return d.body.textContent.trim().slice(0,60)};
function mois(s){s=s||'';let m=s.match(/\b(?:19|20)\d\d-(\d\d)/);if(m)return+m[1]-1;m=nm(s).match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/);return m&&!/upload/.test(s)?MOIS.indexOf(m[1]):-1}
/* moment réel de la prise de vue : hauteur du soleil à la date et l'heure de la photo, sinon mots du titre */
function moment(d,n,p){
 if(/\b(nuit|night|nocturne|nocturnal|voie lactee|milky way|etoiles?|stars|by night|illuminations?)\b/.test(n))return'nuit';
 if(/coucher|sunset|crepuscule|dusk|soleil couchant|\bsoir\b|evening/.test(n))return'soir';if(/lever d|sunrise|\baube\b|aurore|dawn|\bmatin\b|morning/.test(n))return'matin';
 const m=(d||'').match(/\b((?:19|20)\d\d)[-:](\d\d)[-:](\d\d)[ T](\d\d):(\d\d)/);if(!m||(m[4]==='00'&&m[5]==='00'))return'';
 const mo=+m[2],fr=p.lon>-6&&p.lon<16,off=fr?(mo>3&&mo<11?2:1):Math.round(p.lon/15),t=new Date(Date.UTC(+m[1],mo-1,+m[3],+m[4]-off,+m[5]));if(isNaN(t))return'';
 try{const o=new Astronomy.Observer(p.lat,p.lon,200),e=Astronomy.Equator('Sun',t,o,true,true),h=Astronomy.Horizon(t,o,e.ra,e.dec,'normal').altitude;return h<-7?'nuit':h<8?(+m[4]<13?'matin':'soir'):'jour'}catch{return''}}
async function find(p){
 const all=new Map(),X='&prop=imageinfo|coordinates&colimit=50&iiprop=size|url|mime|extmetadata&iiurlwidth=1920&iiextmetadatafilter=Artist|LicenseShortName|DateTimeOriginal',B='https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*';
 const add=(j,r,far)=>{for(const q of Object.values(j.query?.pages||{})){if(all.has(q.pageid))continue;if(far){const g=q.coordinates?.[0];if(!g||Math.hypot((g.lat-p.lat)*111,(g.lon-p.lon)*78)>14)continue}all.set(q.pageid,{...q,r})}};
 const G=r=>fetch(B+'&generator=geosearch&ggsnamespace=6&ggslimit=50&ggsradius='+r+'&ggscoord='+p.lat+'|'+p.lon+X).then(r=>r.json());
 add(await G(3000),3000);try{add(await G(9500),9500)}catch{}
 try{add(await fetch(B+'&generator=search&gsrnamespace=6&gsrlimit=50&gsrsearch='+encodeURIComponent('"'+p.n+'" (nuit OR night OR coucher OR sunset OR soir OR matin OR sunrise OR crépuscule OR panorama)')+X).then(r=>r.json()),9500,true)}catch{}
 const pr=PREF.find(q=>Math.hypot((q[0]-p.lat)*111,(q[1]-p.lon)*78)<9)?.[2],M=new Date().getMonth(),w=nm(p.n).split(/[^a-z]+/).filter(x=>x.length>3);
 return[...all.values()].filter(ok).map(q=>{const f=q.imageinfo[0],t=q.title.slice(5),n=nm(t),dt=f.extmetadata?.DateTimeOriginal?.value,m=mois(dt),e=m<0?3:Math.min((m-M+12)%12,(M-m+12)%12);
  let s=0;if(pr?.test(t))s+=3;if(w.some(x=>n.includes(x)))s+=2;if(/pano(?!ramio)|vue|view|village|lac|montagne|alpes|coucher|paysage|centre|pont/.test(n))s+=2;if(/neige|snow|hiver|winter|flocon/.test(n))s+=neige?3:-2;
  s+=neige||M>10||M<2?[3,2,1,0,-1,-2,-3][e]:[2,2,1,0,-1,-2,-2][e];if(f.width>=1900)s+=1;if(q.r===3000)s+=1;
  return{s,u:f.thumburl||f.url,d:f.descriptionurl,a:txt(f.extmetadata?.Artist?.value),l:f.extmetadata?.LicenseShortName?.value||'',t,m:moment(dt,n,p)}}).sort((a,b)=>b.s-a.s).slice(0,60)}
/* classement selon le moment, puis une photo différente chaque jour parmi les meilleures */
function ordre(){const pt=x=>x.s+(x.m===slot?6:x.m===''?0:x.m==='nuit'?-9:slot==='nuit'?(x.m==='soir'?1:-1):slot==='jour'?-2:x.m==='jour'?0:1);
 const z=L.map(x=>({x,p:pt(x)})).sort((a,b)=>b.p-a.p);if(!z.length)return;const bon=z.filter(q=>q.x.m===slot&&q.x.s>=0),top=bon.length>1?bon.slice(0,10):z.filter((q,k)=>k<10&&q.p>=z[0].p-5),k=(jr*7+['matin','jour','soir','nuit'].indexOf(slot)*3)%top.length;
 L=[...top.slice(k),...top.slice(0,k),...z.slice(top.length)].map(q=>q.x)}
const ok=q=>{const f=q.imageinfo?.[0];return f&&/jpe?g/.test(f.mime)&&f.width>=800&&f.width/f.height>=1.2&&f.width/f.height<3.2&&!NON.test(q.title.replace(/_/g,' '))};
const key=()=>'photo:'+p0.n;
function apply(x,s,tries){ // charge puis fait apparaître la photo
 const n=new Image();n.alt='';n.decoding='async';
 n.onload=()=>{if(s!==seq)return;$('photo').replaceChildren(n);im=n;cl=x.own?'':x.m||'';size();$('hero').classList.add('ph');if(x.brut)WX.image(null);else WX.image(n);Scene.fx({});
  const c=$('credit');c.replaceChildren();if(x.own)c.textContent='Ta photo';else{const a=document.createElement('a');a.href=x.d;a.target='_blank';a.rel='noopener';a.textContent=`Photo : ${x.a||'Wikimedia Commons'}, ${x.l}`;c.append(a)}buttons()};
 n.onerror=()=>{if(s!==seq)return;if(!x.own&&!x.brut){x.brut=1;return apply(x,s,tries)}if(!x.own&&tries>0&&L.length>1){i=(i+1)%L.length;apply(L[i],s,tries-1)}else fall()};
 if(!x.own&&!x.brut)n.crossOrigin='anonymous';n.src=x.u}
function fall(){ // aucune photo : on passe à la 3D
 (WX.image(null),$('hero').classList.remove('ph'));$('credit').textContent='';im=null;Scene.mode(true);buttons()}
function size(){if(!im)return;const h=$('photo').clientHeight,w=$('photo').clientWidth,k=Math.max(h,w/(im.naturalWidth/im.naturalHeight));im.style.height=k*1.06+'px';im.style.width='auto';const d=im.naturalWidth/im.naturalHeight*k*1.06-w,v=k*1.06-h;
 im.getAnimations?.().forEach(a=>a.cancel());const A=`translate(${-d*.12}px,${-v*.2}px)`,B=`translate(${-d*.88}px,${-v*.8}px)`;if(calm||!im.animate)im.style.transform=`translate(${-d/2}px,${-v/2}px)`;else im.animate([{transform:A},{transform:B}],{duration:Math.max(24000,d*70),direction:'alternate',iterations:Infinity,easing:'ease-in-out'})}
async function go(p,sn,sl){
 const j=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5),k=j+(sl||'jour');
 if(p0&&p0.n===p.n&&Math.hypot((p0.lat-p.lat)*111,(p0.lon-p.lon)*78)<3&&mk===k)return;
 const meme=p0&&p0.n===p.n;p0=p;neige=sn;slot=sl||'jour';jr=j;mk=k;const s=++seq;
 mode=LS.get('vue')||'photo';if(!meme){L=[];WX.image(null);$('hero').classList.remove('ph');$('photo').replaceChildren();im=null;cl='';$('credit').textContent=''}buttons();if(mode==='3d'){Scene.mode(true);return}
 Scene.mode(false);load(s)}
async function load(s){
 const own=LS.get(key());if(own?.data){apply({own:1,u:own.data},s,0)}
 const ck='liste2:'+p0.n+(neige?':n':''),old=LS.get(ck);
 try{if(old&&Date.now()-old.t<7*864e5&&old.L.length)L=old.L;else{const f=await find(p0);if(s!==seq)return;L=f;if(f.length){for(const k of Object.keys(localStorage))if(k.startsWith('liste'))LS.del(k);LS.set(ck,{t:Date.now(),L})}}}catch(e){console.warn('photos',e)}
 if(s!==seq)return;if(own?.data){buttons();return}
 if(!L.length)return fall();ordre();const j=own?.k===mk?L.findIndex(x=>x.t===own.t):-1;i=j<0?0:j;apply(L[i],s,5)}
function buttons(){if(!p0)return;const on=$('hero').classList.contains('ph');$('bp').hidden=mode==='3d'||L.length<2;$('b3').textContent=mode==='3d'?'Voir la photo':'Vue 3D';$('b3').hidden=mode!=='3d'&&!on;$('bm').hidden=mode==='3d';$('bm').textContent=LS.get(key())?.data?'Changer ma photo':'Ma photo';$('bp').textContent=LS.get(key())?.data?'Photos du lieu':'Autre photo'}
addEventListener('DOMContentLoaded',()=>{
 $('bp').onclick=()=>{if(!L.length)return;if(LS.get(key())?.data){LS.del(key());load(++seq);return}i=(i+1)%L.length;LS.set(key(),{t:L[i].t,k:mk});apply(L[i],++seq,5)};
 $('b3').onclick=()=>{mode=mode==='3d'?'photo':'3d';LS.set('vue',mode);const s=++seq;if(mode==='3d'){(WX.image(null),$('hero').classList.remove('ph'));$('photo').replaceChildren();im=null;$('credit').textContent='';Scene.mode(true);buttons()}else{Scene.mode(false);load(s)}};
 $('bm').onclick=()=>$('fi').click();
 $('fi').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f),n=new Image();n.onload=()=>{const k=Math.min(1,1700/Math.max(n.width,n.height)),c=document.createElement('canvas');c.width=n.width*k;c.height=n.height*k;c.getContext('2d').drawImage(n,0,0,c.width,c.height);URL.revokeObjectURL(u);const d=c.toDataURL('image/jpeg',.8);const sv=LS.set(key(),{data:d});apply({own:1,u:d},++seq,0);if(!sv){$('msg').hidden=false;$('msg').textContent="Photo affichée, mais plus assez de place pour la garder."}};n.onerror=()=>{$('msg').hidden=false;$('msg').textContent='Photo illisible.'};n.src=u};
 new ResizeObserver(size).observe($('photo'))});
window.Photo={cl:()=>cl,again:()=>im&&WX.image(im),go,on:()=>$('hero').classList.contains('ph')};
})();
