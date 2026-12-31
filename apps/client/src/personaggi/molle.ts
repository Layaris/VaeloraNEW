// Movimento secondario: teli, falde, capi della corda e ciuffi sono catene di ossa seguite da punti con molla, peso e vento.
// Passi fissi da 1/60, quindi il risultato non dipende dai fotogrammi al secondo. Gli urti sono capsule su cosce, polpacci e busto.
import * as THREE from 'three';

interface Taratura { molla: number; freno: number; peso: number; vento: number; raggio: number; sbalzo: number }
const TIPI: [RegExp, Taratura][] = [
  [/^falda/, { molla: 0.085, freno: 0.82, peso: 0.4, vento: 0.35, raggio: 0.0001, sbalzo: 6 }],
  [/^capelli_coda/, { molla: 0.060, freno: 0.94, peso: 1.1, vento: 0.7, raggio: 0.030, sbalzo: 0 }],      // la coda lunga delle donne: tre ossa in fila
  [/^capelli_nuca/, { molla: 0.09, freno: 0.80, peso: 0.45, vento: 0.5, raggio: 0, sbalzo: 0 }],
  [/^capelli/, { molla: 0.22, freno: 0.80, peso: 0.05, vento: 0.5, raggio: 0, sbalzo: 0 }],
  [/^capo/, { molla: 0.02, freno: 0.95, peso: 1, vento: 0.5, raggio: 0.03, sbalzo: 0 }],
  [/^strac/, { molla: 0.028, freno: 0.93, peso: 1.1, vento: 1.2, raggio: 0.02, sbalzo: 1.5 }],
  [/./, { molla: 0.038, freno: 0.925, peso: 1.2, vento: 0.9, raggio: 0.02, sbalzo: 2 }],
];
/** Quanto un osso di stoffa può allontanarsi dalla direzione che ha a riposo sul corpo, radianti: poco all'attacco, di più verso la punta. Il freno è dolce, non un fermo: la stoffa rallenta avvicinandosi al limite. */
const APRE = [0.36, 0.46, 0.55, 0.62];
/** Ritardo verso la punta: la molla di ogni osso è più lenta di quella che lo regge, così un telo si piega ad arco invece di restare dritto come una tavola. */
const CODA = [0.75, 1.0, 1.2, 1.2];
const RITARDO = [1, 0.55, 0.36, 0.28];
/** I capelli sciolti e il ciuffo hanno un osso corto (dieci centimetri): l'aria della corsa lo spingeva più in là della sua lunghezza e la chioma girava attorno alla nuca come un'elica. Quanto possono scostarsi, radianti, e quanta aria prendono. */
const CIOCCHE: Record<string, number> = { capelli_nuca: 0.62, capelli_ciuffo: 0.20 }, ARIA = 0.30;
const STOFFA = /^(falda|tab_|str_|blu_|rosso|strac)/;
interface Punto { osso: THREE.Bone; padre: number; /** angolo massimo dal riposo, radianti; 0 = libero */ apre: number; /** osso del corpo che regge la catena, e direzione di riposo vista da lui */ reggi: THREE.Bone; fila: THREE.Quaternion; dritto: THREE.Vector3; tar: Taratura; asse: THREE.Vector3; lung: number; /** seduti: quanto segue la coscia e quanto il polpaccio, e di quale gamba (0 tutte e due) */ stesa: [number, number, number]; riposoQ: THREE.Quaternion; riposoP: THREE.Vector3; p: THREE.Vector3; v: THREE.Vector3; prima?: THREE.Vector3; fase: number; lim: number[] }
/** un telo lungo di dietro: quanto scende la stoffa, le gambe che lo spingono o i teli che segue, e l'angolo di adesso */ interface Telo { lungo: number; gambe: number[]; di?: Telo[]; quota: number; su: number }
interface Capsula { a: THREE.Bone; b: THREE.Bone; ra: number; rb: number; pa: THREE.Vector3; pb: THREE.Vector3 }
/** Un telo della pesante del Guerriero: da che parte sta (1 dietro, -1 davanti), quanto è lungo il tratto di ogni osso, quanto è grosso il calzone che lo spinge, quanto conta lo stinco, fin dove si alza ogni tratto, quanto ogni tratto ricade a piombo invece di seguire quello che lo regge, e quanto lo tira l'aria della corsa. */
interface Panno { verso: number; lungo: number[]; largo: number; cede: number; tetto: number[]; piombo: number[]; aria: number[]; /** quanto ogni tratto si torce mentre si cammina e si corre: di profilo un telo che non si torce mai è un nastro di taglio (diciottesimo giro) */ torce: number[] }
const PANNI: Record<string, Panno> = {
  rosso: { verso: 1, lungo: [0.18, 0.21, 0.36], largo: 0.115, cede: 0.6, tetto: [0.75, 0.95, 0.9], piombo: [0, 0.55, 0.75], aria: [0.1, 0.25, 0.45], torce: [0.25, 0.75, 0.70] },
  tab_a: { verso: -1, lungo: [0.15, 0.19, 0.19, 0.24], largo: 0.115, cede: 0.5, tetto: [0.55, 0.7, 0.6, 0.5], piombo: [0, 0.5, 0.7, 0.8], aria: [0, -0.15, -0.3, -0.45], torce: [0.2, 0.45, 0.45, 0.35] },
};
const SECONDARIE = /^(falda|tab_|str_|blu_|rosso|strac|capo|capelli)/;
const PASSO = 1 / 60;
/** quanta parte della capsula è gamba vera (il resto è aria per la stoffa), e fin dove il tallone può alzare il telo di dietro, radianti */ const PELLE = 0.55, ALZA = 1.35;
/** quanta parte della corsa l'aria attorno alla stoffa fa insieme al personaggio: il resto la trascina indietro. A 0 i teli si alzano quasi orizzontali e si gonfiano. */
const SCIA = 0.72;
/** Il grembo di chi siede: i teli davanti e di fianco si posano sulle cosce e oltre il ginocchio scendono con le gambe. */
const stesa = (n: string): [number, number, number] => { const m = /^(tab_a|falda|rosso)_(\d)(?:_([lr]))?$/.exec(n); if (!m) return [0, 0, 0]; const l = m[3] === 'l' ? 1 : m[3] === 'r' ? -1 : 0, i = +m[2]!; return m[1] === 'falda' ? (i === 1 ? [0.92, 0, l] : [0.05, 0.92, l]) : i < 4 ? [0.95, 0, 0] : [0, 0.95, 0]; };
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), testa = new THREE.Vector3(), meta = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), s = new THREE.Vector3(), dir = new THREE.Vector3(), gamba = new THREE.Vector3();
const s2 = new THREE.Vector3(), d2 = new THREE.Vector3(); let quota = 0; const MANTO = /^(blu|rosso|strac)_/;
/** il punto del mezzo della capsula più vicino a p; a che altezza sta resta in `quota` */ const vicino = (c: Capsula, p: THREE.Vector3, a: THREE.Vector3) => { s2.copy(c.pb).sub(c.pa); quota = THREE.MathUtils.clamp(a.copy(p).sub(c.pa).dot(s2) / s2.lengthSq(), 0, 1); return a.copy(c.pa).addScaledVector(s2, quota); };

export class Molle {
  private punti: Punto[] = []; private capsule: Capsula[] = []; private resto = 0; private t = Math.random() * 20; private fermo = true; private corsa = new THREE.Vector3(); private prima = new THREE.Vector3(); private ora = new THREE.Vector3();
  private radici = new Map<THREE.Bone, { q: THREE.Quaternion; p: THREE.Vector3; s: THREE.Vector3 }>();
  private bacino = { y: 0, v: 0, a: 0, osso: null as THREE.Bone | null, p: new THREE.Vector3() };
  /** i teli lunghi di dietro: correndo il tallone sale e li solleva, come succede a una gonna vera. Prima il polpaccio li bucava a metà */ private dietro = new Map<Punto, Telo>(); private indietro = new THREE.Vector3(0, 0, -1);
  constructor(private radice: THREE.Object3D, ossa: Map<string, THREE.Bone>, /** porta un mantello lungo e leggero sulla schiena (l'Eclissario): correndo l'aria lo alza e ondeggia, invece di restare appeso come un grembiule di cuoio */ private manto = false) {
    const indice = new Map<THREE.Object3D, number>();
    radice.traverse((o) => {
      if (!(o as THREE.Bone).isBone || !SECONDARIE.test(o.name)) return;
      const osso = o as THREE.Bone; const figlio = osso.children.find((c) => (c as THREE.Bone).isBone);
      const asse = figlio ? figlio.position.clone() : new THREE.Vector3(0, osso.position.length() > 0.02 && indice.has(osso.parent!) ? osso.position.length() : 0.1, 0);
      const lung = asse.length(); indice.set(osso, this.punti.length); let n = 0; for (let g = osso.parent; g && indice.has(g); g = g.parent) n++;
      const t = TIPI.find(([r]) => r.test(osso.name))![1], stoffa = STOFFA.test(osso.name), lunga = stoffa || /^capelli_coda/.test(osso.name), k = Math.min(n, 3);
      this.punti.push({ osso, padre: indice.get(osso.parent!) ?? -1, apre: stoffa ? APRE[k] * (manto && MANTO.test(osso.name) ? 1.55 : 1) : lunga ? CODA[k] : CIOCCHE[osso.name] ?? 0, reggi: osso.parent as THREE.Bone, fila: new THREE.Quaternion(), dritto: new THREE.Vector3(), tar: lunga ? { ...t, molla: t.molla * RITARDO[k] } : t, asse: asse.normalize(), lung, stesa: stesa(osso.name), riposoQ: osso.quaternion.clone(), riposoP: osso.position.clone(), p: new THREE.Vector3(), v: new THREE.Vector3(), fase: this.punti.length * 0.7, lim: [] });
      const su = this.punti[this.punti[this.punti.length - 1].padre], io = this.punti[this.punti.length - 1]; if (su) { io.reggi = su.reggi; io.fila.copy(su.fila); } io.fila.multiply(io.riposoQ); io.dritto.copy(io.asse).applyQuaternion(io.fila);
      const g = osso.parent as THREE.Bone; if (!indice.has(g) && !this.radici.has(g)) this.radici.set(g, { q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3() });
    });
    const c = (a: string, b: string, ra: number, rb: number) => { const x = ossa.get(a), y = ossa.get(b); if (x && y) this.capsule.push({ a: x, b: y, ra, rb, pa: new THREE.Vector3(), pb: new THREE.Vector3() }); };
    this.bacino.osso = ossa.get('pelvis') ?? null;
    for (const l of ['l', 'r']) { c('thigh_' + l, 'calf_' + l, 0.135, 0.142); c('calf_' + l, 'foot_' + l, 0.120, 0.075); }
    if (ossa.has('capelli_coda_1')) c('spine_02', 'neck_01', 0.105, 0.075);      // la coda batte sulla schiena, non ci entra
    // a riposo un telo può già stare dentro la capsula (le falde poggiano sulla coscia): la capsula per lui è larga al massimo quanto a riposo, così non lo gonfia mai
    radice.updateMatrixWorld(true); const scala = radice.getWorldScale(s).x || 1;
    for (const c of this.capsule) { c.pa.setFromMatrixPosition(c.a.matrixWorld); c.pb.setFromMatrixPosition(c.b.matrixWorld); }
    for (const k of this.punti) { meta.copy(k.asse).multiplyScalar(k.lung); k.osso.localToWorld(meta); k.lim = this.capsule.map((c) => { d.copy(c.pb).sub(c.pa); const u = THREE.MathUtils.clamp(e.copy(meta).sub(c.pa).dot(d) / d.lengthSq(), 0, 1); return e.copy(c.pa).addScaledVector(d, u).distanceTo(meta) * 0.97 / scala; }); }
    // la coda legata alla nuca è un osso solo e la ciocca scende mezzo metro sotto: girando la testa in corsa attraversava il collo e spuntava dalla gola. Si guarda in quattro punti della sua lunghezza
    { const k = this.punti.find((q) => q.osso.name === 'capelli_nuca'), lunga = k ? lunghezze(radice).get('capelli_nuca') ?? 0 : 0, tratti: [string, string, number, number][] = [['spine_03', 'neck_01', 0.125, 0.085], ['neck_01', 'head', 0.080, 0.075]]; if (k && lunga > 0.25) { const caps = tratti.flatMap(([a, b, ra, rb]) => { const x = ossa.get(a), y = ossa.get(b); return x && y ? [{ a: x, b: y, ra, rb, pa: new THREE.Vector3().setFromMatrixPosition(x.matrixWorld), pb: new THREE.Vector3().setFromMatrixPosition(y.matrixWorld) }] : []; }); this.ciocca = { k, caps, punti: [0.27, 0.45, 0.68, 0.95].map((u) => { const l = lunga * u; meta.copy(k.asse).multiplyScalar(l); k.osso.localToWorld(meta); return { l: l * scala, lim: caps.map((c) => vicino(c, meta, e).distanceTo(meta) * 0.97) }; }) }; } }
    // un telo di dietro è lungo se la sua stoffa scende sotto metà polpaccio: solo quello può essere bucato dal tallone che sale. Le ossa finiscono al ginocchio, la gonna no: si misura la stoffa
    if (this.capsule.filter((c) => c.a.name.startsWith('calf')).length === 2) { const metà = this.capsule[1]!.pa.y * 0.6 + this.capsule[1]!.pb.y * 0.4 + 0.05, tele = lunghezze(radice), nuovo = (nome: string): Telo | undefined => { const k = this.punti.find((q) => q.osso.name === nome), lungo = tele.get(nome) ?? 0; if (!k || !lungo || meta.copy(k.asse).multiplyScalar(lungo).applyMatrix4(k.osso.matrixWorld).y > metà) return undefined; const t: Telo = { lungo: lungo * scala, gambe: [], quota: 1, su: 0 }; this.dietro.set(k, t); return t; };
      const blu = (['l', 'r'] as const).flatMap((l, i) => { const t = nuovo('blu_3_' + l); if (!t) return []; t.gambe = [i * 2, i * 2 + 1]; const fianco = nuovo('strac_3_' + l); if (fianco) { fianco.di = [t]; fianco.quota = 0.55; } return [t]; }), mezzo = blu.length ? nuovo('rosso_3') : undefined; if (mezzo) mezzo.di = blu; }
  }
  private ciocca: { k: Punto; caps: Capsula[]; punti: { l: number; lim: number[] }[] } | null = null;
  /** la ciocca gira attorno alla nuca finché nessuno dei suoi punti sta dentro il collo o la schiena; si scosta sempre dal lato dov'è attaccata */
  private pettina(k: Punto, C: NonNullable<Molle['ciocca']>) {
    e.copy(k.p).sub(testa).normalize(); { /* mai verso la gola: chi corre chinato in avanti ha la coda lungo il collo, non a piombo */ vicino(C.caps[C.caps.length - 1]!, testa, s); dir.copy(testa).sub(s); s2.normalize(); dir.addScaledVector(s2, -dir.dot(s2)).normalize(); const b = e.dot(dir); if (b < 0.06) e.addScaledVector(dir, 0.06 - b).normalize(); } for (let giro = 0; giro < 2; giro++) for (const q of C.punti) for (let i = 0; i < C.caps.length; i++) { const c = C.caps[i]!; meta.copy(testa).addScaledVector(e, q.l); vicino(c, meta, s); const r = Math.min(c.ra + (c.rb - c.ra) * quota, q.lim[i]!); gamba.copy(meta).sub(s); const l = gamba.length(); if (l >= r) continue; gamba.addScaledVector(dir.copy(testa).sub(s).addScaledVector(s2.copy(c.pb).sub(c.pa).normalize(), -dir.dot(s2)).normalize(), 0.5 * r).normalize(); e.copy(s).addScaledVector(gamba, r).sub(testa).normalize(); } k.p.copy(testa).addScaledVector(e, k.lung);
  }
  /** quanto del sollevarsi tocca alle ossa: meno quando la veste si scosta da sé dalle gambe (veste.ts), così non si gonfia due volte */ alza = 1;
  /** Il telo di dietro si appoggia sulla gamba che gli sta sotto: di profilo il suo angolo non è mai minore di quello del polpaccio che lo spinge. Il polpaccio spinge il telo del suo lato; quello di mezzo sta fra i due e quello del fianco li segue a metà, così la gonna resta una stoffa sola. */
  private solleva(k: Punto, telo: Telo) {
    const f = this.indietro; e.copy(k.p).sub(testa); const b0 = e.dot(f), g0 = -e.y, lungo = Math.hypot(b0, g0), ora = Math.atan2(b0, g0); let su = ora;
    if (telo.di) su = Math.max(ora, telo.di.reduce((a, q) => a + q.su, 0) / telo.di.length * telo.quota);
    else for (const i of telo.gambe) { const c = this.capsule[i]; if (!c) continue; for (let j = 0; j <= 6; j++) { const u = j / 6; s.copy(c.pb).sub(c.pa).multiplyScalar(u).add(c.pa).sub(testa); const b = s.dot(f), g = -s.y, l = Math.hypot(b, g); if (l < 0.05 || l > telo.lungo) continue; su = Math.max(su, Math.atan2(b, g) + Math.asin(Math.min(0.9, ((c.ra + (c.rb - c.ra) * u) * PELLE) / l))); } }
    telo.su = su = Math.min(su, ALZA); su = ora + (su - ora) * this.alza; if (su <= ora) return; e.addScaledVector(f, -b0); e.y = 0; k.p.copy(testa).add(e).addScaledVector(f, Math.sin(su) * lungo); k.p.y -= Math.cos(su) * lungo;
  }
  /** I due teli lunghi della pesante del Guerriero, davanti e dietro: panno appeso che si posa sulla gamba che lo spinge, osso per osso, e oltre il ginocchio ricade. Prima tutte le ossa prendevano l'angolo della coscia e di lato il telo era un'asse. */ sulleCosce = false;
  /** Di profilo il tratto di telo retto da questo osso non entra nella coscia né nello stinco: si alza dell'angolo che basta a passarci sopra. Più in basso cede: la stoffa è larga e la gamba la prende da un lato. */
  private posa(k: Punto, c: Panno) {
    const i = +k.osso.name.slice(-1) - 1, f = d2.copy(this.indietro).multiplyScalar(c.verso), lungo = c.lungo[i]!; let su = -9;
    for (let g = 0; g < 4; g++) { const q = this.capsule[g]; if (!q) continue; const stinco = g % 2, r0 = stinco ? 0.085 : c.largo * 0.8, r1 = stinco ? 0.06 : c.largo; for (let j = 0; j <= 5; j++) { const u = j / 5; s.copy(q.pb).sub(q.pa).multiplyScalar(u).add(q.pa).sub(testa); const b = s.dot(f), v = -s.y, l = Math.hypot(b, v), r = r0 + (r1 - r0) * u; if (l < 0.06 || l > lungo + r * 0.5) continue; su = Math.max(su, (Math.atan2(b, v) + Math.asin(Math.min(0.9, r / l))) * (stinco ? c.cede : 1)); } }
    su = Math.min(su, c.tetto[i]!); e.copy(k.p).sub(testa); const b = e.dot(f), v = -e.y, l = Math.hypot(b, v), ora = Math.atan2(b, v); if (su <= ora) return;
    e.addScaledVector(f, -b); e.y = 0; k.p.copy(testa).add(e).addScaledVector(f, Math.sin(su) * l); k.p.y -= Math.cos(su) * l;
  }
  /** Rimette tutto a riposo: dopo un teletrasporto o quando il personaggio torna vicino. */
  azzera() { this.fermo = true; for (const p of this.punti) p.osso.quaternion.copy(p.riposoQ); }
  aggiorna(dt: number) {
    for (const [g, w] of this.radici) { g.updateWorldMatrix(true, false); g.matrixWorld.decompose(w.p, w.q, w.s); }
    for (const c of this.capsule) { c.a.updateWorldMatrix(true, false); c.b.updateWorldMatrix(true, false); c.pa.setFromMatrixPosition(c.a.matrixWorld); c.pb.setFromMatrixPosition(c.b.matrixWorld); }
    if (this.ciocca) for (const c of this.ciocca.caps) { c.a.updateWorldMatrix(true, false); c.b.updateWorldMatrix(true, false); c.pa.setFromMatrixPosition(c.a.matrixWorld); c.pb.setFromMatrixPosition(c.b.matrixWorld); }
    this.resto = Math.min(this.resto + dt, 4 * PASSO); let n = this.fermo ? 1 : 0; while (this.resto >= PASSO) { this.resto -= PASSO; n++; }
    // velocità del corpo, metri per passo, lisciata: serve per l'aria
    this.ora.setFromMatrixPosition(this.radice.matrixWorld); if (this.fermo) this.corsa.set(0, 0, 0); else if (n > 0) this.corsa.lerp(d.copy(this.ora).sub(this.prima).divideScalar(n).clampLength(0, 0.2), 0.35); if (n > 0 || this.fermo) this.prima.copy(this.ora);
    if (this.fermo) { for (const [g] of this.radici) g.updateMatrixWorld(true); }
    // il bacino che sale e scende a ogni passo scuote le lamelle: quando cade si aprono, quando si ferma tornano e battono
    const b = this.bacino; if (b.osso && (n > 0 || this.fermo)) { b.p.setFromMatrixPosition(b.osso.matrixWorld); if (this.fermo) { b.v = b.a = 0; } else { const v = THREE.MathUtils.clamp((b.p.y - b.y) / (n * PASSO), -3, 3), a = (v - b.v) / (n * PASSO); b.a += (a - b.a) * (1 - 0.55 ** n); b.v = v; } b.y = b.p.y; }
    for (let i = 0; i < n; i++) this.passo();
    if (n === 0) this.passo(true);
  }
  private seduta = 0;
  /** di quanto una gamba sta più indietro dell'altra, liscio */ private passoGambe = 0;
  /** l'ampiezza del passo, che cala piano: da qui la torsione dei teli lunghi. Misurato su un giro di corsa: se la torsione seguiva la gamba, visto di spalle il telo girava fino a mettersi di taglio e la schiena restava nuda; ferma a mezza ampiezza si vede largo da dietro (mai meno di tre quarti) e di profilo non è mai un ago */ private ampiezza = 0;
  /** seduti su un ceppo con la gonna lunga: i teli davanti si stendono in grembo */
  siede(si: boolean, dt: number) { this.seduta += ((si ? 1 : 0) - this.seduta) * (1 - Math.exp(-6 * dt)); if (!si && this.seduta < 0.01) this.seduta = 0; }
  private passo(soloMira = false) {
    if (!soloMira) this.t += PASSO; if (this.dietro.size || this.sulleCosce) this.indietro.setFromMatrixColumn(this.radice.matrixWorld, 2).setY(0).normalize().negate();
    if (this.sulleCosce && !soloMira && this.capsule.length >= 4) { const g = (i: number) => s.copy(this.capsule[i]!.pb).sub(this.capsule[i - 1]!.pa).dot(this.indietro) * 0.4 + e.copy(this.capsule[i - 1]!.pb).sub(this.capsule[i - 1]!.pa).dot(this.indietro) * 0.6; this.passoGambe += (THREE.MathUtils.clamp((g(1) - g(3)) * 1.6, -0.6, 0.6) - this.passoGambe) * 0.16; this.ampiezza = Math.max(Math.abs(this.passoGambe), this.ampiezza * 0.985); }
    const raffica = 0.55 + 0.45 * Math.sin(this.t * 0.7) * Math.sin(this.t * 0.31 + 1);
    for (const k of this.punti) {
      // dove sta la testa dell'osso e dove punterebbe a riposo, dato il padre
      if (k.padre >= 0) { const g = this.punti[k.padre]; q0.copy(g.osso.userData.qw as THREE.Quaternion); testa.copy(k.riposoP).applyQuaternion(q0).add(g.osso.userData.pw as THREE.Vector3); }
      else { const g = this.radici.get(k.osso.parent as THREE.Bone)!; q0.copy(g.q); testa.copy(k.riposoP).multiply(g.s).applyQuaternion(q0).add(g.p); }
      q1.copy(q0).multiply(k.riposoQ); d.copy(k.asse).applyQuaternion(q1); dir.copy(d);
      if (this.seduta > 0 && k.stesa[0] + k.stesa[1] > 0) { // capsule 0 e 2: cosce, 1 e 3: polpacci, sinistra e destra
        dir.multiplyScalar(1 - k.stesa[0] - k.stesa[1]); for (const [i, lato] of [[0, 1], [2, -1]] as const) { if (k.stesa[2] && k.stesa[2] !== lato) continue; const peso = k.stesa[2] ? 1 : 0.5; for (const j of [0, 1] as const) { const c = this.capsule[i + j]; if (c) dir.addScaledVector(gamba.copy(c.pb).sub(c.pa).normalize(), k.stesa[j] * peso); } } dir.normalize().lerp(d, 1 - this.seduta).normalize(); }
      const panno = this.sulleCosce && this.seduta < 0.01 ? PANNI[k.osso.name.slice(0, 5)] : undefined;
      if (panno) { const i = +k.osso.name.slice(-1) - 1, v = Math.min(1, this.corsa.length() / 0.085); e.copy(this.indietro).multiplyScalar(panno.aria[i]! * v); e.y = -1; dir.lerp(e.normalize(), Math.max(panno.piombo[i]!, 0.35 * v)).normalize(); }
      meta.copy(dir).multiplyScalar(k.lung).add(testa);
      if (this.fermo || k.p.distanceToSquared(testa) > 4) { k.p.copy(meta); k.v.set(0, 0, 0); }
      else if (!soloMira) {
        const t = k.tar, ciocca = CIOCCHE[k.osso.name] !== undefined; k.v.multiplyScalar(t.freno).addScaledVector(this.corsa, (1 - t.freno) * (ciocca ? 1 - ARIA : this.manto && MANTO.test(k.osso.name) ? 0.30 : SCIA)); k.v.addScaledVector(e.copy(meta).sub(k.p), t.molla); k.v.y -= t.peso * 9.8 * PASSO * PASSO;
        if (t.sbalzo > 0) { const a = -this.bacino.a, f = (t.sbalzo * a) / (1 + Math.abs(a) / 3) * PASSO * PASSO; e.copy(meta).sub(this.bacino.p).setY(0); const l = e.length(); if (l > 0.02) k.v.addScaledVector(e, f / l); }
        const w = t.vento * raffica * 0.00055; k.v.x += w * (0.8 + Math.sin(this.t * 2.3 + k.fase)); k.v.z += w * Math.sin(this.t * 1.7 + k.fase * 1.3);
        const m = k.v.length(); if (m > 0.22) k.v.multiplyScalar(0.22 / m); k.p.add(k.v);
      }
      // oltre metà del limite l'angolo cresce sempre meno. Viene prima degli urti: se il ginocchio sale, il telo si apre quanto serve
      if (k.apre > 0) {
        e.copy(k.p).sub(testa).normalize(); s.copy(k.dritto).applyQuaternion(this.radici.get(k.reggi)!.q); if (this.seduta > 0 && k.stesa[0] + k.stesa[1] > 0) s.lerp(dir, this.seduta).normalize(); const a = Math.acos(THREE.MathUtils.clamp(s.dot(e), -1, 1)), m = k.apre / 2;
        if (a > m) { const b = m + m * Math.tanh((a - m) / m), sa = Math.sin(a); if (sa > 1e-4) k.p.copy(testa).addScaledVector(e, k.lung * Math.sin(b) / sa).addScaledVector(s, k.lung * Math.sin(a - b) / sa); }
      }
      if (k.tar.raggio !== 0) for (let i = 0; i < this.capsule.length; i++) {
        const c = this.capsule[i];
        s.copy(c.pb).sub(c.pa); const u = THREE.MathUtils.clamp(e.copy(k.p).sub(c.pa).dot(s) / s.lengthSq(), 0, 1); const r = Math.min(c.ra + (c.rb - c.ra) * u + k.tar.raggio, k.lim[i]); e.copy(c.pa).addScaledVector(s, u); s.copy(k.p).sub(e); const l = s.length();
        // si spinge verso il lato di riposo, così un telo non resta mai dall'altra parte della gamba
        if (l < r) { e.copy(meta).sub(e).normalize().multiplyScalar(0.35 * r).add(s); const h = e.length() || 1; k.p.addScaledVector(e, (r - l) / h); }
      }
      if (this.ciocca?.k === k) this.pettina(k, this.ciocca);
      const telo = this.dietro.get(k); if (telo && this.seduta < 0.01) this.solleva(k, telo); if (panno) this.posa(k, panno);
      e.copy(k.p).sub(testa).normalize(); k.p.copy(testa).addScaledVector(e, k.lung);
      if (CIOCCHE[k.osso.name] !== undefined) { if (!soloMira && k.prima) k.v.copy(k.p).sub(k.prima).clampLength(0, 0.22); (k.prima ??= new THREE.Vector3()).copy(k.p); } // la velocità è quella che ha fatto davvero: se no gli urti la caricavano a ogni passo
      const qw = (k.osso.userData.qw ??= new THREE.Quaternion()) as THREE.Quaternion, pw = (k.osso.userData.pw ??= new THREE.Vector3()) as THREE.Vector3;
      qw.setFromUnitVectors(d, e).multiply(q1); if (panno) { const i = +k.osso.name.slice(-1) - 1, a = this.ampiezza * 0.52 * panno.torce[i]!; if (Math.abs(a) > 1e-4) qw.premultiply(q2.setFromAxisAngle(s.copy(e).negate(), a)); } pw.copy(testa); k.osso.quaternion.copy(q0.invert()).multiply(qw);
    }
    this.fermo = false;
  }
}

/** Quanto scende davvero la stoffa appesa a ogni ultimo osso dei teli di dietro, dalla sua testa, in metri dell'osso. Una volta sola per forma. */
function lunghezze(radice: THREE.Object3D) {
  const tutte = new Map<string, number>();
  radice.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const g = m.geometry, B = m.skeleton.bones; let mie = g.userData.lunghezze as Map<string, number> | undefined;
    if (!mie) { g.userData.lunghezze = mie = new Map(); const P = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), quali = new Map<number, THREE.Matrix4>(); B.forEach((b, i) => { if (/^((blu|rosso|strac)_3|capelli_nuca)/.test(b.name)) quali.set(i, new THREE.Matrix4().multiplyMatrices(m.skeleton.boneInverses[i]!, m.bindMatrix)); });
      if (quali.size && si && sw) for (let i = 0; i < P.count; i++) for (let j = 0; j < 4; j++) { const M = sw.getComponent(i, j) > 0.12 && quali.get(si.getComponent(i, j)); if (M) { const n = B[si.getComponent(i, j)]!.name; mie.set(n, Math.max(mie.get(n) ?? 0, d.fromBufferAttribute(P, i).applyMatrix4(M).y)); } } }
    for (const [n, l] of mie) tutte.set(n, Math.max(tutte.get(n) ?? 0, l)); });
  return tutte;
}
/** L'attaccatura dei teli blu sta sotto le falde di cuoio, a due centimetri: ognuno con le sue ossa, nei giri del ballo il telo bucava il cuoio e si vedeva la sua parte dipinta d'ombra. Finché è coperto il telo si muove con la falda, poi piano piano con le ossa sue. Una volta sola per forma. */
export function cuciTeli(m: THREE.SkinnedMesh) {
  const g = m.geometry, si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), P = g.getAttribute('position'), B = m.skeleton.bones; if (g.userData.cucita || !si || !sw) return; g.userData.cucita = true; let mossi = 0;
  for (const l of ['l', 'r']) {
    const blu = [1, 2, 3].map((n) => B.findIndex((b) => b.name === `blu_${n}_${l}`)), f = B.findIndex((b) => b.name === `falda_1_${l}`); if (blu[0] < 0 || f < 0) continue; const M = new THREE.Matrix4().multiplyMatrices(m.skeleton.boneInverses[blu[0]], m.bindMatrix);
    for (let i = 0; i < P.count; i++) {
      let k = -1, vuoto = -1, w = 0; for (let j = 0; j < 4; j++) { const p = sw.getComponent(i, j); if (p <= 0.002) { vuoto = j; continue; } const o = si.getComponent(i, j); if (o === f) vuoto = -9; if (blu.includes(o)) { w += p; if (k < 0 || p > sw.getComponent(i, k)) k = j; } } if (k < 0 || vuoto === -9) continue;
      const q = (1 - THREE.MathUtils.smoothstep(d.fromBufferAttribute(P, i).applyMatrix4(M).y, SOTTO[0], SOTTO[1])); if (q <= 0) continue; mossi++;
      if (q >= 0.98 || vuoto < 0) { if (q > 0.5) for (let j = 0; j < 4; j++) if (sw.getComponent(i, j) > 0.002 && blu.includes(si.getComponent(i, j))) si.setComponent(i, j, f); }
      else { for (let j = 0; j < 4; j++) if (blu.includes(si.getComponent(i, j))) sw.setComponent(i, j, sw.getComponent(i, j) * (1 - q)); si.setComponent(i, vuoto, f); sw.setComponent(i, vuoto, w * q); }
    }
  }
  if (mossi) si.needsUpdate = sw.needsUpdate = true;
}
/** fin dove il telo è cucito alla falda e dove è libero, metri dalla cintura */ const SOTTO = [0.10, 0.21];
