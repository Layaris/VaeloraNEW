// COMPAGNI E AVVERSARI FINTI per le Tre Torri: servono a provarle da soli, alle prove e a misurare quanto pesa il campo pieno. SOLO in modalità di prova: il server non carica mai questo file.
import { torri as L } from '@vaelora/mappe';
import type { Classe, Regno, Squadra } from '@vaelora/protocol';
import { attArma, creaCaso, difSet, EVENTO_GUERRA, GUERRA, moltPiu } from '@vaelora/shared';
import { ARMA, VIE } from '../combattimento/duellanti.ts';
import { ABILITA } from '../combattimento/interprete.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import { salvatoPer } from '../cripta/squadra.ts';
import type { Entita, Salvataggio } from '../nucleo.ts';
import type { Simulazione } from '../simulazione.ts';
import { bigliettoGuerra, type BigliettoGuerra } from './biglietto.ts';
import { visita, type Visita } from './visita.ts';

const NOMI = ['Alma', 'Bruno', 'Cesira', 'Dario', 'Elvio', 'Fosca', 'Gildo', 'Irma', 'Livio', 'Mirta', 'Nevio', 'Olga', 'Primo', 'Rosa', 'Sante', 'Tullia', 'Ubaldo', 'Vera', 'Zeno', 'Agata'];
const piu = (l: number) => 2 + 5 * (l / 99) ** 0.7;
export const nomeFinto = (i: number) => NOMI[i % NOMI.length]! + (i < NOMI.length ? '' : 'abcdefghi'[Math.floor(i / NOMI.length) - 1]);
/** un salvataggio con il biglietto di questa guerra */
export function salvatoGuerra(via: string, livello: number, nome: string, b: Partial<BigliettoGuerra> & { id: string; inizio: number }): Salvataggio {
  const s = salvatoPer(via, livello, nome); delete (s.extra.oggetti as Record<string, unknown>).cripta; (s.extra.oggetti as Record<string, unknown>).guerra = { fino: b.inizio + EVENTO_GUERRA.durata * 60 + GUERRA.proposte.classificaSecondi, da: { x: 0, z: 0, canale: 1 }, ...b }; return s;
}
/** Mette nel campo le due squadre e le fa giocare: chiamare `pensa()` prima di ogni passo. `mio`: chi gioca davvero, conta nella sua squadra. */
export function creaFinti(sim: Simulazione, o: { perSquadra: [number, number]; livello: number; mio?: Entita; id?: string; inizio?: number; seme?: number; /** quanto è svelto a reagire e a colpire, 0-1 */ bravura?: number; /** anche `mio` ha l'arma e l'armatura del suo livello, come gli altri */ pari?: boolean }) {
  const m = sim.mondo, caso = creaCaso((o.seme ?? 1) * 31 + 7), b0 = o.mio && (o.mio.g!.oggetti.guerra as BigliettoGuerra), id = b0?.id ?? o.id ?? '1', inizio = b0?.inizio ?? o.inizio ?? m.adesso(), O = m.s.oggetti, vero = O.bonus.bind(O), finti = new Set<Entita>(), nomi = new Set<string>(), bravura = o.bravura ?? 0.7; if (o.pari && o.mio) nomi.add(o.mio.g!.stato.nome);
  O.bonus = (e) => { const v = vero(e); if (!nomi.has(e.g!.stato.nome)) return v; const l = e.livello, via = e.g!.stato.via ?? ''; return { ...v, arma: { tipo: ARMA[via] ?? 'spada', livello: l, piu: 0 }, attArma: attArma(l) * moltPiu(piu(l)), difesa: difSet(l) * moltPiu(piu(l)) * (['via_lama', 'via_pugnale', 'via_arco', 'via_fenice'].includes(via) ? 0.78 : 1) }; };
  const modelli = new Map<string, Salvataggio>(), gente: { e: Entita; torre: number; fino: number; via: number; bloccato: number; px: number; pz: number; prossimo: number }[] = []; let k = 0, n = 0;
  for (const s of [0, 1] as Squadra[]) for (let i = o.mio && o.mio.squadra === s ? 1 : 0; i < o.perSquadra[s]; i++, n++) {
    const v = VIE[(n * 3 + s) % VIE.length]!, nome = nomeFinto(n), livello = Math.max(15, o.livello + (n % 5) - 2), chiave = v.via + livello; let s0 = modelli.get(chiave); if (!s0) modelli.set(chiave, (s0 = salvatoGuerra(v.via, livello, 'Finto', { id, inizio })));
    const c = structuredClone(s0), corpo = n % 2 ? 'f' : 'm'; c.stato.nome = nome; c.stato.corpo = corpo; (c.extra.oggetti as { chiave?: string }).chiave = 'finto' + n; bigliettoGuerra(c)!.squadra = s; bigliettoGuerra(c)!.inizio = inizio; { const v = o.mio && visita(o.mio); /* guerra tra Compagnie: lo stesso biglietto di chi prova, nella squadra giusta */ if (v?.sfida) (c.extra.oggetti as { visita?: Visita }).visita = { ...structuredClone(v), dentro: false, sfida: { inizio: v.sfida.inizio, squadra: s, modo: v.sfida.modo, misura: v.sfida.misura, nomi: v.sfida.nomi } }; } nomi.add(nome);
    const e = m.giocatori.get(sim.entra({ t: 'entra', nome, classe: v.classe as Classe, corpo, regno: (o.mio?.regno ?? 'solenne') as Regno }, c))!; m.s.giocatore.ricalcola(e); e.vita = e.vitaMax; finti.add(e); gente.push({ e, torre: i % 3, fino: 0, via: 0, bloccato: 0, px: e.x, pz: e.z, prossimo: caso.numero() });
  }
  function gioca(q: (typeof gente)[number]) {
    const { e } = q, st = e.g!.stato, s = e.squadra!, cmd = (c: object) => sim.comando(e.id, { n: ++k, ...c } as never); if (e.morto) return;
    const muovi = (dir: number | null) => cmd({ t: 'muovi', dx: dir === null ? 0 : Math.sin(dir), dz: dir === null ? 0 : Math.cos(dir), x: e.x, z: e.z }), l = lavoro(e);
    if (m.s.guerra!.ferma) return muovi(null); if (l.mossa && m.ora < l.mossa.fine) return;
    if (m.ora > q.fino) { q.fino = m.ora + caso.tra(25, 60); if (caso.prova(0.5)) q.torre = caso.intero(0, 2); }
    if (e.vita < e.vitaMax * 0.45 && st.pozioni.vita && l.pozione.vita.prontaA <= m.ora) cmd({ t: 'pozione', tipo: 'vita' }); if (st.mana < st.manaMax * 0.3 && l.pozione.mana.prontaA <= m.ora) cmd({ t: 'pozione', tipo: 'mana' });
    const nemico = m.vicine(e.x, e.z, 15, undefined, false, (x) => m.s.combattimento.nemici(e, x)).sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z) || a.id - b.id)[0];
    const T = L.TORRI[q.torre]!, daTorre = Math.hypot(T.x - e.x, T.z - e.z), B = L.BASI[s], inCampo = Math.hypot(B.x - e.x, B.z - e.z) < B.raggio + 1;
    /** chi è fermo contro qualcosa gira al largo per un attimo */ const verso = (x: number, z: number) => { const d = Math.atan2(x - e.x, z - e.z), mosso = Math.hypot(e.x - q.px, e.z - q.pz); q.px = e.x; q.pz = e.z; q.bloccato = mosso < 0.12 ? q.bloccato + 1 : Math.max(0, q.bloccato - 1); if (q.bloccato > 3) { q.via = m.ora + 0.9; q.bloccato = 0; } muovi(m.ora < q.via ? d + (e.id % 2 ? 1.3 : -1.3) : d); };
    if (inCampo) return verso(B.x + Math.sin(B.dir) * 18, B.z);
    if (!nemico) { const a = (e.id * 2.4) % 6.28, r = 3.4 + (e.id % 5); return daTorre < 9 && Math.hypot(T.x + Math.sin(a) * r - e.x, T.z + Math.cos(a) * r - e.z) < 1.5 ? muovi(null) : verso(T.x + Math.sin(a) * r, T.z + Math.cos(a) * r); }
    const d = Math.hypot(nemico.x - e.x, nemico.z - e.z) - nemico.raggio, dir = Math.atan2(nemico.x - e.x, nemico.z - e.z), tiro = l.arma.portata > 5, ideale = tiro ? Math.min(l.arma.portata - 1.5, 10) : l.arma.portata * 0.75; if (d > ideale) verso(nemico.x, nemico.z); else muovi(null);
    if (!caso.prova(bravura)) return;
    for (const v of [...st.abilita].sort((p, r) => ABILITA.get(r.id)!.coefficiente - ABILITA.get(p.id)!.coefficiente)) {
      const a = ABILITA.get(v.id)!; if (!v.livello || v.prontaA > m.ora || st.mana < v.mana) continue; if (a.tipo === 'cura') { if (e.vita < e.vitaMax * 0.6) { cmd({ t: 'abilita', id: v.id, dir, bersaglio: e.id }); return; } continue; }
      if (a.tipo === 'potenziamento') { if (d < 10 && !m.s.combattimento.ha(e, v.id)) { cmd({ t: 'abilita', id: v.id, dir }); return; } continue; }
      const f = a.forma!, portata = f.tipo === 'linea' ? f.lunghezza : 'gittata' in f ? f.gittata : f.raggio; if (d <= portata - 0.2) { cmd({ t: 'abilita', id: v.id, dir, punto: { x: nemico.x, z: nemico.z }, bersaglio: nemico.id }); return; }
    }
    if (d <= l.arma.portata + 0.2) cmd({ t: 'attacca', dir, bersaglio: nemico.id });
  }
  return {
    gente: gente.map((q) => q.e),
    /** ognuno pensa quattro volte al secondo, un po' per passo: come persone, non tutti insieme */
    pensa() { for (const q of gente) if (m.ora >= q.prossimo) { q.prossimo = m.ora + 0.2 + caso.numero() * 0.1; gioca(q); } if (m.passo % 40 === 0) for (const e of finti) sim.ritira(e.id); },
  };
}
