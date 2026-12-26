// Lokale Modellstudie, ausschließlich für den Musterbogen.
import * as T from 'three';
import { NEU } from './baumentwurf.js';
import { mulberry32 } from '../../util.js';
import { formWert, RINDE, W, weich, weichheit } from '../../curve.js';
import { formen } from '../kit/shapes.js';
import { windGeo } from '../wind.js';

const zeit = new URLSearchParams(globalThis.location?.search).get('muster');
const winter = zeit === 'winter', frueh = zeit === 'fruehling', herbst=zeit === 'herbst';
const V=(x,y,z)=>new T.Vector3(x,y,z), radial=(a,r,h)=>V(Math.sin(a)*r,h,Math.cos(a)*r);
const grau=new T.Color(0x585352), braun=new T.Color(0x514139);
function probe(art,detail,nah=false){
  const birke=art==='birke', buche=art==='buche', obst=art==='obst', schmal=art==='saeule', nadel=art==='laerche';
  const l=birke?9.3:buche?10.3:obst?5.7:schmal?10.6:nadel?11:8.1;
  const r=birke?1.86:buche?3.24:obst?2.36:schmal?1.2:nadel?2.45:3.26;
  const fuss=birke?.305:buche?.354:obst?.26:schmal?.185:nadel?.17:.31;
  const dick=birke?.163:buche?.310:obst?.216:schmal?.195:.333;
  const pos=[],nor=[],col=[],cw=[],ix=[];
  const vec=V(), tangente=V(), bitangente=V(), ax=V();
  const rnd=mulberry32(art.length*101+(birke?213:539)), zuf=mulberry32(9827), rand=mulberry32(31986);
  const anzahl=birke?17:obst?9:schmal?15:nadel?17:12;
  function punkt(p,n,c,k,grad){
    pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);col.push(c.r*k,c.g*k,c.b*k);cw.push(formWert(2,grad));
  }
  function rohr(a,b,ra,rb,c,cb=c,N=4,licht=1){
    const an=pos.length/3;
    ax.subVectors(b,a).normalize();
    tangente.copy(Math.abs(ax.z)<.92?V(0,0,1):V(1,0,0)).cross(ax).normalize();
    bitangente.crossVectors(ax,tangente);
    for(let i=0;i<N;i++){
      const w=i*2*Math.PI/N,k=licht*(.92+.15*zuf());
      vec.copy(tangente).multiplyScalar(Math.cos(w)).addScaledVector(bitangente,Math.sin(w));
      const schnee=winter&&vec.y>.26&&ra>.035 ? Math.min(.95,(vec.y-.26)*1.58)*Math.min(1,ra*11):0;
      const hell=new T.Color(0xe8f1ff);
      punkt(a.clone().addScaledVector(ax,-ra*.20).addScaledVector(vec,ra),vec,schnee?c.clone().lerp(hell,schnee):c,k,RINDE);
      punkt(b.clone().addScaledVector(ax,rb*.36).addScaledVector(vec,rb),vec,schnee?cb.clone().lerp(hell,schnee):cb,k,RINDE);
      const j=an+2*i,o=an+2*((i+1)%N);
      ix.push(j,o,j+1,j+1,o,o+1);
    }
  }
  // Ungleichmäßige, überlappende Laubgruppen mit dunkler Unterseite
  const roh=new T.IcosahedronGeometry(1,nah?1:0).attributes.position;
  const wurf=mulberry32(64822);
  function einzel(o,rad,ton,hell,flach=false){
    const phi=wurf()*6.28, a=radial(phi,rad,0),b=radial(phi+1.57,rad*.58,flach?.002:(wurf()-.5)*rad*1.12),n=b.clone().cross(a).normalize();
    if(n.y<0)n.negate();
    const id=pos.length/3, cc=pal[ton];
    const v=o.clone().addScaledVector(n,flach?.012:rad*.26);
    for(const [w,k] of [[a,1],[b,1],[a,-1],[b,-1]])punkt(o.clone().addScaledVector(w,k),n,cc,hell*(w===a?.7:.95),.94);
    punkt(v,n,cc,hell*1.23,.94);
    for(let i=0;i<4;i++){const j=id+(i+1)%4;ix.push(id+i,j,id+4,id+i,id+4,j)}
  }
  const pal=(frueh ? obst ? [0xf8c0c3,0xfffcf4,0xe896a9,0xc0c95d,0xffede7] : [0x6dcc3f,0x93e254,0x53bb33,0xa4ec58,0x71d041] :
    birke?[0xf0bb23,0xe8a31c,0xfacf48,0xbca01e,0xd58413]:
    buche?[0xa66b26,0xc1892b,0xd7a934,0x87521e,0xdeb844]:
    obst?[0xa74926,0xcd6a2d,0xbe8228,0x949036,0xcb4124]:
    [0x78542b,0x95712b,0xa27d29,0x857221,0x815b27]).map(hex=>new T.Color(hex));
  function blatt(p,w,h,a,k,ton){
    const sin=Math.sin(a),cos=Math.cos(a),seed=rand()*11;
    const an=pos.length/3, gruppe=new Map(),punkte=[];
    for(let i=0;i<roh.count;i++){
      const x=roh.getX(i),y=roh.getY(i),z=roh.getZ(i),hash=x*3+y*17+z;
      if(!gruppe.has(hash)){
        const rad=1+(nah?.276:.23)*Math.sin(x*63+y*38+z*13+seed)+.095*Math.cos(x*13+z*8+seed);
        const lichtung=0.5+.5*Math.cos(seed+p.y*.92);
        const reh=Math.cos((seed+x*2.7+z*1.1+y*.5));
        const innen=.78+.15*reh;
        const seite=.77+.28*lichtung;
        const flach=birke?.78:.54+.15*Math.sin(seed);
        const stand=pal[ton].clone().lerp(pal[(4+ton+Math.floor(2.5+2.49*reh))%5],.52);
        stand.lerp(pal[y>0?4:3],Math.abs(y)*.44);
        const n=V(x*cos+z*sin,y,z*cos-x*sin);
        const o=V(n.x*w*rad*seite,y*h*rad*flach+.14*w*z+.14*w*x,n.z*w*rad*innen);
        if(nah&&wurf()<.45){
          const q=o.clone().multiplyScalar(1.03).add(p);
          punkte.push([q,ton,k]);
        }
        gruppe.set(hash,gruppe.size+an);
        punkt(o.add(p),n,stand,k*(.73+.26*y+.22*rand()),.94);
      }
      ix.push(gruppe.get(hash));
    }
    for(const [z,e,hell] of punkte) {
      if(wurf()<.5)einzel(z,.056+wurf()*.047,e,hell*.9);
    }
  }
  const boden=V(0,-.26,0);
  const pfad=[boden], br=[dick*1.52];
  const rinde=birke?new T.Color(0xeee7d9):buche?new T.Color(0x88847e):new T.Color(0x73543e);
  const oben=birke?new T.Color(0x68554e):buche?grau:braun;
  const holz=birke?new T.Color(0x503b35):buche?new T.Color(0x594639):braun;
  const stufe=[.04,.18,fuss,...Array.from({length:anzahl},(_,i)=>fuss+(.93-fuss)*(i+.55)/anzahl),.988];
  const astFarb=(d)=>rinde.clone().lerp(oben,Math.min(1,Math.max(0,(d-.36)*1.78)));
  for(const [i,t] of stufe.entries()){
    const s=schmal||nadel?.25:birke?1:1.28;
    const p=V(s*t*(.24*Math.sin(t*9.2)+.25), l*t, s*(t*.165*Math.sin(t*14.1)+.14*Math.sin(t*4.5)));
    const ra=dick*(i===0?1.09:Math.pow(1-t, .765)*(1+Math.min(.2,t*.52)));
    const a=pfad.at(-1),d=br.at(-1);
    rohr(a,p,d,ra,i===0?braun:astFarb(a.y/l),astFarb(t),detail===0?5:10);
    if(birke&&detail>0){
      const N=Math.ceil((p.y-a.y)*8);
      for(let j=0;j<N;j++){
        const f=zuf(),b=zuf()*6.28,dist=(d*(1-f)+ra*f)*.971;
        const q=a.clone().lerp(p,f),e=radial(b,dist,0).add(q);
        const z=radial(b+1.57,dist*(.16+.42*zuf()),0);
        const m=.012+zuf()**3*.066;
        const id=pos.length/3;
        for(const [j2,k] of [[-1,0],[0,m],[1,m*.2],[0,-m*.7]])punkt(e.clone().addScaledVector(z,j2).add(V(0,k,0)),radial(b,1,0),braun,.61,RINDE);
        ix.push(id,id+2,id+1,id,id+3,id+2);
      }
    }
    pfad.push(p);br.push(ra);
  }
  if(detail>0)for(let i=0;i<6;i++)rohr(V(0,.15+zuf()*.25,0),radial(i*1.047,dick*(1.9+zuf()),-.06),dick*.48,dick*.14,rinde.clone().multiplyScalar(.7),braun,5);
  for(let i=0;i<anzahl;i++){
    const anfang=pfad[3+i], t=i/anzahl, a=i*2.4007+rnd()*.6;
    const breite=r*(.73+rnd()*.34)*(nadel?1-t*.75:Math.pow(1-t*t,.54));
    const hoch=(l-anfang.y)*(.24+.36*rnd())*(birke?.63:nadel?.26:1);
    const dicke=br[i+3]*(.4+.24*rnd());
    let last=anfang,beginn=dicke;
    for(let j=1;j<=4;j++){
      const e=j/4,b=a+.21*Math.sin(i+e*5), end=dicke*(1-e*.92);
      const q=anfang.clone().add(radial(b,breite*e,hoch*(e*.8+Math.sin(e*2.1)*.36)-(birke?.77*e**4:0)));
      const c=astFarb(anfang.y/l).lerp(holz,e);
      rohr(last,q,beginn,end,c,holz,detail>0?6:3);
      if(j>=2){
        for(let z=0;z<2;z++){
          const dir=b+(z===0?1:-1)*(.46+rnd()*.72), reach=r*(.18+rnd()*.22)*(1-.4*t);
          const start=last.clone().lerp(q,.15+rnd()*.81);
          const top=(l-start.y)*(.12+rnd()*.24);
          const B=start.clone().add(radial(dir,reach*.57,birke?.22:top*.51));
          const Q=B.clone().add(radial(dir+.1,reach*.48,birke?-.23-rnd()*.56:top*.43));
          const rr=Math.min(.056,beginn*.43);
          if(detail>0||j===3){rohr(start,B,rr,rr*.6,holz,holz,4);rohr(B,Q,rr*.64,detail===0?.025:.012,holz,braun,3)}
          if(!winter&&(detail>0||j===3)){
            const k=(nah?(birke?.435:.677):(birke?.54:.77))*(.75+rand()*.45)*(detail===0?1.83:1);
            const ton=Math.floor(rand()*5);
            blatt(B,k,birke?k*1.5:k*.92,dir,.64+.5*t,ton);
            if(detail>1||j===4&&detail>0)blatt(Q,k*.65,birke?k*1.3:k*.63,dir-.3,.95+.36*t,(ton+(rand()<.5?1:0))%5);
          }
          if(detail<1)continue;
          const n=detail>1?5:2;
          for(let k=0;k<n;k++){
            const start2=B.clone().lerp(Q,k/(n-1)), aa=dir+(k%2?1:-1)*(.39+zuf()*.97);
            const extr=birke?-.29-zuf()*.85:(.35+.47*zuf())*(1-t*.59);
            const w=birke?.08+zuf()*.28:.2+zuf()*.38;
            const y=start2.clone().add(radial(aa,w*.65,extr*.46));
            const u=y.clone().add(radial(aa-.35,w*.41,extr*.56));
            const rr2=detail>1?.015:.023;
            if(detail>1){
              rohr(start2,y,rr2,.010,holz,holz,3);rohr(y,u,.011,.0045,holz,holz,3);
              rohr(y,y.clone().add(radial(aa+.86,.18,extr*.31)),.008,.0037,holz,holz,3);
            }else rohr(start2,u,rr2,.009,holz,holz,3);
            if(!winter&&nah){
              for(let punktNr=0;punktNr<7;punktNr++){
                const lage=u.clone().lerp(y,wurf()).add(radial(aa+wurf()*6.28,.14*wurf(),wurf()*.20-.10));
                einzel(lage,.047+wurf()*.066,Math.floor(wurf()*5),.85+.22*t);
              }
            }
            if(!winter&&detail>1&&rand()<.87){
              const skala=(nah?.146:.19)+rand()*.239;
              blatt(y,skala,birke?skala*1.85:skala*.91,aa,.81+.32*t,Math.floor(rand()*5));
            }
          }
        }
      }
      last=q;beginn=end;
    }
  }
  if(!winter)blatt(pfad.at(-2),r*.32,l*.105,1,1.22,2);
  if(nah&&herbst){
    for(let i=0;i<1030;i++){
      const a=wurf()*6.28,ab=.15+Math.pow(wurf(),1.15)*r*(.7+1.22*wurf());
      const fall=radial(a,ab,.036+.012*wurf());
      einzel(fall,.04+wurf()*.065,Math.floor(wurf()*5),.47+.4*wurf(),true);
    }
  }
  const g=new T.BufferGeometry();
  for(const [nom,data,d] of [['position',pos,3],['normal',nor,3],['color',col,3],['cwForm',cw,1]])g.setAttribute(nom,new T.Float32BufferAttribute(data,d));
  g.setIndex(ix);
  return g;
}
const zeige=new Set(['birke','buche','decid','obst','saeule','laerche','weide','kopfweide']),cache=new Map();
const entfalle=new Set(['halme','bluete','mais','kraut','ballen','fern','heide','blumen','rosen','beet','kohl','heumandl']);
const vorlage=art=>(winter||herbst)&&!new URLSearchParams(globalThis.location?.search).has('studie')&&NEU[art+(winter?'Winter':'Herbst')];
// Vergleichsfahrt: dieselben Sommerformen samt Wind und Rinde bei den
// übrigen Arten. Die aufwendige Nahansicht ist nur für den Musterbogen.
function faerben(g, art) {
  const geo = g.clone();
  const { position: p, color: c, cwForm: w } = geo.attributes;
  const [licht, schatten] = (frueh ? [0x9fe450, 0x4ca42c] :
    art === 'laerche' ? [0xe8c24d, 0xa58432] :
    art === 'obst' ? [0xe99b40, 0x9c4920] :
    art.includes('weide') ? [0xbaa940, 0x716622] : [0xce952b, 0x845322]).map(hex => new T.Color(hex));
  const ton = new T.Color();
  for (let i = 0; i < p.count; i++) {
    if (weichheit(w.getX(i)) < 0.5 || c.getY(i) < c.getX(i)) continue;
    const t = Math.sin(2.17 * p.getX(i) + p.getY(i) + 1.41 * p.getZ(i));
    ton.copy(schatten).lerp(licht, 0.48 + 0.26 * t);
    ton.multiplyScalar(Math.min(1.13, 0.38 + 2.45 * c.getY(i)));
    c.setXYZ(i, ton.r, ton.g, ton.b);
  }
  return geo;
}
export function musterGeo(art,g){
  if(!(winter||herbst||frueh))return g;
  if(cache.has(art))return cache.get(art);
  let geo=g;
  const f=vorlage(art);
  if(f)geo=windGeo(formen(f(1),f(2),f(3),f(0)));
  else if (zeige.has(art) && !winter && !new URLSearchParams(globalThis.location?.search).has('studie')) {
    geo = faerben(g, art);
  } else if(zeige.has(art)){
    const fern=probe(art,0);
    geo=windGeo(formen(probe(art,1),fern,fern,probe(art,2)));
  }else if((winter||frueh||herbst)&&entfalle.has(art)&&!(frueh&&art==='beet')){
    geo=g.clone();geo.translate(0,-10,0);
  }
  cache.set(art,geo);return geo;
}
if (typeof window !== 'undefined' && zeit) window.__nah=art=>{
  const f=vorlage(art);
  const m=new T.Mesh(f?f(0):probe(art,2,true),weich(W.lambert({vertexColors:true})));
  m.receiveShadow=m.castShadow=true;m.frustumCulled=false;return m;
};
