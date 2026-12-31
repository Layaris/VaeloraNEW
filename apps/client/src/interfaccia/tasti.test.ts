// I tasti (docs/17.3): nessuno fa due cose, e quelli classici sono davvero quelli che si aspetta chi viene dai giochi di ruolo classici (Daniele, 30/12).
import { describe, expect, it, vi } from 'vitest';
vi.mock('./dom.ts', () => ({ t: (k: string) => k }));
const { azioneDi, codiceDi, nomeTasto, SCHEMI } = await import('./impostazioni.ts');
const e = (code: string, con: Partial<{ ctrlKey: boolean; altKey: boolean }> = {}) => ({ code, ctrlKey: false, metaKey: false, altKey: false, ...con });

describe('i tasti', () => {
  it('in ogni elenco un tasto fa una cosa sola, e tutte le azioni ci sono', () => {
    for (const [nome, T] of Object.entries(SCHEMI)) { const usati = Object.values(T).filter(Boolean); expect(new Set(usati).size, nome).toBe(usati.length); expect(Object.keys(T).sort()).toEqual(Object.keys(SCHEMI.classici).sort()); }
  });
  it('classici: attacco con lo spazio, otto caselle, telecamera, raccogli, cavallo e finestre', () => {
    const T = SCHEMI.classici, fa = (c: string, con = {}) => azioneDi(T, e(c, con));
    expect(fa('Space')).toBe('attacca'); expect(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'F1', 'F2', 'F3', 'F4'].map((c) => fa(c))).toEqual(['ab1', 'ab2', 'ab3', 'ab4', 'ab5', 'ab6', 'vita', 'mana']);
    expect(['KeyQ', 'KeyE', 'KeyR', 'KeyF', 'KeyG', 'KeyT'].map((c) => fa(c))).toEqual(['camSx', 'camDx', 'vicino', 'lontano', 'camSu', 'camGiu']); expect([fa('KeyZ'), fa('Backquote')]).toEqual(['interagisci', 'interagisci']);
    expect([fa('KeyH', { ctrlKey: true }), fa('KeyG', { ctrlKey: true })]).toEqual(['sella', 'sella']); expect([fa('KeyG', { altKey: true }), fa('KeyM', { altKey: true })]).toEqual(['compagnia', 'amici']);
    expect(['KeyC', 'KeyI', 'KeyV', 'KeyN', 'KeyM', 'KeyP', 'KeyL', 'KeyH', 'Tab', 'Enter'].map((c) => fa(c))).toEqual(['personaggio', 'borsa', 'abilita', 'missioni', 'mappa', 'famiglio', 'registro', 'aiuto', 'bersaglio', 'chat']);
  });
  it('Alt tenuto premuto mostra i nomi e non ferma chi cammina; con Ctrl si lasciano stare i comandi del browser', () => {
    const T = SCHEMI.classici; expect(azioneDi(T, e('AltLeft', { altKey: true }))).toBe('nomi'); expect(azioneDi(T, e('KeyW', { altKey: true }))).toBe('avanti'); expect(azioneDi(T, e('KeyW', { ctrlKey: true }))).toBeUndefined(); expect(azioneDi(T, e('KeyC', { ctrlKey: true }))).toBeUndefined();
  });
  it('i nomi si leggono, anche quelli in due', () => { expect([codiceDi(e('KeyH', { ctrlKey: true })), nomeTasto('Ctrl+KeyH'), nomeTasto('Digit1'), nomeTasto('F3'), nomeTasto('')]).toEqual(['Ctrl+KeyH', 'Ctrl+H', '1', 'F3', '–']); });
});
