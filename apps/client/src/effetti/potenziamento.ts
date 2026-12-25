// Il bagliore degli oggetti potenziati dal Fabbro (docs/33, docs/06.3). Ogni grado ha una parte FISSA, che si riconosce in uno scatto qualunque, e una che si muove.
//   +1..+9 il metallo si schiarisce, si liscia e fa da specchio, un passo alla volta (METALLO); stoffa, cuoio, pelle e capelli non cambiano · +7 filo della lama d'acciaio chiaro sempre acceso · +8 energia argento e azzurra che scorre nel cesello, alone, profili dell'armatura accesi
//   +9 la variante incandescente della bozza di Daniele (riferimenti/daniele/dettagli/variante-incandescente-*.png): metallo quasi nero e oro, profili di brace, filo rovente,
//      orli dei teli che bruciano, punte di luce su spalle, gomiti e ginocchia, cerchio di rune da fermi. Solenne brace e oro, Umbrar viola e ghiaccio
// Sopra, da +7, il luccichio: un riflesso che corre sul metallo, le stelle, e polvere luminosa nell'aria attorno al corpo.
// Il riflesso e il fuoco stanno nello shader del materiale che c'è già (nessun disegno in più); stelle, scintille, aloni, punte e rune di TUTTI i personaggi sono un disegno solo a istanze.
// Niente luci vere, niente oggetti creati durante il gioco. Volto e pelle non si toccano. Se un'abilità accende la lama o il corpo, si abbassa solo la lama; l'armatura resta accesa.
import * as THREE from 'three';
import type { SchedaEntita } from '@vaelora/protocol';
import type { Qualita } from '../grafica/qualita.ts';
import { FUSIONE } from './fusione.ts';

// ------------------------------------------------ LA TABELLA: qui si ritocca tutto
/** La brillantezza del metallo da +0 a +9, per arma e armatura. A ogni grado il metallo si schiarisce tutto un poco (`spento`) e un pezzo NUOVO si accende a specchio (`acceso`):
 *  armatura +1 bracciali e spille, +2 gambe intere, +3 spallacci, +4 fibbia e borchie della cintura, +5 petto, +6 falde, +7 il contorno. Di spalle: bavero, placche, spallacci, emblema, cintura, falde. I primi passi accendono pezzi grandi: si distinguono anche da lontano, e quello che aspetta resta scuro.
 *  arma +1 filo e piatto, +2 guardia ed elsa, +3 intreccio inciso; il piatto poi si schiarisce ancora a ogni grado. Non scende mai: a +9 il chiaro va sull'oro, e nero resta solo il fondo. */
export const METALLO: readonly { /** chiarezza dei pezzi che aspettano il loro grado */ spento: number; /** chiarezza dei pezzi già accesi */ acceso: number; /** quanto cielo e orizzonte si specchiano, e scorrono girando */ specchio: number; /** quanto il metallo vira all'argento azzurro */ argento?: number }[] = [
  { spento: 0, acceso: 0, specchio: 0 },
  { spento: 0.03, acceso: 0.80, specchio: 0.52 }, { spento: 0.06, acceso: 0.82, specchio: 0.56 }, { spento: 0.1, acceso: 0.84, specchio: 0.6 },
  { spento: 0.12, acceso: 0.86, specchio: 0.64 }, { spento: 0.24, acceso: 0.90, specchio: 0.76 }, { spento: 0.42, acceso: 0.94, specchio: 0.88 },
  { spento: 0.945, acceso: 0.945, specchio: 0.93 }, { spento: 0.98, acceso: 0.98, specchio: 0.98, argento: 1 }, { spento: 1, acceso: 1, specchio: 1 },
];
/** i pezzi, col grado che li accende. 0 = volto e capelli, che non cambiano mai; FIANCHI si accende a +6 e a +8 resta d'ottone: un pezzetto d'argento solo in mezzo ai panni sembra un errore */
export const PEZZI = { capo: 0, spille: 1, bracciali: 1, gambe: 2, placche: 2, spallacci: 3, petto: 5, schiena: 4, fibbia: 4, cintura: 5, fianchi: 8 } as const;
export interface Strato {
  /** secondi fra un riflesso e il successivo */ ogni: number;
  /** secondi che il riflesso impiega a percorrere il pezzo */ corsa: number;
  /** larghezza del riflesso: parte della lama, oppure metri sull'armatura */ largo: number;
  /** luce del riflesso che corre */ luce: number;
  /** FISSO: filo del taglio (arma), contorno del metallo (armatura) */ filo: number;
  /** FISSO: luce nel cesello della lama, nei profili e nei ricami dell'armatura */ cesello: number;
  /** FISSO: quanto metallo e panni diventano neri e oro, 0..1 */ scuro: number;
  /** FISSO: gli orli dei teli si consumano, 0..1 */ brucia: number;
  /** alone attorno alla lama, 0..1 */ alone: number;
  /** stelle nate al secondo, addosso al metallo */ stelle: number;
  /** metri dal centro alla punta della stella */ grande: number;
  /** 0 = puntino, 1 = quattro punte nette */ punte: number;
  /** scintille al secondo che si staccano e salgono */ salgono: number;
  /** fiammelle al secondo: dal filo della lama, dagli orli dei teli */ fiamme: number;
  /** punte di luce su spalle, gomiti e ginocchia, 0..1 della loro misura */ corna: number;
  /** copie dell'alone lasciate indietro dalla lama che si muove */ scia: number;
  /** granelli di luce al secondo nell'aria: attorno a tutto il corpo, oppure vicino alla lama */ aria: number;
}
type Grado = 7 | 8 | 9;
/** fino a +6: solo metallo */ const NUDO: Strato = { ogni: 9, corsa: 1, largo: 0.1, luce: 0, filo: 0, cesello: 0, scuro: 0, brucia: 0, alone: 0, stelle: 0, grande: 0, punte: 0, salgono: 0, fiamme: 0, corna: 0, scia: 0, aria: 0 };
export const GRADI: Record<Grado, { arma: Strato; armatura: Strato }> = {
  7: { arma: { ogni: 2.4, corsa: 0.7, largo: 0.095, luce: 1.9, filo: 1.2, cesello: 0, scuro: 0, brucia: 0, alone: 0, stelle: 2.4, grande: 0.06, punte: 0.6, salgono: 0, fiamme: 0, corna: 0, scia: 0, aria: 7 },
    armatura: { ogni: 3, corsa: 1.1, largo: 0.085, luce: 1.7, filo: 0.6, cesello: 0, scuro: 0, brucia: 0, alone: 0, stelle: 1.8, grande: 0.046, punte: 0.6, salgono: 0, fiamme: 0, corna: 0, scia: 0, aria: 11 } },
  8: { arma: { ogni: 1.6, corsa: 0.7, largo: 0.1, luce: 2, filo: 0.95, cesello: 1.25, scuro: 0, brucia: 0, alone: 0.6, stelle: 3, grande: 0.08, punte: 1, salgono: 0, fiamme: 0, corna: 0, scia: 0, aria: 11 },
    armatura: { ogni: 2.2, corsa: 1.1, largo: 0.08, luce: 1.8, filo: 1.05, cesello: 0.6, scuro: 0, brucia: 0, alone: 0, stelle: 2.4, grande: 0.06, punte: 1, salgono: 0, fiamme: 0, corna: 0, scia: 0, aria: 40 } },
  9: { arma: { ogni: 1.5, corsa: 0.8, largo: 0.1, luce: 1.5, filo: 1.3, cesello: 1.5, scuro: 1, brucia: 0, alone: 0.7, stelle: 3.2, grande: 0.085, punte: 1, salgono: 9, fiamme: 7, corna: 0, scia: 2, aria: 18 },
    armatura: { ogni: 2, corsa: 1.15, largo: 0.09, luce: 0.9, filo: 0.36, cesello: 0.95, scuro: 1, brucia: 1, alone: 0, stelle: 2.6, grande: 0.062, punte: 1, salgono: 6, fiamme: 9, corna: 1, scia: 0, aria: 66 } },
};
const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
interface Tinta { /** il più caldo: riflesso, cuore del filo, stelle */ cuore: THREE.Color; /** profili, filo, aloni */ vivo: THREE.Color; /** di che cosa sono i fregi quando il resto è nero */ fregio: THREE.Color }
const F = C(1.9, 1.3, 0.42), BIANCA = { cuore: C(1, 1, 1), vivo: C(1, 1, 1), fregio: F };
/** Fino a +8 la luce è d'acciaio; a +9 è quella del regno */
export const TINTE: Record<'solenne' | 'umbrar', Record<Grado, Tinta>> = {
  solenne: { 7: { cuore: C(1, 0.96, 0.88), vivo: C(0.86, 0.9, 1), fregio: F }, 8: { cuore: C(0.74, 0.9, 1.05), vivo: C(0.2, 0.5, 1.0), fregio: F }, 9: { cuore: C(1.3, 0.38, 0.07), vivo: C(1.0, 0.06, 0.01), fregio: C(1.95, 1.06, 0.24) } },
  umbrar: { 7: { cuore: C(0.9, 0.95, 1), vivo: C(0.85, 0.85, 1), fregio: F }, 8: { cuore: C(0.92, 0.92, 1.05), vivo: C(0.42, 0.5, 1.1), fregio: F }, 9: { cuore: C(0.42, 0.85, 1.3), vivo: C(0.5, 0.09, 1.25), fregio: C(1.15, 1.3, 1.65) } },
};
/** quanto resta acceso il bagliore quando un'abilità accende la lama o il corpo: la lama lascia il posto, l'armatura no, perché certe abilità possono restare accese sempre */
export const SOTTO_ABILITA = { lama: 0.08, armatura: 0.7 };
/** cerchio di rune a terra a +9: oro o ghiaccio, mai rosso, che a terra vuol dire pericolo. Raggio in metri, luce, secondi da fermi prima che compaia */
export const RUNE = { raggio: 0.86, luce: 0.5, dopo: 0.7, solenne: C(1.0, 0.62, 0.2), umbrar: C(0.45, 0.72, 1.15) };
/** metri: da dove comincia a calare e dove è spento */ export const CALA = 15, SPENTO = 25;
/** quante stelle, scintille e aloni in tutta la scena, e quanto fitti */
export const QUANTE: Record<Qualita, { posti: number; fitto: number; /** aloni, punte e rune; 0 = niente di tutto questo */ fermi: number; /** quanta polvere nell'aria */ aria: number }> = { bassa: { posti: 48, fitto: 0.3, fermi: 0, aria: 0.25 }, media: { posti: 220, fitto: 1, fermi: 220, aria: 0.65 }, alta: { posti: 360, fitto: 1, fermi: 320, aria: 1 }, ultra: { posti: 480, fitto: 1.15, fermi: 400, aria: 1 } };
/** quando il grado sale: quanto dura il lampo e quante stelle lancia */ const LAMPO = 0.9, LAMPO_STELLE = 12;

// ------------------------------------------------ logica pura (provata in potenziamento.test.ts)
/** il grado che si vede, 1..9; null = com'è uscito dalla forgia */
export const firma = (piu: number | undefined): number | null => (!piu || piu < 1 ? null : Math.min(9, Math.floor(piu)));
/** solo da +7: filo acceso, stelle, aloni, polvere */
const segnale = (g: number | null): g is Grado => g !== null && g >= 7;
/** quanto si vede a quella distanza dalla camera, 0..1 */
export const vicinanza = (d: number) => { const k = Math.max(0, Math.min(1, (SPENTO - d) / (SPENTO - CALA))); return k * k * (3 - 2 * k); };

// ------------------------------------------------ il riflesso, dentro il materiale
const TEMPO = { value: 0 }, PIENO = { value: 1 }, NULLO = { value: 0 };
interface Vive { /** la lama */ forza: THREE.IUniform<number>; /** l'armatura */ corpo: THREE.IUniform<number>; lampo: THREE.IUniform<number> }
const COMUNI: Vive = { forza: PIENO, corpo: PIENO, lampo: NULLO };
const V_TESTA = 'attribute vec4 aCorpo; attribute float aFilo; varying vec4 vBq; varying float vBf; varying float vBfase;\n';
const V_CORPO = '#include <begin_vertex>\nvBq = vec4(aCorpo.xyz * 1e-4, aCorpo.w); vBf = aFilo; vBfase = dot(modelMatrix[3].xz, vec2(.043, .071));'; // la fase viene dal posto: due vicini non luccicano insieme e camminando il riflesso scorre
const F_TESTA = `uniform float bTempo; uniform float bForza; uniform float bLampo; uniform vec4 bA; uniform vec4 bB; uniform vec4 bC; uniform vec4 bD; uniform vec3 bCuore; uniform vec3 bVivo; uniform vec3 bFregio; varying vec4 vBq; varying float vBf; varying float vBfase;
float bh(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } float bn(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x),f.y); }
float bl(vec3 c){ return dot(c,vec3(.3,.6,.1)); }
/* il mondo che si specchia nel metallo: una striscia chiara all'orizzonte, il cielo che sale, tre finestre di luce attorno. Sta ferma nel mondo: i riflessi scorrono quando ci si gira */
float bs(vec3 r){ float o=(r.y-.10)*5.5, l=inversesqrt(r.x*r.x+r.z*r.z+1e-5), s=r.z*l, c=r.x*l, f=(3.-4.*s*s)*s*.825+(4.*c*c-3.)*c*.565; /* tre finestre di luce attorno: seno di tre volte l'angolo, senza calcolare l'angolo */ return exp(-o*o)*.85+smoothstep(.05,.95,r.y)*.38+smoothstep(.45,.92,f)*smoothstep(-.12,.16,r.y)*smoothstep(.98,.45,r.y)*.95; }
`;
// bA: argento, ogni, corsa, largo. bB: luce, filo, cesello, scuro. bC: spento, acceso, specchio, firma accesa (da +7). bD: brucia, misura di un punto della texture, grado. vBq: posto nel corpo in metri dai piedi (o lungo la lama, 0 elsa 1 punta) e pezzo.
/** in qualità bassa i contorni si trovano dai punti vicini sullo schermo, senza leggere altre quattro volte la pittura; in media e alta succede lo stesso oltre i 7 metri */
let leggero = false;
const F_CORPO = (arma: boolean) => `#include <emissivemap_fragment>
{ vec3 vBp = vBq.xyz; float qui = 1. - smoothstep(${CALA.toFixed(1)}, ${SPENTO.toFixed(1)}, vViewPosition.z), presso = bForza * qui, scuro = bB.w * qui; /* un'abilità accesa abbassa le luci, non cambia vestito: il nero resta */ vec3 q = diffuseColor.rgb; float lum = bl(q), ferro = smoothstep(.36, .62, metalnessFactor)${arma ? '' : ' * clamp(vBq.w, 0., 1.)'}, metallo = ferro;
  float muta = fwidth(lum); vec3 bv = normalize(vViewPosition), br = reflect(-bv, normal), luce = vec3(0.), chiara = q, tinta = q; float me = lum, rel = clamp(lum / .085, .35, 2.2), livello = 0., nudo = 1., bronzo = 0.; /* rel = quanto un punto è più chiaro di quello che ha intorno: sopra 1 le creste, sotto i solchi. nudo = quanto del pezzo è metallo in vista e non smalto nero */
  ${leggero ? '' : `#ifdef USE_MAP
  vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); if (ferro > .01) { me = bl(textureGrad(map, vMapUv, max(abs(ux) * 10., vec2(bD.y * 14., 0.)), max(abs(uy) * 10., vec2(0., bD.y * 14.))).rgb); rel = clamp((lum + .034) / (me + .034), .0, 2.6); }
  #endif`}
  float stivale = ${arma ? '0.' : 'smoothstep(.56, .44, vBq.y)'}, dorso = ${arma ? '0.' : 'smoothstep(.02, -.03, vBq.z) * smoothstep(1.02, 1.08, vBq.y)'}; /* sugli stivali i profili dipinti non diventano righe gialle: si accende la piastra, non il bordo */
  float cresta = smoothstep(.55, 1.65, rel) * (1. - .62 * stivale * smoothstep(1.05, 1.5, rel)), fondo = smoothstep(.80, .42, rel);
  ${arma ? 'ferro = max(ferro, .85 * smoothstep(-.03, .02, vBp.y)); /* il piatto è dipinto scuro: salendo di grado diventa acciaio anche lui */' : ''}
  if (ferro > .01) { /* il metallo si schiarisce: prende il colore pieno dell'ottone (o dell'acciaio, o dello smalto che è) e il cesello resta scuro nei solchi */
    float mio = ${arma ? 'vBp.y < .0 ? 2. : abs(vBf) > .60 ? 1. : rel > 1.18 ? 3. : 1.' : 'mix(vBq.w, 6., smoothstep(7.2, 7.8, vBq.w))'}; livello = mix(bC.x, bC.y, step(mio - .5, bD.z)) * ferro * qui;
    float alto = max(q.r, max(q.g, q.b)) + 1e-4, ottone = smoothstep(.40, .54, q.g / alto) * smoothstep(.90, .70, q.b / alto); tinta = mix(q / alto, vec3(1., .66, .27), ottone);${arma ? ' tinta = mix(mix(tinta, vec3(.80, .88, 1.), .75), vec3(1., .95, .86), max(smoothstep(.50, .66, abs(vBf)), step(vBp.y, 0.)) * .9);' : ''}
    float argento = bA.x${arma ? '' : ' * (1. - smoothstep(7.2, 7.8, vBq.w))'}; tinta = mix(tinta, vec3(.79, .95, 1.20), argento);
    float valore = max(mix(.045, .80, cresta) * mix(.66, 1.06, smoothstep(.01, .16, me)), min(lum * 1.35, .85) * cresta);${arma ? '' : ' tinta = mix(tinta, vec3(.86, .80, .72) * (.7 + .3 * alto), stivale * ottone * .75); float falda = smoothstep(7.2, 7.8, vBq.w); tinta = mix(tinta, mix(vec3(1., .60, .20), vec3(.79, .95, 1.20), bA.x), falda * .9); tinta = mix(tinta, vec3(1., .66, .27), stivale * .8 * step(6.5, bD.z) * step(bD.z, 7.5)); /* a +7 anche gli stivali sono d\'oro: l\'argento comincia a +8 */ valore *= 1. + (.55 - .25 * falda) * smoothstep(4.4, 4.8, vBq.w) * step(4.5, bD.z); /* petto e falde: più chiari da +5 in su, e le falde d\'oro fino a +7, d\'argento da +8 */'}${arma ? ' valore = mix(mix(valore, .04 + .024 * min(bD.z, 8.) + .75 * smoothstep(1.05, 1.8, rel), step(0., vBp.y)), .80 + .008 * bD.z, smoothstep(.60, .72, abs(vBf)) * step(0., vBp.y));' : ''} chiara = mix(q, tinta * valore + mix(vec3(.030, .012, .002), vec3(.004, .016, .060), argento) * fondo, livello); }
  diffuseColor.rgb = chiara;
  ${arma ? '' : '{ float riga = stivale * smoothstep(.40, .54, q.g / (max(q.r, max(q.g, q.b)) + 1e-4)) * smoothstep(.62, .40, q.b / (q.r + 1e-4)) * smoothstep(.05, .14, lum) * step(.5, bD.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum) * vec3(.62, .50, .40) * .55, riga * (1. - .55 * livello * step(rel, 1.1))); }'} /* anche dove il bordo è cuoio dipinto */
  if (bC.w > .5) { /* da +7: la firma del grado */
  float caldo = smoothstep(.22, .50, (q.r - q.b) / max(q.r, 1e-4)), taglio = 1. - abs(dot(normal, bv)), vicina = ${leggero ? '0.' : '1. - smoothstep(6.8, 7.8, vViewPosition.z)'};
  float solco = 1., segno = 0., fitto = 1.; /* dove la pittura cambia di colpo: contorni dei fregi, ricami, cuciture, intreccio della lama */
  #ifdef USE_MAP
  if (bB.z > 0.) { segno = smoothstep(.22, .75, muta / (lum + .02)); solco = mix(1., .7, bB.w);${leggero ? '' : `
    if (vicina > 0.) { vec2 p = max(vec2(bD.y * 1.4), (abs(ux) + abs(uy)) * .9); fitto = clamp(bD.y * 1.7 / max(p.x, p.y), .25, 1.); /* da lontano i segni si toccano: si abbassano, se no il campo sembra tutto acceso */ float la = bl(textureGrad(map, vMapUv + vec2(p.x, 0.), ux, uy).rgb), lb = bl(textureGrad(map, vMapUv - vec2(p.x, 0.), ux, uy).rgb), lc = bl(textureGrad(map, vMapUv + vec2(0., p.y), ux, uy).rgb), ld = bl(textureGrad(map, vMapUv - vec2(0., p.y), ux, uy).rgb), mm = .25 * (la + lb + lc + ld);
      segno = mix(segno, smoothstep(.40, 1.1, (abs(la - lb) + abs(lc - ld)) / (mm + .022)), vicina); solco = mix(solco, mix(1., .10 + 1.1 * smoothstep(-.05, .40, (mm - lum) / (mm + .02)), bB.w), vicina); } /* a +9 arde il fondo dei solchi e le creste restano oro */`} }
  #endif
${arma ? `
  float lama = smoothstep(-.03, .02, vBp.y), piatto = 1. - smoothstep(.50, .66, abs(vBf)), filo = smoothstep(.62, .84, abs(vBf)); metallo = max(metallo, .55); float s = vBp.y + vBp.x * .55;
  float corre = .62 + .38 * sin(vBp.y * 13. - bTempo * 3.4 + 2.2 * bn(vec2(vBp.y * 6. - bTempo * .8, vBp.x * 9.))); /* l'energia sale sempre dall'elsa alla punta, non si spegne mai */
  float incisa = mix(max(segno, .55 * caldo * smoothstep(.10, .26, lum)), smoothstep(.35, 1., segno) * mix(.45, 1., fitto), bB.w) * piatto * lama;
  diffuseColor.rgb = mix(chiara, mix(q * .035, bVivo * lum * .16, smoothstep(.66, .95, abs(vBf))), scuro * lama); diffuseColor.rgb = mix(diffuseColor.rgb, bFregio * .60 * mix(.03, 1., cresta), scuro * (1. - lama) * max(caldo, ferro));
  luce += mix(bVivo, bCuore, bB.w * incisa * .45) * incisa * corre * bB.z;
  float sul = smoothstep(.62, .97, vBf) + .55 * smoothstep(.70, .98, -vBf) * bB.w; luce += mix(bVivo, bCuore * (1. + .25 * bB.w), bB.w > 0. ? smoothstep(.88, 1., abs(vBf)) : .45) * mix(sul, .10 * smoothstep(.60, .80, abs(vBf)) + 1.1 * smoothstep(.80, .99, abs(vBf)), bB.w) * lama * bB.y * (.82 + .18 * sin(vBp.y * 7. - bTempo * 2.1)) + bFregio * bB.w * 2.8 * smoothstep(.74, .94, abs(vBf)) * lama; /* a +9 il filo ha il cuore d'oro chiaro */
` : `
  float somma = q.r + q.g + q.b, pelle = (1. - smoothstep(.060, .115, distance(q / max(somma, 1e-4), vec3(.539, .284, .177)) - .05 * smoothstep(.2, .4, somma))) * smoothstep(.05, .14, somma) * (1. - metalnessFactor) * (1. - smoothstep(.72, .86, roughnessFactor)) * step(.45, vBp.y);
  float veste = (1. - pelle) * clamp(vBq.w, 0., 1.); /* volto, capelli e pelle restano com'erano */
  float s = length((vBp - vec3(0., 1.18, 0.)) * vec3(1., .85, 1.)) + .06 * br.x, regno = smoothstep(.86, .97, dot(normalize(q + 1e-4), normalize(bVivo + .02))) * (1. - metallo), fili = caldo * smoothstep(.055, .15, lum) * (1. - regno) * (1. - metallo);
  vec3 nero = lum * vec3(.42, .35, .33) + .002; nero = mix(nero, bVivo * (lum * 1.15 + .006), regno * .85); bronzo = max(smoothstep(.02, -.03, vBp.z) * step(1.04, vBp.y) * smoothstep(.30, .26, abs(vBp.x)) * smoothstep(.2, .5, abs(vBq.w - 3.)), max(smoothstep(4.4, 4.8, vBq.w) * smoothstep(5.6, 5.2, vBq.w), smoothstep(7.2, 7.8, vBq.w))); /* schiena, bordi e falde: bronzo scuro. L'oro resta a fibbia, bracciali, spallacci e gambe */ nero = mix(nero, bFregio * (lum * mix(1., .2 + .25 * dorso, bronzo) * (1. - .7 * stivale)), fili); /* i panni si fanno scuri: la luce sta sugli orli e sui ricami */
  nero = mix(nero, bVivo * (lum * 1.15 + .014), smoothstep(.95, 2.1, q.b / (q.r + .02)) * (1. - fili) * smoothstep(1.08, .98, vBp.y) * .8); /* i teli dalla vita in giù prendono il colore del regno, il busto resta nero */
  if (scuro > .0 && ferro > .01) { /* a +9 il metallo è nero lucido: rosso scuro sui piani bassi, oro consumato solo sulle creste, bordi sottili e interrotti. Brilla perché riflette, non perché è una riga accesa */
    float usura = .30 + .70 * smoothstep(.36, .60, bn(vBp.xy * vec2(21., 17.) + vBp.zx * 13.)), dorato = smoothstep(1.02, 1.55, rel) * mix(1., usura, smoothstep(1.15, 1.6, rel)) * (1. - .8 * stivale), sangue = smoothstep(.40, .72, rel) * (1. - smoothstep(1., 1.4, rel)) * mix(.35, 1., smoothstep(1.34, 1.46, vBp.y));
    vec3 smalto = lum * vec3(.34, .29, .27) + .004; smalto = mix(smalto, bVivo * (.10 + .9 * min(lum, .35)), sangue); nero = mix(nero, mix(smalto, bFregio * mix(.56, .10 + .16 * dorso, bronzo), dorato), metallo);
    float corno = smoothstep(1.57, 1.72, vBp.y) * smoothstep(.13, .17, abs(vBp.x)) * metallo * veste; if (corno > .0) { nero = mix(nero, bVivo * (.25 + .5 * cresta), corno * .8); luce += bVivo * corno * corno * (.30 + .55 * cresta) * (.9 + .1 * sin(bTempo * 2.2 + vBp.x * 9.)); } } /* le corna degli spallacci si arroventano da sole: scure alla radice, rosse in punta */
  diffuseColor.rgb = mix(chiara, nero, scuro * veste);
  float corre = .8, chiazze = .9; if (vicina > 0.) { corre = .70 + .30 * sin(vBp.y * 9. - bTempo * 2.2 + 2. * bn(vBp.xy * 7. - bTempo * .5)); if (bB.w > 0.) chiazze = .35 + 1.1 * smoothstep(.3, .75, bn(vBp.xy * vec2(6., 5.) + vec2(vBp.z * 5., -bTempo * .22))); }
  if (segno > .01) luce += mix(bVivo, bCuore, .28 * bB.w * fili) * segno * veste * mix(metallo * .7, .20 * caldo * (1. - metallo), bB.w) * corre * bB.z * solco * mix(1., chiazze, bB.w) * (1. - .6 * bronzo * bB.w + 1.5 * dorso * bB.w) * (1. - .85 * stivale); /* la brace non è uguale dappertutto: respira a chiazze */
  luce += (bVivo * .62 + bCuore * .12 * chiazze) * smoothstep(.46, .22, rel) * metallo * bB.w * bB.z * (.35 + .65 * chiazze) * veste * (1. + 1.6 * dorso); luce += (bCuore * .75 + bVivo * .55) * (.10 + .90 * cresta * cresta) * metallo * dorso * bB.w * veste * (.75 + .45 * chiazze); /* di spalle c'è meno metallo: emblema e cintura sono arroventati per intero */ /* a +9 crepe di brace: il fondo del cesello arde su fibbia, bracciali, ginocchiere */
  luce += mix(mix(tinta * 1.25, bVivo + .65, .45 * bA.x), bVivo, bB.w) * mix(mix(smoothstep(.40, .74, taglio), smoothstep(.60, .84, taglio) * smoothstep(.34, .56, bn(vBp.xy * vec2(26., 21.) + vBp.zx * 17.)), bA.x), pow(taglio, 2.4), bB.w) * bB.y * max(metallo * mix(cresta * .7 + .3, .25, bB.w), bB.w * .30 * veste) * mix(1., .72 + .28 * sin(bTempo * 1.9), bB.w) * (1. + 1.2 * dorso * bB.w); /* contorno netto del metallo, d'oro a +7, azzurro sottile e interrotto a +8; a +9 un'aura che respira, solo sui bordi */
  if (bD.x > 0. && vBf > 0.) { /* gli orli dei teli si consumano: brace che sale, buchi, bordo rovente */
    float giu = vBp.x * 31. + vBp.z * 27., r = bn(vec2(giu, vBp.y * 5. - bTempo * .10)) * .6 + bn(vec2(giu * 2.7, vBp.y * 9. - bTempo * .22)) * .4, f = vBf - .56 - r * .42, k = bD.x * qui, arde = bD.x * bForza; /* lingue strette che pendono: niente buchi in mezzo al telo */
    if (f > .0 && k > .3) discard; diffuseColor.rgb *= 1. - .85 * k * smoothstep(-.50, -.08, f); float su = smoothstep(-.42, 0., f); luce += (bVivo * su * su * 1.15 + bCuore * smoothstep(-.075, -.01, f) * 1.35) * arde * (.8 + .2 * sin(bTempo * 4. + giu * .6)); }
  float lama = veste;
`}
  ${arma ? 'nudo = 1. - scuro * lama; metalnessFactor *= 1. - .55 * scuro * lama * piatto; /* un campo specchiante prenderebbe il colore del sole: a +9 è smalto nero */' : ''}
  float giro = fract(bTempo / bA.y + vBfase) * bA.y / bA.z, dove = giro * ${arma ? '1.35 - .18' : '1.35 - .12'}, d = (s - dove) / bA.w, passa = (exp(-d * d) + .45 * exp(-pow((s - dove + bA.w * 2.1) / (bA.w * .32), 2.))) * (.55 + .45 * smoothstep(-.2, .7, br.y)); // un riflesso pieno e, subito dietro, una riga sottile: come il cielo su un ferro molato
  vec3 pasta = sqrt(clamp(mix(q, diffuseColor.rgb, .5), 0., 1.)); float rilievo = .35 + .95 * pow(clamp(normal.y * .55 + normal.z * .5 + normal.x * .2 + .12, 0., 1.), 1.6); // la luce segue il cesello: i solchi restano scuri
  luce += (mix(mix(bCuore, vec3(1.), .2), ${arma ? 'bCuore' : 'mix(bCuore, bFregio * .62, metallo)'}, bB.w) * passa * bB.x${arma ? ' * mix(1., .08 + .92 * filo, step(bB.z, .01))' : ' * (1. - .85 * smoothstep(.9, 1.1, s))'} + (bCuore + .2) * bLampo * (.3 + 1.1 * taglio)) * metallo * lama * ${arma ? 'mix(mix(pasta * 1.2, vec3(1.), .3), vec3(.10 + .9 * max(incisa, smoothstep(.72, 1., abs(vBf)))), bB.w) * rilievo' : '(.2 + .9 * rilievo) * pasta * (.25 + .75 * cresta)'}; // a +7 la luce della lama corre solo sul filo
  float m = max(luce.r, max(luce.g, luce.b)); luce /= 1. + ${arma ? '.30' : 'mix(.30 + .25 * bA.x, 1., bB.w)'} * m; /* mai bianco: chi è molto acceso si ferma, e tiene la sua tinta */ luce *= presso;
  }
  if (ferro > .01) { /* lo specchio: prende il colore del metallo, stretto sulle creste; sul nero del +9 resta solo una riga sottile, nel colore dei fregi */
    float m = ferro * qui, k = bs(inverseTransformDirection(br, viewMatrix)); roughnessFactor = mix(roughnessFactor, max(roughnessFactor * .5, ${arma ? '.2' : '.32 + .16 * bA.x + (.16 + .24 * bronzo) * bB.w'}), livello * nudo);
    vec3 c = clamp(diffuseColor.rgb, 0., 1.); luce += c * (.11 * (1. - bB.w) + .06 * bA.x + k * .55 + k * k * .55) * (.12 + .88 * cresta) * (1. - .3 * bB.w - .12 * bA.x) * (1. - .7 * bronzo * bB.w) * bC.z * livello * nudo${arma ? ' + bFregio * k * k * .05 * m * (1. - nudo)' : ''}; }
  totalEmissiveRadiance += luce; }`;

const variante = new WeakMap<THREE.Material, Map<string, THREE.MeshStandardMaterial>>(), sotto = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();
/** il materiale com'era prima del bagliore: chi cambia i colori del regno parte da questo */
export const senzaBagliore = <T extends THREE.Material>(m: T): T => (sotto.get(m) as unknown as T) ?? m;
interface Pezzo { arma: boolean; da: THREE.Vector3; per: THREE.Vector3 }
function lucida(m: THREE.MeshStandardMaterial, g: number, regno: 'solenne' | 'umbrar', p: { arma: boolean }, vive: Vive, chiave: string) {
  let voci = variante.get(m); if (!voci) variante.set(m, (voci = new Map())); const f = segnale(g), k = `${g}${f ? regno : ''}${chiave}`, l = METALLO[g]; let n = voci.get(k); if (n) return n;
  n = m.clone(); const prima = m.onBeforeCompile, nome = m.customProgramCacheKey(), t = f ? GRADI[g][p.arma ? 'arma' : 'armatura'] : NUDO, c = f ? TINTE[regno][g] : BIANCA;
  const u = { bTempo: TEMPO, bForza: p.arma ? vive.forza : vive.corpo, bLampo: vive.lampo, bA: { value: new THREE.Vector4(l.argento ?? 0, t.ogni, t.corsa, t.largo) }, bC: { value: new THREE.Vector4(l.spento, l.acceso, l.specchio, f ? 1 : 0) }, bB: { value: new THREE.Vector4(t.luce, t.filo, t.cesello, t.scuro) }, bD: { value: new THREE.Vector4(t.brucia, 1 / ((m.map?.image as { width?: number } | undefined)?.width ?? 1024), g, 0) }, bFregio: { value: c.fregio }, bCuore: { value: c.cuore }, bVivo: { value: c.vivo } };
  n.onBeforeCompile = (s, r) => {
    prima.call(m, s, r); Object.assign(s.uniforms, u); s.vertexShader = V_TESTA + s.vertexShader.replace('#include <begin_vertex>', V_CORPO);
    s.fragmentShader = F_TESTA + s.fragmentShader.replace('#include <emissivemap_fragment>', F_CORPO(p.arma));
  };
  n.customProgramCacheKey = () => nome + (p.arma ? 'bagliore-arma' : 'bagliore') + (leggero ? '-l' : ''); sotto.set(n, m); voci.set(k, n); return n;
}

// ------------------------------------------------ dove nascono le stelle: punti veri del modello, trovati una volta per geometria
interface Lama { pezzo: Pezzo; punta: THREE.Vector3; /** lungo il filo e lungo il dorso, nello spazio della lama */ punti: THREE.Vector3[]; /** quanto la lama curva a metà, rispetto alla corda */ curva: THREE.Vector3 }
const lame = new WeakMap<THREE.BufferGeometry, Lama>(), TRATTI = 16;
/** base e punta nello spazio della geometria. Segna anche su ogni vertice quanto è vicino al filo (aFilo, 1 = sul taglio) */
export function studiaLama(g: THREE.BufferGeometry, base: THREE.Vector3, punta: THREE.Vector3): Lama {
  const gia = lame.get(g); if (gia) return gia; const p = g.attributes.position, idx = g.index, asse = punta.clone().sub(base), L = asse.length(), a = asse.clone().divideScalar(L), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Vector3();
  // il lato largo della lama: fra i due assi traversi, quello con più materia
  g.computeBoundingBox(); const dim = g.boundingBox!.getSize(new THREE.Vector3()), traverso = new THREE.Vector3(dim.x >= dim.z ? 1 : 0, 0, dim.x >= dim.z ? 0 : 1); traverso.addScaledVector(a, -traverso.dot(a)).normalize();
  const min = new Float32Array(TRATTI).fill(1e9), max = new Float32Array(TRATTI).fill(-1e9), segna = (x: THREE.Vector3) => { q.copy(x).sub(base); const u = q.dot(a) / L, i = Math.floor(u * TRATTI); if (i < 0 || i >= TRATTI) return; const l = q.dot(traverso); if (l < min[i]) min[i] = l; if (l > max[i]) max[i] = l; };
  const n = idx ? idx.count : p.count, di = (i: number) => (idx ? idx.getX(i) : i); for (let i = 0; i < n; i += 3) for (let e = 0; e < 3; e++) { v.fromBufferAttribute(p, di(i + e)); w.fromBufferAttribute(p, di(i + ((e + 1) % 3))); for (let k = 0; k < 8; k++) segna(q.copy(v).lerp(w, k / 8).clone()); }
  for (let i = 0; i < TRATTI; i++) if (min[i] > max[i]) { min[i] = i ? min[i - 1] : 0; max[i] = i ? max[i - 1] : 0; }
  let gobba = 0; for (let i = 0; i < TRATTI; i++) gobba += min[i] + max[i]; const verso = gobba >= 0 ? 1 : -1; // il taglio sta sul lato che sporge
  const filo = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).sub(base); const u = (v.dot(a) / L) * TRATTI - 0.5, j = Math.max(0, Math.min(TRATTI - 2, Math.floor(u))), f = Math.max(0, Math.min(1, u - j)), lo = min[j] + (min[j + 1] - min[j]) * f, hi = max[j] + (max[j + 1] - max[j]) * f; filo[i] = u < -0.6 ? -1 : Math.max(-1, Math.min(1, (verso * (v.dot(traverso) - (lo + hi) / 2)) / Math.max(1e-4, (hi - lo) / 2))); }
  g.setAttribute('aFilo', new THREE.BufferAttribute(filo, 1));
  const punti: THREE.Vector3[] = []; for (let i = 1; i < TRATTI; i++) { const lo = verso > 0 ? min[i] : max[i], hi = verso > 0 ? max[i] : min[i]; punti.push(base.clone().addScaledVector(a, ((i + 0.5) / TRATTI) * L).addScaledVector(traverso, hi)); if (i % 3 === 0) punti.push(base.clone().addScaledVector(a, ((i + 0.5) / TRATTI) * L).addScaledVector(traverso, lo)); }
  const m = TRATTI >> 1, per = new THREE.Vector3(1 / L, 1 / L, 1 / L); // si misura in lunghezze di lama: y = 0 all'elsa, 1 alla punta
  segnaPosto(g, { arma: true, da: base, per }, () => 1); const r: Lama = { pezzo: { arma: true, da: base.clone(), per }, punta: punta.clone(), punti, curva: traverso.clone().multiplyScalar((min[m] + max[m]) / 2) }; lame.set(g, r); return r;
}
/** scrive su ogni vertice dove sta (decimi di millimetro dai piedi, oppure lungo la lama) e a quale pezzo appartiene. Una volta per geometria */
function segnaPosto(g: THREE.BufferGeometry, { da, per }: Pezzo, pezzo: (i: number, x: number, y: number, z: number) => number) {
  if (g.attributes.aCorpo) return; const p = g.attributes.position, a = new Int16Array(p.count * 4), c = (v: number) => Math.max(-32767, Math.min(32767, Math.round(v * 1e4)));
  for (let i = 0; i < p.count; i++) { const x = (p.getX(i) - da.x) * per.x, y = (p.getY(i) - da.y) * per.y, z = (p.getZ(i) - da.z) * per.z; a[i * 4] = c(x); a[i * 4 + 1] = c(y); a[i * 4 + 2] = c(z); a[i * 4 + 3] = pezzo(i, x, y, z); }
  g.setAttribute('aCorpo', new THREE.BufferAttribute(a, 4));
}
/** la stessa misura del corpo per un'altra maglia (spallacci, un altro livello di dettaglio): ogni modello ha la sua scala interna, il bacino è lo stesso */
export function comeIlCorpo(m: THREE.SkinnedMesh, corpo: THREE.SkinnedMesh, r: Pezzo): Pezzo {
  if (m === corpo) return r; const a = new THREE.Matrix4(), b = new THREE.Matrix4(), i = m.skeleton.bones.findIndex((o) => o.name === 'pelvis'), j = corpo.skeleton.bones.findIndex((o) => o.name === 'pelvis'); if (i < 0 || j < 0) return r;
  a.multiplyMatrices(corpo.skeleton.boneInverses[j], corpo.bindMatrix).invert(); b.multiplyMatrices(m.skeleton.boneInverses[i], m.bindMatrix); a.multiply(b); const s = a.elements[0], t = new THREE.Vector3().setFromMatrixPosition(a);
  return { arma: false, da: r.da.clone().sub(t).divideScalar(s), per: r.per.clone().multiplyScalar(s) };
}
/** a quale pezzo appartiene un vertice: lo dicono l'osso che lo muove e l'altezza. Vale per qualunque armatura */
export function qualePezzo(osso: string, x: number, y: number, avanti: number): number {
  const l = Math.abs(x); if (/head|palpebra|occhio|jaw|capelli/.test(osso)) return PEZZI.capo; if (/lowerarm|hand|thumb|index|middle|ring|pinky/.test(osso)) return PEZZI.bracciali; if (/upperarm|spallaccio/.test(osso)) return PEZZI.spallacci;
  if (/calf|foot|ball/.test(osso) || y < 0.7) return PEZZI.gambe; if (y < 1.04) return PEZZI.fianchi;
  if (avanti <= 0) return l > 0.2 && y > 1.4 ? PEZZI.spallacci : y > 1.55 ? PEZZI.spille : y < 1.2 ? PEZZI.cintura : y < 1.36 || l > 0.17 ? PEZZI.placche : PEZZI.schiena; // di spalle: bavero, placche, spallacci, emblema, cintura. Anche da dietro ogni grado accende qualcosa
  if (y < 1.36) return PEZZI.fibbia; if (l > 0.2 && y > 1.4) return PEZZI.spallacci; return l > 0.09 && l < 0.24 && y > 1.44 && y < 1.62 ? PEZZI.spille : PEZZI.petto;
}
interface Punto { osso: string; p: THREE.Vector3 }
const corpi = new WeakMap<THREE.BufferGeometry, Punto[]>(), misure = new WeakMap<THREE.BufferGeometry, Pezzo & { alto: number }>();
/** porta i vertici, qualunque sia la loro scala, in metri dai piedi */
function misuraCorpo(g: THREE.BufferGeometry) {
  let r = misure.get(g); if (r) return r; g.computeBoundingBox(); const b = g.boundingBox!, alto = Math.max(1e-6, b.max.y - b.min.y), k = 1.86 / alto;
  r = { arma: false, alto, da: new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2), per: new THREE.Vector3(k, k, k) }; misure.set(g, r); return r;
}
/** la mappa del metallo letta una volta sola dalla scheda grafica (le texture sono compresse): dice dove una stella può nascere */
const LATO = 256, mappe = new WeakMap<THREE.Texture, Uint8Array>();
function metallo(r: THREE.WebGLRenderer, t: THREE.Texture) {
  let q = mappe.get(t); if (q) return q; q = new Uint8Array(LATO * LATO * 4); const b = new THREE.WebGLRenderTarget(LATO, LATO, { depthBuffer: false }), prima = r.getRenderTarget(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: t } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb,1.); }' })); m.frustumCulled = false;
  r.setRenderTarget(b); r.render(m, new THREE.Camera()); r.readRenderTargetPixels(b, 0, 0, LATO, LATO, q); r.setRenderTarget(prima); b.dispose(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); mappe.set(t, q); return q;
}
/** punti sparsi il più possibile su tutto il metallo dell'armatura: fibbia, bracciali, borchie, schinieri. Vale per qualunque armatura, anche quelle che verranno */
export function puntiCorpo(m: THREE.SkinnedMesh, r: THREE.WebGLRenderer | null, quanti = 26): Punto[] {
  const gia = corpi.get(m.geometry); if (gia) return gia; const g = m.geometry, p = g.attributes.position, uv = g.attributes.uv, oi = g.attributes.skinIndex, ow = g.attributes.skinWeight, v = new THREE.Vector3(), ossa = m.skeleton.bones, { da, per } = misuraCorpo(g);
  const mt = (m.material as THREE.MeshStandardMaterial).metalnessMap, q = r && mt && uv ? metallo(r, mt) : null, u2 = new THREE.Vector2(), buoni: number[] = []; mt?.updateMatrix();
  for (let i = 0; i < p.count; i++) { const posto = g.attributes.aCorpo, y = posto ? posto.getY(i) * 1e-4 : (p.getY(i) - da.y) * per.y; if (y < 0.12 || y > 1.62) continue; if (q) { u2.fromBufferAttribute(uv as THREE.BufferAttribute, i).applyMatrix3(mt!.matrix); const x = Math.floor((u2.x - Math.floor(u2.x)) * LATO), z = Math.floor((u2.y - Math.floor(u2.y)) * LATO); if (q[(z * LATO + x) * 4 + 2] < 150) continue; } buoni.push(i); } // sotto le ginocchia poco, sopra il collo mai: il volto resta libero
  const punti: Punto[] = [], lontano = new Float32Array(buoni.length).fill(1e9); let k = 0; let alto = -1; buoni.forEach((i, n) => { const y = p.getY(i); if (y > alto || alto === -1) { alto = y; k = n; } });
  for (let n = 0; n < quanti && buoni.length; n++) {
    const i = buoni[k]; let o = 0, w = -1; for (let j = 0; j < 4; j++) { const x = ow.getComponent(i, j); if (x > w) { w = x; o = oi.getComponent(i, j); } } punti.push({ osso: ossa[o].name, p: v.fromBufferAttribute(p, i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[o]).clone() });
    const x0 = p.getX(i), y0 = p.getY(i), z0 = p.getZ(i); let far = -1; for (let h = 0; h < buoni.length; h++) { const b = buoni[h], d = (p.getX(b) - x0) ** 2 + (p.getY(b) - y0) ** 2 + (p.getZ(b) - z0) ** 2; if (d < lontano[h]) lontano[h] = d; if (lontano[h] > far) { far = lontano[h]; k = h; } } if (far <= 0) break;
  }
  corpi.set(g, punti); return punti;
}

/** l'orlo dei teli: su ogni vertice quanto è vicino al fondo del suo pezzo di stoffa (aFilo, 1 = sull'orlo). Vale per qualunque telo che pende */
const ORLO = 0.2, FETTE = 72;
export function studiaTeli(g: THREE.BufferGeometry, { da, per }: Pezzo) {
  if (g.attributes.aFilo || !g.index) return; const p = g.attributes.position, idx = g.index, di = new Int32Array(p.count), uno = new Map<number, number>(), capo = (i: number) => { while (di[i] !== i) i = di[i] = di[di[i]]; return i; };
  for (let i = 0; i < p.count; i++) { const k = (Math.round(p.getX(i) * 1e4) * 131072 + Math.round(p.getY(i) * 1e4)) * 131072 + Math.round(p.getZ(i) * 1e4), j = uno.get(k); di[i] = j ?? i; if (j === undefined) uno.set(k, i); }
  for (let i = 0; i < idx.count; i += 3) { const a = capo(idx.getX(i)); di[capo(idx.getX(i + 1))] = a; di[capo(idx.getX(i + 2))] = a; }
  // il fondo di ogni telo, fetta per fetta attorno al corpo: si cammina sui lati dei triangoli, perché da lontano un telo ha pochissimi vertici
  const fondo = new Map<number, Float32Array>(), a = new THREE.Vector3(), b = new THREE.Vector3(), alto = (y: number) => (y - da.y) * per.y, fetta = (x: number, z: number) => Math.floor(((Math.atan2(x - da.x, z - da.z) / Math.PI + 1) / 2) * FETTE) % FETTE;
  for (let i = 0; i < idx.count; i += 3) { const c = capo(idx.getX(i)); let f = fondo.get(c); if (!f) fondo.set(c, (f = new Float32Array(FETTE).fill(1e9))); for (let e = 0; e < 3; e++) { a.fromBufferAttribute(p, idx.getX(i + e)); b.fromBufferAttribute(p, idx.getX(i + ((e + 1) % 3))); if (Math.min(alto(a.y), alto(b.y)) > 0.72) continue; /* sopra non conta */ b.sub(a); for (let k = 0; k <= 12; k++) { const u = k / 12, h = fetta(a.x + b.x * u, a.z + b.z * u), y = alto(a.y + b.y * u); if (y < f[h]) f[h] = y; } } }
  const filo = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const y = alto(p.getY(i)), f = fondo.get(capo(i)), m = f ? f[fetta(p.getX(i), p.getZ(i))] : 1e9; filo[i] = m > 0.72 ? -9 : 1 - (y - m) / ORLO; } // niente limiti: fra un vertice e l'altro la distanza resta giusta
  g.setAttribute('aFilo', new THREE.BufferAttribute(filo, 1));
}
const osseo = (m: THREE.SkinnedMesh, i: number) => { const oi = m.geometry.attributes.skinIndex, ow = m.geometry.attributes.skinWeight; let o = 0, w = -1; for (let j = 0; j < 4; j++) { const x = ow.getComponent(i, j); if (x > w) { w = x; o = oi.getComponent(i, j); } } return o; };
/** punti dell'orlo da cui salgono le fiammelle */
export function puntiOrlo(m: THREE.SkinnedMesh, quanti = 28): Punto[] {
  const gia = corpi.get(m.geometry); if (gia) return gia; const f = m.geometry.attributes.aFilo, p = m.geometry.attributes.position, punti: Punto[] = [], buoni: number[] = []; if (f) for (let i = 0; i < p.count; i++) if (f.getX(i) > 0.42 && f.getX(i) < 0.72) buoni.push(i);
  for (let n = 0; n < Math.min(quanti, buoni.length); n++) { const i = buoni[Math.floor(((n + 0.5) / Math.min(quanti, buoni.length)) * buoni.length)], o = osseo(m, i); punti.push({ osso: m.skeleton.bones[o].name, p: new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[o]) }); }
  corpi.set(m.geometry, punti); return punti;
}
/** Le punte di luce: dove nascono e verso dove guardano. fuori = lontano dal corpo, su = verso la testa, avanti = verso le dita dei piedi */
interface Punta { osso: string; p: THREE.Vector3; q: THREE.Vector3; largo: number }
/** Le punte sulle spalle aspettano gli spallacci: si accendono da sole quando il modello ha le ossa `spallaccio_l` e `spallaccio_r`, oppure una maglia vestita con `spallaccio` o `spallacci` nel nome. false = mai */
export const PUNTE_SPALLE = true;
const PUNTE: { osso: string; metallo: boolean; /** dove si cerca il punto più sporgente */ cerca: [number, number, number]; /** verso dove guarda */ verso: [number, number, number]; lunga: number; larga: number }[] = [
  { osso: 'spallaccio', metallo: false, cerca: [0.55, 1, 0.15], verso: [0.42, 1, 0.05], lunga: 0.2, larga: 0.024 }, { osso: 'spallaccio', metallo: false, cerca: [1, 0.75, -0.35], verso: [0.85, 0.75, -0.2], lunga: 0.17, larga: 0.02 }, { osso: 'spallaccio', metallo: false, cerca: [0.35, 1, 0.8], verso: [0.3, 1, 0.45], lunga: 0.15, larga: 0.018 },
  { osso: 'lowerarm', metallo: true, cerca: [0.5, 1.4, -0.2], verso: [0.55, 1, -0.1], lunga: 0.17, larga: 0.034 }, { osso: 'lowerarm', metallo: true, cerca: [1, 0.5, 0.4], verso: [0.9, 0.8, 0.2], lunga: 0.11, larga: 0.026 },
  { osso: 'calf', metallo: true, cerca: [0.25, 1, 0.8], verso: [0.25, 1, 0.3], lunga: 0.105, larga: 0.017 }, { osso: 'calf', metallo: true, cerca: [1, 0.9, 0.25], verso: [0.75, 0.9, 0.15], lunga: 0.075, larga: 0.013 },
];
const pelle = (r: number, g: number, b: number) => { const s = r + g + b; return s > 24 && Math.hypot(r / s - 0.539, g / s - 0.284, b / s - 0.177) < 0.1; }; // la stoffa sì, la pelle nuda no
const punte = new WeakMap<THREE.BufferGeometry, Punta[]>();
/** pezzo = la misura del corpo, quando la maglia è solo quella degli spallacci */
export function studiaPunte(m: THREE.SkinnedMesh, r: THREE.WebGLRenderer | null, pezzo?: Pezzo): Punta[] {
  const gia = punte.get(m.geometry); if (gia) return gia; const g = m.geometry, p = g.attributes.position, uv = g.attributes.uv, { da, per } = pezzo ?? misuraCorpo(g), ossa = m.skeleton.bones, esce: Punta[] = [], mt = (m.material as THREE.MeshStandardMaterial).metalnessMap, q = r && mt && uv ? metallo(r, mt) : null, mp = (m.material as THREE.MeshStandardMaterial).map, col = r && mp && uv ? metallo(r, mp) : null, v = new THREE.Vector3(), u = new THREE.Vector2(), inv = new THREE.Matrix4();
  const dove = (n: string) => { const i = ossa.findIndex((o) => o.name === n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(inv.copy(m.skeleton.boneInverses[i]).invert()).applyMatrix4(m.bindMatrix); }, piede = dove('foot_l'), dita = dove('ball_l'), davanti = piede && dita && dita.z < piede.z ? -1 : 1;
  const di = new Int16Array(p.count); for (let i = 0; i < p.count; i++) di[i] = osseo(m, i);
  for (const lato of ['l', 'r']) for (const w of PUNTE) {
    const spalla = w.osso === 'spallaccio'; if (spalla ? !PUNTE_SPALLE : pezzo) continue; const o1 = ossa.findIndex((b) => b.name === `${w.osso}_${lato}`), J = dove(`${w.osso}_${lato}`) ?? (pezzo ? new THREE.Vector3(dove(`upperarm_${lato}`)?.x ?? da.x + (lato === 'l' ? 1 : -1), 0, da.z) : null); if (!J) continue; const segno = J.x >= da.x ? 1 : -1; let meglio = -1e9, chi = -1;
    for (let i = 0; i < p.count; i++) { if (pezzo ? (p.getX(i) - da.x) * segno <= 0 : di[i] !== o1) continue; if (q && col) { u.fromBufferAttribute(uv as THREE.BufferAttribute, i).applyMatrix3(mt!.matrix); const k = (Math.floor((u.y - Math.floor(u.y)) * LATO) * LATO + Math.floor((u.x - Math.floor(u.x)) * LATO)) * 4; if (w.metallo ? q[k + 2] < 120 : pelle(col[k], col[k + 1], col[k + 2])) continue; } v.fromBufferAttribute(p, i); const e = (v.x - J.x) * segno * w.cerca[0] + (v.y - J.y) * w.cerca[1] + (v.z - J.z) * davanti * w.cerca[2]; if (e > meglio) { meglio = e; chi = i; } }
    if (chi < 0) continue; const o = di[chi]; v.set(w.verso[0] * segno, w.verso[1], w.verso[2] * davanti).normalize(); const b = new THREE.Vector3().fromBufferAttribute(p, chi), c = new THREE.Vector3(), w1 = new THREE.Vector3(); let n = 0; // il corno continua il metallo: prende il verso della punta vera e comincia nove centimetri dentro, trasparente: si vede solo dove il ferro finisce
    for (let i = 0; i < p.count; i++) { w1.fromBufferAttribute(p, i).sub(b); if (di[i] === o && w1.length() * per.y < 0.13) { c.add(w1); n++; } } if (n > 2 && c.lengthSq() > 0) v.addScaledVector(c.normalize(), -1.6).normalize(); b.addScaledVector(v, -0.09 / per.y); const a = m.skeleton.boneInverses[o]; esce.push({ osso: ossa[o].name, q: b.clone().addScaledVector(v, w.lunga / per.y).applyMatrix4(m.bindMatrix).applyMatrix4(a), p: b.applyMatrix4(m.bindMatrix).applyMatrix4(a), largo: w.larga });
  }
  punte.set(g, esce); return esce;
}

// ------------------------------------------------ stelle, scintille, aloni, punte, fiammelle e rune: un disegno solo
const VERT = `attribute vec4 iPos; attribute vec4 iCol; attribute vec4 iAsse; attribute vec4 iAltro; varying vec2 vQ; varying vec4 vCol; varying float vTipo; varying vec2 vDati; uniform float tempo;
void main(){ vCol=iCol; vTipo=iAsse.w; vQ=position.xy*2.; vDati=vec2(iAltro.w,0.); vec3 p;
 if(iAsse.w>3.5){ /* rune: un disco steso a terra, inclinato come il suolo */ vec3 N=iAsse.xyz, X=normalize(vec3(N.y,-N.x,0.)), Z=cross(X,N); p=iPos.xyz+(X*vQ.x+Z*vQ.y)*iPos.w+N*.03; p+=normalize(cameraPosition-p)*.05; }
 else if(iAsse.w>1.5){ /* punta o fiammella: base larga, cima sottile, un poco ricurva */ float u=position.y+.5; vec3 occhio=normalize(cameraPosition-iPos.xyz), f=cross(normalize(iAsse.xyz),occhio); f/=max(length(f),.12); p=iPos.xyz+iAsse.xyz*u+f*(position.x*2.*iPos.w)+iAltro.xyz*u*u; vDati.y=u; }
 else if(iAsse.w>.5){ /* alone: un nastro lungo la lama, girato verso chi guarda, un dito dietro al ferro */ float u=position.y+.5, w=u*1.07-.03; vec3 an=normalize(iAsse.xyz); p=iPos.xyz+iAsse.xyz*w+iAltro.xyz*4.*w*(1.-w); vec3 occhio=normalize(cameraPosition-p); vec3 f=cross(an,occhio); float l=length(f); p+=f/max(l,.05)*position.x*2.*iPos.w*(.55+.45*sin(3.1416*min(1.,u*.9+.08)))-occhio*.035; vDati.y=smoothstep(.0,.35,l); }
 else { float c=cos(iAltro.x), s=sin(iAltro.x); vec4 mv=viewMatrix*vec4(iPos.xyz,1.); vec2 q=vec2(vQ.x*c-vQ.y*s,vQ.x*s+vQ.y*c); mv.xyz*=1.-.05/max(.3,length(mv.xyz)); mv.xy+=q*iPos.w; gl_Position=projectionMatrix*mv; return; }
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FRAG = `varying vec2 vQ; varying vec4 vCol; varying float vTipo; varying vec2 vDati; uniform float tempo;
float tratto(vec2 p, vec2 a, vec2 b){ vec2 u=p-a, v=b-a; return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.)); }
void main(){ float a, copre=.5; vec3 c=vCol.rgb; vec2 q=abs(vQ);
 if(vTipo>3.5){ /* fra due cerchi otto figure nostre, nessuna lettera. Solenne: nuvole, onde e raggi di sole. Umbrar: spicchi di luna, fiocchi e gocce di gelo */ float r=length(vQ), g=atan(vQ.y,vQ.x)/6.2832+tempo*.01, k=g*8., px=fwidth(r)*.8, pari=step(.5,fract(floor(k)*.5)), t, orna; vec2 z=vec2((fract(k)-.5)*r*.785,r-.765);
  if(vDati.x<.5){ vec2 y=z*.92; float nube=min(min(min(length(y-vec2(-.098,-.004))-.036,length(y-vec2(-.045,.022))-.046),min(length(y-vec2(.030,.030))-.056,length(y-vec2(.098,.0))-.038)),tratto(y,vec2(-.098,-.014),vec2(.098,-.012))-.026); /* una nuvola lunga e tonda, con due riccioli e due soffi di vento sotto */ vec2 b=y-vec2(.030,.024), b2=y-vec2(-.052,.010); float ricciolo=min(b.x<0.&&b.y<0.?9.:abs(length(b)-.026),b2.x>0.&&b2.y<0.?9.:abs(length(b2)-.018)), vento=min(tratto(y,vec2(-.02,-.060),vec2(.125,-.060)),tratto(y,vec2(.03,-.079),vec2(.085,-.079)));
   vec2 o=vec2(mod(z.x+.075,.15)-.075,z.y+.07), o2=vec2(mod(z.x,.15)-.075,z.y+.015); float e=length(o),e2=length(o2), onda=min(min(abs(e-.072),abs(e-.044)),abs(e-.018)); if(o.y<0.) onda=9.; float onda2=min(abs(e2-.072),abs(e2-.044)); if(o2.y<0.||e<.072) onda2=9.; onda=max(min(onda,onda2),abs(z.x)-.155);
   t=mix(min(min(abs(nube),ricciolo),vento),onda,pari); float s=abs(fract(g*40.)-.5)*r*.157, h=clamp((r-.915)/.08,0.,1.); float raggio=s-.021*(1.-h); orna=smoothstep(px,0.,raggio)*smoothstep(.910,.918,r)*smoothstep(1.,.985,r); }
  else { float luna=max(length(z)-.072,.062-length(z-vec2(.034,.018))); float w=atan(z.y,z.x), q6=abs(mod(w,1.0472)-.5236); vec2 y=length(z)*vec2(cos(.5236-q6),sin(.5236-q6)); /* un sesto di fiocco, specchiato */ float fiocco=min(min(tratto(y,vec2(0.),vec2(.078,0.)),tratto(y,vec2(.036,0.),vec2(.056,.022))),tratto(y,vec2(.056,0.),vec2(.070,.015)));
   t=mix(min(abs(luna),length(z-vec2(.045,.022))-.006),fiocco,pari); vec2 c2=vec2((fract(g*48.)-.5)*r*.131,r-.945); orna=smoothstep(px,0.,abs(c2.x)*1.6+abs(c2.y)-.014); }
  a=smoothstep(.0075+px,.0015,t)+.7*smoothstep(.007+px,.0,abs(r-.90))+.55*smoothstep(.006+px,.0,abs(r-.63))+.7*orna+.09*smoothstep(.45,.85,r)*smoothstep(.96,.88,r); a*=.85+.15*sin(tempo*1.6+floor(k)); copre=.35; }
 else if(vTipo>1.5){ float u=vDati.y, x=q.x, fi=step(2.5,vTipo), w=mix(pow(1.-u,.75),pow(1.-u,.8)*smoothstep(-.12,.28,u)*(1.+.25*sin(u*9.-tempo*13.+vDati.x*20.)),fi), d=x/max(w,.02), px=fwidth(x)/max(w,.02);
  float dentro=1.-smoothstep(1.-min(px*1.5,.6),1.,d); /* cristallo: pieno e trasparente dentro, acceso sul bordo e in cima */ float bordo=smoothstep(.35,1.,d); a=dentro*mix(.62+.38*bordo,1.-.55*d,fi)*smoothstep(0.,mix(.42,.25,fi),u); float faccia=mix(mix(.72,1.12,smoothstep(-.25,.25,vQ.x/max(w,.05))),1.,fi); /* un corno che nasce dal metallo: pieno e scuro alla base, trasparente in cima */ a*=mix(pow(1.-u,1.15),1.,fi); c=mix(c*faccia*mix(mix(.34,1.,smoothstep(0.,.55,u)),1.,fi),c*vec3(1.15,2.9,2.2),mix(bordo*(.35+.5*u)+.4*u*u,.55*(1.-u)*(1.-d),fi)); copre=mix(.85,.4,fi); }
 else if(vTipo>.5){ float d=q.x, u=vQ.y*.5+.5; copre=.78; a=(exp(-d*3.2)-.04)*(1.-d)*smoothstep(0.,.12,u)*smoothstep(1.,.90,u)*vDati.y*(.78+.22*sin(u*11.-tempo*3.4+vDati.x)); }
 else { float r=length(vQ), cuore=exp(-r*r*46.), polvere=exp(-r*r*9.)*.30, lunga=exp(-q.x*(30.+34.*q.y))*pow(max(0.,1.-q.y),1.7), corta=exp(-q.y*(30.+34.*q.x*1.6))*pow(max(0.,1.-q.x*1.55),1.7);
  a=cuore+polvere+(lunga+corta)*.95*vDati.x; c=mix(c,c*.6+.42,clamp(cuore*1.2+(lunga+corta)*.3*vDati.x,0.,.85))*1.12; }
 a*=vCol.a; if(a<.006) discard; gl_FragColor=vec4(c,1.); a=min(a,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*copre); }`;

interface Stella { di: Bagliore | null; arma: boolean; punto: number; da: number; vita: number; grande: number; giro: number; punte: number; vivo: number; /** staccata: vive nel mondo e sale */ sola: boolean; /** fiammella: resta attaccata e si allunga in su */ fiamma: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number }
const m3 = new THREE.Vector3(), m0 = new THREE.Vector3(), m1 = new THREE.Vector3(), m2 = new THREE.Vector3(), occhio = new THREE.Vector3(), avanti = new THREE.Vector3(), tinta = new THREE.Color(), mm = new THREE.Matrix4();
const caso = (a: number, b: number) => a + Math.random() * (b - a);
type Aspetto = SchedaEntita['aspetto'];
/** quello che serve di un personaggio: la radice, le ossa per nome, base e punta della lama */
export interface Portatore { radice: THREE.Object3D; ossa?: Map<string, THREE.Object3D>; puntaLama?: THREE.Object3D; baseLama?: THREE.Object3D; /** la lama della mano sinistra, per chi combatte con due */ coppia?: { punta: THREE.Object3D; base: THREE.Object3D } | null; /** chiamata quando in mano c'è un'altra arma */ armaCambiata?: () => void }

/** una lama in mano: la sua maglia, le misure, e dov'era un attimo fa per la piccola scia */
interface Ferro { m: THREE.Mesh; studio: Lama; /** velocità della punta, metri al secondo, ammorbidita */ corsa: number; storia: { a: THREE.Vector3; b: THREE.Vector3 }[]; storiaDa: number }
const siVede = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
/** le maglie del ferro che porta questa base: il primo gruppo, salendo, che ne contiene */
function maglieDi(base: THREE.Object3D) { for (let o: THREE.Object3D | null = base; o && !(o as THREE.Bone).isBone; o = o.parent) { const l: THREE.Mesh[] = []; o.traverse((q) => { const m = q as THREE.SkinnedMesh; if (m.isMesh && !m.isSkinnedMesh && (m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) l.push(m); }); if (l.length) return l; } return []; }

/** il bagliore di un personaggio */
export class Bagliore {
  arma: number | null = null; armatura: number | null = null; private detto = false;
  /** 1 = pieno. Lama e armatura, ognuna per conto suo */ velo = 1; veloCorpo = 1;
  /** 0..1: quanto è accesa adesso un'abilità sulla lama o sul corpo */ cala(viva: number) { const v = Math.min(1, 1.5 * Math.max(0, viva)); this.velo = 1 - v * (1 - SOTTO_ABILITA.lama); this.veloCorpo = 1 - v * (1 - SOTTO_ABILITA.armatura); }
  /** quando è salito l'ultimo grado: 1 = arma, 2 = armatura, 3 = tutte e due */ private salita = 0; lampoDa = -9; resto = [0, 0, 0, 0, 0, 0, 0, 0]; lanci = 0;
  readonly vive: Vive; private maglie: { m: THREE.Mesh; pezzo: Pezzo; /** punta della lama, nello spazio della maglia */ punta?: THREE.Vector3 }[] = []; /** una per mano: i pugnali sono due */ lame: Ferro[] = []; corpo: Punto[] = []; orli: Punto[] = []; punte: Punta[] = []; acceso = false;
  /** da quando sta fermo, e dove */ fermoDa = 0; fermoX = 1e9; fermoZ = 1e9;
  constructor(readonly chi: Portatore, public regno: 'solenne' | 'umbrar', private proprio: string | null, private renderer: THREE.WebGLRenderer | null = null) {
    this.vive = proprio === null ? COMUNI : { forza: { value: 1 }, corpo: { value: 1 }, lampo: { value: 0 } }; this.raccogli();
    if ('armaCambiata' in chi || 'impugna' in chi) chi.armaCambiata = () => this.raccogli();
  }
  /** trova le maglie e le lame, tutte e due le mani; si rifà quando in mano arriva un'altra arma */
  raccogli() {
    this.maglie = []; this.lame = []; const { radice, puntaLama, baseLama, coppia } = this.chi; radice.updateMatrixWorld(true); let prima: (Pezzo & { alto: number }) | null = null, corpo: THREE.SkinnedMesh | null = null, leggera: THREE.SkinnedMesh | null = null, telo: THREE.SkinnedMesh | null = null, spalle: THREE.SkinnedMesh | null = null;
    radice.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isMesh || !(m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
      if (m.isSkinnedMesh) {
        const c = misuraCorpo(m.geometry), telaio = (m.material as THREE.MeshStandardMaterial).alphaTest > 0, spallacci = /spallacci/i.test(m.name); if (spallacci) spalle = m; else if (!telaio && (!prima || c.alto > prima.alto * 0.9)) { if (!prima) { prima = c; corpo = m; } leggera = m; }
        const z = prima && corpo ? comeIlCorpo(m, corpo, prima) : c, ossa = m.skeleton.bones, piede = m.skeleton.boneInverses[ossa.findIndex((o) => o.name === 'foot_l')], dita = m.skeleton.boneInverses[ossa.findIndex((o) => o.name === 'ball_l')], davanti = piede && dita && m1.setFromMatrixPosition(mm.copy(dita).invert()).z < m2.setFromMatrixPosition(mm.copy(piede).invert()).z ? -1 : 1; // tutto si misura con il corpo: le stoffe e gli spallacci hanno la loro scala
        segnaPosto(m.geometry, z, (i, x, y, zz) => qualePezzo(ossa[osseo(m, i)]?.name ?? '', x, y, zz * davanti)); this.maglie.push({ m, pezzo: z }); if (telaio) { studiaTeli(m.geometry, z); telo = m; } }
    });
    for (const [base, punta] of [[baseLama, puntaLama], [coppia?.base, coppia?.punta]]) {
      if (!base || !punta) continue; let prima = true; for (const m of maglieDi(base)) { if (this.maglie.some((q) => q.m === m)) continue; const s = studiaLama(m.geometry, m.worldToLocal(base.getWorldPosition(new THREE.Vector3())), m.worldToLocal(punta.getWorldPosition(new THREE.Vector3()))); this.maglie.push({ m, pezzo: s.pezzo, punta: s.punta }); if (prima) this.lame.push({ m, studio: s, corsa: 0, storia: Array.from({ length: 3 }, () => ({ a: new THREE.Vector3(), b: new THREE.Vector3() })), storiaDa: -9 }); prima = false; }
    }
    if (leggera) { this.corpo = puntiCorpo(leggera, this.renderer); this.punte = studiaPunte(leggera, this.renderer); if (spalle && prima && corpo) { this.punte = [...this.punte, ...studiaPunte(spalle, this.renderer, comeIlCorpo(spalle, corpo, prima))]; this.corpo = [...this.corpo, ...puntiCorpo(spalle, this.renderer)]; } } if (telo) this.orli = puntiOrlo(telo);
  }
  /** l'aspetto detto dalla simulazione; si può richiamare quando vuole: se un grado sale parte un breve lampo */
  imposta(a: Aspetto, regno = this.regno, adesso = TEMPO.value) {
    const arma = a?.arma === undefined && !a?.piuArma ? null : firma(a?.piuArma), armatura = firma(a?.piuArmatura); let su = 0; if (this.detto) { if ((arma ?? 0) >= 7 && (arma ?? 0) > (this.arma ?? 0)) su |= 1; if ((armatura ?? 0) >= 7 && (armatura ?? 0) > (this.armatura ?? 0)) su |= 2; }
    this.arma = arma; this.armatura = armatura; this.regno = regno; this.detto = true; if (su) { this.salita = su; this.lampoDa = adesso; this.lanci = 0; }
  }
  /** come imposta, ma senza lampo: alla partenza */ scorda(a: Aspetto) { this.detto = false; this.imposta(a); this.lampoDa = -9; }
  /** 0..1, si spegne in meno di un secondo */ lampo(t: number, arma: boolean) { const e = (t - this.lampoDa) / LAMPO; return e >= 0 && e < 1 && this.salita & (arma ? 1 : 2) ? Math.min(1, e * 9) * (1 - e) ** 2 : 0; }
  /** mette o toglie il riflesso dai materiali: solo sulle maglie che si vedono, e solo se è cambiato qualcosa */
  vesti(si: boolean) {
    for (const q of this.maglie) {
      if (!q.m.visible) continue; if (q.punta && !q.m.geometry.attributes.aFilo) studiaLama(q.m.geometry, q.pezzo.da, q.punta); /* l'arma ha cambiato livello di dettaglio */ const ora = q.m.material as THREE.MeshStandardMaterial, nudo = senzaBagliore(ora), g = si ? (q.pezzo.arma ? this.arma : this.armatura) : null, vuole = g ? lucida(nudo, g, this.regno, q.pezzo, this.vive, this.proprio ?? '') : nudo; if (vuole !== ora) q.m.material = vuole;
    }
    this.acceso = si;
  }
  /** quanti punti hanno le lame, tutte insieme */ get puntiLama() { let n = 0; for (const f of this.lame) n += f.studio.punti.length; return n; }
  /** dove sta adesso un punto della lama o dell'armatura */
  punto(arma: boolean, i: number, su: THREE.Vector3, orlo = false) { if (arma) { const f = this.lame[i % Math.max(1, this.lame.length)]; return f && siVede(f.m) ? su.copy(f.studio.punti[Math.floor(i / this.lame.length) % f.studio.punti.length]).applyMatrix4(f.m.matrixWorld) : null; } const l = orlo ? this.orli : this.corpo, p = l[i % Math.max(1, l.length)], o = p && this.chi.ossa?.get(p.osso); return o ? su.copy(p.p).applyMatrix4(o.matrixWorld) : null; }
}

export class Potenziamenti {
  /** altezza del suolo, per stendere le rune */ altezza: ((x: number, z: number) => number) | null = null;
  readonly mesh: THREE.Mesh; readonly tutti = new Set<Bagliore>(); private stelle: Stella[]; private a: THREE.InstancedBufferAttribute[]; private g = new THREE.InstancedBufferGeometry(); private n = 0; private q; private stretta = 1; private prossima = 0; private u = { tempo: TEMPO };
  constructor(private scena: THREE.Object3D, qualita: Qualita, private renderer: THREE.WebGLRenderer | null = null) {
    leggero = qualita === 'bassa'; const q = (this.q = QUANTE[qualita]), piano = new THREE.PlaneGeometry(1, 1, 1, 6), posti = q.posti + q.fermi; this.g.index = piano.index; this.g.setAttribute('position', piano.attributes.position);
    this.a = ['iPos', 'iCol', 'iAsse', 'iAltro'].map((n) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(posti * 4), 4); b.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, b); return b; }); this.g.instanceCount = 0;
    this.stelle = Array.from({ length: q.posti }, () => ({ di: null, arma: false, punto: 0, da: 0, vita: 1, grande: 0, giro: 0, punte: 0, vivo: 0, sola: false, fiamma: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, ...FUSIONE, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 10; this.mesh.visible = false; scena.add(this.mesh);
  }
  /** mio = il proprio personaggio: il suo riflesso si abbassa e lampeggia in modo morbido; gli altri dividono i materiali */
  per(chi: Portatore, regno: 'solenne' | 'umbrar' = 'solenne', mio = false) { const b = new Bagliore(chi, regno, mio ? 'mio' : null, this.renderer); this.tutti.add(b); return b; }
  togli(b: Bagliore) { this.tutti.delete(b); for (const s of this.stelle) if (s.di === b) s.di = null; }

  /** un posto vuoto, se c'è */
  private postoVuoto() { for (let k = 0; k < 8; k++) { const c = this.stelle[(this.prossima = (this.prossima + 1) % this.stelle.length)]; if (!c.di) return c; } return null; }
  private nasce(b: Bagliore, arma: boolean, s: Strato, t: number, sola: boolean, spinta = 0, fiamma = false) {
    const q = this.postoVuoto(); if (!q) return; // tutto occupato: una stella in meno, mai uno scatto
    const quanti = arma ? b.puntiLama : fiamma || (sola && s.brucia) ? b.orli.length : b.corpo.length; if (!quanti) return; q.punto = Math.floor(Math.random() * quanti); if (!b.punto(arma, q.punto, m0, fiamma || (sola && s.brucia > 0))) return; q.fiamma = fiamma;
    q.di = b; q.arma = arma; q.da = t; q.sola = sola; q.giro = caso(-0.22, 0.22); q.punte = sola ? 0.25 : s.punte; q.vivo = Math.random(); q.vita = sola ? caso(0.7, 1.3) : caso(0.34, 0.6); if (fiamma) q.vita = caso(0.3, 0.55); q.grande = fiamma ? caso(0.05, 0.1) * (arma ? 0.8 : 1) : sola ? s.grande * caso(0.26, 0.48) : s.grande * caso(0.6, 1.1) * (1 + spinta * 0.35);
    q.x = m0.x + caso(-0.02, 0.02); q.y = m0.y; q.z = m0.z + caso(-0.02, 0.02); q.vx = caso(-0.12, 0.12); q.vy = caso(0.3, 0.7); q.vz = caso(-0.12, 0.12);
  }
  /** un granello di luce nell'aria: gira piano attorno alla figura (o alla lama) e sale. A +9 è una favilla che parte dal metallo e si allontana. Misure tutte diverse, molti piccoli e pochi grandi; le stelline sono rare */
  private polvere(b: Bagliore, s: Strato, g: Grado, t: number, arma: boolean) {
    const q = this.postoVuoto(); if (!q) return; m0.setFromMatrixPosition(b.chi.radice.matrixWorld); const a = Math.random() * 6.283, cx = Math.cos(a), cz = Math.sin(a), via = g === 9, misura = Math.random() ** 2.2;
    q.di = b; q.arma = arma; q.da = t; q.sola = true; q.fiamma = false; q.giro = caso(-0.3, 0.3); q.punte = Math.random() < 0.08 ? s.punte : 0.1; q.vivo = Math.random(); q.vita = caso(0.9, 2); q.grande = s.grande * (q.punte > 0.2 ? caso(0.8, 1.1) : 0.32 + 0.95 * misura);
    const f = via ? caso(0.1, 0.34) : caso(-0.04, 0.04), g1 = via ? 0.05 : caso(0.06, 0.2); q.vx = cx * f - cz * g1; q.vz = cz * f + cx * g1; q.vy = via ? caso(0.18, 0.66) : caso(0.06, 0.26);
    const n = arma ? b.puntiLama : b.corpo.length; if (n && (arma || Math.random() < (via ? 0.62 : 0.4)) && b.punto(arma, Math.floor(Math.random() * n), m1)) { const r = caso(0.03, arma ? 0.12 : 0.18); q.x = m1.x + cx * r; q.y = m1.y + caso(-0.08, 0.1); q.z = m1.z + cz * r; return; } // dal metallo: bracciali, petto, gambe, lama
    const alto = Math.random() ** 0.8 * 1.95, r = via ? caso(0.2, 0.42) : caso(0.32, 0.72), lato = alto > 1.4 && alto < 1.85 ? Math.max(r, 0.4) : r; q.x = m0.x + cx * lato; q.y = m0.y + alto + 0.03; q.z = m0.z + cz * lato;
  }
  private scrivi(x: number, y: number, z: number, w: number, c: THREE.Color, alfa: number, ax: number, ay: number, az: number, tipo: number, bx: number, by: number, bz: number, bw: number) {
    if (this.n >= this.a[0].count) return; const k = this.n++; this.a[0].setXYZW(k, x, y, z, w); this.a[1].setXYZW(k, c.r, c.g, c.b, alfa); this.a[2].setXYZW(k, ax, ay, az, tipo); this.a[3].setXYZW(k, bx, by, bz, bw);
  }
  /** le punte di luce sulle ossa e, da fermi, le rune a terra */
  private fissi(b: Bagliore, quanto: number, k: number, t: number, c: Tinta) {
    for (let i = 0; i < b.punte.length; i++) { const p = b.punte[i], o = b.chi.ossa?.get(p.osso); if (!o) continue; m1.copy(p.p).applyMatrix4(o.matrixWorld); m2.copy(p.q).applyMatrix4(o.matrixWorld).sub(m1); const l = m2.length() || 1, vivo = 0.93 + 0.07 * Math.sin(t * 2.6 + i * 1.7); m2.multiplyScalar(quanto * vivo); this.scrivi(m1.x, m1.y, m1.z, p.largo * quanto, c.vivo, (0.8 + 0.12 * Math.sin(t * 1.9 + i)) * k, m2.x, m2.y, m2.z, 2, -m2.x * 0.62, l * 0.34, -m2.z * 0.62, i / 14); }
    m1.setFromMatrixPosition(b.chi.radice.matrixWorld); if (Math.abs(m1.x - b.fermoX) + Math.abs(m1.z - b.fermoZ) > 0.03) { b.fermoX = m1.x; b.fermoZ = m1.z; b.fermoDa = t; } const e = Math.min(1, (t - b.fermoDa - RUNE.dopo) / 0.8); if (e <= 0) return;
    const h = this.altezza; if (h) { const d = 0.5; m2.set(h(m1.x - d, m1.z) - h(m1.x + d, m1.z), 2 * d, h(m1.x, m1.z - d) - h(m1.x, m1.z + d)).normalize(); } else m2.set(0, 1, 0); if (m2.y < 0.8) return;
    this.scrivi(m1.x, m1.y, m1.z, RUNE.raggio * (0.85 + 0.15 * e), RUNE[b.regno], RUNE.luce * e * k, m2.x, m2.y, m2.z, 4, 0, 0, 0, b.regno === 'umbrar' ? 1 : 0);
  }
  /** l'alone di una lama e la piccola scia che lascia quando si muove */
  private aloni(b: Bagliore, f: Ferro, s: Strato, g: Grado, c: Tinta, l: number, k: number, dt: number, t: number) {
    // alone: dalla guardia alla punta, segue la curva della lama
    const { pezzo, punta, curva } = f.studio, M = f.m.matrixWorld; m0.copy(pezzo.da).applyMatrix4(M); m1.copy(punta).applyMatrix4(M).sub(m0); m2.copy(curva).transformDirection(M).multiplyScalar(curva.length() * M.getMaxScaleOnAxis());
    const st = f.storia, passato = t - f.storiaDa; if (passato > 0.005 && passato < 0.3) f.corsa += (Math.min(30, st[0].b.distanceTo(m3.copy(m0).add(m1)) / passato) - f.corsa) * Math.min(1, dt * 14);
    const calmo = 1 / (1 + f.corsa / 4); // più la lama corre, più l'alone si fa sottile: niente nastri di luce nei colpi
    const respiro = 0.86 + 0.14 * Math.sin(t * 2.3 + b.resto[0]), largo = (0.13 + 0.07 * s.alone + 0.07 * l) * Math.min(1, Math.max(0.42, m1.length() / 0.85)), /* un pugnale ha un alone da pugnale */ forza = (s.alone * respiro + l * 0.45) * k * calmo, nastro = (w: number, a: number) => this.scrivi(m0.x, m0.y, m0.z, w, tinta, a, m1.x, m1.y, m1.z, 1, m2.x, m2.y, m2.z, b.resto[0]);
    tinta.copy(c.vivo).lerp(c.cuore, g === 9 ? 0 : 0.2); nastro(largo, forza); if (g === 9) { tinta.copy(c.cuore); nastro(largo * 0.5, forza * 0.5); } // a +9 due aloni, la brace fuori e il caldo dentro: si legge sulla terra chiara e contro il cielo
    // piccola scia: l'alone di un attimo fa, solo se la lama si muove davvero ma non durante i tagli, che hanno la loro
    for (let j = 0; j < s.scia; j++) { const v = st[j], passo = v.b.distanceTo(m2.copy(m0).add(m1)); if (passo < 0.03 || passo > 0.6) continue; tinta.copy(c.vivo); this.scrivi(v.a.x, v.a.y, v.a.z, 0.09, tinta, 0.28 * k * calmo * Math.min(1, passo * 7) * (1 - passo / 0.6) / (j + 1), v.b.x - v.a.x, v.b.y - v.a.y, v.b.z - v.a.z, 1, 0, 0, 0, 0); }
    if (t - f.storiaDa > 0.04) { f.storiaDa = t; const u = st.pop()!; u.a.copy(m0); u.b.copy(m0).add(m1); st.unshift(u); }
  }
  /** a ogni fotogramma, quando i corpi sono al loro posto */
  aggiorna(dt: number, t: number, camera: THREE.Camera) {
    TEMPO.value = t; this.n = 0; occhio.setFromMatrixPosition(camera.matrixWorld); avanti.setFromMatrixColumn(camera.matrixWorld, 2).negate(); let chiede = 0;
    for (const b of this.tutti) {
      const r = b.chi.radice, dentro = r.visible && r.parent !== null; m0.setFromMatrixPosition(r.matrixWorld); const d = m0.distanceTo(occhio), davanti = m0.sub(occhio).dot(avanti) > -2, forte = Math.max(b.arma ?? 0, b.armatura ?? 0);
      if (!dentro || !forte || d > SPENTO + (b.acceso ? 2 : 0)) { if (b.acceso || (dentro && d <= SPENTO)) b.vesti(false); continue; }
      b.vesti(true); b.vive !== COMUNI && ((b.vive.forza.value = b.velo), (b.vive.corpo.value = b.veloCorpo), (b.vive.lampo.value = Math.max(b.lampo(t, true), b.lampo(t, false)))); if (forte < 7 || !davanti) continue; const vicino = vicinanza(d); if (vicino < 0.02) continue;
      for (const arma of [true, false]) {
        const g = arma ? b.arma : b.armatura, k = vicino * (arma ? b.velo : b.veloCorpo); if (!segnale(g) || k < 0.02) continue; const s = GRADI[g][arma ? 'arma' : 'armatura'], c = TINTE[b.regno][g], folta = Math.min(1, Math.max(0.25, 1.9 - d / 7.5)), /* lontano la polvere si dirada */ i = arma ? 0 : 2, f = this.q.fitto * k * this.stretta; chiede += ((s.stelle * 0.47 + s.salgono + s.fiamme * 0.42) * this.q.fitto + s.aria * 1.5 * this.q.aria * folta) * k;
        for (b.resto[i] += dt * s.stelle * f; b.resto[i] >= 1; b.resto[i]--) this.nasce(b, arma, s, t, false); if (this.q.fermi) { for (b.resto[i + 1] += dt * s.salgono * f; b.resto[i + 1] >= 1; b.resto[i + 1]--) this.nasce(b, arma, s, t, true); const j = arma ? 4 : 5; for (b.resto[j] += dt * s.fiamme * f; b.resto[j] >= 1; b.resto[j]--) this.nasce(b, arma, s, t, false, 0, true); }
        const h = arma ? 7 : 6; for (b.resto[h] += dt * s.aria * this.q.aria * folta * k * this.stretta; b.resto[h] >= 1; b.resto[h]--) this.polvere(b, s, g, t, arma);
        const l = b.lampo(t, arma); if (l > 0) while (b.lanci < LAMPO_STELLE * Math.min(1, (t - b.lampoDa) / (LAMPO * 0.45))) { b.lanci++; this.nasce(b, arma, s, t, b.lanci % 3 === 0, 1); }
        if (!arma && s.corna && this.q.fermi) this.fissi(b, s.corna, k, t, c);
        if (!arma || !this.q.fermi || (!s.alone && l <= 0)) continue; for (const f of b.lame) if (siVede(f.m)) this.aloni(b, f, s, g, c, l, k, dt, t);
      }
    }
    this.stretta = chiede > this.q.posti * 0.8 ? (this.q.posti * 0.8) / chiede : 1; // folla: ne hanno tutti un po' meno
    for (const s of this.stelle) {
      const b = s.di; if (!b) continue; const e = (t - s.da) / s.vita, g = s.arma ? b.arma : b.armatura; if (e >= 1 || e < 0 || !segnale(g) || !b.acceso) { s.di = null; continue; }
      if (s.sola) { s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; m0.set(s.x, s.y, s.z); } else if (!b.punto(s.arma, s.punto, m0, s.fiamma)) { s.di = null; continue; }
      if (s.fiamma) { const k = vicinanza(m0.distanceTo(occhio)) * (s.arma ? b.velo : b.veloCorpo), c = TINTE[b.regno][g], su = Math.sin(Math.PI * Math.min(1, e * 1.05)) ** 0.7, l = s.grande * (0.5 + 0.9 * e); tinta.copy(c.vivo).lerp(c.cuore, 0.12 + 0.3 * s.vivo); this.scrivi(m0.x, m0.y - 0.012, m0.z, 0.011 + s.grande * 0.13, tinta, su * k * 0.9, s.vx * 0.12, l, s.vz * 0.12, 3, s.vz * 0.25, 0, s.vx * 0.25, s.vivo); continue; }
      const d = m0.distanceTo(occhio), k = vicinanza(d) * (s.arma ? b.velo : b.veloCorpo), c = TINTE[b.regno][g], apre = s.sola ? Math.min(1, e * 6) * (1 - e) : Math.sin(Math.PI * Math.min(1, e * 1.05)) ** 1.6, lontana = Math.min(s.sola ? 1.4 : 2.1, Math.max(1, d / 5)); // da lontano la stella non rimpicciolisce del tutto: la firma si legge a colpo d'occhio
      tinta.copy(c.cuore).lerp(c.vivo, g === 9 ? (s.vivo > 0.62 ? 0.9 : 0.05) : s.vivo * 0.6); this.scrivi(m0.x, m0.y, m0.z, s.grande * lontana * (0.45 + 0.55 * apre), tinta, apre * k, 0, 0, 0, 0, s.giro + e * 0.35, 0, 0, s.punte);
    }
    this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const b of this.a) b.needsUpdate = true;
  }
  /** per la preparazione iniziale: gli shader si compilano prima di giocare */ mostra(si: boolean) { this.mesh.visible = si; }
  libera() { this.scena.remove(this.mesh); this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
