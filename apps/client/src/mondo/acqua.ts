// Il ruscello: un nastro che conosce la profondità vera, la pendenza e i sassi. Trasparente a riva, verde in mezzo, bianco dove corre e dove tocca qualcosa.
import * as THREE from 'three';
import { acquaRotta, altezzaTerreno, centroRuscello, dalLago, FANGO, LAGO, NATURA_LUMERIA, quotaFango, quotaRuscello, RUSCELLO, ruscelloRipido } from '@vaelora/mappe';
import { punto, righe } from './letto.ts';
import { caricaTexture } from '../grafica/carica.ts';
import { GLSL_FOSCHIA, GLSL_RUMORE, uniformi } from './materiali.ts';
import type { Qualita } from '../grafica/qualita.ts';

/** La sponda del lago vista dall'acqua (960 colonne tutto intorno, 64 m d'altezza) e accanto l'isolotto (38 × 32 m). Arriva la prima volta che il lago si vede: prima si specchia una tinta di mezzo. */
const SPONDA = { value: new THREE.DataTexture(new Uint8Array([46, 56, 50, 150]), 1, 1) as THREE.Texture }; SPONDA.value.needsUpdate = true;
const MEZZA = 2.9, SOTTO = 0.13;

function geometria(q: Qualita): THREE.BufferGeometry {
  const w = q === 'bassa' ? 6 : 12, r = righe(q, RUSCELLO.da, RUSCELLO.a, q === 'bassa' ? 1.6 : 0.8), n = r.length - 1, p: number[] = [], u: number[] = [], d: number[] = [], s: number[] = [], ix: number[] = [];
  // l'acqua scende dai due colli verso il punto più basso: la corrente segue sempre la discesa. La lunghezza conta anche la caduta: i fili d'acqua non si stirano
  let foce = 0, minimo = Infinity; r.forEach((x, i) => { const y = quotaRuscello(x); if (y < minimo - 1e-4) { minimo = y; foce = i; } });
  const lung: number[] = []; r.forEach((x, i) => { const y = r[i - 1]; lung.push(i ? lung[i - 1] + Math.hypot(x - y, centroRuscello(x) - centroRuscello(y), quotaRuscello(x) - quotaRuscello(y)) : 0); });
  const sassi = NATURA_LUMERIA.massi.filter((m) => m.x > RUSCELLO.da - 4 && m.x < RUSCELLO.a + 4 && Math.abs(m.z - centroRuscello(m.x)) < MEZZA + 0.6);
  const vertice = (x: number, y: number, z: number, a: number, b: number, pend: number) => {
    p.push(x, y, z); u.push(a, b); d.push(y - altezzaTerreno(x, z), pend); let m = 3;
    for (const o of sassi) m = Math.min(m, Math.hypot(o.x - x, o.z - z) - o.s * 0.8); s.push(m);
  };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= w; j++) {
    const a = ((j / w) * 2 - 1) * MEZZA, [x, z] = punto(r[i], a), t = z - centroRuscello(x), pend = ruscelloRipido(x) ? acquaRotta(x, t) : Math.min(1, Math.abs(quotaRuscello(x + 1) - quotaRuscello(x - 1)) / 0.8);
    vertice(x, quotaRuscello(x, t) - SOTTO, z, a, -Math.abs(lung[i] - lung[foce]), pend); if (i < n && j < w) { const k = i * (w + 1) + j, h = k + w + 1; ix.push(k, k + 1, h, h, k + 1, h + 1); }
  }
  const k = p.length / 3, y = quotaFango(), anelli = 5, giri = 24;
  for (let r = 0; r <= anelli; r++) for (let i = 0; i <= giri; i++) { const a = (i / giri) * Math.PI * 2, x = FANGO.x + Math.cos(a) * r, z = FANGO.z + Math.sin(a) * r; vertice(x, y, z, x, z, -1); if (r < anelli && i < giri) { const c = k + r * (giri + 1) + i, e = c + giri + 1; ix.push(c, c + 1, e, e, c + 1, e + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('fondo', new THREE.Float32BufferAttribute(d, 2)); g.setAttribute('sasso', new THREE.Float32BufferAttribute(s, 1));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}

/** Il lago: una tavola piana che finisce sotto la riva. Maglia fitta dove si vede il fondo, larga in mezzo. */
function geometriaLago(q: Qualita): THREE.BufferGeometry {
  const passo = q === 'bassa' ? 4 : 2, largo = passo * 4, p: number[] = [], u: number[] = [], d: number[] = [], s: number[] = [], ix: number[] = [], noti = new Map<number, number>();
  const sassi = NATURA_LUMERIA.massi.filter((m) => m.s > 0.4 && dalLago(m.x, m.z) < 3);
  const vertice = (i: number, j: number) => { const k = i * 4096 + j, v = noti.get(k); if (v !== undefined) return v; const x = LAGO.x - 80 + i * passo, z = LAGO.z - 120 + j * passo, n = p.length / 3; let m = 3; for (const o of sassi) m = Math.min(m, Math.hypot(o.x - x, o.z - z) - o.s * 0.8); p.push(x, LAGO.quota, z); u.push(x, z); d.push(LAGO.quota - altezzaTerreno(x, z), -2); s.push(m); noti.set(k, n); return n; };
  for (let a = 0; a * largo < 160; a++) for (let b = 0; b * largo < 240; b++) {
    const cx = LAGO.x - 80 + (a + 0.5) * largo, cz = LAGO.z - 120 + (b + 0.5) * largo, i = a * 4, j = b * 4; if (dalLago(cx, cz) > largo + 2) continue;
    // il quadrato largo è un ventaglio con i punti del bordo fitti: così non si apre niente accanto a quelli piccoli
    if (dalLago(cx, cz) < -largo - 8 && Math.hypot(cx - LAGO.isola.x, cz - LAGO.isola.z) > LAGO.isola.r * 1.4 + largo) { const c = vertice(i + 2, j + 2), giro: number[] = []; for (let k = 0; k < 4; k++) giro.push(vertice(i + k, j)); for (let k = 0; k < 4; k++) giro.push(vertice(i + 4, j + k)); for (let k = 4; k > 0; k--) giro.push(vertice(i + k, j + 4)); for (let k = 4; k > 0; k--) giro.push(vertice(i, j + k)); giro.forEach((v, k) => ix.push(c, giro[(k + 1) % 16], v)); continue; }
    for (let k = 0; k < 4; k++) for (let h = 0; h < 4; h++) { const v = [vertice(i + k, j + h), vertice(i + k + 1, j + h), vertice(i + k, j + h + 1), vertice(i + k + 1, j + h + 1)]; if (v.every((n) => d[n * 2] < -0.5)) continue; ix.push(v[0], v[2], v[1], v[1], v[2], v[3]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('fondo', new THREE.Float32BufferAttribute(d, 2)); g.setAttribute('sasso', new THREE.Float32BufferAttribute(s, 1));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}

export function creaAcqua(q: Qualita): THREE.Mesh {
  const m = new THREE.MeshStandardMaterial({ fog: false, roughness: 0.12, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0, forceSinglePass: true /* trasparente e a due facce three la disegna due volte: è piatta, una basta */ });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniformi, { uSponda: SPONDA });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fondo; attribute float sasso; varying vec3 vP; varying vec2 vR; varying vec2 vF; varying float vS;').replace('#include <begin_vertex>', 'vec3 transformed=position; vP=position; vR=uv; vF=fondo; vS=sasso;');
    // vR = metri (traverso, lungo la corrente); vF.x = profondità vera, vF.y = pendenza (-1: pozza ferma); vS = distanza dal sasso più vicino
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec2 vR; varying vec2 vF; varying float vS; uniform float uTempo; uniform vec3 uGiocatore; uniform sampler2D uSponda; ${GLSL_FOSCHIA}${GLSL_RUMORE}
float ond(vec2 q,float fine,vec2 e,float v){ float t=uTempo*v; q*=1.75; vec2 w=q+.45*vec2(rum(q*.8-vec2(0.,t*.6)),rum(q*.7+7.)); float a=rum(vec2(w.x*2.2,w.y*1.1-t*1.2)); float h=a*.11; h+=mix(.35,1.,fine)*((rum(mat2(.8,.6,-.6,.8)*vec2(w.x,w.y-t*.55)*5.2)+rum(mat2(.6,-.8,.8,.6)*vec2(w.x,w.y-t*.38)*6.1+4.))*.085+(rum(mat2(.96,.28,-.28,.96)*vec2(w.x,w.y-t*.45)*12.)+rum(mat2(.5,-.87,.87,.5)*vec2(w.x,w.y-t*.6)*14.))*.05); if(fine>.01) h+=fine*rum(mat2(.28,.96,-.96,.28)*vec2(w.x*31.,w.y*26.-t*8.))*.055; float g=length(e); return h*.70+.16*sin(g*15.-uTempo*8.)*exp(-g*2.2)*step(g,3.); }`)
      .replace('#include <map_fragment>', `float dc=distance(vP,uCam), fine=1.-smoothstep(10.,34.,dc), t=uTempo, pend=max(vF.y,0.), vel=vF.y<0.?.12:1.; vec2 q=vR, eroe=vP.xz-uGiocatore.xz; if(abs(uGiocatore.y-vP.y)>1.) eroe=vec2(9.);
float prof=vF.x+(rum(vP.xz*3.1)-.5)*.04+(rum(vP.xz*11.)-.5)*.018; vec2 e=mix(.09,.030,fine)*vec2(1.,0.); float ke=.06/e.x; float w0=ond(q,fine,eroe,vel), wx=ond(q+e.xy,fine,eroe+e.xy,vel), wy=ond(q+e.yx,fine,eroe+e.yx,vel);
float bolle=rum(vec2(q.x*8.,q.y*6.-t*2.2*vel))*.45+rum(vec2(q.x*19.,q.y*15.-t*3.4*vel))*.33+rum(vec2(q.x*41.,q.y*33.-t*5.*vel))*.22; float grana=mix(.5,bolle,fine);
float riva=smoothstep(.15,.05,prof+.05*sin(t*1.3+q.y*2.1))*smoothstep(.46,.80,grana+.30*pend)*(.10+.45*pend);
float sasso=smoothstep(.20,.0,abs(vS-.05)+.55*(grana-.42))*smoothstep(.40,.70,grana)*.62; float scia=smoothstep(.55,.85,rum(vec2(q.x*3.4+rum(q*.7)*1.4,q.y*.38-t*.7*vel)))*smoothstep(.38,.78,grana)*.5;
// dove cade: un velo d'acqua chiaro e continuo con fili sottili che si aprono e si chiudono, e in fondo al salto la schiuma che ribolle. Mai strisce larghe bianche e verdi
float cade=smoothstep(.40,.80,pend), storto=rum(q*.9)*1.6+rum(q*vec2(2.3,.6)-vec2(0.,t*.9))*.7, lontano=smoothstep(14.,46.,dc);
float fili=rum(vec2(q.x*6.+storto,q.y*.85-t*2.9))*.42+rum(vec2(q.x*14.+storto*2.,q.y*1.5-t*4.1))*.33+rum(vec2(q.x*31.+storto*3.,q.y*2.6-t*5.6))*.25, corpo=rum(vec2(q.x*1.15+storto*.5,q.y*.30-t*.8));
fili=mix(fili,.5+(fili-.5)*.45,lontano); float velo=cade*clamp(.40+.62*(corpo-.35)+1.25*(fili-.44)+.25*(grana-.5),.12,.98);
float ribolle=smoothstep(.10,.34,pend)*(1.-smoothstep(.66,.95,pend))*smoothstep(.30,.62,grana*.6+rum(q*vec2(2.6,2.1)-vec2(0.,t*.7))*.55); float rapida=max(velo,ribolle*.88);
float gr=length(eroe), vicE=smoothstep(.10,1.9,gr+.7*(rum(vP.xz*1.7+t*.25)-.5)), gambe=.8*smoothstep(.46,.20,gr+.9*(grana-.5))+.55*smoothstep(.09,.0,abs(gr-.78-.10*sin(t*5.)))*smoothstep(.45,.65,grana);
float sch=clamp(riva+sasso+scia*step(0.,vF.y)*(.12+.4*pend)*(1.-cade)+rapida*.95+gambe,0.,1.)*smoothstep(.07,.15,prof); // schiuma solo dove c'è acqua vera: mai linee sulla sabbia
 float rete=abs(rum(q*2.3+vec2(t*.22,-t*.75*vel))-rum(q*2.9+vec2(-t*.3,-t*.55*vel)+11.)); float caus=smoothstep(.10,.0,rete)*fine*smoothstep(.50,.20,prof)*smoothstep(.08,.20,prof)*.16;
float fo=1.-exp(-max(prof-.10,0.)*2.7); vec3 fondo=mix(mix(vec3(.034,.038,.020),vec3(.012,.047,.028),fo),vec3(.115,.150,.138),smoothstep(.2,.7,pend))+vec3(.17,.17,.085)*caus; float lg=step(vF.y,-1.5), chiara=lg*smoothstep(.62,.16,prof)*smoothstep(.02,.12,prof), orlo=lg*(1.-smoothstep(.014,.040,abs(prof-.085-.030*sin(t*.7+rum(vP.xz*.35)*6.)+.03*(rum(vP.xz*1.9)-.5))))*smoothstep(.22,.50,rum(vP.xz*.9+t*.05)*.6+rum(vP.xz*5.)*.4)*(1.-.55*smoothstep(30.,80.,dc)); fondo=mix(fondo,vec3(.100,.135,.095),chiara*.85); sch=max(sch,orlo*.80); /* riva del lago: due o tre metri d'acqua chiara, con un orlo sottile di schiuma che va e viene */ diffuseColor=vec4(mix(fondo,vec3(.60,.66,.64),sch*.9),smoothstep(.0,.006,prof)*clamp(.04+.96*fo+caus*.10*fo+sch*.7+chiara*.22,0.,.97)*mix(.40,1.,smoothstep(-.05,.40,vS))); // attorno ai massi si vede la pietra sotto il pelo dell'acqua; i primi 50 cm da riva sono limpidi: si vede il fondo`)
      .replace('#include <normal_fragment_maps>', 'float k1=mix(1.0+pend,.22+.5*pend,smoothstep(5.,28.,dc)); vec3 nw=normalize(vec3((w0-wx)*k1*ke,1.,(w0-wy)*k1*ke)); if(uPioggia>.01){ vec2 go=vP.xz*3.2; float gt=t*1.6; vec2 ce=floor(go), fg=fract(go)-.5; float ra=fract(gt+cas(ce)*7.)*.55, dd=length(fg); nw=normalize(nw+vec3(fg.x,0.,fg.y)/max(dd,.01)*exp(-pow((dd-ra)/.05,2.))*(1.-ra/.55)*uPioggia*fine*.8); } if(vF.y<-1.5){ vec2 b=vP.xz; vec2 v1=vec2(.86,.50), v2=vec2(-.42,.91); float qv=smoothstep(.34,.62,rum(b*.026+vec2(t*.02,0.))*.7+rum(b*.075-t*.015)*.3); /* tratti lisci e tratti mossi */ vec2 g=v1*(rum(vec2(dot(b,v1)*.62-t*.55,dot(b,v2)*.13)+rum(b*.21)*1.4)-.5)*.17+v2*(rum(vec2(dot(b,v2)*2.3-t*.9,dot(b,v1)*.55)+rum(b*.5+9.)*1.8)-.5)*.13*(1.-smoothstep(16.,75.,dc))+(vec2(rum(b*5.1-t*1.1),rum(b.yx*4.7+t))-.5)*.08*fine; nw=normalize(mix(vec3(0.,1.,0.),nw,mix(.18,.70,qv))+vec3(g.x,0.,g.y)*mix(.10,.72,qv)*(1.-.45*smoothstep(12.,34.,dc))*(1.-.62*smoothstep(35.,140.,dc))); } /* il lago: onda lunga da ponente e onda corta di traverso, con tratti quasi fermi */ if(vF.y<-1.5) nw=normalize(mix(vec3(0.,1.,0.),nw,.55)); normal=normalize((viewMatrix*vec4(nw,0.)).xyz);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.22,.40,smoothstep(6.,34.,dc)),.85,sch);')
      // il chiarore che schiarisce le ombre della valle non deve sbiancare l'acqua
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse=max(vec3(0.),reflectedLight.indirectDiffuse-ambientLightColor*BRDF_Lambert(diffuseColor.rgb)); reflectedLight.indirectSpecular*=.42; reflectedLight.directSpecular*=mix(1.,.30,smoothstep(4.,20.,dc))*smoothstep(.02,.40,prof); // lontano e a riva il sole non fa velo bianco\n')
      // riflesso nostro: vicino all'orizzonte l'acqua specchia il bosco, solo in alto il cielo
      .replace('#include <opaque_fragment>', `vec3 vi=normalize(vP-uCam), rf=reflect(vi,nw); float fr=.02+.90*pow(1.-max(dot(-vi,normalize(mix(nw,vec3(0.,1.,0.),.55))),0.),5.); float cielo=smoothstep(.22,.92,rf.y+(rum(vP.xz*.35+rf.xz*1.2)-.5)*.18+.55*smoothstep(22.,70.,dc)); /* di lontano il ruscello specchia il cielo: con il bosco riflesso era una riga nera */ vec3 spec=mix(vec3(.030,.055,.024),vec3(.150,.215,.240),cielo); if(vF.y<-1.5){ vec2 di=normalize(rf.xz+1e-4), oo=(vP.xz-vec2(-414.,0.))/vec2(57.,95.), dd=di/vec2(57.,95.); float qa=dot(dd,dd), qb=dot(oo,dd), qc=dot(oo,oo)-1., riv=(-qb+sqrt(max(qb*qb-qa*qc,0.)))/qa; vec2 sp=vP.xz+di*riv; float al=rf.y/max(length(rf.xz),.05)*riv; /* a che quota della sponda opposta arriva il riflesso */
float giro=fract(atan(sp.y/95.,(sp.x+414.)/57.)/6.2832), sfoca=.35*smoothstep(15.,60.,dc); vec2 pu=vec2((4.+952.*giro)/1024.,al/64.); vec4 pan=.5*(textureLod(uSponda,vec2(pu.x,1.-clamp(pu.y*.95,.012,.985)),sfoca)+textureLod(uSponda,vec2(pu.x,1.-clamp(pu.y*1.06+.004,.012,.985)),sfoca)); /* la sponda vera fotografata tutta intorno (art/sorgenti/natura/lago): alberi, balze e guglie si specchiano dove stanno davvero */
vec2 is=vP.xz-vec2(-418.,-14.); float ti=dot(-is,di), la=dot(is,vec2(-di.y,di.x)), ai=rf.y/max(length(rf.xz),.05)*max(ti,0.); vec4 pin=textureLod(uSponda,vec2((992.+clamp(la,-18.,18.)*1.684)/1024.,1.-clamp(ai/32.,.012,.985)),sfoca*.6)*step(0.,ti)*step(abs(la),18.)*step(ai,31.); /* il Pino Solo con il suo isolotto */
spec=mix(vec3(.215,.275,.305),vec3(.115,.185,.255),smoothstep(.10,.65,rf.y)); pan.rgb=mix(pan.rgb,pan.rgb*pan.rgb*5.,.75); pan.rgb=mix(vec3(dot(pan.rgb,vec3(.3,.6,.1))),pan.rgb,.62); pin.rgb*=.62; /* nell'acqua i contrasti crescono e i colori si spengono */ vec3 tinta=vec3(.70,.82,.80); spec=mix(spec,pan.rgb*tinta,pan.a); spec=mix(spec,pin.rgb*tinta,pin.a); fr=min(1.,fr*1.25+.05); } /* il lago è aperto: specchia il cielo, i colli e il bosco della riva che ha di fronte */ fr*=(1.-sch)*mix(.06,1.,smoothstep(.06,.46,prof)); fr*=mix(.35,1.,vicE); diffuseColor.a*=mix(mix(.50,.95,sch),1.,vicE); outgoingLight=mix(outgoingLight,uLuce*vec3(.045,.105,.085),.45*(1.-vicE)*(1.-sch)); /* attorno alle gambe l'acqua è limpida ma sempre verde */ outgoingLight=mix(outgoingLight,spec*uLuce+uCrep*vec3(.30,.11,.05)*max(0.,dot(normalize(rf.xz+1e-4),normalize(uSole.xz))),fr); diffuseColor.a=max(diffuseColor.a,fr*smoothstep(.0,.010,prof)*smoothstep(-.05,.40,vS)); outgoingLight=foschia(outgoingLight,vP);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'acqua6'; const e = new THREE.Mesh(geometria(q), m); e.name = 'acqua'; e.receiveShadow = q !== 'bassa'; e.matrixAutoUpdate = false; e.renderOrder = 5;
  const l = new THREE.Mesh(geometriaLago(q), m); l.name = 'lago'; l.receiveShadow = false; l.matrixAutoUpdate = false; l.renderOrder = 5; l.onBeforeRender = () => { l.onBeforeRender = () => {}; void caricaTexture('/texture/mondo/sponda_lago.ktx2', true, false).then((t) => { SPONDA.value = t; }).catch(() => {}); }; e.add(l); return e;
}
