// Preferenze del giocatore, tenute sul dispositivo.
import { t } from './dom.ts';
import type { Audio3D } from '../contratti.ts';
export type AzioneTasto = 'avanti' | 'indietro' | 'sinistra' | 'destra' | 'salta' | 'schiva' | 'interagisci' | 'bersaglio' | 'vita' | 'mana' | 'ab1' | 'ab2' | 'ab3' | 'ab4' | 'ab5' | 'ab6' | 'borsa' | 'personaggio' | 'abilita' | 'mappa' | 'gruppo' | 'missioni' | 'chat' | 'sella' | 'amici' | 'vel1' | 'vel2' | 'vel3' | 'vel4' | 'pagina' | 'passo' | 'nomi' | 'famiglio' | 'compagnia' | 'silenzio';
export const TASTI_BASE: Record<AzioneTasto, string> = {
  avanti: 'KeyW', indietro: 'KeyS', sinistra: 'KeyA', destra: 'KeyD', salta: 'Space', schiva: 'ShiftLeft', interagisci: 'KeyF', bersaglio: 'Tab', vita: 'KeyQ', mana: 'KeyE',
  ab1: 'Digit1', ab2: 'Digit2', ab3: 'Digit3', ab4: 'Digit4', ab5: 'Digit5', ab6: 'Digit6', borsa: 'KeyB', personaggio: 'KeyC', abilita: 'KeyV', mappa: 'KeyM', gruppo: 'KeyG', missioni: 'KeyN', chat: 'Enter', sella: 'KeyR', amici: 'KeyK', vel1: 'Digit7', vel2: 'Digit8', vel3: 'Digit9', vel4: 'Digit0', pagina: 'KeyT', passo: 'KeyX', nomi: 'KeyY', famiglio: 'KeyP', compagnia: 'KeyO', silenzio: 'KeyU',
};
/** di chi si legge il nome (docs/17.8) */ export const NOMI = ['tutti', 'vicini', 'bersaglio'] as const;
export interface Impostazioni { volumi: Audio3D['volumi']; scala: number; daltonici: 'no' | 'rossoverde' | 'blugiallo'; nomi: (typeof NOMI)[number]; mioNome: boolean; danni: boolean; mancino: boolean; vibra: boolean;
  /* accessibilità (docs/04.11, 17.5, 23.10): tutto spento di norma */ /** grandezza delle scritte: 1, 1,15 o 1,3 */ testi: number; contrasto: boolean; /** meno movimento nell'interfaccia */ fermo: boolean; /** scossa della camera, 0..1 */ scossa: number; /** meno lampi */ lampi: boolean; /** i suoni importanti scritti, con la freccia */ sottotitoli: boolean; /** telefono: levetta ovunque, attacco che resta premuto */ unaMano: boolean; /** silenzio rapido */ muto: boolean; /** destra e sinistra uguali */ mono: boolean; /** telefono: trasparenti i tasti davanti all'eroe */ velo: boolean;
  tasti: Record<AzioneTasto, string> }
const CHIAVE = 'vaelora.interfaccia', VERSIONE = 2; // 2 = i tasti di docs/17.3: chi aveva salvato quelli vecchi riparte da questi
export function leggiImpostazioni(): Impostazioni {
  const base: Impostazioni = { volumi: { generale: 0.8, musica: 0.6, effetti: 0.9, ambiente: 0.7 }, scala: 1, daltonici: 'no', nomi: 'tutti', mioNome: true, danni: true, mancino: false, vibra: true, testi: 1, contrasto: false, fermo: false, scossa: 1, lampi: false, sottotitoli: false, unaMano: false, muto: false, mono: false, velo: true, tasti: { ...TASTI_BASE } };
  try { const s = JSON.parse(localStorage.getItem(CHIAVE) ?? '{}'); if (!NOMI.includes(s.nomi)) s.nomi = s.nomi === false ? 'bersaglio' : 'tutti'; /* prima era acceso o spento */ return { ...base, ...s, volumi: { ...base.volumi, ...s.volumi }, tasti: { ...base.tasti, ...(s.versione === VERSIONE ? s.tasti : {}) } }; } catch { return base; }
}
export function salvaImpostazioni(i: Impostazioni) { try { localStorage.setItem(CHIAVE, JSON.stringify({ ...i, versione: VERSIONE })); } catch { /* memoria piena o vietata: si gioca lo stesso */ } }
/** tasti già promessi da docs/17.3 a cose che non ci sono ancora: si dice al giocatore, non si tace */
export const TASTI_PRESTO: Record<string, string> = { KeyL: 'bestiario', KeyZ: 'segnali', KeyH: 'calendario' };
export const nomeTasto = (c: string) => ({ Space: t('tasti.spazio'), ShiftLeft: t('tasti.maiusc'), ShiftRight: t('tasti.maiusc'), Tab: 'Tab', Enter: t('tasti.invio'), ControlLeft: 'Ctrl', AltLeft: 'Alt' })[c] ?? c.replace(/^(Key|Digit|Numpad)/, '').replace(/^Arrow/, '');
