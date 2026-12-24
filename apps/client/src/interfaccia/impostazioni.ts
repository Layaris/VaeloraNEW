// Preferenze del giocatore, tenute sul dispositivo.
import type { Audio3D } from '../contratti.ts';
export type AzioneTasto = 'avanti' | 'indietro' | 'sinistra' | 'destra' | 'salta' | 'schiva' | 'interagisci' | 'bersaglio' | 'vita' | 'mana' | 'ab1' | 'ab2' | 'ab3' | 'ab4' | 'ab5' | 'ab6' | 'borsa' | 'personaggio' | 'abilita' | 'mappa' | 'gruppo' | 'chat';
export const TASTI_BASE: Record<AzioneTasto, string> = {
  avanti: 'KeyW', indietro: 'KeyS', sinistra: 'KeyA', destra: 'KeyD', salta: 'Space', schiva: 'ShiftLeft', interagisci: 'KeyE', bersaglio: 'Tab', vita: 'KeyR', mana: 'KeyF',
  ab1: 'Digit1', ab2: 'Digit2', ab3: 'Digit3', ab4: 'Digit4', ab5: 'Digit5', ab6: 'Digit6', borsa: 'KeyI', personaggio: 'KeyC', abilita: 'KeyK', mappa: 'KeyM', gruppo: 'KeyG', chat: 'Enter',
};
export interface Impostazioni { volumi: Audio3D['volumi']; scala: number; daltonici: 'no' | 'rossoverde' | 'blugiallo'; nomi: boolean; danni: boolean; mancino: boolean; vibra: boolean; tasti: Record<AzioneTasto, string> }
const CHIAVE = 'vaelora.interfaccia';
export function leggiImpostazioni(): Impostazioni {
  const base: Impostazioni = { volumi: { generale: 0.8, musica: 0.6, effetti: 0.9, ambiente: 0.7 }, scala: 1, daltonici: 'no', nomi: true, danni: true, mancino: false, vibra: true, tasti: { ...TASTI_BASE } };
  try { const s = JSON.parse(localStorage.getItem(CHIAVE) ?? '{}'); return { ...base, ...s, volumi: { ...base.volumi, ...s.volumi }, tasti: { ...base.tasti, ...s.tasti } }; } catch { return base; }
}
export function salvaImpostazioni(i: Impostazioni) { try { localStorage.setItem(CHIAVE, JSON.stringify(i)); } catch { /* memoria piena o vietata: si gioca lo stesso */ } }
export const nomeTasto = (c: string) => ({ Space: 'Spazio', ShiftLeft: 'Maiusc', ShiftRight: 'Maiusc', Tab: 'Tab', Enter: 'Invio', ControlLeft: 'Ctrl', AltLeft: 'Alt' })[c] ?? c.replace(/^(Key|Digit|Numpad)/, '').replace(/^Arrow/, '');
