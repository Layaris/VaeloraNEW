// Le tinte delle serie (docs/06): colori messi nello shader sopra la pittura, senza immagini nuove. Le usano l'armatura pesante (vesti.ts), la folla e le armi dalla serie 32 in su (corredi.ts).
import * as THREE from 'three';
import { tinturaDi } from '@vaelora/shared';

/** Tinta di una serie. Colori moltiplicati per il chiaro e scuro dipinto; quello che manca resta com'è. Il secondo colore, se c'è, vale per Umbrar. */
export interface Tinta {
  oro?: [string, string?]; /** calzoni e stivali del corpo che stanno sotto la corazza; senza, restano com'erano */ cuoio?: string; /** lamiere smaltate */ piastra?: [string, string?]; /** panni; senza, seguono i colori del regno */ stoffa?: [string, string?];
  /** quanto le lamiere sono metallo nudo, 0..1 */ metallo?: number; /** 1 = ruvidità dipinta */ ruvido?: number;
  /** verderame o brina che cresce nelle cavità dell'oro */ patina?: [string, number]; /** crepe che brillano sulle lamiere */ crepe?: [string, number];
  /** 0..1: quanto si schiariscono i solchi. Serve alle tinte chiare: lo scuro dipinto, sul pallido, sembrava una macchia */ alza?: number;
}
/** la Corazza Ossidiana, rara della Cripta: stessa serie dei Tumuli (20), aspetto suo. Il mezzo la tiene fuori dalle serie vere */ export const OSSIDIANA = 20.5;
export const TINTE: Record<number, Tinta> = {
  20: { oro: ['#a8763f'], piastra: ['#54452f'], stoffa: ['#3b382c', '#36303a'], metallo: 0.75, ruvido: 1.12, patina: ['#527f70', 0.62] },                                          // bronzo antico con verderame
  [OSSIDIANA]: { oro: ['#b08a44'], piastra: ['#0c1018'], stoffa: ['#14171f'], cuoio: '#1b1d25', metallo: 0.35, ruvido: 0.42, crepe: ['#35d9ae', 0.75] },                  // vetro nero, oro spento di corona, poche crepe di luce verde d'acqua
  26: { oro: ['#8c4c2e'], piastra: ['#43302a'], stoffa: ['#3c1d15', '#35171f'], metallo: 0.6, ruvido: 1.15, crepe: ['#ff5a14', 2.6] },                          // ferro arrugginito, rame e panno ruggine, poche crepe di brace
  32: { oro: ['#bd9355', '#a4aab8'], piastra: ['#c9c0ae', '#434857'], stoffa: ['#520d16', '#2f174e'], metallo: 0.1 },                                 // bianco, oro e cremisi; ardesia, viola e argento
  38: {},                                                                                                                                           // smalto del regno: la corazza come è nata
  45: { oro: ['#a9a596'], piastra: ['#a3a198'], stoffa: ['#b9b09c'], metallo: 0.35, ruvido: 1.2, patina: ['#d9dad4', 0.4], alza: 0.35 },
  52: { oro: ['#d2ab62'], piastra: ['#0f1019'], stoffa: ['#1d1833'], metallo: 0.3, ruvido: 0.34 },                                                     // vetro nero lucido e oro chiaro, panno viola notte
  60: { oro: ['#a7b6c4'], piastra: ['#6483a0'], stoffa: ['#b9c4ce'], metallo: 0.7, ruvido: 0.85, patina: ['#cfe4f2', 0.45], alza: 0.55 },
  68: { oro: ['#c46a3c'], piastra: ['#2c2a2b'], stoffa: ['#3a2622'], metallo: 0.35, ruvido: 1.1, crepe: ['#ff7a26', 2.0] },
  75: { oro: ['#7c5f38'], piastra: ['#4a3b28'], stoffa: ['#3f5230'], metallo: 0.1, ruvido: 1.15, patina: ['#5f7f34', 0.6], crepe: ['#5cff7a', 0.9] },
  82: { oro: ['#b08550'], piastra: ['#7a1618'], stoffa: ['#5a1518'], metallo: 0.1, ruvido: 0.7 },
  90: { oro: ['#b88c4c'], piastra: ['#dccfae'], stoffa: ['#cdbf9f'], metallo: 0.05, ruvido: 0.95, alza: 0.35 },
  95: { oro: ['#c29550'], piastra: ['#4b2a80'], stoffa: ['#3a2166'], metallo: 0.5, ruvido: 0.8 },
};
export const SERIE = Object.keys(TINTE).map(Number).filter(Number.isInteger).sort((a, b) => a - b);

// ------------------------------------------------------------------ tinte
const colori = (c?: [string, string?]) => { const a = new THREE.Color(c?.[0] ?? '#fff'), b = new THREE.Color(c?.[1] ?? c?.[0] ?? '#fff'); return [new THREE.Vector4(a.r, a.g, a.b, c ? 1 : 0), new THREE.Vector4(b.r, b.g, b.b, c ? 1 : 0)]; };
/** Il regno (regno.ts) mette al posto di questa parola la sua variabile: così la Capitale è bianca per Solenne e ardesia per Umbrar. */
export const POSTO_REGNO = '/*REGNO*/0.0';
const TINGI = `#include <map_fragment>
float tOro = 0., tLam = 0.; { vec3 q = diffuseColor.rgb; float m = texture2D(metalnessMap, vMetalnessMapUv).b, l = dot(q, vec3(.2126, .7152, .0722)), rb = q.r / max(q.b, 1e-4), caldo = smoothstep(1.45, 1.85, rb), freddo = 1. - smoothstep(1.3, 1.6, rb); float dove = ${POSTO_REGNO};
  tOro = caldo * smoothstep(.22, .38, m); tLam = freddo * smoothstep(.03, .09, m);
#ifdef USE_ALPHATEST
  // sui panni c'è solo oro, rosso della corda o stoffa: nessuna zona di nessuno, se no l'ombra bruna attorno al ricamo resta nera su una tinta chiara
  tOro = caldo * smoothstep(.06, .15, m); tLam = 0.; float rosso = smoothstep(.54, .44, q.g / max(q.r, 1e-4)) * smoothstep(1.15, 1.5, rb), tSto = (1. - tOro) * (1. - rosso);
#else
  float tSto = freddo - tLam;
#endif
#ifdef ORLI_ARGENTO
#ifdef USE_ALPHATEST
  tOro = 0.; tSto = freddo * (1. - smoothstep(.05, .14, m) * .7);
#else
  tOro = smoothstep(.56, .68, m); tLam = freddo * smoothstep(.06, .16, m) * (1. - tOro); tSto = freddo - tLam; tSto *= 1. - tOro; l *= mix(1., .62, tOro);
#endif
#endif
#ifdef FILI_CHIARI
  // Eclissario: falena, lune e filetti sono fili chiari su panno nero. Si riconoscono dal chiaro del colore, che è nitido; la mappa del metallo è a quadretti e li tagliava a scalini
  float filo = freddo * smoothstep(.09, .22, l) * (1. - smoothstep(.34, .50, m)); tLam = freddo * smoothstep(.34, .50, m) * (1. - tOro); tSto = max(freddo - tLam - filo, 0.) * (1. - tOro); tOro = max(tOro, filo);
#endif
#ifdef SETA_CHIARA
  // Sciamana: la seta avorio resta avorio, la serie colora il corallo (gonna, cintura, bordi) e gli ottoni
  float cor = smoothstep(.42, .30, q.g / max(q.r, 1e-4)) * smoothstep(1.8, 2.6, rb); tOro = smoothstep(.12, .20, m) * (1. - cor); tLam = 0.; tSto = cor; l *= mix(1., .34, cor);
#endif
  vec4 o = mix(vOro[0], vOro[1], dove), p = mix(vPia[0], vPia[1], dove), s = mix(vSto[0], vSto[1], dove);
  q = mix(q, o.rgb * mix(min(l / .26, 1.45), max(.62, min(l / .26, 1.45)), vAlza), tOro * o.a); q = mix(q, p.rgb * mix(min(pow(l / .050, .75), 1.3), max(.55, min(pow(l / .050, .75), 1.3)), vAlza), tLam * p.a); q = mix(q, s.rgb * mix(min(pow(l / .046, .70), 1.3), max(.66, min(pow(l / .046, .70), 1.3)), vAlza), tSto * s.a);
  float fondo = smoothstep(.20, .05, l) * tOro + .12 * smoothstep(.05, .02, l) * tLam; q = mix(q, vPat.rgb * (.35 + 2.2 * l), clamp(fondo * vPat.a, 0., 1.)); tOro *= 1. - fondo * vPat.a; diffuseColor.rgb = q; }`;
const CREPA = `vec2 gira2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float crepa(vec2 x) { vec2 n = floor(x), f = fract(x), g, r, mr; float md = 8.; vec2 mg; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { g = vec2(i, j); r = g + gira2(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } } md = 8.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { g = mg + vec2(i, j); r = g + gira2(n + g) - f; if (dot(mr - r, mr - r) > 1e-5) md = min(md, dot(.5 * (mr + r), normalize(r - mr))); } return md; }
`;
const tinti = new Map<string, THREE.MeshStandardMaterial>();
/** lo stesso programma per tutte le serie: cambiano solo i numeri. Le crepe, che costano, stanno in un programma loro.
 *  lama: sul ferro di un'arma il colore vela l'acciaio e non lo copre (0..1), e il metallo resta quello dipinto: smaltato in pieno sembrava plastica */
export function tinge(m: THREE.MeshStandardMaterial, serie: number, lama = 1, /** tintura dei panni (dati/tinture.json): prende il posto della stoffa della serie */ tintura?: string): THREE.MeshStandardMaterial {
  const argento = /^(ninja|eclissario)/.test(m.name); // sul Ninja e sull'Eclissario gli orli sono d'argento: non si riconoscono dal colore caldo ma dal metallo pieno, e la lacca sta sotto
  const fili = m.name.startsWith('eclissario'); const seta = /^(sciamana|ventaglio)/.test(m.name); // anche la seta del ventaglio
  const colore = tinturaDi(tintura)?.colore, t = colore ? { ...TINTE[serie], stoffa: [colore] as [string] } as Tinta : TINTE[serie]; if (!t || !Object.keys(t).length) return m; const k = `${m.uuid}${serie}/${lama}${colore ?? ''}`; let n = tinti.get(k); if (n) return n;
  n = m.clone(); n.name = m.name; const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey(), pat = new THREE.Color(t.patina?.[0] ?? '#000'), cre = new THREE.Color(t.crepe?.[0] ?? '#000');
  const u = { vOro: { value: colori(t.oro) }, vPia: { value: colori(t.piastra) }, vSto: { value: colori(t.stoffa) }, vPat: { value: new THREE.Vector4(pat.r, pat.g, pat.b, t.patina?.[1] ?? 0) }, vCre: { value: new THREE.Vector4(cre.r, cre.g, cre.b, t.crepe?.[1] ?? 0) }, vMat: { value: new THREE.Vector2(lama < 1 ? -1 : t.metallo ?? -1, t.ruvido ?? 1) }, vAlza: { value: t.alza ?? 0 } };
  for (const v of u.vPia.value) v.w *= lama;
  n.onBeforeCompile = (s, r) => {
    prima.call(m, s, r); Object.assign(s.uniforms, u);
    s.fragmentShader = `#define TINTA_SERIE\n${argento ? '#define ORLI_ARGENTO\n' + (fili ? '#define FILI_CHIARI\n' : '') : seta ? '#define SETA_CHIARA\n' : ''}uniform vec4 vOro[2]; uniform vec4 vPia[2]; uniform vec4 vSto[2]; uniform vec4 vPat; uniform vec4 vCre; uniform vec2 vMat; uniform float vAlza;\n${t.crepe ? CREPA : ''}` + s.fragmentShader.replace('#include <map_fragment>', TINGI)
      .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace(/(float ambientOcclusion = [^;]+;)/, '$1 ambientOcclusion = max(ambientOcclusion, .6 * vAlza);')) // sul pallido l'ombra dipinta non arriva al nero
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * mix(1., vMat.y, max(tLam, tOro)), .08, 1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vMat.x >= 0.) metalnessFactor = mix(metalnessFactor, vMat.x, tLam);')
      .replace('#include <emissivemap_fragment>', t.crepe ? `#include <emissivemap_fragment>
{ vec2 x = vMapUv * 17.; float d = crepa(x + .30 * sin(x.yx * 2.3) + .07 * sin(x.yx * 9.)), z = smoothstep(.05, .55, sin(x.x * .9 + 1.3) * sin(x.y * .8 + .4) + .45 * sin(x.x * .37 - x.y * .51)); // poche e grandi: una zolla è larga un palmo
  diffuseColor.rgb *= 1. - .75 * smoothstep(.10, .02, d) * tLam * z; totalEmissiveRadiance += vCre.rgb * vCre.a * z * tLam * (smoothstep(.030, .008, d) + .10 * smoothstep(.16, .02, d)); }` : '#include <emissivemap_fragment>');
  };
  n.customProgramCacheKey = () => chiave + 'tinta' + (t.crepe ? 1 : 0) + (fili ? 'e' : argento ? 'a' : seta ? 's' : ''); tinti.set(k, n); return n;
}

// ------------------------------------------------------------------ il vestito di sempre, serie per serie
/** Quale colore del vestito è quello della serie, per classe. `a` è la pittura prima dei colori del regno: rossi e viola restano del regno, la serie cambia solo il panno principale. `rif`: il chiaro medio di quel panno. */
const ABITO: Record<string, { zona: string; /** l'avorio e la carne si somigliano: la zona si aiuta con le ossa (aPanno), e con `b`, la pittura un poco sfocata che non fa scalini */ panno?: boolean; rif: number; tinte: Record<number, [string, number]> }> = {
  guerriero: { zona: 'smoothstep(1.07, 1.32, a.b / max(a.r, 1e-4)) * smoothstep(.004, .014, a.b)', rif: 0.055, tinte: { 1: ['#77684e', 0.85], 5: ['#5a3322', 0.9], 10: ['#403f2b', 0.9], 15: ['#262327', 0.94] } },
  ninja: { zona: 'smoothstep(1.12, 1.45, a.g / max(a.r, 1e-4)) * smoothstep(.003, .010, a.g)', rif: 0.06, tinte: { 1: ['#645642', 0.88], 5: ['#432a1e', 0.92], 10: ['#33331f', 0.9], 15: ['#232023', 0.94], 20: ['#4a4231', 0.88], 26: ['#2b1f1c', 0.92] } },
  eclissario: { zona: '(1. - smoothstep(.045, .09, l)) * (1. - smoothstep(.40, .60, (max(max(a.r, a.g), a.b) - min(min(a.r, a.g), a.b)) / max(max(max(a.r, a.g), a.b), 1e-4)))', rif: 0.02, tinte: { 1: ['#3f372c', 0.8], 5: ['#38201a', 0.85], 10: ['#23271a', 0.85], 15: ['#171416', 0.8] } },
  sciamana: { panno: true, zona: 'vPanno * smoothstep(.03, .09, l) * smoothstep(.34, .60, b.g / max(b.r, 1e-4))', rif: 0.62, tinte: { 1: ['#b5a582', 0.85], 5: ['#8d6a3e', 0.88], 10: ['#6f7352', 0.88], 15: ['#383438', 0.93], 20: ['#9c9176', 0.85], 26: ['#40322c', 0.92] } },
};
const classeDi = (corpo: string) => (corpo === 'guerriera' ? 'guerriero' : corpo.split('_')[0]);
/** Le stesse tinte per la folla (folla.ts), dove tutte le classi stanno in un materiale solo: righe di numeri, e un pezzo di shader che sceglie la zona dalla classe. */
export const ABITI = Object.entries(ABITO).flatMap(([classe, t], i) => Object.entries(t.tinte).map(([s, [colore, forza]]) => ({ chiave: `${classe}|${s}`, serie: +s, classe: i + 1, colore: new THREE.Color(colore), forza })));
export const chiaveAbito = (corpo: string, serie: number) => `${classeDi(corpo)}|${serie}`;
export const ABITO_FOLLA = `if (fAbito.a > 0.) { vec3 a = sampledDiffuseColor.rgb, b = a; float l = dot(a, vec3(.2126, .7152, .0722)), vPanno = 1., z = 0., rif = 1.; ${Object.values(ABITO).map((t, i) => `if (fClasse == ${i + 1}) { z = ${t.zona}; rif = ${t.rif.toFixed(3)}; }`).join(' else ')} diffuseColor.rgb = mix(diffuseColor.rgb, fAbito.rgb * clamp(pow(l / rif, .8), .12, 1.7), fAbito.a * z); }\n`;
/** in questa serie il panno di sotto ha un colore suo? */ export const haAbito = (corpo: string, serie: number) => !!ABITO[classeDi(corpo)]?.tinte[serie];
const abiti = new Map<string, THREE.MeshStandardMaterial>();
/** Un programma per classe, i numeri per serie. Il colore del panno cambia, le pieghe e la trama dipinte restano. */
export function tingeAbito(m: THREE.MeshStandardMaterial, corpo: string, serie: number, tintura?: string): THREE.MeshStandardMaterial {
  const classe = classeDi(corpo), t = ABITO[classe], colore = tinturaDi(tintura)?.colore, v = t && colore ? [colore, 0.94] as const : t?.tinte[serie]; if (!v) return m; const k = `${m.uuid}${classe}${colore ?? serie}`; let n = abiti.get(k); if (n) return n;
  n = m.clone(); n.name = m.name; const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey(), c = new THREE.Color(v[0]), u = { vAbito: { value: new THREE.Vector4(c.r, c.g, c.b, v[1]) } };
  n.onBeforeCompile = (s, r) => { prima.call(m, s, r); Object.assign(s.uniforms, u); if (t.panno) s.vertexShader = 'attribute float aPanno; varying float vPanno;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPanno = aPanno;');
    s.fragmentShader = `uniform vec4 vAbito; ${t.panno ? 'varying float vPanno;' : ''}\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 a = sampledDiffuseColor.rgb;${t.panno ? ' vec3 b = texture2D(map, vMapUv, 1.5).rgb;' : ''} float l = dot(a, vec3(.2126, .7152, .0722)); diffuseColor.rgb = mix(diffuseColor.rgb, vAbito.rgb * clamp(pow(l / ${t.rif.toFixed(3)}, .8), .12, 1.7), vAbito.a * ${t.zona});${t.panno ? ' diffuseColor.rgb *= mix(1., mix(1., sqrt(dot(vAbito.rgb, vec3(.2126, .7152, .0722)) / ' + t.rif.toFixed(2) + '), .6), vPanno * vAbito.a * smoothstep(.10, .24, l) * (1. - ' + t.zona + ')); // il corallo pallido si scurisce con il panno: sul bruno sembrava carne' : ''}\n}`); };
  n.customProgramCacheKey = () => chiave + 'abito' + classe; abiti.set(k, n); return n;
}
const scuri = new Map<string, THREE.MeshStandardMaterial>();
/** Calzoni e stivali prendono il colore della corazza: gli schinieri sono aperti dietro e sotto l'ossidiana si vedeva lo stivale marrone (parte B, 27/12/2026). La pelle, che sta nello stesso materiale, non si tocca: decidono le ossa delle gambe. */
export function tingeGambe(m: THREE.MeshStandardMaterial, g: THREE.BufferGeometry, ossa: readonly { name: string }[], serie: number): THREE.MeshStandardMaterial {
  const q = TINTE[serie]?.cuoio; if (!q) return m; if (!g.getAttribute('aGamba')) { const si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), giu = ossa.map((o) => /^(thigh|calf|foot|ball|ginocchio)/.test(o.name)), a = new Uint8Array(si.count); for (let i = 0; i < a.length; i++) { let t = 0; for (let c = 0; c < 4; c++) if (giu[si.getComponent(i, c)]) t += sw.getComponent(i, c); a[i] = 255 * THREE.MathUtils.smoothstep(t, 0.3, 0.7); } g.setAttribute('aGamba', new THREE.BufferAttribute(a, 1, true)); }
  const k = m.uuid + serie; let n = scuri.get(k); if (n) return n; n = m.clone(); n.name = m.name; const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey(), c = new THREE.Color(q).toArray().map((v) => v.toFixed(4)).join(', ');
  n.onBeforeCompile = (s, r) => { prima.call(m, s, r); s.vertexShader = 'attribute float aGamba; varying float vGamba;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGamba = aGamba;'); s.fragmentShader = '#define TINTA_SERIE\nvarying float vGamba;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n{ float l = dot(sampledDiffuseColor.rgb, vec3(.2126, .7152, .0722)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${c}) * clamp(pow(l / .06, .8), .35, 2.2), vGamba * .92); }`); };
  n.customProgramCacheKey = () => chiave + 'gambe' + q; scuri.set(k, n); return n;
}
/** dove il corpo è vestito: 1 sui panni, 0 su testa, collo e mani. Una volta sola per forma. */
export function segnaPanno(g: THREE.BufferGeometry, ossa: readonly { name: string }[], corpo: string) {
  if (!ABITO[classeDi(corpo)]?.panno || g.getAttribute('aPanno')) return; const si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), nuda = ossa.map((o) => /^(head|capo_|capelli|neck|hand|thumb|index|middle|ring|pinky)/.test(o.name)), a = new Uint8Array(si.count);
  for (let i = 0; i < a.length; i++) { let t = 0; for (let c = 0; c < 4; c++) if (nuda[si.getComponent(i, c)]) t += sw.getComponent(i, c); a[i] = 255 * (1 - THREE.MathUtils.smoothstep(t, 0.15, 0.6)); }
  g.setAttribute('aPanno', new THREE.BufferAttribute(a, 1, true));
}
