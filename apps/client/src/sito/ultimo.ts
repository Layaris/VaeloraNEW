// Con chi si è giocato l'ultima volta da questo dispositivo: solo nome e aspetto, mai il gettone. Serve a rientrare con un tocco e senza chiedere niente al server.
import type { Classe, Fattezze } from '@vaelora/protocol';
export interface Personaggio { nome: string; classe: Classe; corpo: 'm' | 'f'; regno: 'solenne' | 'umbrar'; fattezze?: Fattezze }
const CHIAVE = 'vaelora.ultimo', GETTONE = 'vaelora.accesso';
export function ultimo(): Personaggio | null {
  try { if (!localStorage.getItem(GETTONE)) return null; const p = JSON.parse(localStorage.getItem(CHIAVE) ?? 'null') as Personaggio | null; return p && typeof p.nome === 'string' && /^(guerriero|ninja|eclissario|sciamana)$/.test(p.classe) && /^(m|f)$/.test(p.corpo) && /^(solenne|umbrar)$/.test(p.regno) ? p : null; } catch { return null; }
}
export function ricorda(p: Personaggio | null) { try { if (p) localStorage.setItem(CHIAVE, JSON.stringify(p)); else localStorage.removeItem(CHIAVE); } catch { /* memoria vietata: la prossima volta si passa dal fuoco */ } }
