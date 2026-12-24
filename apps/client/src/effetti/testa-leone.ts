// Leone di luce della Carica, volume vero fatto da noi: corpo, zampe che spingono, coda, criniera a ciocche, fauci che si aprono e mordono.
// Il guerriero corre DENTRO il leone: da dietro si vedono groppa, coda e criniera, di lato il profilo, di fronte il disegno del muso (leone.ts).
import * as THREE from 'three';

const enum T { cranio, criniera, mandibola, zanna, zannaGiu, avanti, dietro, corpo, coda }
/** dove sta la testa rispetto al corpo, e quanto è grande: gli stessi numeri nello shader */
const TESTA = { y: 0.30, z: 0.98, k: 0.74 };
export function geometriaLeone(): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], dati: number[] = [], idx: number[] = []; let s = 11; const caso = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const metti = (g: THREE.BufferGeometry, tipo: T) => { g.computeVertexNormals(); const b = pos.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(0, 0); dati.push(tipo, 0, 0); } const k = g.index; if (k) for (let i = 0; i < k.count; i++) idx.push(b + k.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(b + i); };
  // cranio: una sfera tirata in avanti
  const c = new THREE.SphereGeometry(1, 30, 22), p = c.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), av = Math.max(0, z), g = (cx: number, cy: number, lx: number, ly: number) => Math.exp(-(((Math.abs(x) - cx) / lx) ** 2 + ((y - cy) / ly) ** 2)) * Math.min(1, av * 2.2);
    const muso = g(0, -0.30, 0.36, 0.30), ciglio = g(0.36, 0.30, 0.22, 0.12), occhio = g(0.34, 0.14, 0.14, 0.08), zigomo = g(0.62, -0.05, 0.2, 0.22), canna = g(0, 0.05, 0.13, 0.32);
    const px = x * (0.47 - 0.05 * muso), pz = z * 0.52 + muso * 0.34 + ciglio * 0.09 - occhio * 0.07 + zigomo * 0.05 + canna * 0.12; let py = y * 0.58; const tetto = -0.27 - 0.30 * (1 - Math.min(1, av * 1.8)); if (py < tetto) py = tetto + (py - tetto) * 0.12; p.setXYZ(i, px, py, pz);
  }
  metti(c, T.cranio);
  const m = new THREE.SphereGeometry(1, 22, 12), q = m.attributes.position as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); q.setXYZ(i, x * (0.25 - 0.06 * Math.max(0, z)), -0.40 + (y > 0 ? y * 0.05 : y * 0.13), 0.26 + z * 0.46); } metti(m, T.mandibola);
  const zanna = (x: number, y: number, z: number, l: number, r: number, tipo: T) => metti(new THREE.ConeGeometry(r, l, 7).rotateX(tipo === T.zanna ? Math.PI : 0).translate(x, y, z), tipo);
  for (const l of [-1, 1]) { zanna(l * 0.135, -0.36, 0.70, 0.22, 0.042, T.zanna); zanna(l * 0.05, -0.31, 0.78, 0.09, 0.026, T.zanna); zanna(l * 0.19, -0.32, 0.58, 0.10, 0.028, T.zanna); zanna(l * 0.105, -0.27, 0.62, 0.17, 0.036, T.zannaGiu); zanna(l * 0.04, -0.31, 0.68, 0.07, 0.022, T.zannaGiu); }
  // ciocche: nastri che nascono dal cranio, escono e si piegano all'indietro come fiamme
  const su = new THREE.Vector3(), fuori = new THREE.Vector3(), lato = new THREE.Vector3(), qui = new THREE.Vector3(), no = new THREE.Vector3();
  const ciocca = (an: number, th: number, lungo: number, largo: number, indietro: number, chiaro: number) => {
    fuori.set(Math.sin(an) * Math.sin(th), Math.cos(an) * Math.sin(th), Math.cos(th)); lato.set(Math.cos(an), -Math.sin(an), 0); qui.set(fuori.x * 0.47, fuori.y * 0.585, fuori.z * 0.5 + (th < 1.2 ? 0.06 : 0)); const b = pos.length / 3, n = 7, fase = caso(), torce = (caso() - 0.5) * 0.7; su.set(Math.sin(an), Math.cos(an) * 1.0 + 0.12, 0).normalize(); if (Math.cos(an) < -0.75) lungo *= 0.72;
    for (let i = 0; i <= n; i++) { const t = i / n, w = largo * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)), 0.85); no.copy(lato).cross(su).normalize(); if (no.z < 0) no.negate(); for (const l of [-1, 0, 1]) { pos.push(qui.x + lato.x * w * l, qui.y + lato.y * w * l, qui.z + (l ? 0 : 0.05 * (1 - t))); nor.push(no.x + lato.x * l * 0.6, no.y + lato.y * l * 0.6, no.z); uv.push(l, chiaro); dati.push(T.criniera, t, fase); }
      const passo = lungo / n, k = indietro * (0.35 + 1.5 * t); qui.x += (su.x + lato.x * torce * t) * passo * (1 - 0.35 * t); qui.y += (su.y + lato.y * torce * t + (th > 1.5 ? -0.75 : 0.25) * t) * passo * (1 - 0.35 * t); qui.z -= k * passo; }
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = b + i * 3 + j, d = a + 3; idx.push(a, d, a + 1, d, d + 1, a + 1); }
  };
  for (const [quante, th, lungo, largo, indietro] of [[13, 0.80, 0.36, 0.115, 0.8], [18, 1.02, 0.42, 0.15, 0.6], [17, 1.30, 0.52, 0.18, 0.8], [15, 1.66, 0.56, 0.21, 1.15], [13, 2.05, 0.60, 0.22, 1.5], [9, 2.5, 0.62, 0.22, 1.8], [6, 2.9, 0.5, 0.2, 2.2]] as const) for (let i = 0; i < quante; i++) { const an = ((i + caso() * 0.55 + (quante % 2) * 0.5) / quante) * Math.PI * 2; if (th < 0.9 && Math.cos(an) < 0.45) continue; ciocca(an, th + (caso() - 0.5) * 0.12, lungo * (0.8 + caso() * 0.45), largo * (0.85 + caso() * 0.4), indietro, 0.55 + caso() * 0.45); }
  for (const l of [-1, 1]) for (const dz of [0, 0.05]) ciocca(l * 0.62, 1.12, 0.34, 0.12 - dz, 0.1, 1.6); // orecchie, più chiare
  for (let i = 0; i < pos.length; i += 3) { pos[i] *= TESTA.k; pos[i + 1] = pos[i + 1] * TESTA.k + TESTA.y; pos[i + 2] = pos[i + 2] * TESTA.k + TESTA.z; }
  // corpo, zampe e coda: tubi lungo una linea, larghezza e altezza diverse a ogni passo [x, y, z, largo, alto]
  const tubo = (linea: readonly (readonly number[])[], tipo: T, fase: number, giri = 12) => { const b = pos.length / 3, n = (linea.length - 1) * 3, spigoli = new THREE.CatmullRomCurve3(linea.map(([x, y, z]) => new THREE.Vector3(x, y, z))), t = new THREE.Vector3(), l = new THREE.Vector3(), h = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { const u = i / n, k = u * (linea.length - 1), a = Math.min(linea.length - 2, Math.floor(k)), f = k - a, q = f * f * (3 - 2 * f), largo = linea[a][3] + (linea[a + 1][3] - linea[a][3]) * q, alto = linea[a][4] + (linea[a + 1][4] - linea[a][4]) * q; spigoli.getPoint(u, c); spigoli.getTangent(u, t); l.set(1, 0, 0); h.crossVectors(t, l).normalize();
      for (let j = 0; j <= giri; j++) { const an = (j / giri) * Math.PI * 2, s = Math.sin(an), o = Math.cos(an); pos.push(c.x + l.x * s * largo + h.x * o * alto, c.y + h.y * o * alto, c.z + h.z * o * alto); nor.push(l.x * s + h.x * o, h.y * o, h.z * o); uv.push(j / giri, 1); dati.push(tipo, u, fase); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < giri; j++) { const a = b + i * (giri + 1) + j, d = a + giri + 1; idx.push(a, d, a + 1, d, d + 1, a + 1); } };
  tubo([[0, 0.02, -1.16, 0.03, 0.03], [0, 0.03, -1.08, 0.17, 0.19], [0, 0.04, -0.85, 0.225, 0.26], [0, 0.03, -0.45, 0.19, 0.215], [0, 0, 0, 0.25, 0.29], [0, 0.03, 0.35, 0.27, 0.33], [0, 0.16, 0.68, 0.22, 0.27], [0, 0.28, 0.95, 0.12, 0.14]], T.corpo, 0, 16);
  for (const l of [-1, 1]) {
    tubo([[l * 0.17, 0.02, 0.32, 0.05, 0.08], [l * 0.21, -0.12, 0.30, 0.10, 0.15], [l * 0.20, -0.36, 0.22, 0.075, 0.09], [l * 0.19, -0.58, 0.30, 0.05, 0.055], [l * 0.19, -0.74, 0.34, 0.055, 0.05], [l * 0.19, -0.79, 0.46, 0.075, 0.045], [l * 0.19, -0.80, 0.54, 0.02, 0.02]], T.avanti, l > 0 ? 0 : 0.12, 9);
    tubo([[l * 0.13, 0.06, -0.88, 0.05, 0.10], [l * 0.19, -0.10, -0.86, 0.12, 0.21], [l * 0.19, -0.34, -0.74, 0.085, 0.12], [l * 0.18, -0.52, -0.92, 0.045, 0.055], [l * 0.18, -0.72, -0.90, 0.045, 0.045], [l * 0.18, -0.79, -0.76, 0.07, 0.045], [l * 0.18, -0.80, -0.68, 0.02, 0.02]], T.dietro, l > 0 ? 0.12 : 0, 9);
  }
  tubo([[0, 0.10, -1.02, 0.085, 0.085], [0, 0.11, -1.28, 0.062, 0.062], [0, 0.24, -1.56, 0.050, 0.050], [0, 0.52, -1.74, 0.044, 0.044], [0, 0.78, -1.72, 0.040, 0.040], [0, 0.90, -1.66, 0.036, 0.036]], T.coda, 0, 9);
  // il fiocco in cima alla coda: ciuffi a goccia che si aprono
  for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283, r = k ? 0.075 : 0, x = Math.sin(a) * r, z = Math.cos(a) * r; tubo([[x * 0.3, 0.84, -1.69 + z * 0.3, 0.015, 0.015], [x * 0.75, 0.93, -1.65 + z * 0.75, 0.036, 0.036], [x * 0.9, 1.04, -1.56 + z * 0.9, 0.028, 0.028], [x * 0.5, 1.14 + (k % 3) * 0.045, -1.42 + z * 0.4, 0.003, 0.003]], T.coda, 1, 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('dati', new THREE.Float32BufferAttribute(dati, 3)); g.setIndex(idx); return g;
}
/** p: 0,10 scatto · 0,42 schianto: le fauci si chiudono di colpo · poi il corpo si disfa in braci dalla coda alla testa */
export const VERT_LEONE = `attribute vec3 dati; varying vec2 vUv; varying vec3 vD; varying vec3 vP; varying float vBordo; varying float vOcchio; varying float vFronte; uniform float p; uniform float tempo;
vec2 gira(vec2 v,float a){ float s=sin(a),o=cos(a); return vec2(v.x*o-v.y*s,v.x*s+v.y*o); }
void main(){ vUv=uv; vD=dati; vec3 q=position; vec3 nn=normal; float tp=dati.x; float apri=.12+.74*smoothstep(.10,.34,p)-.68*smoothstep(.41,.46,p); float schiaccia=smoothstep(.40,.45,p)*(1.-smoothstep(.45,.62,p)); float corre=p*21.; float balzo=smoothstep(.22,.40,p);
 if(tp<4.5){ vec3 t0=vec3(0.,${TESTA.y.toFixed(2)},${TESTA.z.toFixed(2)}); q=(q-t0)/${TESTA.k.toFixed(2)}; vP=q;
  if((tp>1.5&&tp<2.5)||tp>3.5){ vec3 c=vec3(0.,-.24,.02); q-=c; q.yz=gira(q.yz,apri); nn.yz=gira(nn.yz,apri); q+=c; } else if(tp<.5||tp>2.5){ float al=apri*.28*smoothstep(-.1,.6,q.z); q.yz+=vec2(al*.5,-al*.12); }
  if(tp>.5&&tp<1.5){ float l=dati.y; q.xy+=vec2(sin(tempo*8.+dati.z*6.28+l*3.5),cos(tempo*7.+dati.z*9.+l*3.))*.12*l; q.xy*=1.+schiaccia*.30*l+smoothstep(.55,1.,p)*.5*l; q.y+=smoothstep(.55,1.,p)*.55*l*l; }
  q.yz=gira(q.yz,-.10+.20*schiaccia); q=q*${TESTA.k.toFixed(2)}+t0+vec3(0.,.05*sin(corre),.10*balzo+.14*schiaccia); }
 else { vP=position; float t=dati.y;
  if(tp<5.5){ vec3 c=vec3(0.,.0,.30); float a=mix(.75*sin(corre+dati.z*8.),1.25,balzo)-1.35*schiaccia; q-=c; q.yz=gira(q.yz,-a*smoothstep(0.,.35,t)); nn.yz=gira(nn.yz,-a); q+=c; q.y+=(1.-balzo)*.16*t*max(0.,cos(corre+dati.z*8.)); }
  else if(tp<6.5){ vec3 c=vec3(0.,.02,-.88); float a=mix(-.75*sin(corre+dati.z*8.),-1.05,balzo)+.9*schiaccia; q-=c; q.yz=gira(q.yz,-a*smoothstep(0.,.4,t)); nn.yz=gira(nn.yz,-a); q+=c; q.y+=(1.-balzo)*.16*t*max(0.,-cos(corre+dati.z*8.)); }
  else if(tp<7.5){ q.y+=.05*sin(corre+q.z*1.5)-.05*balzo*q.z*q.z; } else { t=clamp((-1.02-position.z)*.62+max(0.,position.y-.2)*.62,0.,1.); q.x+=sin(tempo*7.+t*4.)*.30*t; q.y-=balzo*.45*t; q.z-=balzo*.15*t; }
 }
 vec4 mv=modelViewMatrix*vec4(q,1.); vec3 n2=normalize(normalMatrix*nn); vBordo=1.-abs(dot(n2,normalize(-mv.xyz))); vOcchio=-mv.z; vFronte=dot(normalize(cameraPosition-(modelMatrix*vec4(0.,0.,0.,1.)).xyz),normalize((modelMatrix*vec4(0.,0.,1.,0.)).xyz)); gl_Position=projectionMatrix*mv; }`;
export const FRAG_LEONE = `uniform sampler2D disegno; varying vec3 vD; varying vec3 vP; varying float vBordo; void main(){ float a=0.; float acceso=0.; float chioma=step(.5,vD.x)*step(vD.x,1.5); float tronco=step(4.5,vD.x);
 if(chioma>.5){ float u=vUv.x, l=vD.y; float fili=n(vec2(u*3.2+vD.z*17.,l*3.2-tempo*4.6+vD.z*9.)); float lembo=smoothstep(1.,.55,abs(u)+l*.18); float filo=smoothstep(.30,.0,abs(u+.25*sin(l*5.+vD.z*9.)))*.55; a=(.30+.45*smoothstep(.30,.72,fili)+filo*.8)*mix(step(vD.z,.42),mix(.82,1.,step(.5,nucleo)),step(.1,nucleo))*lembo*(1.-l*l*.7)*min(1.,vUv.y)*(.30+.70*smoothstep(.02,.34,l)); acceso=clamp(filo*1.25+.35*l-.15+(vUv.y-1.)*.8,0.,1.); }
 else if(tronco>.5){ float giroM=vUv.x*6.2832, u=vD.y; float orlo=pow(vBordo,1.7); float gambe=step(4.5,vD.x)*step(vD.x,6.5);
  // fasci di muscolo: linee sottili che seguono la forma, tese lungo le zampe, ad arco su spalla, costole e coscia
  float fascio=gambe>.5?abs(sin(giroM*2.5+sin(u*7.+vD.z*3.)*.9)):abs(sin(giroM*3.+sin(vP.z*5.2)*1.5+vP.y*2.)); float linea=smoothstep(.16,.02,fascio)*(gambe>.5?smoothstep(.95,.55,u):.75);
  float spalla=smoothstep(.055,.0,abs(length((vP.zy-vec2(.30,-.02))/vec2(1.,1.25))-.27)), coscia=smoothstep(.055,.0,abs(length((vP.zy-vec2(-.82,-.02))/vec2(1.,1.2))-.27)); float costole=smoothstep(.12,.0,abs(fract(vP.z*8.5+vP.y*1.4)-.5))*smoothstep(-.45,-.30,vP.z)*smoothstep(.12,.0,vP.z)*smoothstep(.22,.02,abs(vP.y+.02));
  float segni=max(linea,max((spalla*smoothstep(-.12,.16,vP.y)+coscia*smoothstep(-.16,.12,vP.y))*.5*step(gambe,.5),costole*.5)); float corrente=.45+.55*n(vec2(vP.z*3.+tempo*5.,vP.y*4.)); a=orlo*.85+segni*.62*corrente+.10; acceso=clamp(orlo*orlo*.9+segni*.55*corrente-.05,0.,1.);
  if(vD.x>7.5) { float fiocco=step(.5,vD.z); a=.24+orlo*.55+fiocco*.06*(1.-u)+linea*.2; acceso=clamp(.10+orlo*.40+fiocco*.18*(1.-u),0.,1.); } }
 else if(vD.x>2.5){ a=1.; acceso=1.; }
 else { float av=smoothstep(.02,.22,vP.z); vec3 t=texture2D(disegno,vP.xy*.5+.5).rgb; float tratti=vD.x<.5?t.r*av*smoothstep(-.275,-.255,vP.y):0.; if(vD.x<.5){ float lat=smoothstep(.10,.20,abs(vP.x)); vec2 e=vP.zy-vec2(.43,.13); float occ=smoothstep(.062,.040,length(vec2(e.x*.72,e.y*1.55-e.x*.45))); float pup=smoothstep(.022,.012,length(e*vec2(1.,.7))); float cig=smoothstep(.034,.006,abs(e.y-.085-.42*e.x+1.6*e.x*e.x))*smoothstep(.17,.12,abs(e.x)); float boc=smoothstep(.026,.004,abs(vP.y+.205+.30*(.74-vP.z)*(.74-vP.z)))*smoothstep(.24,.32,vP.z); float gua=smoothstep(.026,.004,abs(length((vP.zy-vec2(.34,-.06))*vec2(1.,.82))-.25))*smoothstep(.40,.30,vP.z)*smoothstep(-.02,.10,vP.z); float can=smoothstep(.024,.004,abs(vP.y-.03-.55*(.70-vP.z)))*smoothstep(.46,.54,vP.z)*smoothstep(.80,.72,vP.z); vec2 bf=vP.zy-vec2(.70,-.12); float baf=smoothstep(.020,.004,abs(fract(bf.y*13.)-.5)*.075)*smoothstep(.10,.06,length(bf*vec2(.9,1.2)))*.6;
  tratti=max(tratti,.62*lat*max(max(occ*(1.-pup*.9)*1.1,cig),max(max(boc,gua*.6),max(can*.7,baf)))); }
  float rilievo=pow(vBordo,2.2)*(vD.x<.5?smoothstep(.95,.5,length(vP.xy/vec2(.47,.58)))+.25:1.); a=rilievo*.60+tratti*1.3+.20+.10*n(vP.xy*7.+tempo); if(vD.x<.5) a*=.88+.12*smoothstep(-.35,.30,vP.z); acceso=clamp(tratti*1.3+rilievo*.35-.04,0.,1.); }
 float via=tronco>.5?smoothstep(-1.6,.9,vP.z)*.30:.34; float sfalda=smoothstep(.0,.22,via+.95-1.75*smoothstep(.48,1.,p)+(n(vP.xy*6.+vP.z*4.+seme)-.5)*.6); a*=smoothstep(0.,.10,p)*sfalda; a*=mix(1.,chioma>.5?.85:.92,smoothstep(.2,.8,vFronte)); vec3 c=mix(colore2*vec3(.62,.42,.4),colore,acceso);`;
