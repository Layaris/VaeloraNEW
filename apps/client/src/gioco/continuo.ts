// Tutto quello che rende continuo il movimento sullo schermo: l'orologio con cui si guarda il server, la strada tra una fotografia e l'altra, le molle che assorbono i cambi, il fermo immagine di un corpo solo.
// Funzioni pure, provate da sole in continuo.test.ts; quello che si vede nella partita vera lo misura tools/b/fluidita-lotta.mjs.

/** Gli altri si vedono almeno questi secondi nel passato (docs/21.7): due fotografie avanti, così si sa già dove stanno andando. */ const RITARDO = 0.1, RITARDO_MASSIMO = 0.25;
/** le fotografie sono una ogni tanti secondi */ const PASSO_FOTO = 0.05;

/** L'istante del server che si sta disegnando. Scorre sempre: se la rete balla o il gioco ha perso un fotogramma rallenta o accelera di poco, non salta mai. */
export class Orologio {
  /** ora di qui meno ora del server, con il viaggio più svelto visto finora */ private scarto: number | null = null; private vista: number | null = null; /** di quanto ballano gli arrivi, quasi il peggio */ private balla = 0; private viste = 0;
  /** è arrivata una fotografia fatta a `ora` */
  riceve(t: number, ora: number) {
    const s = t - ora; this.scarto = this.scarto === null ? s : Math.min(s, this.scarto + 0.0005); const b = s - this.scarto; this.viste++;
    this.balla = b > this.balla ? this.balla + (b - this.balla) * 0.5 : this.balla * 0.985; }
  /** ora della simulazione adesso, per sapere se un'abilità è pronta */ ora(t: number) { return t - (this.scarto ?? 0); }
  /** quanto si sta indietro */ get ritardo() { return Math.min(RITARDO_MASSIMO, RITARDO + Math.max(0, this.balla - 0.015)); }
  /** un fotogramma: torna l'istante del server da disegnare */
  avanza(dt: number, t: number): number {
    const meta = this.ora(t) - this.ritardo; if (this.vista === null || this.viste < 6 || Math.abs(meta - this.vista) > 0.6) return (this.vista = meta); // appena entrati, o dopo un buco vero: lì si riparte
    this.vista += dt; const manca = meta - this.vista; return (this.vista += Math.max(-0.12 * dt, Math.min(0.15 * dt, manca * Math.min(1, 6 * dt)))); }
  azzera() { this.scarto = this.vista = null; this.balla = this.viste = 0; }
}

export interface Foto { t: number; x: number; z: number; dir: number; /** che cosa faceva: la corsa comincia e finisce quando si vede il corpo partire e fermarsi, non un decimo prima */ fa?: string }
/** nessuno corre più di tanti metri al secondo */ const CORSA_M = 7;
/** Dopo un buco tra due righe: chi era fermo è ripartito da poco, chi è lontano nella folla si era mosso per tutto il tempo (il server lo racconta 5 o 2 volte al secondo). Lo dice la strada fatta. */
export const ripartenza = (u: { t: number; x: number; z: number }, r: { x: number; z: number }, ora: number) => Math.max(u.t, ora - Math.max(0.1, Math.hypot(r.x - u.x, r.z - u.z) / CORSA_M));

/** Le ultime posizioni di uno che si muove, e dove sta in un istante qualunque: posizione, velocità e verso continui. */
export class Traccia {
  readonly foto: Foto[] = []; /** ogni quanto arrivano le sue righe quando si muove */ private cadenza = PASSO_FOTO; private indietro = 0; x = 0; z = 0; dir = 0; v = 0; fa: string | undefined;
  get vuota() { return !this.foto.length; } /** dove il server dice che è adesso, più avanti di quello che si vede, e dove sarà tra poco se continua così */ fra(ultima: number, sec: number): { x: number; z: number } | undefined { const f = this.foto, b = f[f.length - 1], a = f[f.length - 2]; if (!a || !b || ultima > b.t + this.cadenza * 0.8) return b; const k = sec / Math.max(PASSO_FOTO / 2, b.t - a.t); return { x: b.x + (b.x - a.x) * k, z: b.z + (b.z - a.z) * k }; }
  metti(ora: number, x: number, z: number, dir: number, da: { x: number; z: number; dir: number }, fa?: string, /** un mostro: se si sposta di colpo è perché l'hanno spinto */ spinto = false) {
    const f = this.foto, u = f[f.length - 1]; if (spinto && u && ora - u.t > 1e-4) { const p = f[f.length - 2], dx = x - u.x, dz = z - u.z, d = Math.hypot(dx, dz), va = (a: Foto, b: { x: number; z: number }, h: number) => Math.hypot(b.x - a.x, b.z - a.z) / h;
      // il server sposta chi è spinto tutto in un passo: qui scivola via in un attimo, veloce ma continuo. La strada di prima si sposta con lui e la differenza si scioglie
      /* corre e le sue righe arrivano rade (folla, server in affanno): non l'ha spinto nessuno */ const vera = va(u, { x, z }, ora - u.t); const continua = (fa === 'corre' || fa === 'cammina') && ora - u.t < 0.6 && ((ora - u.t > 0.07 && vera < CORSA_M * 1.3) /* una carica annunciata: una riga ogni decimo sembrava una spinta dopo l'altra, il cinghiale restava otto metri indietro e poi li recuperava tutti insieme */ || (ora < this.slancio && vera < 30));
      if (!continua && d > 0.5 && d < 6 && va(u, { x, z }, Math.min(PASSO_FOTO, ora - u.t)) > 16 && (!p || va(p, u, u.t - p.t) < 14)) { for (const q of f) { q.x += dx; q.z += dz; } this.sx.metti(-dx); this.sz.metti(-dz); this.scioglie = ora; } } if (!u) { f.push({ t: ora - 0.1, x: da.x, z: da.z, dir: da.dir }); if (!this.messo && Math.hypot(x - da.x, z - da.z) < 4) { this.px.metti(da.x); this.pz.metti(da.z); this.messo = true; } /* la prima volta che si muove parte da dove lo si vedeva: saltava di venti centimetri */ } else if (ora - u.t < 1e-4) { u.x = x; u.z = z; u.dir = dir; u.fa = fa; return; } else {
      const buco = ora - u.t; if (buco > PASSO_FOTO * 1.5) { // chi sta fermo non manda righe. Se invece correva e ha continuato, è solo la folla: il server lo racconta più di rado
        const p = f[f.length - 2], vp = p ? Math.hypot(u.x - p.x, u.z - p.z) / (u.t - p.t) : 0, v = Math.hypot(x - u.x, z - u.z) / buco; const continua = buco < 0.6 && vp > 0.4 && v > vp * 0.55; if (continua) this.cadenza = buco; else { const t = ripartenza(u, { x, z }, ora); if (t > u.t + 1e-3) f.push({ ...u, t }); } } else this.cadenza = PASSO_FOTO; }
    f.push({ t: ora, x, z, dir, fa }); while (f.length > 14) f.shift(); }
  /** il corpo ha un peso: nessuno si ferma o parte nello spazio di un fotogramma */ private px = new Morbido(45); private pz = new Morbido(45); /** chi arriva lanciato in carica frena in un po' più di spazio */ private lanciato = 0; private carica = 0; private messo = false; /** fino a quando può partire una carica o un balzo già annunciato (ora del server): il corpo si prepara a partire, così non scatta da fermo a quattordici metri al secondo */ slancio = -9; /** spinta ancora da vedere, e da quando comincia */ private sx = new Scarto(24, 2.5); private sz = new Scarto(24, 2.5); private scioglie = 0;
  guarda(vista: number, dt: number, ultima: number) { if (!this.foto.length) return; this.cerca(vista, dt, ultima); if (!this.sx.fermo || !this.sz.fermo) { if (vista >= this.scioglie) { this.sx.passo(dt); this.sz.passo(dt); } this.x += this.sx.x; this.z += this.sz.x; } if (!this.messo || Math.hypot(this.x - this.px.x, this.z - this.pz.x) > 4) { this.px.metti(this.x); this.pz.metti(this.z); this.messo = true; } else { if (this.v > 14) this.carica = 0.3; else this.carica = Math.max(0, this.carica - dt); this.lanciato = this.v > 8 ? 0.35 : Math.max(0, this.lanciato - dt); this.px.w = this.pz.w = this.px.w + ((this.carica ? 19 /* un cinghiale in carica fa 19 metri al secondo */ : this.lanciato || vista < this.slancio ? 26 : 45) - this.px.w) * (1 - Math.exp(-14 * dt)); this.x = this.px.passo(this.x, dt); this.z = this.pz.passo(this.z, dt); } }
  /** ultima: di quando è l'ultima fotografia arrivata, di chiunque sia. Se è più nuova della sua ultima riga, lui è fermo lì */
  private cerca(vista: number, dt: number, ultima: number) {
    const f = this.foto; const m = Math.min(0.5, this.cadenza - PASSO_FOTO); this.indietro += Math.max(-0.2 * dt, Math.min(0.3 * dt, m - this.indietro)); vista -= this.indietro;
    while (f.length > 3 && f[2]!.t <= vista) f.shift(); let i = 0; while (i < f.length - 1 && f[i + 1]!.t <= vista) i++; const p = f[i]!, q = f[i + 1]; this.fa = p.fa;
    if (!q) { const o = f[i - 1], fermo = !o || ultima > p.t + this.cadenza * 0.8 || vista - p.t > 0.3, s = fermo ? 0 : Math.min(0.12, vista - p.t), k = o ? s / (p.t - o.t) : 0; /* la riga dopo è in ritardo: si prosegue un attimo, poi si aspetta */ this.x = p.x + (o ? (p.x - o.x) * k : 0); this.z = p.z + (o ? (p.z - o.z) * k : 0); this.dir = p.dir; this.v = fermo || !o ? 0 : Math.hypot(p.x - o.x, p.z - o.z) / (p.t - o.t); return; }
    const o = i > 0 ? f[i - 1] : undefined, r = f[i + 2], h = q.t - p.t, k = Math.max(0, Math.min(1, (vista - p.t) / h)), vx = (q.x - p.x) / h, vz = (q.z - p.z) / h, [ax, az] = verso(o, p, q), [bx, bz] = r ? verso(p, q, r) : [vx, vz];
    // curva che passa dalle fotografie con la velocità giusta in ognuna: tra un aggiornamento e l'altro non c'è gradino
    const k2 = k * k, k3 = k2 * k, h1 = k3 - 2 * k2 + k, h2 = 3 * k2 - 2 * k3, h3 = k3 - k2; this.x = p.x + (q.x - p.x) * h2 + (ax * h1 + bx * h3) * h; this.z = p.z + (q.z - p.z) * h2 + (az * h1 + bz * h3) * h; this.v = Math.hypot(vx, vz); this.dir = p.dir + giro(q.dir - p.dir) * k; }
}
/** velocità in un punto, da chi viene prima e chi dopo. Dove ci si ferma o si parte è zero: niente rimbalzi oltre il posto */
function verso(o: Foto | undefined, p: Foto, q: Foto): [number, number] {
  if (!o) return [(q.x - p.x) / (q.t - p.t), (q.z - p.z) / (q.t - p.t)]; const a = p.t - o.t, b = q.t - p.t, ax = (p.x - o.x) / a, az = (p.z - o.z) / a, bx = (q.x - p.x) / b, bz = (q.z - p.z) / b; if (Math.hypot(ax, az) < 0.25 || Math.hypot(bx, bz) < 0.25) return [0, 0];
  const w = a / (a + b), x = bx * w + ax * (1 - w), z = bz * w + az * (1 - w), l = Math.hypot(x, z), m = 3 * Math.min(Math.hypot(ax, az), Math.hypot(bx, bz)), s = l > m ? m / l : 1; return [x * s, z * s]; }
export const giro = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Un valore che raggiunge la sua meta senza strappi né rimbalzi (molla con smorzo critico): anche se la meta salta, posizione e velocità restano continue. `w` è quanto è rapida. Uguale a qualunque numero di fotogrammi. */
export class Morbido {
  x = 0; v = 0; constructor(/** si può cambiare in corsa: il movimento resta continuo */ public w: number) {}
  passo(meta: number, dt: number) { const e = Math.exp(-this.w * dt), d = this.x - meta, q = (this.v + d * this.w) * dt; this.v = (this.v - q * this.w) * e; this.x = meta + (d + q) * e; return this.x; }
  /** un angolo: per la strada più corta */ gira(meta: number, dt: number) { return this.passo(this.x + giro(meta - this.x), dt); }
  metti(x: number) { this.x = x; this.v = 0; return x; }
}

/** Uno spostamento che è già successo e si deve ancora vedere: due molle in fila. Parte piano, corre, arriva piano; anche se se ne aggiunge un altro a metà. Con una molla sola quattro metri di spinta partivano di scatto. */
export class Scarto {
  private a: Morbido; private b: Morbido; constructor(/** quanto è rapido, fino a `metri` di strada */ private w = 18, private metri = 3) { this.a = new Morbido(w); this.b = new Morbido(w); } get x() { return this.b.x; } get fermo() { return !this.a.x && !this.b.x; }
  /** da aggiungere a quello che resta */ metti(d: number) { const era = this.fermo; this.a.x += d; this.b.x += d; this.a.w = this.b.w = Math.min(era ? this.w : this.b.w, this.svelto(d)); } azzera() { this.a.metti(0); this.b.metti(0); }
  private svelto(d = this.a.x) { return this.w * Math.min(1, Math.sqrt(this.metri / Math.max(0.01, Math.abs(d)))); }
  /** più è lunga la strada più tempo ci vuole: la spinta che si sente resta la stessa */ passo(dt: number) { const w = this.svelto(); this.a.w = this.b.w = this.b.w + (w - this.b.w) * (1 - Math.exp(-8 * dt)); this.b.passo(this.a.passo(0, dt), dt); if (Math.abs(this.a.x) + Math.abs(this.b.x) < 0.001 && Math.abs(this.b.v) < 0.01) this.azzera(); return this.b.x; }
}

/** Il corpo ha un peso: per quanto la strada cambi di colpo (un albero in corsa, il piede che spinge all'inizio di un affondo), in un fotogramma la velocità disegnata cambia solo di tanto. Il resto si recupera subito dopo.
 * Finché non serve non aggiunge nessun ritardo: chi corre e gira è disegnato esattamente dov'è. */
export class Peso {
  private x = new Morbido(14); private z = new Morbido(14); private px = NaN; private pz = 0; private vx = 0; private vz = 0; /** velocità disegnata */ private wx = 0; private wz = 0;
  /** dov'è adesso: torna di quanto spostarlo */
  passo(x: number, z: number, dt: number, strappo = STRAPPO): [number, number] {
    if (dt <= 0) return [this.x.x, this.z.x]; if (!(Math.hypot(x - this.px, z - this.pz) < 3)) { this.x.metti(0); this.z.metti(0); this.vx = this.vz = this.wx = this.wz = 0; this.px = x; this.pz = z; return [0, 0]; } // appena nato, o portato altrove
    const vx = (x - this.px) / dt, vz = (z - this.pz) / dt, dx = vx - this.vx, dz = vz - this.vz, d = Math.hypot(dx, dz), c = strappo * Math.min(3, dt * 60); if (d > c) { this.x.v -= dx * (1 - c / d); this.z.v -= dz * (1 - c / d); }
    this.px = x; this.pz = z; this.vx = vx; this.vz = vz; const ox = this.x.x, oz = this.z.x; let ax = this.x.passo(0, dt), az = this.z.passo(0, dt);
    // e comunque mai più di così, nemmeno quando si gira e parte dalla parte opposta: è la velocità disegnata a comandare
    const wx = vx + (ax - ox) / dt, wz = vz + (az - oz) / dt, ex = wx - this.wx, ez = wz - this.wz, e = Math.hypot(ex, ez), m = c * 1.7; if (e > m) { const k = m / e; this.wx += ex * k; this.wz += ez * k; ax = ox + (this.wx - vx) * dt; az = oz + (this.wz - vz) * dt; this.x.x = ax; this.z.x = az; this.x.v = this.wx - vx; this.z.v = this.wz - vz; } else { this.wx = wx; this.wz = wz; }
    return [ax, az]; }
}
/** metri al secondo che si possono prendere o perdere in un sessantesimo */ const STRAPPO = 1.5;

/** Passo in avanti di un colpo: dopo la parte `u` (0..1) del suo tempo, a che punto si è. Parte con la velocità che si ha già (`da`: i metri che si farebbero continuando così) e finisce fermo, esattamente a `metri` nella direzione del colpo. */
export function passoAvanti(u: number, metri: number, dir: number, da: { x: number; z: number }, /** uno scatto di molti metri */ scatto = false): [number, number] { const k = Math.max(0, Math.min(1, u)), l = Math.hypot(da.x, da.z), m = 3 * Math.max(metri, 0.4), a = (u < 0 ? u /* non è ancora cominciato: si va come prima */ : k ** 3 - 2 * k * k + k) * (l > m ? m / l : 1), b = (!scatto ? 3 * k * k - 2 * k ** 3 : /* metà strada si accelera e metà si frena, sempre uguale: di tutti i modi di farla in quel tempo è quello con lo strappo più piccolo */ k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2) * metri; return [da.x * a + Math.sin(dir) * b, da.z * a + Math.cos(dir) * b]; }

/** Tutto quello che serve a un corpo per muoversi senza scatti sullo schermo. */
export class Moto {
  readonly traccia = new Traccia(); /** da che parte è girato il corpo disegnato */ readonly gira = new Morbido(20); /** quanto si scosta per non entrare negli altri */ readonly sx = new Morbido(18); readonly sz = new Morbido(18);
  /** spinta, balzo, giro, piega e tremito di chi è colpito: un colpo nuovo riparte da dove si è */ readonly ux = new Morbido(34); readonly uz = new Morbido(34); /** quello che restava della spinta di prima quando ne arriva un'altra */ readonly peso = new Peso(); readonly rx = new Scarto(); readonly rz = new Scarto(); readonly su = new Morbido(40); readonly giro = new Morbido(26); readonly storce = new Morbido(30); readonly cede = new Morbido(30); readonly paura = new Morbido(40);
  constructor(dir: number) { this.gira.metti(dir); }
}

/** Fermo immagine di UN corpo (docs/04.5: solo chi colpisce, mai la camera, mai gli altri): la posa rallenta un attimo e poi recupera il tempo perso, così il colpo dopo arriva in orario. */
export class Fermo {
  private resta = 0; private debito = 0; ferma(sec: number) { this.resta = Math.max(this.resta, sec); }
  tempo(dt: number) { const q = Math.min(dt, this.resta); this.resta -= q; let d = dt - q * 0.7; this.debito += q * 0.7; if (!q && this.debito > 0) { const r = Math.min(this.debito, dt * 0.3); this.debito -= r; d += r; } return d; }
}

/** Dov'era il proprio eroe poco fa. La correzione del server racconta un posto vecchio di un viaggio di andata e ritorno: si confronta con dov'era l'eroe ALLORA e si applica solo la differenza.
 * Senza, chi corre e viene spinto (o corretto di poco) era anche tirato indietro di tutta la strada fatta nel frattempo: con 120 ms sono 75 cm che si vedevano. */
export class Passato {
  private f: { t: number; x: number; z: number }[] = [];
  segna(t: number, x: number, z: number) { this.f.push({ t, x, z }); while (this.f.length > 2 && this.f[1]!.t < t - 0.4) this.f.shift(); }
  /** il server dice (x, z): dove si va adesso (ax, az). Un viaggio lontano (Ritorno, segnalibro) porta esattamente lì */
  corretto(t: number, viaggio: number, x: number, z: number, ax: number, az: number): [number, number] {
    const f = this.f; let i = f.length - 1; while (i > 0 && f[i]!.t > t - viaggio) i--; const a = f[i], b = f[i + 1]; let px = ax, pz = az;
    if (a) { const k = b ? Math.max(0, Math.min(1, (t - viaggio - a.t) / Math.max(1e-6, b.t - a.t))) : 0; px = a.x + ((b?.x ?? a.x) - a.x) * k; pz = a.z + ((b?.z ?? a.z) - a.z) * k; }
    const dx = x - px, dz = z - pz; if (Math.hypot(dx, dz) > 12) { this.f.length = 0; return [x, z]; }
    for (const q of f) { q.x += dx; q.z += dz; } return [ax + dx, az + dz]; } // chi dice due volte la stessa cosa non sposta due volte
  azzera() { this.f.length = 0; }
}
