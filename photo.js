/* Vraies photos du lieu (Wikimedia Commons, ou celle de l'utilisateur) en image principale */
(()=>{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}},del(k){try{localStorage.removeItem(k)}catch{}}};
const NON=/\b(plan|carte|map|logo|blason|coat|int[ée]rieur|interior|livres|cadran|alambic|[ée]cus?|escalier|plaque|portrait|christmas|crepes|leffe|race|racers?|skieurs?|glissement|signature|vitrail|cloche|statue|tombe|monument aux morts|affiche|panneau|timbre|banner|diagram|locator|location|wappen)\b/i;
const MOIS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const PREF=[[45.0116,6.1255,/^(2 alpes pano|Les 2 Alpes, Mont-de-Lans)/i],[45.5633,4.2919,/^(Pont de Veauchette|Verrerie de Veauche|Château de Bouthéon - panoramio \(1\))/i]];
let L=[],i=0,p0=null,seq=0,mode='photo',im=null,neige=false;
const nm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const txt=h=>{const d=new DOMParser().parseFromString(h||'','text/html');return d.body.textContent.trim().slice(0,60)};
function mois(s){s=s||'';let m=s.match(/\b(?:19|20)\d\d-(\d\d)/);if(m)return+m[1]-1;m=nm(s).match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/);return m&&!/upload/.test(s)?MOIS.indexOf(m[1]):-1}
async function find(p){
 const all=new Map();
 for(const r of[3000,9000]){
  const u='https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggsnamespace=6&ggslimit=50&ggsradius='+r+'&ggscoord='+p.lat+'|'+p.lon+'&prop=imageinfo&iiprop=size|url|mime|extmetadata&iiurlwidth=1920&iiextmetadatafilter=Artist|LicenseShortName|DateTimeOriginal';
  const j=await(await fetch(u)).json();
  for(const q of Object.values(j.query?.pages||{}))if(!all.has(q.pageid))all.set(q.pageid,{...q,r});
  if([...all.values()].filter(ok).length>=6)break}
 const pr=PREF.find(q=>Math.hypot((q[0]-p.lat)*111,(q[1]-p.lon)*78)<9)?.[2],M=new Date().getMonth(),w=nm(p.n).split(/[^a-z]+/).filter(x=>x.length>3);
 return[...all.values()].filter(ok).map(q=>{const f=q.imageinfo[0],t=q.title.slice(5),n=nm(t),m=mois(f.extmetadata?.DateTimeOriginal?.value),e=m<0?3:Math.min((m-M+12)%12,(M-m+12)%12);
  let s=0;if(pr?.test(t))s+=8;if(w.some(x=>n.includes(x)))s+=3;if(/pano(?!ramio)|vue|view|village|lac|montagne|alpes|coucher|paysage|centre|pont/.test(n))s+=2;if(/neige|snow|hiver|winter|flocon/.test(n))s+=neige?4:-2;
  s+=neige||M>10||M<2?[3,2,1,0,-1,-2,-3][e]:[2,2,1,0,-1,-2,-2][e];if(f.width>=1900)s+=1;if(q.r===3000)s+=1;
  return{s,u:f.thumburl||f.url,d:f.descriptionurl,a:txt(f.extmetadata?.Artist?.value),l:f.extmetadata?.LicenseShortName?.value||'',t}}).sort((a,b)=>b.s-a.s).slice(0,20)}
const ok=q=>{const f=q.imageinfo?.[0];return f&&/jpe?g/.test(f.mime)&&f.width>=800&&f.width/f.height>=1.2&&f.width/f.height<3.2&&!NON.test(q.title.replace(/_/g,' '))};
const key=()=>'photo:'+p0.n;
function apply(x,s,tries){ // charge puis fait apparaître la photo
 const n=new Image();n.alt='';n.decoding='async';
 n.onload=()=>{if(s!==seq)return;$('photo').replaceChildren(n);im=n;size();$('hero').classList.add('ph');Scene.fx({});
  const c=$('credit');c.replaceChildren();if(x.own)c.textContent='Ta photo';else{const a=document.createElement('a');a.href=x.d;a.target='_blank';a.rel='noopener';a.textContent=`Photo : ${x.a||'Wikimedia Commons'}, ${x.l}`;c.append(a)}buttons()};
 n.onerror=()=>{if(s!==seq)return;if(!x.own&&tries>0&&L.length>1){i=(i+1)%L.length;apply(L[i],s,tries-1)}else fall()};
 n.src=x.u}
function fall(){ // aucune photo : on passe à la 3D
 $('hero').classList.remove('ph');$('credit').textContent='';im=null;Scene.mode(true);buttons()}
function size(){if(!im)return;const h=$('photo').clientHeight,w=$('photo').clientWidth,k=Math.max(h,w/(im.naturalWidth/im.naturalHeight));im.style.height=k*1.06+'px';im.style.width='auto';const d=im.naturalWidth/im.naturalHeight*k*1.06-w,v=k*1.06-h;
 im.getAnimations?.().forEach(a=>a.cancel());const A=`translate(${-d*.12}px,${-v*.2}px)`,B=`translate(${-d*.88}px,${-v*.8}px)`;if(calm||!im.animate)im.style.transform=`translate(${-d/2}px,${-v/2}px)`;else im.animate([{transform:A},{transform:B}],{duration:Math.max(24000,d*70),direction:'alternate',iterations:Infinity,easing:'ease-in-out'})}
async function go(p,sn){
 if(p0&&p0.n===p.n&&Math.hypot((p0.lat-p.lat)*111,(p0.lon-p.lon)*78)<3)return;p0=p;neige=sn;const s=++seq;L=[];$('hero').classList.remove('ph');$('photo').replaceChildren();im=null;$('credit').textContent='';
 mode=LS.get('vue')||'photo';buttons();if(mode==='3d'){Scene.mode(true);return}
 Scene.mode(false);load(s)}
async function load(s){
 const own=LS.get(key());if(own?.data){apply({own:1,u:own.data},s,0)}
 const ck='liste:'+p0.n+(neige?':n':''),old=LS.get(ck);
 try{if(old&&Date.now()-old.t<7*864e5&&old.L.length)L=old.L;else{const f=await find(p0);if(s!==seq)return;L=f;if(f.length){for(const k of Object.keys(localStorage))if(k.startsWith('liste:'))LS.del(k);LS.set(ck,{t:Date.now(),L})}}}catch(e){console.warn('photos',e)}
 if(s!==seq)return;if(own?.data){buttons();return}
 if(!L.length)return fall();const j=L.findIndex(x=>x.t===own?.t);i=j<0?0:j;apply(L[i],s,5)}
function buttons(){const on=$('hero').classList.contains('ph');$('bp').hidden=mode==='3d'||L.length<2;$('b3').textContent=mode==='3d'?'Voir la photo':'Vue 3D';$('b3').hidden=mode!=='3d'&&!on;$('bm').hidden=mode==='3d'}
addEventListener('DOMContentLoaded',()=>{
 $('bp').onclick=()=>{if(!L.length)return;i=(i+1)%L.length;LS.set(key(),{t:L[i].t});apply(L[i],++seq,5)};
 $('b3').onclick=()=>{mode=mode==='3d'?'photo':'3d';LS.set('vue',mode);const s=++seq;if(mode==='3d'){$('hero').classList.remove('ph');$('photo').replaceChildren();im=null;$('credit').textContent='';Scene.mode(true);buttons()}else{Scene.mode(false);load(s)}};
 $('bm').onclick=()=>$('fi').click();
 $('fi').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f),n=new Image();n.onload=()=>{const k=Math.min(1,1700/Math.max(n.width,n.height)),c=document.createElement('canvas');c.width=n.width*k;c.height=n.height*k;c.getContext('2d').drawImage(n,0,0,c.width,c.height);URL.revokeObjectURL(u);const d=c.toDataURL('image/jpeg',.8);const sv=LS.set(key(),{data:d});apply({own:1,u:d},++seq,0);if(!sv){$('msg').hidden=false;$('msg').textContent="Photo affichée, mais plus assez de place pour la garder."}};n.onerror=()=>{$('msg').hidden=false;$('msg').textContent='Photo illisible.'};n.src=u};
 new ResizeObserver(size).observe($('photo'))});
window.Photo={go,on:()=>$('hero').classList.contains('ph')};
})();
