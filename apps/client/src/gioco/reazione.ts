// Come un mostro sente i colpi (docs/26: "i mostri colpiti sembrano statici"). Sopra l'animazione che sta facendo, qualunque sia, il corpo cede e torna molleggiando:
// prima il bacino, poi la schiena, il collo, la testa, le braccia e la coda, ognuno con la sua molla. I colpi si sommano, non ricominciano mai da capo.
// Le zampe restano piantate a terra e, quando la spinta porta via il corpo, fanno un passo per raggiungerlo.
import * as THREE from 'three';

/** Molla: posizione e velocità. Un colpo dà velocità; `w` è quanto è rapida, `z` quanto si smorza. */
export class Molla {
  x = 0; v = 0;
  constructor(readonly w: number, readonly z: number) {}
  passo(dt: number) { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.w * this.w * this.x - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; } }
  /** spinta che da ferma porterebbe circa a `quanto` */
  spingi(quanto: number, tetto: number) { this.v += quanto * this.w * 1.45; const m = tetto * this.w * 1.6; this.v = Math.max(-m, Math.min(m, this.v)); }
}
/** parti del corpo, dalla prima che cede all'ultima: rapidità, smorzo, e quanto si piegano in avanti-indietro, di lato e girando (radianti con forza 1) */
const PARTI = {
  bacino: { w: 19, z: 0.42, a: 0.1, l: 0.1, g: 0.1 }, torace: { w: 15, z: 0.36, a: 0.3, l: 0.2, g: 0.26 }, collo: { w: 12, z: 0.32, a: 0.34, l: 0.2, g: 0.36 },
  testa: { w: 10, z: 0.28, a: 0.34, l: 0.3, g: 0.34 }, braccia: { w: 8.5, z: 0.26, a: 0.62, l: 0.45, g: 0.2 }, coda: { w: 7.5, z: 0.2, a: 0.3, l: 0.2, g: 0.5 },
} as const;
type Parte = keyof typeof PARTI;
/** quale osso segue quale parte, e per quanto: la somma lungo la catena fa la curva */
const OSSA: [RegExp, Parte, number][] = [[/^bacino$/, 'bacino', 1], [/^lombi$/, 'torace', 0.28], [/^dorso$/, 'torace', 0.34], [/^torace$/, 'torace', 0.38], [/^collo$/, 'collo', 1], [/^collo1$/, 'collo', 0.55], [/^collo2$/, 'collo', 0.45], [/^testa$/, 'testa', 1], [/^omero_[sd]$/, 'braccia', 1], [/^avambraccio_[sd]$/, 'braccia', 0.5], [/^coda[1-5]$/, 'coda', 0.45]];
const GAMBE_DI_4 = [['femore_s', 'tibia_s', 'piede_s'], ['femore_d', 'tibia_d', 'piede_d'], ['omero_s', 'avambraccio_s', 'mano_s'], ['omero_d', 'avambraccio_d', 'mano_d']], GAMBE_DI_2 = GAMBE_DI_4.slice(0, 2);
interface Gamba { su: THREE.Object3D; mezzo: THREE.Object3D; giu: THREE.Object3D; /** dove è appoggiata adesso, nel mondo */ p: THREE.Vector3; /** da dove parte il passo */ da: THREE.Vector3; t: number; casa: THREE.Vector3; piede: THREE.Quaternion; gruppo: number; /** quanto il terreno sotto questo piede è più alto o più basso che al centro del corpo */ su_giu: number }
interface Osso { o: THREE.Object3D; parte: Parte; k: number }
const SU = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), n1 = new THREE.Vector3(), asse = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), padre = new THREE.Quaternion(), PASSO = 0.17;
const posto = (o: THREE.Object3D, v: THREE.Vector3) => v.setFromMatrixPosition(o.matrixWorld);
/** gira un osso nel mondo, lasciando intatto quello che gli dà l'animazione */
function giraNelMondo(o: THREE.Object3D, g: THREE.Quaternion) { o.parent!.getWorldQuaternion(padre); q3.copy(padre).invert().multiply(g).multiply(padre); o.quaternion.premultiply(q3); }

/** di quanto scende chi muore entro mezzo secondo, il bacino di chi sta su due gambe il petto di chi ne ha quattro: parti di quanto era alto */
const CEDE = { bacino: 0.4, petto: 0.42, dietro: 0.3 }, morbido = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); }, /** quanto manca, senza spigoli */ oltre = (x: number) => 0.5 * (x + Math.sqrt(x * x + 0.0009));

export class Reazione {
  private ossa: Osso[] = []; private gambe: Gamba[] = []; private bacino: THREE.Object3D | undefined; private mandibola: THREE.Object3D | undefined; readonly quattro: boolean;
  private piega = {} as Record<Parte, { a: Molla; l: Molla; g: Molla }>; private sposta = { x: new Molla(17, 0.45), z: new Molla(17, 0.45), y: new Molla(15, 0.42) }; private bocca = 0;
  private toccate: { o: THREE.Object3D; q: THREE.Quaternion }[] = []; private baseP = new THREE.Vector3(); private mossa = false; private vivo = 0; private ultimo = 0; private piantato = false; private fermava = true; /** pendenza sotto il corpo, nel verso in cui guarda: ci si adatta in un attimo */ private sale: number | undefined = undefined; private stacca = 0; /** 0..1: quanto sta basso sulle zampe. Ci va e ne esce piano: cambiando animazione il corpo saltava di qualche centimetro */ private pronto = 0; private tempo = Math.random() * 9;
  /** 0..1: è in combattimento, non riposa mai del tutto */ allerta = 0; /** quanto si lascia scuotere: 1 una bestia, meno un capo */ peso = 1; /** altezza del terreno: con questa i piedi seguono i pendii */ terra?: (x: number, z: number) => number;
  private pendio() { const f = this.terra; if (!f) return false; const e = this.radice.matrixWorld.elements, x = e[12], z = e[14], r = this.alto * 0.35, q = f(x, z); return Math.abs(f(x + r, z) - q) + Math.abs(f(x - r, z) - q) + Math.abs(f(x, z + r) - q) + Math.abs(f(x, z - r) - q) > 0.05; }
  /** si sta girando da fermo: i piedi lo seguono un passo alla volta */ gira = false;
  constructor(private radice: THREE.Object3D, perNome: Map<string, THREE.Object3D>, private alto: number, /** la parte che si gira: guarda dove va anche quando la radice guarda il nemico */ private corpo: THREE.Object3D = radice) {
    this.quattro = perNome.has('scapola_s'); for (const p of Object.keys(PARTI) as Parte[]) { const { w, z } = PARTI[p]; this.piega[p] = { a: new Molla(w, z), l: new Molla(w * 0.92, z), g: new Molla(w * 1.06, z) }; }
    // l'ordine conta: prima chi sta sopra nella catena; le zampe davanti non sono braccia
    for (const [re, parte, k] of OSSA) for (const [n, o] of perNome) if (re.test(n) && !(this.quattro && parte === 'braccia')) this.ossa.push({ o, parte, k: k * (parte === 'braccia' && n.endsWith('_d') ? 0.7 : 1) });
    this.bacino = perNome.get('bacino'); this.torace = perNome.get('torace'); this.collo = perNome.get('collo') ?? perNome.get('collo1'); this.testa = perNome.get('testa'); this.mandibola = perNome.get('mandibola');
    (this.quattro ? GAMBE_DI_4 : GAMBE_DI_2).forEach((g, i) => { const [su, mezzo, giu] = g.map((n) => perNome.get(n)); if (su && mezzo && giu) this.gambe.push({ su, mezzo, giu, p: new THREE.Vector3(), da: new THREE.Vector3(), t: 1, casa: new THREE.Vector3(), piede: new THREE.Quaternion(), gruppo: this.quattro ? (i === 0 || i === 3 ? 0 : 1) : i, su_giu: 0 }); });
    for (const o of new Set([...this.ossa.map((x) => x.o), ...this.gambe.flatMap((g) => [g.su, g.mezzo, g.giu]), ...(this.mandibola ? [this.mandibola] : [])])) this.toccate.push({ o, q: new THREE.Quaternion() });
  }
  /** un colpo: verso della spinta nel mondo, lato della lama (-1..1), forza (0,75 un colpo base, 1,5 una mossa pesante) */
  colpo(dir: number, lato: number, forza: number) {
    const mio = this.verso(), d = dir - mio, avanti = Math.cos(d), fianco = Math.sin(d), f = Math.min(1.7, forza) * (this.quattro ? 1.6 + 0.7 * THREE.MathUtils.clamp((1.35 - this.alto) / 0.35, 0, 1) /* le bestie leggere volano via di più */ : 1.2) * this.peso, alterna = this.ultimo++ % 2 ? 1 : -1;
    for (const p of Object.keys(PARTI) as Parte[]) { const c = PARTI[p], m = this.piega[p]; m.a.spingi(avanti * c.a * f, c.a * 2.6); m.l.spingi((fianco + lato * 0.45) * c.l * f, c.l * 2.8); m.g.spingi((fianco * (this.quattro ? 1 : 0.5) + lato * 0.8 + alterna * 0.3) * c.g * f, c.g * 2.6); }
    const s = this.alto * 0.075 * f; this.sposta.x.spingi(Math.sin(dir) * s, s * 2.2); this.sposta.z.spingi(Math.cos(dir) * s, s * 2.2); this.sposta.y.spingi(-this.alto * 0.055 * f * (alterna > 0 ? 1.25 : 0.8), this.alto * 0.13); this.bocca = Math.min(1, this.bocca + 0.7 * f);
    this.vivo = 1.1; this.allerta = 1; if (!this.piantato && this.fermava /* chi corre o balza non ha i piedi piantati: tenerli dov'erano li strappava indietro di trenta centimetri */) { for (const g of this.gambe) { posto(g.giu, g.p).y -= g.su_giu; /* il pendio si aggiunge dopo: contato due volte, al primo colpo le zampe sprofondavano di trenta centimetri */ g.t = 1; } this.piantato = true; }
  }
  /** Muore: da qui il corpo cede davvero (29/12, revisore: "una statua", "il muso al cielo", "di schiena"). Il bacino, o il petto per chi ha quattro zampe, scende almeno quanto dice `CEDE` qualunque caduta stia partendo; testa e collo non si rovesciano e il volto resta leggibile finché il corpo non è giù */
  muore(/** dove lo spinge il colpo, nel mondo */ spinta = this.verso()) { const e = this.radice.matrixWorld.elements; this.fine = { t: 0, spinta, fondo: this.bacino ? posto(this.bacino, v1).y : 0, chino: 0, dir: this.verso(), alto: this.bacino ? posto(this.bacino, v1).y - e[13] : 0, altoPetto: this.torace ? posto(this.torace, v1).y - e[13] : 0, bacino: this.bacino ? posto(this.bacino, v1).y : 0, petto: this.torace ? posto(this.torace, v1).y : 0 }; }
  vive() { this.fine = undefined; }
  private fine: { t: number; spinta: number; /** il punto più basso del bacino, e quanto il busto è già piegato in avanti */ fondo: number; chino: number; /** dove guardava */ dir: number; /** quanto stavano alti il bacino e il petto */ alto: number; altoPetto: number; bacino: number; petto: number } | undefined; private torace: THREE.Object3D | undefined; private collo: THREE.Object3D | undefined; private testa: THREE.Object3D | undefined;
  /** il muso e il volto stanno fra -32 e 26 gradi d'alzata e non girano oltre 45: la metà la fa il collo */
  private volto(k: number, dir: number) {
    if (!this.testa) return; if (this.quattro && this.collo) { /* il petto è giù: il collo tiene la testa sopra il prato, se no il muso ci entrava */ const p = posto(this.testa, v1), c = posto(this.collo, v2), h = this.radice.matrixWorld.elements[13]! + 0.2 * this.alto + (this.terra ? this.terra(p.x, p.z) - this.terra(this.radice.matrixWorld.elements[12]!, this.radice.matrixWorld.elements[14]!) : 0), l = p.distanceTo(c), manca = oltre(h - p.y) * k; if (manca > 0.005) { const d = v3.copy(p).sub(c).normalize(), y = Math.min(0.9, d.y + manca / l), o = Math.hypot(d.x, d.z) || 1, q = Math.sqrt(1 - y * y) / o; giraNelMondo(this.collo, q1.setFromUnitVectors(d, v4.set(d.x * q, y, d.z * q))); this.collo.updateMatrixWorld(true); } }
    for (const [o, parte] of [[this.collo, 0.5], [this.testa, 1]] as const) { if (!o) continue; const e = this.testa.matrixWorld.elements, su = v2.set(e[4], e[5], e[6]).normalize(), f = v1.set(e[8], e[9], e[10]).normalize(), alza = Math.asin(Math.max(-1, Math.min(1, f.y))), h = v3.copy(f).addScaledVector(su, -f.y), giro = Math.atan2(Math.sin(Math.atan2(h.x, h.z) - dir), Math.cos(Math.atan2(h.x, h.z) - dir));
      /* e la testa non si corica sulla spalla */ if (parte === 1) { v4.crossVectors(SU, f); if (v4.lengthSq() > 0.04) { v4.normalize(); v5.crossVectors(f, v4); const c = Math.atan2(su.dot(v4), su.dot(v5)), m = (Math.max(-0.5, Math.min(0.5, c)) - c) * k; if (Math.abs(m) > 1e-3) { giraNelMondo(o, q1.setFromAxisAngle(asse.copy(f), -m)); o.updateMatrixWorld(true); } } }
      const a = alza + (Math.max(this.quattro ? -0.42 : -0.56, Math.min(0.45, alza)) - alza) * k, g = dir + giro + (Math.max(-0.78, Math.min(0.78, giro)) - giro) * k; v4.set(Math.sin(g) * Math.cos(a), Math.sin(a), Math.cos(g) * Math.cos(a)); q1.setFromUnitVectors(f, v4); if (parte < 1) q1.slerp(q2.identity(), 1 - parte); giraNelMondo(o, q1); o.updateMatrixWorld(true); }
  }
  private verso() { const e = this.corpo.matrixWorld.elements; return Math.atan2(e[8], e[10]); }
  get attiva() { return this.vivo > 0 || this.allerta > 0.02; }
  /** rimette le ossa come le ha lasciate l'animazione: il mixer riscrive solo quelle che cambiano */
  ripristina() { if (!this.mossa) return; for (const t of this.toccate) t.o.quaternion.copy(t.q); this.bacino?.position.copy(this.baseP); this.mossa = false; }
  /** il corpo è altrove (rotola a terra): niente più piedi piantati dov'era prima. Rialzandosi una zampa saltava anche di settanta centimetri verso il posto vecchio */
  dimentica() { this.piantato = false; this.stacca = 0; for (const g of this.gambe) g.su_giu = 0; }
  /** dopo l'animazione. fermi: i piedi stanno dove sono, se no seguono l'animazione; quanto: 0..1 */
  applica(dt: number, fermi: boolean, quanto = 1, /** quanto le zampe cercano la terra: 0 mentre rotola per aria */ terra = 1) {
    this.fermava = fermi; if (this.gira) this.vivo = Math.max(this.vivo, 0.45); const pende = !!this.bacino && this.pendio(); if (!this.bacino || (!this.attiva && !pende)) { this.piantato = false; for (const g of this.gambe) g.su_giu = 0; return; } if (!this.attiva) fermi = false; this.tempo += dt; this.vivo -= dt; this.allerta = Math.max(0, this.allerta - dt / 4.5); this.bocca *= Math.exp(-6 * dt);
    for (const m of Object.values(this.piega)) { m.a.passo(dt); m.l.passo(dt); m.g.passo(dt); } this.sposta.x.passo(dt); this.sposta.y.passo(dt); this.sposta.z.passo(dt);
    for (const t of this.toccate) t.q.copy(t.o.quaternion); this.baseP.copy(this.bacino.position); this.mossa = true; const r = this.radice, al = this.alto; r.updateMatrixWorld(true);
    // chi ha quattro zampe si inclina con il pendio, muso in su in salita: prima restava orizzontale e le zampe davanti si piegavano fin dentro la spalla, saltando di venti centimetri a ogni falcata
    const e = this.corpo.matrixWorld.elements, vx = e[8], vz = e[10], vl = Math.hypot(vx, vz) || 1, passo = 0.45 * al; let sale = 0; if (this.quattro && (pende || Math.abs(this.sale ?? 0) > 0.002)) { const f = this.terra!, x = vx / vl * passo, z = vz / vl * passo; const vuole = Math.max(-0.6, Math.min(0.6, (f(e[12] + x, e[14] + z) - f(e[12] - x, e[14] - z)) / (2 * passo))) * terra; this.sale = this.sale === undefined ? vuole : this.sale + (vuole - this.sale) * (1 - Math.exp(-9 * dt)); sale = this.sale;
      q1.setFromAxisAngle(asse.set(vz / vl, 0, -vx / vl), -Math.atan(sale)); posto(this.bacino, v1).sub(v2.set(e[12], e[13], e[14])).applyQuaternion(q1).add(v2); giraNelMondo(this.bacino, q1); this.bacino.parent!.worldToLocal(v1); this.bacino.position.copy(v1); this.bacino.updateMatrixWorld(true); }
    for (const g of this.gambe) { posto(g.giu, g.casa); g.giu.getWorldQuaternion(g.piede); } this.passi(dt, fermi); let sotto = 0;
    if (pende) { const f = this.terra!, q = f(e[12], e[14]), m = 0.3 * al; for (const g of this.gambe) { g.su_giu = Math.max(-m, Math.min(m, f(g.p.x, g.p.z) - q - sale * ((g.casa.x - e[12]) * vx + (g.casa.z - e[14]) * vz) / vl)) * terra; sotto = Math.min(sotto, g.su_giu); } } else for (const g of this.gambe) g.su_giu = 0;
    const dir = this.verso(), ax = Math.sin(dir), az = Math.cos(dir), k = quanto, s = this.allerta * (this.pronto += ((fermi ? 1 : 0) - this.pronto) * (1 - Math.exp(-10 * dt))), w = this.tempo * 2.6;
    // sempre sulle zampe: il peso va da una parte all'altra e il corpo sta un po' più basso, pronto
    const via = this.fine && this.quattro ? 0.09 * al * k * morbido(this.fine.t / 0.14) : 0 /* la bestia colpita a morte va dalla parte della spinta anche mentre il petto le cede davanti */, dx = via * Math.sin(this.fine?.spinta ?? 0) + this.sposta.x.x * k + az * Math.sin(w) * 0.022 * al * s, dz = via * Math.cos(this.fine?.spinta ?? 0) + this.sposta.z.x * k - ax * Math.sin(w) * 0.022 * al * s, dy = this.sposta.y.x * k - (0.03 + 0.012 * Math.sin(w * 2 + 0.6)) * al * s + sotto; // il bacino scende quanto serve al piede più in basso
    let giu = 0, prua = 0; const F = this.fine; if (F && k > 0) { F.t += dt; const u = morbido(F.t / 0.5);
      if (!this.quattro) giu = oltre(CEDE.bacino * F.alto * u - (F.bacino - posto(this.bacino, v1).y - dy)) * k; else if (this.torace) { /* il petto scende: metà la fanno le zampe dietro, metà il corpo che va giù davanti; tutto davanti sembrava una riverenza */ const p = posto(this.torace, v1), b = posto(this.bacino, v2), dietro = oltre(CEDE.dietro * F.alto * morbido(F.t / 0.4) - (F.bacino - b.y) + dy) * k, manca = oltre(CEDE.petto * F.altoPetto * (0.62 * morbido(F.t / 0.15) + 0.38 * morbido((F.t - 0.12) / 0.3)) - (F.petto - p.y) - dietro + dy) * k, l = Math.max(0.1, Math.hypot(p.x - b.x, p.z - b.z)), s = Math.min(0.26, manca * 0.55 / l); prua = Math.asin(s); giu = dietro + Math.max(0, manca - s * l); } }
    if (F && k > 0 && F.t < 0.6) { /* chi cede non risale: la molla del colpo lo riportava su di tre centimetri */ const y = posto(this.bacino, v1).y + dy - giu, m = F.fondo + 0.02 * al * morbido((F.t - 0.35) / 0.25); if (y > m) giu += (y - m) * k; else F.fondo = y; }
    posto(this.bacino, v1).add(v2.set(dx, dy - giu, dz)); this.bacino.parent!.worldToLocal(v1); this.bacino.position.copy(v1); this.bacino.updateMatrixWorld(true); if (prua) { giraNelMondo(this.bacino, q1.setFromAxisAngle(asse.set(az, 0, -ax), prua)); this.bacino.updateMatrixWorld(true); }
    for (const o of this.ossa) { const m = this.piega[o.parte], c = o.k * k, tardi = o.parte === 'testa' ? 0.9 : o.parte === 'collo' ? 0.5 : 0, tetto = tardi ? 0.42 : 9 /* collo e testa si sommano: oltre così il collo sembra rotto */; let a = Math.max(-tetto, Math.min(tetto, m.a.x * c)) + (o.parte === 'torace' || o.parte === 'collo' ? 0.022 * s * Math.sin(w * 2 - tardi) * o.k : 0), g = m.g.x * c + (o.parte === 'testa' || o.parte === 'collo' ? 0.04 * s * Math.sin(w * 0.7 - tardi) : 0); const l = m.l.x * c + 0.02 * s * Math.sin(w - tardi) * o.k;
      if (F) { const alto = tardi > 0 || o.parte === 'coda'; a *= a < 0 ? (this.quattro ? 0.2 : alto ? 0.3 : 1) : alto ? 0.6 : 1; g *= alto ? 0.35 : this.quattro ? 0.5 : 0.7; }
      // avanti: la parte alta va via dal colpo; di lato: si inclina; gira: si torce
      if (Math.abs(a) + Math.abs(l) + Math.abs(g) < 1e-4) continue; q1.setFromAxisAngle(asse.set(az, 0, -ax), a); q2.setFromAxisAngle(asse.set(ax, 0, az), -l); q1.multiply(q2).multiply(q2.setFromAxisAngle(SU, g)); giraNelMondo(o.o, q1); o.o.updateMatrixWorld(true); }
    if (F && !this.quattro && this.torace && F.t < 0.6) { /* e chi è già piegato in avanti, perché lo hanno colpito da dietro, non si raddrizza prima di cadere */ const e = this.torace.matrixWorld.elements, a = Math.asin(Math.max(-1, Math.min(1, (e[4]! * ax + e[6]! * az) / (Math.hypot(e[4]!, e[5]!, e[6]!) || 1)))); F.chino = Math.max(F.chino, a); const m = oltre(0.85 * F.chino - a) * k * (1 - morbido((F.t - 0.35) / 0.25)); if (F.chino > 0.2 && m > 0.005) { giraNelMondo(this.torace, q1.setFromAxisAngle(asse.set(az, 0, -ax), m)); this.torace.updateMatrixWorld(true); } }
    if (F && !this.quattro && this.torace && F.t < 0.75) { /* e a mezzo secondo il busto è già storto, da una parte qualunque: le ginocchia cedevano e la schiena restava dritta come un palo. Chi è già a terra resta com'è */ const e = this.torace.matrixWorld.elements, n = Math.hypot(e[4]!, e[5]!, e[6]!) || 1, x = e[4]! / n + 0.12 * Math.sin(F.spinta), z = e[6]! / n + 0.12 * Math.cos(F.spinta), l = Math.hypot(x, z) || 1, sceso = (F.bacino - posto(this.bacino, v1).y) / (F.alto || 1), m = (oltre(0.66 * morbido((F.t - 0.1) / 0.36) - Math.acos(Math.max(-1, Math.min(1, e[5]! / n)))) - 0.004) * k * (1 - morbido((F.t - 0.52) / 0.22)) * (1 - morbido((sceso - 0.55) / 0.2)); if (m > 0.004) { giraNelMondo(this.torace, q1.setFromAxisAngle(asse.set(z / l, 0, -x / l), m)); this.torace.updateMatrixWorld(true); } }
    if (F && F.t < 0.62) this.volto(k * (1 - morbido((F.t - 0.34) / 0.28)), F.dir);
    if (this.mandibola && this.bocca > 0.02) { giraNelMondo(this.mandibola, q1.setFromAxisAngle(asse.set(az, 0, -ax), 0.42 * this.bocca * k)); this.mandibola.updateMatrixWorld(true); }
    for (const g of this.gambe) this.appoggia(g);
  }
  /** i piedi: fermi finché il corpo è vicino, poi un passo alla volta, mai due della stessa coppia insieme */
  private passi(dt: number, fermi: boolean) {
    if (!fermi) { if (this.piantato) { this.stacca = 1; for (const g of this.gambe) g.da.copy(g.p).sub(g.casa); } this.piantato = false; this.stacca = Math.max(0, this.stacca - dt / 0.18); const k = this.stacca ** 2 * (3 - 2 * this.stacca); for (const g of this.gambe) { g.p.copy(g.casa).addScaledVector(g.da, k); g.t = 1; } return; } // i piedi piantati tornano all'animazione, non ci saltano
    if (!this.piantato) { for (const g of this.gambe) { if (!this.stacca) g.p.copy(g.casa); g.t = 1; } this.stacca = 0; this.piantato = true; }
    const soglia = 0.13 * this.alto; let inPasso = -1; for (const g of this.gambe) if (g.t < 1) inPasso = g.gruppo;
    let peggio = 0, chi = -1; for (const g of this.gambe) if (g.t >= 1) { const d = Math.hypot(g.casa.x - g.p.x, g.casa.z - g.p.z); if (d > peggio) { peggio = d; chi = g.gruppo; } }
    if (inPasso < 0 && (peggio > soglia || (this.vivo < 0.35 && peggio > 0.02 * this.alto))) for (const g of this.gambe) if (g.gruppo === chi && g.t >= 1) { g.t = 0; g.da.copy(g.p); }
    for (const g of this.gambe) { if (g.t < 1) { g.t = Math.min(1, g.t + dt / PASSO); const e = g.t * g.t * (3 - 2 * g.t); g.p.lerpVectors(g.da, g.casa, e); g.p.y += Math.sin(g.t * Math.PI) * 0.09 * this.alto; } else { const d = Math.hypot(g.casa.x - g.p.x, g.casa.z - g.p.z), m = 0.42 * this.alto; if (d > m) { v1.copy(g.casa).sub(g.p).multiplyScalar(1 - m / d); g.p.add(v1); } g.p.y += (g.casa.y - g.p.y) * Math.min(1, dt * 20); } }
  }
  /** due ossa e un punto: il ginocchio si piega quanto serve e il piede resta piatto come nell'animazione */
  private appoggia(g: Gamba) {
    const a = posto(g.su, v1), b = posto(g.mezzo, v2), c = posto(g.giu, v3), t = v5.copy(g.p).setY(g.p.y + g.su_giu), l1 = a.distanceTo(b), l2 = b.distanceTo(c), ora = a.distanceTo(c), vuole = Math.max(Math.abs(l1 - l2) + 0.01, Math.min((l1 + l2) * 0.992, a.distanceTo(t)));
    if (Math.abs(ora - vuole) > 1e-4) { n1.copy(b).sub(a).cross(v4.copy(c).sub(b)); if (n1.lengthSq() < 1e-9) { const d = this.verso(); n1.set(Math.cos(d), 0, -Math.sin(d)); } n1.normalize(); const ang = (x: number) => Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - x * x) / (2 * l1 * l2)))); giraNelMondo(g.mezzo, q1.setFromAxisAngle(n1, ang(ora) - ang(vuole))); g.mezzo.updateMatrixWorld(true); posto(g.giu, c); }
    v4.copy(c).sub(a).normalize(); n1.copy(t).sub(a).normalize(); giraNelMondo(g.su, q1.setFromUnitVectors(v4, n1)); g.su.updateMatrixWorld(true);
    g.giu.parent!.getWorldQuaternion(padre); g.giu.quaternion.copy(padre.invert().multiply(g.piede)); g.giu.updateMatrixWorld(true);
  }
}
