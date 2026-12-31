// Preferenze del giocatore, tenute sul dispositivo.
import { t } from './dom.ts';
import type { Audio3D } from '../contratti.ts';
export type AzioneTasto = 'avanti' | 'indietro' | 'sinistra' | 'destra' | 'corre' | 'attacca' | 'salta' | 'schiva' | 'interagisci' | 'bersaglio' | 'ab1' | 'ab2' | 'ab3' | 'ab4' | 'ab5' | 'ab6' | 'vita' | 'mana' | 'vel1' | 'vel2' | 'vel3' | 'vel4' | 'pagina' | 'camSx' | 'camDx' | 'vicino' | 'lontano' | 'camSu' | 'camGiu' | 'sella' | 'personaggio' | 'borsa' | 'abilita' | 'missioni' | 'mappa' | 'famiglio' | 'creature' | 'compagnia' | 'amici' | 'gruppo' | 'gesti' | 'registro' | 'chat' | 'nomi' | 'passo' | 'silenzio' | 'aiuto';
/** i tasti dei giochi di ruolo classici (Daniele, 30/12: "controlla se i comandi sono uguali"; confronto in docs/17.3). 'Ctrl+' e 'Alt+' davanti al codice = insieme a quel tasto; '' = nessun tasto */
const CLASSICI: Record<AzioneTasto, string> = {
  avanti: 'KeyW', indietro: 'KeyS', sinistra: 'KeyA', destra: 'KeyD', corre: 'NumLock', attacca: 'Space', salta: 'KeyX', schiva: 'ShiftLeft', interagisci: 'KeyZ', bersaglio: 'Tab',
  ab1: 'Digit1', ab2: 'Digit2', ab3: 'Digit3', ab4: 'Digit4', ab5: 'F1', ab6: 'F2', vita: 'F3', mana: 'F4', vel1: 'Digit7', vel2: 'Digit8', vel3: 'Digit9', vel4: 'Digit0', pagina: '',
  camSx: 'KeyQ', camDx: 'KeyE', vicino: 'KeyR', lontano: 'KeyF', camSu: 'KeyG', camGiu: 'KeyT', sella: 'Ctrl+KeyH', personaggio: 'KeyC', borsa: 'KeyI', abilita: 'KeyV', missioni: 'KeyN', mappa: 'KeyM', famiglio: 'KeyP', creature: 'KeyJ', compagnia: 'Alt+KeyG', amici: 'Alt+KeyM', gruppo: 'KeyU', gesti: 'KeyB', registro: 'KeyL', chat: 'Enter', nomi: 'AltLeft', passo: 'KeyY', silenzio: 'Alt+KeyU', aiuto: 'KeyH',
};
/** quelli di prima del 30/12: attacco con il mouse, spazio per saltare, pozioni su Q ed E */
const MODERNI: Record<AzioneTasto, string> = {
  avanti: 'KeyW', indietro: 'KeyS', sinistra: 'KeyA', destra: 'KeyD', corre: 'NumLock', attacca: '', salta: 'Space', schiva: 'ShiftLeft', interagisci: 'KeyF', bersaglio: 'Tab',
  ab1: 'Digit1', ab2: 'Digit2', ab3: 'Digit3', ab4: 'Digit4', ab5: 'Digit5', ab6: 'Digit6', vita: 'KeyQ', mana: 'KeyE', vel1: 'Digit7', vel2: 'Digit8', vel3: 'Digit9', vel4: 'Digit0', pagina: 'KeyT',
  camSx: '', camDx: '', vicino: '', lontano: '', camSu: '', camGiu: '', sella: 'KeyR', personaggio: 'KeyC', borsa: 'KeyB', abilita: 'KeyV', missioni: 'KeyN', mappa: 'KeyM', famiglio: 'KeyP', creature: 'KeyL', compagnia: 'KeyO', amici: 'KeyK', gruppo: 'KeyG', gesti: 'KeyJ', registro: '', chat: 'Enter', nomi: 'KeyY', passo: 'KeyX', silenzio: 'KeyU', aiuto: 'KeyH',
};
export const SCHEMI = { classici: CLASSICI, moderni: MODERNI } as const; export type Schema = keyof typeof SCHEMI; export const TASTI_BASE = CLASSICI;
/** secondi nomi fissi, validi solo finché quel tasto non serve ad altro */
export const ANCHE: Record<string, AzioneTasto> = { ArrowUp: 'avanti', ArrowDown: 'indietro', ArrowLeft: 'sinistra', ArrowRight: 'destra', KeyI: 'borsa', KeyK: 'amici', KeyO: 'compagnia', Digit5: 'ab5', Digit6: 'ab6', Backquote: 'interagisci', IntlBackslash: 'interagisci', 'Ctrl+KeyG': 'sella', 'Ctrl+KeyM': 'chat', ShiftRight: 'schiva', NumpadEnter: 'chat', Numpad4: 'camSx', Numpad6: 'camDx', Numpad8: 'camGiu', Numpad2: 'camSu', PageUp: 'vicino', PageDown: 'lontano' };
type Premuto = Pick<KeyboardEvent, 'code' | 'ctrlKey' | 'metaKey' | 'altKey'>; const DOPPI = /^(Control|Alt|Meta|Shift)/;
/** il codice di un tasto, con davanti Ctrl o Alt se sono premuti */ export const codiceDi = (e: Premuto) => (DOPPI.test(e.code) ? '' : e.ctrlKey || e.metaKey ? 'Ctrl+' : e.altKey ? 'Alt+' : '') + e.code;
/** che cosa fa un tasto. Alt da solo mostra i nomi: chi lo tiene premuto continua a camminare e a colpire. Con Ctrl invece vale solo ciò che è scritto, o si rubano i comandi al browser */
export function azioneDi(tasti: Record<AzioneTasto, string>, e: Premuto): AzioneTasto | undefined {
  const di = (c: string) => (Object.keys(tasti) as AzioneTasto[]).find((k) => tasti[k] === c) ?? ANCHE[c]; return di(codiceDi(e)) ?? (e.altKey && !e.ctrlKey && !e.metaKey ? di(e.code) : undefined);
}
/** di chi si legge il nome (docs/17.8) */ export const NOMI = ['tutti', 'vicini', 'bersaglio'] as const;
export interface Impostazioni { volumi: Audio3D['volumi']; scala: number; daltonici: 'no' | 'rossoverde' | 'blugiallo'; nomi: (typeof NOMI)[number]; mioNome: boolean; danni: boolean; mancino: boolean; vibra: boolean;
  /* accessibilità (docs/04.11, 17.5, 23.10): tutto spento di norma */ /** grandezza delle scritte: 1, 1,15 o 1,3 */ testi: number; contrasto: boolean; /** meno movimento nell'interfaccia */ fermo: boolean; /** scossa della camera, 0..1 */ scossa: number; /** meno lampi */ lampi: boolean; /** i suoni importanti scritti, con la freccia */ sottotitoli: boolean; /** telefono: levetta ovunque, attacco che resta premuto */ unaMano: boolean; /** silenzio rapido */ muto: boolean; /** destra e sinistra uguali */ mono: boolean; /** telefono: trasparenti i tasti davanti all'eroe */ velo: boolean;
  /** da quale elenco si parte */ schema: Schema; tasti: Record<AzioneTasto, string> }
const CHIAVE = 'vaelora.interfaccia', VERSIONE = 3; // 3 = i tasti classici (30/12): chi aveva salvato quelli di prima riparte da questi, e nelle Impostazioni può tornare indietro con un clic
export function leggiImpostazioni(): Impostazioni {
  const base: Impostazioni = { volumi: { generale: 0.8, musica: 0.6, effetti: 0.9, ambiente: 0.7 }, scala: 1, daltonici: 'no', nomi: 'tutti', mioNome: true, danni: true, mancino: false, vibra: true, testi: 1, contrasto: false, fermo: false, scossa: 1, lampi: false, sottotitoli: false, unaMano: false, muto: false, mono: false, velo: true, schema: 'classici', tasti: { ...TASTI_BASE } };
  try { const s = JSON.parse(localStorage.getItem(CHIAVE) ?? '{}'); if (!NOMI.includes(s.nomi)) s.nomi = s.nomi === false ? 'bersaglio' : 'tutti'; /* prima era acceso o spento */ const schema: Schema = s.versione === VERSIONE && s.schema in SCHEMI ? s.schema : 'classici'; return { ...base, ...s, volumi: { ...base.volumi, ...s.volumi }, schema, tasti: { ...SCHEMI[schema], ...(s.versione === VERSIONE ? s.tasti : {}) } }; } catch { return base; }
}
export function salvaImpostazioni(i: Impostazioni) { try { localStorage.setItem(CHIAVE, JSON.stringify({ ...i, versione: VERSIONE })); } catch { /* memoria piena o vietata: si gioca lo stesso */ } }
/** tasti di docs/17.3 per cose che non ci sono ancora: si dice al giocatore, non si tace */
export const TASTI_PRESTO: Record<string, string> = { KeyL: 'bestiario', KeyZ: 'segnali' };
export const nomeTasto = (c: string): string => { const d = /^(Ctrl|Alt)\+(.+)$/.exec(c); if (d) return d[1] + '+' + nomeTasto(d[2]!); return !c ? '–' : ({ Space: t('tasti.spazio'), ShiftLeft: t('tasti.maiusc'), ShiftRight: t('tasti.maiusc'), Tab: 'Tab', Enter: t('tasti.invio'), ControlLeft: 'Ctrl', AltLeft: 'Alt', NumLock: t('tasti.blocnum'), Backquote: '\\', IntlBackslash: '<', PageUp: t('tasti.pagsu'), PageDown: t('tasti.paggiu') } as Record<string, string>)[c] ?? c.replace(/^(Key|Digit|Numpad)/, '').replace(/^Arrow/, ''); };
