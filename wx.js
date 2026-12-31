/* Météo réaliste dessinée dans la photo (WebGL). Écriture originale. */
(()=>{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const FS=`precision highp float;
uniform vec2 R;uniform float T,A,pan,photo,snow,rain,fog,storm,cloud,night,wind,flash,bx,seed,ground,dusk;uniform sampler2D P;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+7.1));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}
vec3 pic(vec2 u){ // cadrage plein écran avec lent déplacement
 float r=R.x/R.y;vec2 v=u-.5;v/=1.06;if(A>r)v.x*=r/A;else v.y*=A/r;float m=.5*(1.-(A>r?r/A:1.)/1.06);v.x+=(pan-.5)*2.*m*.85;return texture2D(P,vec2(v.x+.5,.5-v.y)).rgb;}
vec3 flou(vec2 u,float r){vec3 c=pic(u)*2.;for(int i=0;i<6;i++){float a=float(i)*1.047;c+=pic(u+vec2(cos(a),sin(a)*R.x/R.y)*r);}return c/8.;}
/* gouttes posées sur l'objectif : décalage de l'image */
vec3 gouttes(vec2 u){vec2 q=u*vec2(R.x/R.y,1.);vec3 o=vec3(0.);
 for(int k=0;k<2;k++){float s=k==0?13.:27.;vec2 g=q*s+float(k)*3.7,i=floor(g),f=fract(g)-.5,r=h2(i+seed);float l=fract(T*(.03+.04*r.x)+r.y);if(h1(i+3.3)<.10+.12*rain){vec2 c=(r-.5)*.5;vec2 d=f-c;d.y*=.86;float z=(.10+.17*r.y)*smoothstep(0.,.06,l)*smoothstep(1.,.7,l),m=smoothstep(z,z*.72,length(d));o+=vec3(-d/max(z,.01)*m*.05,m);}}
 {float n=7.;vec2 g=vec2(q.x*n,q.y);float c=floor(g.x),r=h1(vec2(c,seed));if(r<.25+.17*rain){float t=T*(.06+.09*r)+r*9.,y=1.15-fract(t+.12*sin(t*9.+r*6.))*1.35,x=.5+.16*sin(q.y*14.+r*30.)*(.4+.6*r);vec2 d=vec2((fract(g.x)-x)/n,q.y-y);float z=.011+.007*r,m=smoothstep(z,z*.6,length(d*vec2(1.,.72)));o+=vec3(-d/z*m*.04,m);
   float tr=step(y,q.y)*smoothstep(.34,0.,q.y-y);float w=smoothstep(z*.75,0.,abs(d.x));o+=vec3(-d.x/z*w*tr*.015,0.,w*tr*.35);}}
 return o;}
void over(inout vec4 o,vec3 c,float a){a=clamp(a,0.,1.);o=vec4(mix(o.rgb,c,a),a+o.a*(1.-a));}
float pluie(vec2 q,float n,float v,float d,float k){float sl=.05+wind*.006;q.x+=q.y*sl;vec2 g=vec2(q.x*n,0.);float c=floor(g.x),r=h1(vec2(c,k));float y=q.y*(2.2+r)+T*v*(.85+.3*r)+r*50.,j=floor(y),e=h1(vec2(c+k*7.,j));if(e>d)return 0.;float f=fract(y),x=fract(g.x)-.5-(h1(vec2(j,c))-.5)*.5;return smoothstep(.09,.0,abs(x))*smoothstep(0.,.08,f)*smoothstep(.55,.12,f)*(.5+.5*e/d);}
float bolt(vec2 q,float x0,float y0,float y1,float s,float w){if(q.y>y0||q.y<y1)return 0.;float t=(y0-q.y);float x=x0+(fbm(vec2(t*6.,s))-.47)*.34*sqrt(t+.02)+(ns(vec2(t*38.,s+4.))-.5)*.022;float d=abs(q.x-x);return w*smoothstep(y1,y1+.06,q.y)*(.0021/(d+.0010)+.02/(d+.03)*.4);}
void main(){
 vec2 u=gl_FragCoord.xy/R,q=u*vec2(R.x/R.y,1.);vec3 c=vec3(0.);float ov=smoothstep(.55,.95,cloud);
 vec3 gl=vec3(0.);if(photo>.5){
  if(rain>.01)gl=gouttes(u);vec2 w=u+gl.xy;
  float br=max(fog*.004,rain*.0011+snow*.0007)*(1.-gl.z);c=br>.0004?flou(w,br):pic(w);
  /* ciel bleu ramené au gris quand c'est couvert */
  float L=dot(c,vec3(.3,.59,.11)),b=smoothstep(.02,.2,c.b-c.r)*smoothstep(.22,.5,L)*smoothstep(.28,.6,u.y);
  float cl=fbm(vec2(q.x*2.2-T*.012*(1.+wind*.03),q.y*4.5+3.))*.5+fbm(vec2(q.x*5.-T*.02,q.y*9.))*.25;
  vec3 gr=mix(vec3(.50,.54,.60),vec3(.80,.83,.87),cl*1.35);c=mix(c,gr,b*ov*.94);
  c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),ov*.42);c*=1.-ov*.10;
  /* ombres de nuages qui passent */
  float pc=smoothstep(.2,.45,cloud)*(1.-ov);c*=1.-pc*.24*smoothstep(.42,.62,fbm(q*1.6+vec2(-T*(.02+wind*.0012),seed)))*smoothstep(.8,.45,u.y);
  c=mix(c,c*vec3(.80,.87,1.),storm*.6);c*=1.-storm*.42;
  c=mix(c,c*vec3(1.13,.93,.76)+vec3(.13,.045,.0)*smoothstep(.35,.62,u.y)*smoothstep(1.05,.6,u.y),dusk*(1.-ov*.7));
  c=mix(c,mix(vec3(dot(c,vec3(.3,.59,.11))),c,.45)*vec3(.24,.30,.44),night);
  c*=1.-.10*clamp(gl.z,0.,1.)*smoothstep(-.02,.035,gl.y);c+=clamp(gl.z,0.,1.)*.13*smoothstep(.012,.045,-gl.y)*(1.-night*.7);
  c+=flash*(c*1.5+vec3(.10,.12,.18))*(.6+.6*u.y);
 }
 vec4 o=vec4(0.);float N=1.-night*.62;
 /* éclair */
 if(flash>.01){float s=seed*3.1;float a=bolt(q,bx,1.02,.50,s,1.)+bolt(vec2(q.x-(.84-q.y)*.55,q.y),bx+(fbm(vec2(1.1,s))-.47)*.15,.84,.66,s+9.,.45)+bolt(vec2(q.x+(.72-q.y)*.7,q.y),bx+(fbm(vec2(1.8,s))-.47)*.19,.72,.58,s+17.,.35);over(o,vec3(.86,.9,1.),a*flash);if(photo<.5)over(o,vec3(.75,.8,1.),flash*.16);}
 /* voile lointain de pluie ou de neige */
 float far=smoothstep(.12,.62,u.y);
 if(rain>.01){float v=fbm(vec2(q.x*3.+q.y*.5-T*.05,q.y*1.2+T*.25));over(o,vec3(.60,.65,.72)*N,rain*(.05+.13*far)*(.6+.8*v));}
 if(snow>.01){float v=fbm(vec2(q.x*2.5-T*.06*(1.+wind*.05),q.y*2.+T*.12));over(o,vec3(.84,.87,.92)*N,snow*(.05+.15*far)*(.55+.9*v));}
 /* pluie en profondeur */
 if(rain>.01){float d=.16+.17*rain;float r=pluie(q,95.,3.4,d*1.3,1.)*.16+pluie(q,60.,4.2,d,2.)*.25+pluie(q,34.,5.4,d*.75,3.)*.34+pluie(q,15.,7.4,d*.35,4.)*.30;over(o,vec3(.86,.91,.97)*mix(1.,.62,night),r*(1.+storm*.3));}
 /* neige : du lointain net au premier plan flou */
 if(snow>.01){for(int i=0;i<9;i++){float k=float(i),z=k/8.,s=mix(46.,3.4,pow(z,.62)),v=mix(.045,.23,z);vec2 p=q;
   p.x-=T*(wind*.0042+.006)*(.35+z)+.022*sin(T*.55+k*2.1+q.y*3.)*(.5+z);p.y+=T*v*(1.+.1*sin(T*.3+k));p+=k*5.31;
   vec2 g=p*s,id=floor(g),f=fract(g)-.5,r=h2(id+k*13.7);if(h1(id+k*3.1+.7)<.30+.32*snow){vec2 cc=(r-.5)*.52+.09*vec2(sin(T*(.8+r.x)+r.y*6.3),cos(T*(.6+r.y)+r.x*6.3));vec2 d=f-cc;{float sr=sin(r.x*20.+T*.3),cr=cos(r.x*20.+T*.3);d=mat2(cr,-sr,sr,cr)*d;d.x*=1.+.35*r.y;}float l=length(d+.018*(vec2(ns(f*17.+r*40.),ns(f*17.+r*40.+9.))-.5));
    float rad=(.04+.075*r.x*r.x)*mix(1.25,.92,z),bl=mix(.55,1.,smoothstep(.4,.95,z)),m=smoothstep(rad*(1.+bl*.6),rad*(1.-bl*.85),l);float al=mix(.55,.92,smoothstep(0.,.4,z))*mix(1.,.33,smoothstep(.5,1.,z));over(o,vec3(.97,.98,1.)*mix(1.,.6,night),m*al*(.6+.4*r.y));}}}
 /* vent fort : neige soulevée ou brume rapide */
 float vf=smoothstep(32.,75.,wind);if(vf>.01){float a=fbm(vec2(q.x*1.7-T*(.5+wind*.006),q.y*11.+sin(q.x*3.+T*.4)*.5)),b2=ns(vec2(q.x*34.-T*13.,q.y*170.));float low=smoothstep(.62,.12,u.y);over(o,vec3(.9,.92,.95)*N,vf*(smoothstep(.36,.68,a)*(.30+.40*ground*low)+smoothstep(.93,.99,b2)*(.10+.5*ground*low)));}
 /* brouillard en nappes */
 if(fog>.01){vec2 qf=mat2(.94,-.34,.34,.94)*q;float a=fbm(vec2(qf.x*1.7-T*.022,qf.y*2.1+T*.006)),b3=fbm(vec2(qf.x*2.7+T*.016,qf.y*3.4-T*.01)+a*1.8);float D=smoothstep(.05,.5,u.y);over(o,mix(vec3(.80,.83,.86),vec3(.90,.92,.94),b3)*mix(1.,.34,night),fog*clamp(.34+.52*D+(b3-.45)*.75,0.,.97));}
 if(photo>.5){vec3 z=mix(c,o.rgb/max(o.a,.001),o.a);gl_FragColor=vec4(z+(h1(gl_FragCoord.xy+T)-.5)*.008,1.);}else gl_FragColor=vec4(o.rgb/max(o.a,.001)*o.a,o.a);
}`;
let g=null,pr=null,U={},tex=null,asp=1,has=false,F={snow:0,rain:0,fog:0,storm:0,cloud:0,night:0,wind:5,ground:0,dusk:0},cur={...F},vis=true,lt=0,t0=performance.now(),nf=0,fl=0,ft=-9,bx=.3,seed=1,drawn=false;
function init(){const c=$('wx');if(!c)return;g=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});if(!g)return;
 const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)){console.error('wx',g.getShaderInfoLog(x));throw Error('shader')}return x};
 try{pr=g.createProgram();g.attachShader(pr,sh(g.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));g.attachShader(pr,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error('link')}catch(e){g=null;return}
 g.useProgram(pr);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
 for(const n of['R','T','A','pan','photo','snow','rain','fog','storm','cloud','night','wind','flash','bx','seed','ground','dusk','P'])U[n]=g.getUniformLocation(pr,n);
 tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));
 for(const[k,v]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);
 c.addEventListener('webglcontextlost',e=>{e.preventDefault();g=null;has=false;$('hero').classList.remove('gl')});c.addEventListener('webglcontextrestored',()=>{init();if(window.Photo?.again)Photo.again()});
 window.WX.ok=true}
/* photo lisible (CORS) : dessinée ici ; sinon la météo passe en transparence au-dessus */
function image(im){has=false;$('hero').classList.remove('gl');if(!g||!im)return false;try{let s=im;const m=Math.max(im.naturalWidth,im.naturalHeight);if(m>2048){s=document.createElement('canvas');s.width=im.naturalWidth*2048/m;s.height=im.naturalHeight*2048/m;s.getContext('2d').drawImage(im,0,0,s.width,s.height)}
  g.bindTexture(g.TEXTURE_2D,tex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,s);if(g.getError())return false;asp=im.naturalWidth/im.naturalHeight;has=true;drawn=false;$('hero').classList.add('gl');return true}catch(e){console.warn('photo non lisible',e.name);return false}}
function set(n){Object.assign(F,n);drawn=false}
const actif=()=>cur.snow+cur.rain+cur.fog+cur.storm>.01||cur.wind>32;
function loop(t){requestAnimationFrame(loop);if(!g||!vis||document.hidden)return;if(calm&&drawn)return;if(t-lt<31)return;const dt=Math.min(.1,(t-lt)/1000);lt=t;
 for(const k in F)cur[k]+=(F[k]-cur[k])*(calm?1:Math.min(1,dt*1.8));
 if(!has&&!actif()){if(!drawn){g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);drawn=true}return}
 const c=$('wx'),k=Math.min(devicePixelRatio||1,1.5),w=Math.round(c.clientWidth*k),h=Math.round(c.clientHeight*k);if(!w||!h)return;if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);
 const T=(t-t0)/1000;
 if(cur.storm>.5&&!calm){if(!nf)nf=T+2;if(T>nf){ft=T;nf=T+7+Math.random()*8;bx=(.12+Math.random()*.76)*w/h;seed=1+Math.random()*50}const a=T-ft;fl=a<0||a>1.1?0:(a<.09?1:a<.42?.28*Math.exp(-(a-.09)*5):.75*Math.exp(-(a-.42)*5.5))}else fl=0;
 const D=Math.max(26,asp*22),v={T:T%3600,A:asp,pan:calm?.5:.5-.5*Math.cos(T/D*3.1416),photo:has?1:0,flash:fl,bx,seed,...cur};
 g.uniform2f(U.R,w,h);for(const n in v)if(U[n])g.uniform1f(U[n],v[n]);g.uniform1i(U.P,0);g.drawArrays(g.TRIANGLES,0,3);drawn=calm}
window.WX={ok:false,image,set};
addEventListener('DOMContentLoaded',()=>{init();new IntersectionObserver(e=>vis=e[0].isIntersecting).observe($('hero'));requestAnimationFrame(loop)});
})();
