// Il personaggio vero dentro la finestra Personaggio: gira con il dito o con il mouse. Usa lo stesso renderer del gioco, 30 volte al secondo, e solo finché la finestra è aperta.
import * as THREE from 'three';

interface Modello { radice: THREE.Object3D; stato(a: 'fermo', v: number): void; aggiorna(dt: number, distanza: number): void; libera?(): void; impugna?(id?: string): unknown; indossa?(id?: string, tinta?: string): void; copri?(si: boolean): void; /** a che altezza ha gli occhi, metri */ occhi?: number }
export class Ritratti {
  private aperti = new Set<{ tela: HTMLCanvasElement; g: CanvasRenderingContext2D; chi: Modello; giro: number; voglio: number; resto: number; /** 0 = figura intera, 1 = il viso */ viso: number; vaViso: number }>();
  /** solo lo specchio della nascita: che cosa si vede dietro */ fondo: THREE.Texture | null = null;
  private scena: THREE.Scene | null = null; private camera = new THREE.PerspectiveCamera(24, 0.6, 0.1, 30); private dove = new THREE.Vector4(); private dim = new THREE.Vector2();
  constructor(private renderer: THREE.WebGLRenderer, private ambiente: () => THREE.Texture | null, public crea: () => Modello) {}

  /** mette il modello nel quadro e restituisce come toglierlo */
  apri(quadro: HTMLElement): () => void {
    const tela = document.createElement('canvas'); tela.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab'; quadro.replaceChildren(tela);
    const q = { tela, g: tela.getContext('2d')!, chi: this.crea(), giro: 0.35, voglio: 0.35, resto: 1, viso: 0, vaViso: 0 }; this.aperti.add(q); let x0: number | null = null;
    tela.addEventListener('pointerdown', (e) => { x0 = e.clientX; tela.setPointerCapture(e.pointerId); }); tela.addEventListener('pointermove', (e) => { if (x0 === null) return; q.voglio += (e.clientX - x0) * 0.011; x0 = e.clientX; }); for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, () => { x0 = null; });
    return () => { this.aperti.delete(q); this.scena?.remove(q.chi.radice); q.chi.libera?.(); tela.remove(); };
  }
  /** lo specchio di chi nasce: una figura che cambia mentre si sceglie, e che si guarda da vicino */
  specchio(quadro: HTMLElement) {
    const via = this.apri(quadro), q = [...this.aperti].at(-1)!;
    return { via, cambia: (chi: Modello) => { this.scena?.remove(q.chi.radice); q.chi.libera?.(); q.chi = chi; q.resto = 1; }, viso: (si: boolean) => { q.vaViso = si ? 1 : 0; if (si) q.voglio = Math.round(q.voglio / 6.283) * 6.283 + 0.3; } };
  }
  /** si è cambiata arma o armatura con la finestra aperta */
  veste(arma?: string, armatura?: string, coperto = false, tinta?: string) { for (const q of this.aperti) { q.chi.impugna?.(arma); q.chi.indossa?.(armatura, tinta); q.chi.copri?.(coperto); } }
  /** da chiamare prima di disegnare il mondo: la tela del gioco viene poi ridipinta */
  aggiorna(dt: number) {
    if (!this.aperti.size) return; const r = this.renderer, s = (this.scena ??= this.palco());
    for (const q of this.aperti) {
      q.resto += dt; if (q.resto < 1 / 30) continue; const passo = Math.min(0.1, q.resto); q.resto = 0;
      const pr = Math.min(2, devicePixelRatio || 1); let w = Math.round(q.tela.clientWidth * pr), h = Math.round(q.tela.clientHeight * pr); if (w < 8 || h < 8) continue; r.getDrawingBufferSize(this.dim); const k = Math.min(1, this.dim.x / w, this.dim.y / h); w = Math.floor(w * k); h = Math.floor(h * k);
      if (q.tela.width !== w || q.tela.height !== h) { q.tela.width = w; q.tela.height = h; }
      q.giro += (q.voglio - q.giro) * (1 - Math.exp(-12 * passo)); q.chi.radice.position.set(0, 0, 0); q.chi.radice.rotation.y = q.giro; q.chi.radice.visible = true; s.add(q.chi.radice); q.chi.stato('fermo', 0); q.chi.aggiorna(passo, 4); q.chi.radice.updateMatrixWorld(true);
      this.camera.aspect = w / h; const largo = Math.max(1, 0.56 / this.camera.aspect); q.viso += (q.vaViso - q.viso) * (1 - Math.exp(-7 * passo)); const v = q.viso, occhi = (q.chi.occhi ?? 1.72); this.camera.position.set(-0.045 * v, 1.18 + (occhi + 0.01 - 1.18) * v, (5.1 + (1.6 - 5.1) * v) * largo); this.camera.lookAt(-0.045 * v, 0.98 + (occhi - 0.02 - 0.98) * v, 0); this.camera.updateProjectionMatrix();
      const tm = r.toneMapping, ombre = r.shadowMap.autoUpdate, taglio = r.getScissorTest(); r.getViewport(this.dove); const pix = r.getPixelRatio();
      r.setRenderTarget(null); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.autoUpdate = false; r.setViewport(0, 0, w / pix, h / pix); r.setScissor(0, 0, w / pix, h / pix); r.setScissorTest(true); s.environment = this.ambiente(); r.clear(); r.render(s, this.camera);
      q.g.drawImage(r.domElement, 0, r.domElement.height - h, w, h, 0, 0, w, h);
      r.toneMapping = tm; r.shadowMap.autoUpdate = ombre; r.setScissorTest(taglio); r.setViewport(this.dove); s.remove(q.chi.radice);
    }
  }
  /** tre luci da pittore: calda davanti, fredda di taglio, e un pavimento scuro che si perde nel buio */
  private palco() {
    const s = new THREE.Scene(); s.background = this.fondo ?? new THREE.Color(0x140e09); s.environmentIntensity = 0.55; const luce = (c: number, f: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, f); l.position.set(x, y, z); s.add(l); };
    luce(0xffdfb4, 3.1, -2.2, 3.4, 4); luce(0x86b4ff, 2.4, 3, 2.6, -3.5); luce(0xff9a4a, 1.3, -3.4, 1.4, -2.4);
    const fondo = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; void main(){ float r=length(vUv*2.-1.); gl_FragColor=vec4(mix(vec3(.0,.0,.0),vec3(.20,.13,.07),smoothstep(.12,.6,r)),smoothstep(1.,.3,r)*.85); }' })); fondo.position.y = 0.002; s.add(fondo);
    return s;
  }
}
