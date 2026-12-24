// GESTI (docs/16.1): salutare, sedersi a terra, e in due abbracciarsi, sfidarsi, ballare. Non danno niente: sono solo da vedere.
// Il server decide chi li fa e quando finiscono; il movimento del corpo lo disegna il client con l'evento 'gesto' e, per chi è seduto, con `seduto` nella scheda.
import { DATI } from '@vaelora/shared';
import type { Entita, Mondo, Sistema } from '../nucleo.ts';
import { lavoro } from '../combattimento/lavoro.ts';

export interface DatoGesto { id: string; nome: string; coppia?: boolean; /** resta finché non si fa altro */ resta?: boolean }
const G = DATI.sociale.gesti; export const GESTI: readonly DatoGesto[] = G.elenco;
/** misure tecniche: m a cui si sta per un gesto in due (come per rialzare); m di cui ci si può spostare restando seduti; s quanto vale una richiesta, come un invito nel gruppo */ const PORTATA = 3, FERMO = 0.05, INVITO = 60;

export function creaGesti(m: Mondo): Sistema {
  const seduti = new Map<Entita, { x: number; z: number }>(), /** quando finisce il gesto in corso */ fino = new Map<number, number>(), inviti = new Map<number, { da: number; id: string; scade: number }[]>();
  function alza(e: Entita) { if (seduti.delete(e)) e.seduto = undefined; }
  /** perché adesso non può; niente = può */
  const impedito = (e: Entita) => (e.morto ? 'morto' : m.s.combattimento.inCombattimento(e) ? 'in_combattimento' : e.sella ? 'gesto.sella' : m.s.canti.occupato(e) || !m.s.combattimento.puoAgire(e) || lavoro(e).mossa ? 'altro' : undefined);
  function fa(e: Entita, id: string, con?: Entita) { alza(e); fino.set(e.id, m.ora + G.durata); if (con) { e.dir = Math.atan2(con.x - e.x, con.z - e.z); } m.manda({ t: 'gesto', chi: e.id, id, ...(con && { con: con.id }) }, { vicino: e }); }
  m.quando('uscito', ({ chi }) => { seduti.delete(chi); fino.delete(chi.id); inviti.delete(chi.id); });
  return {
    comando(e, c) {
      if (c.t !== 'gesto') return false; const no = (motivo: string) => { m.manda({ t: 'esito', op: 'gesto', ok: false, motivo }, { solo: e.id }); return true; };
      const g = GESTI.find((q) => q.id === c.id); if (!g) return no('sconosciuta'); if (g.resta && e.seduto) { alza(e); return true; }
      const x = impedito(e); if (x) return no(x); if ((fino.get(e.id) ?? 0) > m.ora) return no('attendi');
      if (g.resta) { fa(e, g.id); seduti.set(e, { x: e.x, z: e.z }); e.seduto = true; return true; }
      if (!g.coppia) { fa(e, g.id); return true; }
      // in due: il primo chiede, il gesto parte quando l'altro risponde con lo stesso
      const lui = c.con === undefined ? undefined : m.giocatori.get(c.con); if (!lui || lui === e) return no('gesto.con_chi'); if (Math.hypot(lui.x - e.x, lui.z - e.z) > PORTATA) return no('lontano');
      if (m.s.sociale?.accetta(lui, e) === false) return no('sociale.non_accetta');
      const mie = inviti.get(e.id) ?? [], i = mie.findIndex((q) => q.da === lui.id && q.id === g.id && q.scade > m.ora);
      if (i >= 0) { if (impedito(lui)) return no('gesto.non_puo'); inviti.set(e.id, mie.filter((_, k) => k !== i)); fa(e, g.id, lui); alza(lui); fino.set(lui.id, m.ora + G.durata); lui.dir = Math.atan2(e.x - lui.x, e.z - lui.z); return true; }
      const sue = (inviti.get(lui.id) ?? []).filter((q) => q.scade > m.ora); if (sue.some((q) => q.da === e.id)) return no('gesto.gia_chiesto');
      inviti.set(lui.id, [...sue, { da: e.id, id: g.id, scade: m.ora + INVITO }]); m.manda({ t: 'gesto_invito', da: e.id, nome: e.nome, id: g.id }, { solo: lui.id }); m.manda({ t: 'esito', op: 'gesto', ok: true, motivo: 'gesto.chiesto', dati: { nome: lui.nome } }, { solo: e.id }); return true;
    },
    passo() {
      for (const [e, p] of seduti) if (e.morto || e.sella || Math.hypot(e.x - p.x, e.z - p.z) > FERMO || lavoro(e).mossa || m.s.combattimento.inCombattimento(e) || m.s.canti.occupato(e)) alza(e);
    },
  };
}
