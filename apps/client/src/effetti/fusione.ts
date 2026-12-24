// Energia che resta colorata anche contro il cielo chiaro: si somma, ma copre un po' quello che c'è dietro.
import * as THREE from 'three';
export const FUSIONE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
/** da mettere in fondo allo shader, dopo i chunk dei colori */
export const copre = (quanto: number) => `gl_FragColor=vec4(gl_FragColor.rgb*gl_FragColor.a,gl_FragColor.a*${quanto.toFixed(2)});`;
