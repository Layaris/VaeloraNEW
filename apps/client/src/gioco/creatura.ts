// Un mostro sullo schermo: modello GLB condiviso, animazioni per nome, aggiornamento più raro da lontano (docs/20.11).
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione } from '@vaelora/protocol';
import { caricaModello } from '../grafica/carica.ts';

export class Creatura {
  radice = new THREE.Group(); private mixer: THREE.AnimationMixer | null = null; private clip = new Map<string, THREE.AnimationAction>(); private ora = ''; private resto = 0; altezza = 1; morto = false; private una = 0;
  static async crea(modelloBase: string): Promise<Creatura> {
    const c = new Creatura(); const g = await caricaModello(`/modelli/mostri/${modelloBase}.glb`); const corpo = clone(g.scene); c.radice.add(corpo);
    corpo.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    c.altezza = new THREE.Box3().setFromObject(corpo).max.y; c.mixer = new THREE.AnimationMixer(corpo); for (const a of g.animations) c.clip.set(a.name, c.mixer.clipAction(a)); c.stato('fermo', 0); return c;
  }
  private vai(nome: string, unaVolta: boolean, durata?: number, passaggio = 0.12) {
    const a = this.clip.get(nome); if (!a || (this.ora === nome && !unaVolta)) return; const prima = this.clip.get(this.ora);
    a.reset(); a.setLoop(unaVolta ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = unaVolta; a.timeScale = durata ? a.getClip().duration / durata : 1; a.play(); if (prima && prima !== a) prima.crossFadeTo(a, passaggio, false); this.ora = nome;
  }
  stato(a: Azione, v: number) {
    if (a === 'morto') { if (!this.morto) { this.morto = true; this.vai('morte', true); } return; }
    this.morto = false; if (this.una > 0) return; this.vai(a === 'corre' || v > 3 ? 'corre' : a === 'cammina' || v > 0.3 ? 'cammina' : 'fermo', false);
  }
  mossa(id: string, durata: number) { if (this.morto) return; this.vai(this.clip.has(id) ? id : 'attacca1', true, durata, 0.06); this.una = durata; }
  colpito() { if (this.morto || this.una > 0) return; this.vai('colpito', true, 0.35, 0.04); this.una = 0.3; }
  aggiorna(dt: number, distanza: number) { this.una -= dt; this.resto += dt; if (this.resto < (distanza < 18 ? 0 : distanza < 35 ? 0.033 : 0.066)) return; this.mixer?.update(this.resto); this.resto = 0; }
  libera() { this.mixer?.stopAllAction(); }
}
