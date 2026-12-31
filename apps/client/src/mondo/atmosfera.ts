// Ora del giorno e tempo che fa: qui si decide come cambiano sole, luna, cielo, foschia, luci riempitive e bagnato. L'orologio è in @vaelora/mappe (ora.ts), uguale per tutti.
// A mezzogiorno col sereno tutto resta com'era: ogni luce qui sotto è scritta come differenza da quel momento.
import { type Calma, EVENTO_CALMA, LAMPO_TENUE } from '../interfaccia/calma.ts';
import * as THREE from 'three';
import { CIELI, crepuscoloDi, notteDi, oraDi, TEMPI, tempoDi, type Cielo, type Tempo } from '@vaelora/mappe';
import { COL_CIELO } from './cielo.ts';
import { DIR_SOLE, uniformi } from './materiali.ts';

// Bordo di luna su personaggi e mostri (docs/07 §7.6): la luce riempitiva di notte è molto più azzurra che rossa, e da questo il materiale capisce che è notte. Di giorno il conto dà zero.
// Da vicino (meno di trentasei metri) c'è anche un filo di luce dalla parte di chi guarda, senza ombra e solo sui corpi: un eroe vestito di scuro e un lupo nero sotto gli alberi si perdevano (30/12). Costa un conto, non un disegno.
// Segue la forma e non la trama, e su ciò che è scuro quasi non c'è: bianco e uguale dappertutto era un contorno da fumetto.
// Vale per tutti i materiali veri tranne quelli del mondo, che dichiarano MONDO.
// Un fuoco acceso addosso all'eroe sta a mezzo metro dal suo petto: la luce, che cresce avvicinandosi, lo faceva diventare bianco come una lampada (turbine del Guerriero, 30/12). Oltre una certa forza non cresce più: sui corpi arriva al massimo quanto il sole, sul terreno un po' di più.
{ const riga = 'light.visible = ( light.color != vec3( 0.0 ) );', pezzo = THREE.ShaderChunk.lights_pars_begin, da = pezzo.indexOf('void getPointLightInfo'), i = pezzo.indexOf(riga, da); if (da < 0 || i < 0) throw new Error('Luci di three.js cambiate: non trovo getPointLightInfo');
  THREE.ShaderChunk.lights_pars_begin = pezzo.slice(0, i) + `{ float forte = max( light.color.r, max( light.color.g, light.color.b ) );
#ifdef MONDO
		light.color *= 14.0 / ( 14.0 + forte );
#else
		light.color *= 4.5 / ( 4.5 + forte );
#endif
		}
		` + pezzo.slice(i); }
/** l'altezza della terra sotto l'eroe: un elenco e non un numero, così ogni materiale tiene lo stesso e basta scriverlo qui */ const PIEDE = new Float32Array(1);
for (const k of ['standard', 'physical'] as const) (THREE.ShaderLib[k].uniforms as Record<string, THREE.IUniform>).uPiede = { value: PIEDE };
THREE.ShaderChunk.lights_pars_begin += `
#if defined(STANDARD) && !defined(MONDO)
uniform float uPiede[1];
#endif
`;
// La luna sta da una parte sola: il bordo si accende solo da quel lato. Sotto il ginocchio cala ma non si spegne: tutto acceso faceva gesso, tutto spento faceva sparire le gambe nell'erba, soprattutto sul telefono (30/12).
THREE.ShaderChunk.opaque_fragment = `#if defined(STANDARD) && !defined(MONDO)
{ float nt=1.22*max(0.,ambientLightColor.b-1.5*ambientLightColor.r); if(nt>.001){ float fr=saturate(dot(nonPerturbedNormal,normalize(vViewPosition))), orl=pow(1.-fr,2.7), vic=1.-smoothstep(26.,64.,length(vViewPosition)), al=dot(diffuseColor.rgb,vec3(.3,.5,.2)); vec3 su=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; float hp=cameraPosition.y-dot(su,vViewPosition)-uPiede[0], gin=mix(1.,mix(.85,1.,smoothstep(.15,.70,hp)),vic), luna=.5;
#if NUM_DIR_LIGHTS > 0
luna=smoothstep(-.05,.60,dot(nonPerturbedNormal,directionalLights[0].direction));
#endif
outgoingLight+=nt*(vec3(.24,.38,.64)*(mix(.20,.50,vic)+.46*sqrt(al))*orl*luna*mix(.7,1.,gin)+mix(1.18,1.,smoothstep(.35,1.05,hp))*(diffuseColor.rgb*vec3(.30,.36,.49)*mix(.62,2.0,luna)+vic*sqrt(fr)*(.28+1.45*luna)*(diffuseColor.rgb*vec3(.52,.62,.82)/(1.+3.*al)+vec3(.0125,.0180,.0285)))); float lu=dot(outgoingLight,vec3(.2126,.7152,.0722)); outgoingLight=mix(outgoingLight,lu*vec3(.74,1.,1.36),.50*min(1.,nt*2.2)*(1.-smoothstep(.12,.50,lu))); /* la luna raffredda anche pelle e stoffa: a colori pieni gli eroi parevano illuminati di giorno. Chi sta accanto a un fuoco resta caldo */ } }
#endif
` + THREE.ShaderChunk.opaque_fragment;

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b), lis = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp;
const NOTTE = { alto: C(0.0070, 0.0165, 0.054), mezzo: C(0.016, 0.038, 0.104), basso: C(0.050, 0.096, 0.190), luce: C(0.245, 0.340, 0.50), foschia: C(0.0140, 0.0350, 0.0890), verso: C(0.032, 0.064, 0.130), sole: C(0.31, 0.53, 0.95), ambiente: C(0.20, 0.38, 0.92) };
const SERA = { alto: C(0.060, 0.095, 0.28), mezzo: C(0.255, 0.215, 0.37), basso: C(0.92, 0.47, 0.27), luce: C(0.86, 0.66, 0.60), foschia: C(0.215, 0.15, 0.20), verso: C(0.62, 0.29, 0.15), sole: C(1, 0.44, 0.17), ambiente: C(1, 0.66, 0.62) };
/** dove sta la luna: fissa, a nord-ovest sopra il portale, così si vede uscendo dal Borgo; bassa, perché la luce radente disegna le forme */ const LUNA = new THREE.Vector3(-0.42, 0.46, -0.68).normalize(), GIRO0 = Math.atan2(DIR_SOLE.x, DIR_SOLE.z), ALTO0 = Math.asin(DIR_SOLE.y);

/** Da dove viene la luce a quest'ora: il sole nasce sopra la Gola delle Braci, a mezzogiorno è dov'era sempre stato, tramonta sul lago; di notte c'è la luna. */
export function direzioneLuce(ora: number, v: THREE.Vector3): THREE.Vector3 {
  if (ora >= 19.75 || ora < 5.35) return v.copy(LUNA);
  const k = THREE.MathUtils.clamp((ora - 12.5) / 7.25, -1, 1), giro = GIRO0 - (k < 0 ? k * 0.75 : 2.45 * Math.pow(k, 1.4)), alto = mix(ALTO0, 0.20, Math.pow(Math.abs(k), 2.6));
  return v.set(Math.sin(giro) * Math.cos(alto), Math.sin(alto), Math.cos(giro) * Math.cos(alto));
}

export interface Atmosfera {
  /** ora del giorno di Vaelora, 0..24 */ ora: number; tempo: Tempo; cielo: Cielo; notte: number; /** 0..1, un lampo adesso */ lampo: number; /** secondi da adesso al prossimo tuono, -1 se non c'è */ tuono: number;
  /** moltiplicatori per le luci della scena */ luci: { sole: number; coloreSole: THREE.Color; quantoSole: number; ambiente: number; chiarore: number; coloreChiarore: THREE.Color; quantoChiarore: number };
  /** vero quando la luce si è spostata: vanno rifatti gli assi dell'ombra */
  aggiorna(dt: number, aria: { foschia: THREE.Color; verso: THREE.Color; bruma: THREE.Vector4; densita: number }): boolean;
}

/** Nelle foto, nei copioni e nelle misure è sempre mezzogiorno col sereno, a meno che non si chieda altro: ?ora=21 ?tempo=pioggia ?giorno=20 (secondi per un giorno intero). */
export function creaAtmosfera(cielo: THREE.Mesh, scena: THREE.Scene, domanda = new URLSearchParams(location.search)): Atmosfera {
  const u = (cielo.material as THREE.ShaderMaterial).uniforms, fissa = ['manuale', 'copione', 'cam', 'luogo', 'bersagli', 'scena'].some((k) => domanda.has(k)) || domanda.get('interfaccia') === '0' || domanda.get('partita') === '0';
  let oraV = domanda.get('ora'), tempoV = domanda.get('tempo') as Tempo | null; const giorno = Number(domanda.get('giorno') ?? 0); let corre = 0, bagnato = -1, prossimo = 4, da = 9, forza = 0; const voglio = new THREE.Vector3(), nebbia = C(0, 0, 0), nebbiaScena = new THREE.FogExp2(0x9aa4b0, 0); scena.fog = nebbiaScena;
  const mescola = (d: THREE.Color, g: THREE.Color, chi: 'alto' | 'mezzo' | 'basso' | 'luce' | 'foschia' | 'verso' | 'sole' | 'ambiente', n: number, k: number) => d.copy(g).lerp(SERA[chi], k).lerp(NOTTE[chi], n);
  /** meno lampi, scelto nelle Impostazioni: il temporale resta, il guizzo quasi non si vede */ let pochi = false; globalThis.addEventListener?.(EVENTO_CALMA, (e) => { pochi = (e as CustomEvent<Calma>).detail.lampi; });
  const BIANCO = C(1, 1, 1), grigio = C(0, 0, 0), m: Atmosfera = {
    ora: 12, tempo: 'sereno', cielo: { ...CIELI.sereno }, notte: 0, lampo: 0, tuono: -1, luci: { sole: 1, coloreSole: C(1, 1, 1), quantoSole: 0, ambiente: 1, chiarore: 1, coloreChiarore: C(1, 1, 1), quantoChiarore: 0 },
    aggiorna(dt, aria) {
      corre += dt; PIEDE[0] = uniformi.uGiocatore.value.y; const ms = Date.now(); if (fissa) { const p = window as unknown as { ORA?: number; TEMPO?: Tempo }; if (p.ORA !== undefined) oraV = String(p.ORA); if (p.TEMPO) tempoV = p.TEMPO; } // le foto cambiano ora senza ricaricare
      m.ora = giorno > 0 ? ((Number(oraV ?? 12) + corre * 24 / giorno) % 24) : oraV !== null ? Number(oraV) % 24 : fissa ? 12.5 : oraDi(ms);
      if (tempoV && TEMPI.includes(tempoV)) { m.tempo = tempoV; Object.assign(m.cielo, CIELI[tempoV]); } else if (!fissa) { const t = tempoDi(ms); m.tempo = t.tempo; Object.assign(m.cielo, t.cielo); }
      const N = m.notte = notteDi(m.ora), K = crepuscoloDi(m.ora), { coperto: G, pioggia: P, nebbia: B, temporale: T } = m.cielo, L = m.luci;
      // lampi: due guizzi ravvicinati, mai più di uno ogni dieci secondi e mai pieni (chi è sensibile alle luci deve poter giocare)
      m.tuono = m.tuono > 0 ? m.tuono - dt : -1; if (T > 0.6 && (prossimo -= dt) < 0) { prossimo = 11 + Math.random() * 16; da = 0; forza = 0.45 + Math.random() * 0.55; m.tuono = 0.5 + Math.random() * 2.6; } da += dt; const guizzo = (t: number, d: number) => (t < 0 ? 0 : Math.exp(-t / d)); m.lampo = da < 1.5 ? forza * (pochi ? LAMPO_TENUE : 1) * Math.max(guizzo(da, 0.09), 0.7 * guizzo(da - 0.17, 0.16)) : 0;
      // si asciuga molto più piano di come si bagna
      if (bagnato < 0) bagnato = P; bagnato += (Math.min(1, P * 1.35) - bagnato) * (1 - Math.exp(-dt / (P > bagnato ? 14 : 70)));
      uniformi.uNotte.value = N; uniformi.uCrep.value = K * (1 - 0.8 * G); uniformi.uCoperto.value = G; uniformi.uPioggia.value = P; uniformi.uBagnato.value = bagnato;
      mescola(uniformi.uLuce.value, BIANCO, 'luce', N, K * (1 - G)).multiplyScalar((1 - 0.16 * G) * (1 - 0.12 * P - 0.20 * T)); uniformi.uLuce.value.r += m.lampo * 0.55; uniformi.uLuce.value.g += m.lampo * 0.62; uniformi.uLuce.value.b += m.lampo * 0.75;
      const Ks = K * (1 - 0.75 * G); for (const c of ['alto', 'mezzo', 'basso'] as const) mescola(u[c].value, COL_CIELO[c], c, N, Ks);
      // la foschia tiene la tinta del posto (cedri verdi, Gola calda) e prende quella dell'ora
      const F = uniformi.uFoschia.value, S = uniformi.uFoschiaSole.value; F.copy(aria.foschia).lerp(SERA.foschia, Ks * 0.75).lerp(NOTTE.foschia, N * 0.93); S.copy(aria.verso).lerp(SERA.verso, Ks * 0.85).lerp(NOTTE.verso, N * 0.93);
      if (G > 0) { const l = 0.24 * (1 - 0.9 * N) + 0.045 * N; grigio.setRGB(l * 0.86, l * 0.98, l * 1.16); F.lerp(grigio, 0.62 * G); S.lerp(grigio, 0.72 * G); } uniformi.uDensita.value = aria.densita * (1 + 0.5 * G + 1.2 * P); const l3 = uniformi.uLuce.value, b = uniformi.uBruma.value.copy(aria.bruma); b.x *= mix(l3.r, 1, 0.12 * (1 - N)); b.y *= mix(l3.g, 1, 0.12 * (1 - N)); b.z *= mix(l3.b, 1, 0.12 * (1 - N)); b.w = Math.min(0.85, b.w * (1 + 0.35 * N));
      nebbia.setRGB(0.40, 0.445, 0.49).lerp(SERA.basso, Ks * 0.4).multiply(l3).multiplyScalar(1 + 0.35 * N); const fitta = 0.0215 * Math.pow(B, 0.72) + 0.0015 * P; uniformi.uNebbia.value.set(nebbia.r, nebbia.g, nebbia.b, fitta); nebbiaScena.color.copy(nebbia); nebbiaScena.density = fitta;
      // luci vere: il sole cala e si arrossa, si spegne, e sale la luna
      const alSole = lis(m.ora, 5.4, 7.4) * (1 - lis(m.ora, 18.2, 19.7)), allaLuna = m.ora > 12 ? lis(m.ora, 19.8, 20.8) : 1 - lis(m.ora, 4.6, 5.3), luna = m.ora >= 19.75 || m.ora < 5.35;
      L.sole = luna ? 0.86 * allaLuna * (1 - 0.62 * G) : mix(alSole, 1, 0.0) * (1 - 0.80 * G) * (1 - 0.6 * B); L.coloreSole.copy(luna ? NOTTE.sole : SERA.sole); L.quantoSole = luna ? 1 : K; if (!luna && G > 0) L.quantoSole *= 1 - 0.6 * G;
      L.ambiente = mix(1, 0.84, K) * mix(1, 0.56 / mix(1, 0.84, K), N) * (1 + 0.10 * G * (1 - N)) * (1 - 0.14 * P - 0.22 * T) + m.lampo * 1.1; L.coloreChiarore.copy(K > N ? SERA.ambiente : NOTTE.ambiente); L.quantoChiarore = Math.max(N, K * 0.8); L.chiarore = mix(1, 0.74, N) * (1 + 0.45 * G * (1 - N)) * (1 - 0.15 * P - 0.2 * T);
      direzioneLuce(m.ora, voglio); if (voglio.distanceToSquared(DIR_SOLE) < 5e-6) return false; DIR_SOLE.copy(voglio); return true; // si muove a scatti di un ottavo di grado: meno di un punto dell'ombra, l'occhio non li vede
    },
  }; return m;
}
