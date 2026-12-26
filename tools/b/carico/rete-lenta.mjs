// Una linea brutta tra il giocatore finto e il server, messa al posto del WebSocket: il client di rete del gioco non se ne accorge.
// Su un WebSocket (TCP) un pacchetto perso non sparisce: viene rispedito, arriva tardi e ferma tutti quelli dietro. È così che si simula qui il 2% di perdite.
import Presa from 'ws';
export const LENTA = { andata: 75, ballo: 15, persi: 0.02, rispedisce: 350, blocchi: 0, rompe: 0 };
/** il caso peggiore: 300 ms, blocchi fino a 3 secondi, e un comando su cinquanta che rompe la linea portandosi via per sempre quello che era in viaggio nei due versi */
export const PESSIMA = { andata: 150, ballo: 60, persi: 0.02, rispedisce: 700, blocchi: 3000, rompe: 0.02 };
let regole = LENTA; export const linea = (r) => { regole = r; };
export const conta = { su: 0, giu: 0, byteSu: 0, byteGiu: 0, rotte: 0 };

/** in fila per davvero: chi arriva tardi fa aspettare quelli dietro, e due timer non si scavalcano mai */
function tubo() {
  let ultimo = 0, timer; const fila = [], scola = () => { timer = undefined; while (fila.length && fila[0].t <= performance.now()) fila.shift().f(); if (fila.length) timer = setTimeout(scola, Math.max(1, fila[0].t - performance.now())); };
  return (f) => {
    const r = regole, ora = performance.now(); let t = ora + r.andata + Math.random() * r.ballo; for (let a = r.rispedisce; Math.random() < r.persi && a < 6000; a *= 2) t += a; if (r.blocchi && Math.random() < 0.004) t += Math.random() * r.blocchi;
    fila.push({ t: (ultimo = Math.max(ultimo, t)), f }); timer ??= setTimeout(scola, ultimo - ora);
  };
}
export class ReteLenta {
  readyState = 0; binaryType = 'arraybuffer'; onopen = null; onmessage = null; onclose = null; onerror = null; #su = tubo(); #giu = tubo(); #ws; #via = false;
  constructor(url) {
    const w = (this.#ws = new Presa(url, { perMessageDeflate: false })); w.binaryType = 'arraybuffer';
    w.on('open', () => this.#giu(() => { if (this.#via) return; this.readyState = 1; this.onopen?.({}); }));
    w.on('message', (d, binario) => { const v = binario ? d : Buffer.from(d).toString(); conta.giu++; conta.byteGiu += binario ? d.byteLength : v.length; this.#giu(() => { if (!this.#via) this.onmessage?.({ data: v }); }); });
    w.on('close', (code, m) => { const reason = String(m ?? ''); this.#giu(() => this.#fine(code, reason)); }); w.on('error', () => {});
  }
  #fine(code, reason = '') { if (this.#via) return; this.#via = true; this.readyState = 3; this.onclose?.({ code, reason }); }
  send(b) { if (this.readyState !== 1) return; const v = typeof b === 'string' ? b : b.slice(); conta.su++; conta.byteSu += v.byteLength ?? v.length; if (typeof v !== 'string' && Math.random() < regole.rompe) { conta.rotte++; return this.taglia(); } this.#su(() => { if (this.#ws.readyState === 1) this.#ws.send(v); }); }
  close(code = 1000, reason = '') { if (this.#via) return; this.readyState = 2; this.#via = true; this.#su(() => { try { this.#ws.close(code === 1000 ? undefined : code, reason); } catch { this.#ws.terminate(); } }); }
  /** la linea cade: quello in viaggio è perso. Il server se ne accorge subito */ taglia() { this.#ws.terminate(); this.#fine(1006); }
  /** il telefono cambia rete: il client lo sa, il server no. Il vecchio collegamento resta lì, aperto e muto */ muta() { this.#ws.pause(); this.#ws.send = () => {}; this.#fine(1006); }
  /** il telefono si spegne o va in galleria: nessuno lo sa, nemmeno il client */ spegne() { this.#ws.pause(); this.#ws.send = () => {}; this.#via = true; }
}
