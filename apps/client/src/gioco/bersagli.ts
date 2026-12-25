// Bersagli di prova: tre bestie ferme davanti all'eroe, una addosso, una di lato e una lontana (?bersagli=lupo_grigio).
// Servono a giudicare ogni abilità sul corpo colpito, senza simulazione e sempre uguali.
import type { Regista } from './regista.ts';

const POSTI = [[0.1, 2], [-1.5, 2.9], [1.7, 4.1]] as const;
/** metri e mezza apertura (radianti) entro cui la prova considera colpito: gli stessi di dati/classi.json */
export const PORTATA: Record<string, [number, number]> = { ruota_tempesta: [4.4, 4], carica_leone: [9.5, 0.7], fendente_sole: [5.4, 0.87], colpo_spaccaguardia: [3.4, 0.8], urlo_guerra: [5.4, 4], pestone_sismico: [4.9, 4], affondo_ruggente: [4.9, 0.8], lame_gemelle: [3.5, 0.74], passo_ombra: [10, 1.05], pioggia_lame: [4.5, 4], lama_volante: [9, 0.6], freccia_perforante: [16, 0.35], raffica: [14, 0.4], cielo_frecce: [14, 0.5], attacco: [2.8, 0.8] };

export class Bersagli {
  private id = 9000; private vivi: number[] = []; private riposi = false;
  constructor(private regista: Regista, private modello: string, private quanti = 3) {}
  /** li rimette al loro posto davanti a chi attacca */
  schiera(x: number, z: number, dir: number) {
    for (const id of this.vivi) this.regista.evento({ t: 'sparisce', id, motivo: 'lontano' } as never); this.vivi.length = 0;
    for (const [l, d] of POSTI.slice(0, this.quanti)) { const id = ++this.id; this.vivi.push(id); this.regista.evento({ t: 'appare', e: { id, tipo: 'mostro', modello: this.modello, nome: '', livello: 5, vita: 1e6, vitaMax: 1e6, x: x + Math.sin(dir) * d + Math.cos(dir) * l, z: z + Math.cos(dir) * d - Math.sin(dir) * l, dir: dir + Math.PI + l * 0.25, ostile: true } } as never); }
  }
  colpisci(nome: string, x: number, z: number, dir: number, ultimo: boolean) {
    const [raggio, arco] = PORTATA[nome] ?? [0, 0];
    for (const id of this.vivi) { const a = this.regista.attori.get(id); if (!a) continue; const d = Math.hypot(a.x - x, a.z - z), g = Math.atan2(a.x - x, a.z - z) - dir, k = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))); if (d > raggio || (k > arco && d > 1.7)) continue; this.regista.evento({ t: 'colpo', da: this.regista.io, a: id, danno: 100, tipo: 'abilita', mossa: nome === 'attacco' ? undefined : nome, critico: false, vita: 9e5, ultimo } as never); }
  }
}
