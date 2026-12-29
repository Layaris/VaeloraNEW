// La scelta dei personaggi attorno al fuoco (docs/01.1): i corpi veri del conto, con l'arma e l'armatura che indossano, e i ceppi vuoti dove può sedersi qualcuno di nuovo.
// Disegna con il disegnatore del gioco (uno solo) finché non si entra; poi libera tutto quello che non serve più.
import * as THREE from 'three';
import type { Fattezze } from '@vaelora/protocol';
import type { Motore } from '../grafica/motore.ts';
import { posaPronta } from '../grafica/pigro.ts';
import { Potenziamenti } from '../effetti/potenziamento.ts';
import { caricaLavori } from '../personaggi/lavori.ts';
import { uniformi } from '../mondo/materiali.ts';
import { vestiRegno } from '../personaggi/regno.ts';
import { lascia, scorta, trattieni, vuotaScorte } from '../grafica/carica.ts';
import { dopo } from '../grafica/dopo.ts';
import { armaturaFine, bagaglio, fineDi } from './bagaglio.ts';
import { creaAccampamento, type Accampamento } from './accampamento.ts';
import type { Corpi } from './corpi.ts';

export interface Seduto { nome: string; classe: string; corpo: 'm' | 'f'; regno: 'solenne' | 'umbrar'; fattezze?: Fattezze; aspetto?: { arma?: string; armatura?: string; piuArma: number; piuArmatura: number; tinta?: string }; coperto?: boolean }
/** un punto sullo schermo, in pixel; `si` = si vede */ export interface Punto { x: number; y: number; si: boolean }
export interface AlFuoco {
  /** chi c'è, dal posto di mezzo verso i lati, e quanti posti liberi si vedono */ mostra(chi: Seduto[], liberi: number): Promise<void>;
  /** chi è scelto (si alza); `vicino`: la camera gli va incontro, altrimenti resta su tutti */ scegli(i: number | null, vicino?: boolean): void;
  /** la parte dello schermo senza pannelli, in pixel: la scena si compone lì */ quadro(r: { x: number; y: number; w: number; h: number }): void;
  tocca(x: number, y: number): { chi: number } | { posto: number } | null;
  pausa(si: boolean): void; libera(tieni?: { classe: string; corpo: string }): void;
}
export interface OpzioniFuoco {
  motore: Motore; corpi: Corpi; /** come arrivano le trame del mondo; senza, si aspetta che le carichi la valle */ strati?: () => Promise<void>;
  /** a ogni fotogramma: dove stanno le teste e i ceppi liberi */ segna?: (teste: Punto[], ceppi: Punto[]) => void; /** la scheda video non ce la fa: si torna alla schermata semplice */ lento?: () => void;
  /** prove e video: il tempo va avanti solo a comando */ manuale?: boolean;
}
interface Corpo { radice: THREE.Object3D; stato(a: 'fermo', v: number): void; aggiorna(dt: number, d: number): void; libera?(): void; impugna?(id?: string): void; indossa?(id?: string, tinta?: string): void; copri?(si: boolean): void; gesto?(id: string): void; alzati?(): void; readonly seduto?: boolean; suolo?: (x: number, z: number) => number; vicino?: number; ossa?: Map<string, THREE.Bone> }
interface Eroe { chi: Seduto; corpo: Corpo; posto: number; inPiedi: boolean; bagliore: ReturnType<Potenziamenti['per']> | null; saluta: number; /** la forma fine della sua armatura, che aspetta di servire */ fini: string[]; /** resta in piedi anche se non è scelto */ sveglio: boolean; /** secondi da quando ha cambiato idea: alzandosi si stacca dal ceppo */ mosso: number }

/** quanto lume davanti al viso, per colore della pelle (interfaccia/aspetti.ts) */ const LUME_PELLE = [0, 0, 0.3, 1];
const MASSIMI = 5, GRADO = Math.PI / 180;
/** gradi attorno al fuoco (0 = in fondo, davanti a chi guarda) e metri dal centro; i primi posti sono quelli di mezzo */
const POSTI = { largo: { gradi: [-7, -41, 37, -74, 73], raggio: [2.45, 2.6, 2.6, 2.72, 2.72] }, stretto: { gradi: [0, -46, 46, -92, 92], raggio: [2.3, 2.0, 2.0, 1.72, 1.72] } } as const;
const molla = (x: number, v: number, meta: number, l: number, dt: number): [number, number] => { const d = x - meta, e = Math.exp(-l * dt), q = (v + d * l) * dt; return [meta + (d + q) * e, (v - q * l) * e]; };

/** le trame le carica la valle, che intanto si prepara: si aspettano, e se non arrivano si rinuncia al fuoco */
async function trame() { for (let i = 0; i < 600; i++) { if (uniformi.uCol.value && uniformi.uRil.value) return; await new Promise((f) => setTimeout(f, 100)); } throw new Error('le trame della valle non arrivano'); }
export async function creaAlFuoco(o: OpzioniFuoco): Promise<AlFuoco> {
  const { motore, corpi } = o, r = motore.renderer, sobrio = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const campo: Accampamento = await creaAccampamento(r, motore.qualita, o.strati ?? trame, sobrio), scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.1, 260);
  scena.add(campo.gruppo); scena.environment = campo.ambiente; scena.environmentIntensity = 0.75;
  const potenziamenti = new Potenziamenti(scena, motore.qualita, r); potenziamenti.altezza = () => 0;
  let eroi: Eroe[] = [], liberi: number[] = [], scelto: number | null = null, daVicino = false, area = { x: 0, y: 0, w: innerWidth, h: innerHeight }, t = 0, vivo = true, fermo = false, giro = 0, ultima = 0, volta = 0, primo = true, disegnati = 0;
  /** dove guarda la camera: posizione, mira e mezza altezza del quadro a un metro (tangente), ognuna con la sua velocità */
  const cam = { p: [0, 1.6, 7, 0, 0.9, -1, 0.3, 0, 0], v: new Array(9).fill(0) as number[] }, v = new THREE.Vector3();
  const stretto = () => area.w / Math.max(1, area.h) < 0.95;
  const posto = (i: number) => { const d = POSTI[stretto() ? 'stretto' : 'largo'], a = d.gradi[i]! * GRADO, q = d.raggio[i]!; const x = Math.sin(a) * q, z = -Math.cos(a) * q; return { x, z, giro: Math.atan2(-x, 0.35 - z) * (stretto() ? 0.62 : i > 2 ? 0.66 : 0.8) }; };
  /** metri dal corpo al centro del suo ceppo */ const SEDILE = 0.24, /** metri di cui chi si alza viene avanti: il piede che nella mossa arretra resta dov'è, e il tallone non finisce nel legno */ STACCO = 0.24;
  const avanti = (e: Eroe) => { if (e.sveglio) return 0; const u = Math.min(1, Math.max(0, (e.mosso - 0.15) / 0.4)), k = u * u * (3 - 2 * u); return STACCO * (e.inPiedi ? k : 1 - k); };
  const metti = (e: Eroe) => { const p = posto(e.posto), q = avanti(e); e.corpo.radice.position.set(p.x + Math.sin(p.giro) * q, 0, p.z + Math.cos(p.giro) * q); e.corpo.radice.rotation.y = p.giro; };
  const disponi = () => { eroi.forEach(metti); /* il ceppo di chi c'è sta un poco dietro il corpo: la posa 'ceppo' siede lì */ campo.posti([...liberi.map((i) => { const p = posto(i); return { ...p, giro: p.giro + i }; }), ...Array.from({ length: eroi.length }, (_, i) => { const p = posto(i), dietro = SEDILE; return { x: p.x - Math.sin(p.giro) * dietro, z: p.z - Math.cos(p.giro) * dietro, giro: p.giro + i * 1.7 }; })]); };

  /** la meta della camera: tutti attorno al fuoco, oppure uno solo */
  const meta = (): number[] => {
    const as = area.w / Math.max(1, area.h), e = scelto !== null && daVicino ? eroi[scelto] : null; let p: THREE.Vector3, m: THREE.Vector3, tan: number;
    if (e) { // di tre quarti, dalla parte del centro: il fuoco resta di lato e gli illumina il viso
      const q = e.corpo.radice.position, a = Math.atan2(-q.x, -q.z), lato = q.x > 0.3 ? 1 : -1, /** a destra ha qualcuno più vicino alla camera: lo si guarda da più in là e più da sinistra, così il vicino resta intero */ conVicino = !stretto() && e.posto === 2 && !!eroi[4];
      const b = a + (conVicino ? -0.2 : lato * (Math.abs(q.x) < 0.3 ? 0.3 : Math.abs(q.x) > 1.6 ? 0.5 : 0.34)), /** metri che si vedono in altezza: lo spadone sulla spalla arriva a 2,25 */ alto = /^spadone/.test(e.chi.aspetto?.arma ?? '') ? 2.45 : conVicino ? 2.3 : 2.0, d = 3.3; m = new THREE.Vector3(q.x, 0.98 + (alto - 2) * 0.35, q.z); p = new THREE.Vector3(q.x + Math.sin(b) * d, 1.42, q.z + Math.cos(b) * d); tan = Math.max(alto / 2, 0.62 / as) / d;
    } else {
      const pochi = eroi.length + liberi.length < 3, w = (stretto() ? 4.35 : pochi ? 4.6 : 7.0) / 2, basso = as > 1.9, h = stretto() ? 1.75 : basso ? 1.5 : 1.28; tan = Math.tan(17 * GRADO); const d = Math.max(h, w / as) / tan; m = new THREE.Vector3(0, stretto() ? 0.75 : basso ? 0.8 : 0.98, -1.1); const su = stretto() ? 15 * GRADO : 10.5 * GRADO; p = new THREE.Vector3(0, m.y + Math.sin(su) * d, m.z + Math.cos(su) * d);
    }
    return [p.x, p.y, p.z, m.x, m.y, m.z, tan, area.x + area.w / 2, area.y + area.h / 2];
  };
  const inquadra = (dt: number) => {
    const g = meta(), l = sobrio || primo ? 1e4 : 3.4; for (let i = 0; i < 9; i++) if (l > 1e3) { cam.p[i] = g[i]!; cam.v[i] = 0; } else [cam.p[i], cam.v[i]] = molla(cam.p[i]!, cam.v[i]!, g[i]!, l, dt) as [number, number]; primo = false;
    const W = innerWidth, H = innerHeight, c = cam.p, onda = sobrio ? 0 : 1; camera.position.set(c[0]! + onda * 0.035 * Math.sin(t * 0.31), c[1]! + onda * 0.018 * Math.sin(t * 0.43 + 1), c[2]!); camera.lookAt(c[3]!, c[4]!, c[5]!);
    camera.aspect = W / H; camera.fov = 2 * Math.atan(c[6]! * H / Math.max(80, area.h)) / GRADO; camera.setViewOffset(W, H, W / 2 - c[7]!, H / 2 - c[8]!, W, H); camera.updateMatrixWorld(true);
  };
  const sullo = (x: number, y: number, z: number, vede = true): Punto => { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, si: vede && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 }; };
  const segna = () => { if (!o.segna) return; o.segna(eroi.map((e) => { const b = e.corpo.ossa?.get('head'), p = b ? v.setFromMatrixPosition(b.matrixWorld).clone() : e.corpo.radice.position.clone().setY(1.6); return sullo(p.x, p.y + 0.34, p.z, e.corpo.radice.visible); }), liberi.map((i) => { const p = posto(i); return sullo(p.x, 0.62, p.z); })); };

  /** da vicino chi finisce tutto sotto il pannello non si disegna: una testa che spunta dietro il titolo sembra uno sbaglio */
  const nascondi = () => { const s = campo.stendardo; s.visible = !daVicino || innerWidth > innerHeight /* dritto finirebbe sotto il titolo */ && ( sullo(s.position.x, 2.6, s.position.z).x > area.x + 20 || area.x < 60); eroi.forEach((e, i) => { const p = e.corpo.radice.position; v.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(0.12).add(p); e.corpo.radice.visible = !daVicino || i === scelto || sullo(v.x, 1.2, v.z).x > area.x - 12; /* guardando il terzo posto, quello di mezzo resterebbe mezzo tagliato dal bordo: o c'è tutto o non c'è */ if (daVicino && i !== scelto && eroi[scelto!]?.posto === 2 && e.corpo.radice.visible) { v.set(-0.32, 0, 0).applyQuaternion(camera.quaternion).add(p); e.corpo.radice.visible = sullo(v.x, 1.2, v.z).x > area.x; } }); };
  /** da vicino un lume piccolo davanti al viso, più forte quanto più scura è la pelle: chi l'ha chiara prende già abbastanza dal fuoco */
  const viso = (e: Eroe | null) => { const o = e?.corpo.ossa?.get('head'); campo.viso.forza = e && o ? LUME_PELLE[e.chi.fattezze?.pelle ?? 0] ?? 0 : 0; if (!o) return; v.setFromMatrixPosition(o.matrixWorld); campo.viso.p.copy(camera.position).sub(v).setY(0).normalize().multiplyScalar(0.55).add(v); campo.viso.p.y += 0.12; };
  function passo(dt: number, disegna = true) {
    t += dt; inquadra(dt); nascondi();
    eroi.forEach((e, i) => {
      const su = i === scelto || e.sveglio; e.mosso += dt; if (su !== e.inPiedi) { e.inPiedi = su; e.mosso = 0; if (su) { e.corpo.alzati?.(); e.saluta = 1.25; } else e.corpo.gesto?.('ceppo'); }
      metti(e);
      if (!e.inPiedi && !e.corpo.seduto) e.corpo.gesto?.('ceppo'); // cambiando arma o armatura il corpo si rialza: si risiede
      if (e.saluta > 0 && (e.saluta -= dt) <= 0 && i === scelto) e.corpo.gesto?.('saluto');
      { /* i due di sinistra posano l'arma dalla parte di dentro: al primo la taglierebbe il bordo, quella del secondo finirebbe dietro la spada del vicino */ const dentro = e.posto === 3 || e.posto === 1, a = dentro || e.posto === 4 ? e.corpo.radice.getObjectByName('arma_accanto') : null; if (a && !a.userData.coppia) { if (dentro && a.position.x < 0) a.position.x = e.posto === 3 ? 0.74 : -a.position.x; else if (!dentro && a.position.x > 0) a.position.x *= -1; } } e.corpo.stato('fermo', 0); e.corpo.aggiorna(dt, camera.position.distanceTo(e.corpo.radice.position)); e.corpo.radice.updateMatrixWorld(true); posaPronta(e.corpo.radice);
    });
    const g = daVicino && scelto !== null ? eroi[scelto]?.corpo.radice.position : null; if (g) campo.chiarore.set(g.x + (camera.position.x - g.x) * 0.4, 1.25, g.z + (camera.position.z - g.z) * 0.4); else campo.chiarore.set(0, 0.55, 0); viso(g ? eroi[scelto!]! : null); campo.scelto(scelto !== null ? eroi[scelto]?.corpo.radice.position ?? null : null, !!g); campo.aggiorna(dt, t, camera); potenziamenti.aggiorna(dt, t, camera); if (!disegna) return; motore.disegna(scena, camera); disegnati++; segna();
  }
  // ------------------------------------------------ il giro dei fotogrammi, e la misura: se anche alleggerendo resta sotto i dodici al secondo si torna alla schermata semplice
  const tempi: number[] = []; let alleggerito = false; const scala = motore.scala;
  const misura = (ms: number) => { if (!o.lento || ms > 1500 || document.hidden) return; tempi.push(ms); if (tempi.length < 45) return; tempi.sort((a, b) => a - b); const m = tempi[22]!; tempi.length = 0; if (m < 84) return; if (!alleggerito) { alleggerito = true; motore.scala = Math.max(0.5, motore.livello.scalaMin * 0.8); motore.misura(); return; } o.lento(); };
  const gira = (ora: number) => { if (!vivo) return; volta = requestAnimationFrame(gira); if (fermo || !eroi.length && !liberi.length) { ultima = ora; return; } const ms = ora - ultima; ultima = ora; misura(ms); passo(Math.min(0.05, ms / 1000)); };
  if (!o.manuale) { ultima = performance.now(); volta = requestAnimationFrame(gira); }
  const togli = (e: Eroe) => { if (e.bagliore) potenziamenti.togli(e.bagliore); scena.remove(e.corpo.radice); e.corpo.libera?.(); };

  let completo: Promise<void> = Promise.resolve();
  const LAVORI = '/modelli/personaggi/guerriero_mosse_mestieri.glb'; let smetti = new AbortController(), rifinisce: { e: Eroe; ferma: AbortController } | null = null;
  /** le forme fini di chi non gioca adesso aspettano: partono se quel corpo si incontra nel mondo */
  const rimanda = (e: Eroe) => { const fini = [...e.fini]; corpi.rimanda(e.chi.classe, e.chi.corpo, fini.length ? async () => { fini.forEach(lascia); } : undefined); };
  /** chi è scelto e si guarda da vicino prende la forma più fine; se si cambia idea prima che arrivi si smette di scaricarla */
  const fine = () => {
    const e = daVicino && scelto !== null ? eroi[scelto] : null; if (rifinisce && rifinisce.e !== e) { rifinisce.ferma.abort(); rifinisce = null; } if (!e || rifinisce || motore.qualita === 'bassa') return; const ferma = new AbortController(); rifinisce = { e, ferma };
    void scorta([fineDi(e.chi.classe, e.chi.corpo), ...e.fini], ferma.signal).then(() => { if (!vivo || ferma.signal.aborted) return; e.fini.forEach(lascia); e.fini = []; return corpi.daVicino(e.chi.classe, e.chi.corpo); }).catch((q) => { if (!ferma.signal.aborted) console.error('fuoco', q); });
  };
  const api: AlFuoco & { readonly completo: Promise<void>; passo(dt: number, disegna?: boolean): void; scena: THREE.Scene; camera: THREE.Camera } = {
    async mostra(chi, quanti) {
      const n = ++giro, qui = () => vivo && n === giro; chi = chi.slice(0, MASSIMI); eroi.forEach(togli); eroi = []; eroi.length = chi.length; liberi = Array.from({ length: Math.max(0, Math.min(quanti, MASSIMI - chi.length)) }, (_, k) => chi.length + k); scelto = null; daVicino = false; primo = true; disponi();
      smetti.abort(); smetti = new AbortController(); const via = smetti.signal;
      const siede = async (i: number) => {
        const c = chi[i]!, solo = i > 0; // il primo è chi ha giocato per ultimo: serve intero, tanto di solito si entra con lui. Degli altri arriva solo la forma leggera, e la fine quando li si sceglie
        if (solo) { await scorta([...bagaglio(c.classe, c.corpo, c.aspetto?.arma, c.aspetto?.armatura), LAVORI], via).catch((e) => { if (!via.aborted) console.warn('fuoco', e); }); if (!qui()) return; }
        const fini = motore.qualita !== 'bassa' ? armaturaFine(c.classe, c.corpo, c.aspetto?.armatura).filter(trattieni) : []; await Promise.all([corpi.carica(c.classe, c.corpo, c.aspetto?.arma), solo ? caricaLavori().catch(() => null) : null]); if (!qui()) return; const corpo = corpi.pronto(c.classe, c.corpo, c.fattezze) as Corpo | null; if (!corpo) return; corpo.suolo = () => 0; corpo.vicino = motore.qualita === 'bassa' ? 1 : 0;
        if (c.regno === 'umbrar') vestiRegno(corpo.radice, 'umbrar'); if (c.aspetto) { corpo.impugna?.(c.aspetto.arma ?? 'mano'); corpo.indossa?.(c.aspetto.armatura, c.aspetto.tinta); } if (c.coperto) corpo.copri?.(true);
        const forte = Math.max(c.aspetto?.piuArma ?? 0, c.aspetto?.piuArmatura ?? 0) > 0, bagliore = forte ? potenziamenti.per(corpo as never, c.regno, false) : null, sveglio = false, su = sveglio || i === scelto; bagliore?.imposta(c.aspetto, c.regno);
        if (!su) corpo.gesto?.('ceppo'); for (let k = 0; k < 24; k++) { corpo.stato('fermo', 0); corpo.aggiorna(1 / 15, 5); } // si comincia già seduti
        const e: Eroe = { chi: c, corpo, posto: i, inPiedi: su, bagliore, saluta: 0, sveglio, fini, mosso: 9 }; eroi[i] = e; if (solo) rimanda(e); disponi(); await motore.prepara(corpo.radice, scena, camera).catch((q) => console.error('fuoco', q)); if (!qui()) return; scena.add(corpo.radice); fine(); tempi.length = 0;
      };
      scelto = chi.length ? 0 : null;
      if (chi.length) await siede(0); if (!qui()) return; inquadra(0); await motore.prepara(scena, scena, camera).catch((e) => console.error('fuoco', e)); tempi.length = 0; scelto = null;
      // chi ha giocato per ultimo c'è subito e si può già entrare; gli altri arrivano uno alla volta, prima chi viene scelto
      completo = (async () => { for (let k = 0; chi.length > 1 && qui() && (k < 12 || (!o.manuale && disegnati < 12)); k++) await new Promise((f) => setTimeout(f, 100)); const manca = new Set(chi.keys()); manca.delete(0); while (manca.size && qui()) { await new Promise((f) => setTimeout(f, 60)); const i = scelto !== null && manca.has(scelto) ? scelto : [...manca][0]!; manca.delete(i); await siede(i).catch((e) => console.error('fuoco', e)); } })();
    },
    scegli(i, vicino = true) { scelto = i !== null && i < eroi.length ? i : null; daVicino = vicino && scelto !== null; const e = daVicino ? eroi[scelto!] : null; if (e?.inPiedi) e.saluta = 0.5; fine(); },
    quadro(q) { const era = stretto(); area = q; if (era !== stretto()) { disponi(); primo = true; } },
    tocca(x, y) { // capsule attorno ai corpi: si prende anche con un dito grosso
      const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera); let dove: { chi: number } | { posto: number } | null = null, d0 = 1e9; const a = new THREE.Vector3(), b = new THREE.Vector3(), prova = (px: number, pz: number, alto: number, largo: number, chi: { chi: number } | { posto: number }) => { const k = ray.ray.distanceSqToSegment(a.set(px, 0.15, pz), b.set(px, alto, pz), v); const d = v.distanceTo(ray.ray.origin); if (k < largo * largo && d < d0) { d0 = d; dove = chi; } };
      eroi.forEach((e, i) => { const p = e.corpo.radice.position; prova(p.x, p.z, e.inPiedi ? 1.65 : 0.95, 0.42, { chi: i }); }); liberi.forEach((i, k) => { const p = posto(i); prova(p.x, p.z, 0.5, 0.45, { posto: k }); }); return dove;
    },
    pausa(si) { fermo = si; tempi.length = 0; },
    libera(tieni) {
      if (!vivo) return; vivo = false; cancelAnimationFrame(volta); smetti.abort(); rifinisce?.ferma.abort(); vuotaScorte(); eroi.forEach((e) => { if (tieni?.classe === e.chi.classe && tieni.corpo === e.chi.corpo) { const { fini } = e; if (fini.length) dopo(async () => { fini.forEach(lascia); }); /* anche la sua forma da vicino arriva a gioco avviato */ } else { rimanda(e); /* l'armatura può prendere le immagini dal file dell'altro corpo: quello si sblocca anche incontrando lui, o se si gioca con lui */ const altro = e.chi.corpo === 'm' ? 'f' : 'm', suoi = armaturaFine(e.chi.classe, altro, e.chi.aspetto?.armatura), prestati = e.fini.filter((p) => suoi.includes(p)); if (prestati.length) corpi.incontrando(e.chi.classe, altro, async () => { prestati.forEach(lascia); }); } }); if (tieni) void corpi.carica(tieni.classe, tieni.corpo); const via = new Set<THREE.BufferGeometry | THREE.Texture>(), resta = new Set<unknown>(); motore.scala = scala; if (alleggerito) motore.misura();
      // i corpi di chi non gioca adesso lasciano la scheda video; se poi si incontrano nel mondo tornano da soli
      eroi.forEach((e) => { const suo = tieni?.classe === e.chi.classe && tieni.corpo === e.chi.corpo; e.corpo.radice.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; const s = suo ? resta : via; s.add(m.geometry); const w = m.material as THREE.MeshStandardMaterial; for (const x of [w.map, w.normalMap, w.roughnessMap, w.metalnessMap, w.aoMap, w.emissiveMap]) if (x) s.add(x); }); });
      eroi.forEach(togli); eroi = []; liberi = []; for (const x of via) if (!resta.has(x)) x.dispose(); potenziamenti.libera(); campo.libera(); scena.environment = null; scena.clear(); r.renderLists.dispose();
    },
    passo, scena, camera, get completo() { return completo; },
  };
  return api;
}
