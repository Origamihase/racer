// Eine Grafikkarte zum Schein: gerade so viel WebGL 2, dass der echte WebGLRenderer von three.js in Node läuft. Er
// übersetzt nichts und zeichnet nichts, zählt aber, was three.js von ihm verlangt (gl.zahl). So lässt sich ohne Browser
// prüfen, wie viel three.js für ein Bild tut (sparsam-test).
import * as THREE from 'three';

const ANTWORT = {
  getExtension: () => ({}),
  getContextAttributes: () => ({ alpha: false, antialias: false, depth: true, stencil: false }),
  getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
  getShaderInfoLog: () => '',
  getProgramInfoLog: () => '',
  getError: () => 0,
  isContextLost: () => false,
  getUniformLocation: () => null,
  getAttribLocation: () => -1,
};

export function scheinGl(breite = 64, hoehe = 64) {
  const nummern = new Map();
  const zahl = {};
  const wert = (name) => {
    if (!nummern.has(name)) nummern.set(name, 1000 + nummern.size);
    return nummern.get(name);
  };
  const gl = new Proxy({ zahl }, {
    get(ziel, name) {
      if (name in ziel) return ziel[name];
      if (typeof name !== 'string') return undefined;
      if (/^[A-Z][A-Z0-9_]*$/.test(name)) return wert(name);
      return (ziel[name] = (...a) => {
        zahl[name] = (zahl[name] ?? 0) + 1;
        if (ANTWORT[name]) return ANTWORT[name](...a);
        if (name.startsWith('create')) return { art: name.slice(6) };
        if (name === 'checkFramebufferStatus') return wert('FRAMEBUFFER_COMPLETE');
        if (name === 'getProgramParameter') return a[1] === wert('ACTIVE_UNIFORMS') || a[1] === wert('ACTIVE_ATTRIBUTES') ? 0 : true;
        if (name === 'getParameter') {
          if (a[0] === wert('VERSION')) return 'WebGL 2.0 (Schein)';
          if (a[0] === wert('SCISSOR_BOX') || a[0] === wert('VIEWPORT')) return [0, 0, breite, hoehe];
          return 4096;
        }
        return undefined;
      });
    },
  });
  return gl;
}

/** Ein echter WebGLRenderer auf der Grafikkarte zum Schein: { renderer, gl }. */
export function scheinRenderer(breite = 64, hoehe = 64) {
  const gl = scheinGl(breite, hoehe);
  const canvas = { width: breite, height: hoehe, style: {}, addEventListener() {}, removeEventListener() {} };
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  return { renderer, gl };
}
