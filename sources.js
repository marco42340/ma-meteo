/* Vigilance officielle (fichiers ouverts de Météo-France) et stations Netatmo voisines */
(()=>{
const H=3600e3,LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}},del(k){try{localStorage.removeItem(k)}catch{}}};
async function req(u,o={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{return await fetch(u,{...o,signal:c.signal})}finally{clearTimeout(t)}}

/* ---------- vigilance ---------- */
const DEP='01 Ain|02 Aisne|03 Allier|04 Alpes-de-Haute-Provence|05 Hautes-Alpes|06 Alpes-Maritimes|07 Ardèche|08 Ardennes|09 Ariège|10 Aube|11 Aude|12 Aveyron|13 Bouches-du-Rhône|14 Calvados|15 Cantal|16 Charente|17 Charente-Maritime|18 Cher|19 Corrèze|2A Corse-du-Sud|2B Haute-Corse|21 Côte-d\'Or|22 Côtes-d\'Armor|23 Creuse|24 Dordogne|25 Doubs|26 Drôme|27 Eure|28 Eure-et-Loir|29 Finistère|30 Gard|31 Haute-Garonne|32 Gers|33 Gironde|34 Hérault|35 Ille-et-Vilaine|36 Indre|37 Indre-et-Loire|38 Isère|39 Jura|40 Landes|41 Loir-et-Cher|42 Loire|43 Haute-Loire|44 Loire-Atlantique|45 Loiret|46 Lot|47 Lot-et-Garonne|48 Lozère|49 Maine-et-Loire|50 Manche|51 Marne|52 Haute-Marne|53 Mayenne|54 Meurthe-et-Moselle|55 Meuse|56 Morbihan|57 Moselle|58 Nièvre|59 Nord|60 Oise|61 Orne|62 Pas-de-Calais|63 Puy-de-Dôme|64 Pyrénées-Atlantiques|65 Hautes-Pyrénées|66 Pyrénées-Orientales|67 Bas-Rhin|68 Haut-Rhin|69 Rhône|70 Haute-Saône|71 Saône-et-Loire|72 Sarthe|73 Savoie|74 Haute-Savoie|75 Paris|76 Seine-Maritime|77 Seine-et-Marne|78 Yvelines|79 Deux-Sèvres|80 Somme|81 Tarn|82 Tarn-et-Garonne|83 Var|84 Vaucluse|85 Vendée|86 Vienne|87 Haute-Vienne|88 Vosges|89 Yonne|90 Territoire de Belfort|91 Essonne|92 Hauts-de-Seine|93 Seine-Saint-Denis|94 Val-de-Marne|95 Val-d\'Oise'.split('|').map(x=>[x.slice(0,2),x.slice(3)]);
const slug=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]+/g,'-').replace(/^metropole-de-lyon$/,'rhone');
const code=n=>DEP.find(d=>slug(d[1])===slug(n))?.[0]||null;
const PHE={1:'vent violent',2:'pluie-inondation',3:'orages',4:'crues',5:'neige-verglas',6:'canicule',7:'grand froid',8:'avalanches',9:'vagues-submersion'};
const B='https://files.data.gouv.fr/meteofrance/data/vigilance/metropole/';
async function carte(){
 for(const d of[0,1]){const p=new Date(Date.now()-d*24*H).toISOString().slice(0,10).replace(/-/g,'/')+'/';
  const r=await req(B+p,{cache:'no-store'});if(!r.ok)continue;
  const l=[...new Set([...(await r.text()).matchAll(/\/(\d{6})\/["'<]/g)].map(m=>m[1]))].sort().reverse();
  for(const h of l.slice(0,8)){const j=await req(B+p+h+'/CDP_CARTE_EXTERNE.json');if(j.ok)return await j.json()}}
 throw Error('introuvable')}
function dom(o,id){ // cherche le département, quel que soit l'emballage
 if(!o||typeof o!=='object')return null;if(String(o.domain_id)===id&&(o.phenomenon_items||o.max_color_id!=null))return o;
 for(const v of Object.values(o)){const f=dom(v,id);if(f)return f}return null}
function lire(j,id){
 const p=j?.product;if(!p?.periods?.length)throw Error('format');const maj=Date.parse(p.update_time||j.meta?.product_datetime);if(!maj||Date.now()-maj>30*H)throw Error('périmé');
 const out=[];for(const q of p.periods){const a=Date.parse(q.begin_validity_time),b=Date.parse(q.end_validity_time);if(!(b>Date.now()))continue;const n=dom(q.timelaps,id);if(!n)throw Error('département');const c=dom(q.timelaps,id+'10');
  const ph=[n,c].filter(Boolean).flatMap(x=>x.phenomenon_items||[]).filter(x=>+x.phenomenon_max_color_id>1).map(x=>{const t=(x.timelaps_items||[]).filter(y=>+y.color_id===+x.phenomenon_max_color_id);return{id:+x.phenomenon_id,n:PHE[x.phenomenon_id]||'autre',c:+x.phenomenon_max_color_id,a:t.length?Math.min(...t.map(y=>Date.parse(y.begin_time))):a,b:t.length?Math.max(...t.map(y=>Date.parse(y.end_time))):b}}).sort((x,y)=>y.c-x.c);
  out.push({a,b,now:a<=Date.now(),c:Math.max(+n.max_color_id||1,+(c?.max_color_id||1),...ph.map(x=>x.c)),ph})}
 if(!out.length)throw Error('périmé');return{maj,p:out}}
let C=null,CT=0;
async function vigilance(dep){const id=code(dep);if(!id)return null;if(!C||Date.now()-CT>10*6e4){C=await carte();CT=Date.now()}return lire(C,id)}

/* ---------- Netatmo ---------- */
const NK='netatmo';
let TK=null;
const token=k=>TK||=jeton(k).finally(()=>TK=null);
async function jeton(k){
 if(k.at&&k.exp>Date.now()+6e4)return k.at;
 const r=await req('https://api.netatmo.com/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:k.rt,client_id:k.id,client_secret:k.sec})});
 const j=await r.json().catch(()=>({}));if(!r.ok||!j.access_token)throw Object.assign(Error('cle'),{cle:1,d:j.error?.message||j.error||r.status});
 k.at=j.access_token;k.rt=j.refresh_token||k.rt;k.exp=Date.now()+(j.expires_in||10800)*1000;LS.set(NK,k);return k.at}
const med=a=>{a=[...a].sort((x,y)=>x-y);const m=a.length>>1;return a.length?(a.length%2?a[m]:(a[m-1]+a[m])/2):null};
function resume(l,p,el,R){const now=Date.now(),T=[],U=[],P=[],V=[],W=[];
 for(const s of Array.isArray(l)?l:[]){if(!s?.place)continue;const[lo,la]=s.place.location||[],d=Math.hypot((la-p.lat)*111,(lo-p.lon)*111*Math.cos(p.lat*Math.PI/180));if(!(d<=R)||(el!=null&&s.place.altitude!=null&&Math.abs(s.place.altitude-el)>150))continue;
  for(const m of Object.values(s.measures||{})){
   if(!m)continue;if(m.res&&Array.isArray(m.type)){const t=Object.keys(m.res).sort((a,b)=>a-b).pop(),v=m.res[t];if(!Array.isArray(v)||!(now-t*1000<=H))continue;m.type.forEach((n,i)=>{if(n==='temperature'&&v[i]!=null&&v[i]>-45&&v[i]<55)T.push(v[i]-(el!=null&&s.place.altitude!=null?(el-s.place.altitude)*.0065:0));if(n==='humidity'&&v[i]>0)U.push(v[i])})}
   if(m.rain_timeutc&&now-m.rain_timeutc*1000<H)P.push({l:m.rain_live||0,h:m.rain_60min||0});
   if(m.wind_timeutc&&now-m.wind_timeutc*1000<H&&m.gust_strength>=0){V.push(m.gust_strength);W.push(m.wind_strength||0)}}}
 let t=null,n=0;if(T.length){const m=med(T),e=Math.max(1.5,3*med(T.map(x=>Math.abs(x-m)))),k=T.filter(x=>Math.abs(x-m)<=e);t=med(k);n=k.length}
 return{t,n,u:U.length?med(U):null,rn:P.length,wet:P.filter(x=>x.l>0).length,rain:P.length?med(P.map(x=>x.h)):null,g:V.length>=2?Math.max(...V):null,w:W.length>=2?med(W):null,R,at:now}}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function carre(p,R,tk,k){ // un petit carré à la fois ; Netatmo refuse souvent les grands (503)
 const a=R/111,o=R/(111*Math.cos(p.lat*Math.PI/180)),q=new URLSearchParams({lat_ne:(p.lat+a).toFixed(4),lon_ne:(p.lon+o).toFixed(4),lat_sw:(p.lat-a).toFixed(4),lon_sw:(p.lon-o).toFixed(4)});
 for(let n=0;;n++){const r=await req('https://api.netatmo.com/api/getpublicdata?'+q,{headers:{Authorization:'Bearer '+tk}}),j=await r.json().catch(()=>({}));
  if(r.ok)return Array.isArray(j.body)?j.body:[];
  if(r.status===401||r.status===403){delete k.at;LS.set(NK,k);throw Object.assign(Error('cle'),{cle:1,d:j.error?.message||r.status})}
  if(r.status<500||n>=2)throw Object.assign(Error('mesures '+r.status+' '+(j.error?.message||'')),{tmp:r.status>=500});await pause(900*(n+1))}}
async function stations(p,el){const k=LS.get(NK);if(!k?.rt)return null;const tk=await token(k);let b=null,err=null,l=[];
 for(const R of[1.5,3.5,7]){try{l=await carre(p,R,tk,k)}catch(e){if(e.cle)throw e;err=e;continue}
  b=resume(l,p,el,R);if(b.n>=3)return b}
 if(!b)throw err;return b}
/* test de contact, sans aucune clé : dit seulement si le navigateur a le droit de lire la réponse */
async function diag(){const t=async(n,f)=>{try{const r=await f();return n+' : lisible ('+r.status+')'}catch(e){return n+' : bloqué ('+(e.name||e)+')'}},g='https://api.netatmo.com/api/getpublicdata?lat_ne=45.6&lon_ne=4.33&lat_sw=45.53&lon_sw=4.25';
 return[await t('Jeton',()=>req('https://api.netatmo.com/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token'})),await t('Mesures, en-tête',()=>req(g,{headers:{Authorization:'Bearer aucun'}})),await t('Mesures, simple',()=>req(g))]}
window.Sources={diag,vigilance,stations,cles:{get:()=>LS.get(NK),set:(id,sec,rt)=>LS.set(NK,{id,sec,rt}),del:()=>LS.del(NK)}};
})();
