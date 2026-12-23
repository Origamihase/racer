// Kleiner Rechner für GLSL: macht aus dem Text einer Shader-Funktion eine Funktion für Node. Ein Prüfstand rechnet damit
// die Formel nach, die im Spiel wirklich läuft, statt sie abzuschreiben; ändert sich der Shader, ändert sich die
// Rechnung mit. Er kann, was solche Funktionen brauchen: Zahlen und Vektoren, + − * /, Vergleiche, ? :, if, Swizzles
// (a.xz, t.rgb), Felder (a[i]), einfache Zählschleifen (for ( int i = 0; i < N; i++ )), die üblichen Funktionen und
// textureLod auf einer DataTexture aus Bytes.
//
//   import { rechner, bildVon } from './lib/glsl.mjs';
//   const f = rechner(text, 'cwLaternen');            // text: der ganze Shader oder nur die Funktion
//   f({ uLampe: 1, vCwGerade: [x, y, z], uLichtTex: bildVon(textur) }, [0, 1, 0]);   // Uniforms und Varyings, dann die Parameter
//
// Ruft sie eine andere Funktion des Shaders, steht diese als JavaScript mit in der Umgebung. Was er nicht kennt
// (Matrizen, out-Parameter), meldet er mit einem Fehler. bildpunkt(text) rechnet den ganzen Shader eines Bildpunkts.

const paar = (f) => (a, b) => {
  if (typeof a === 'number' && typeof b === 'number') return f(a, b);
  const n = Array.isArray(a) ? a.length : b.length;
  return Array.from({ length: n }, (_, i) => f(Array.isArray(a) ? a[i] : a, Array.isArray(b) ? b[i] : b));
};
const jede = (f) => (a) => (typeof a === 'number' ? f(a) : a.map(f));
const drei = (f) => (a, b, c) => {
  const n = [a, b, c].find(Array.isArray)?.length;
  const teil = (v, i) => (Array.isArray(v) ? v[i] : v);
  return n ? Array.from({ length: n }, (_, i) => f(teil(a, i), teil(b, i), teil(c, i))) : f(a, b, c);
};
const klemme = (x, a, b) => Math.min(b, Math.max(a, x));
const vec = (n) => (...teile) => {
  const v = teile.flat();
  return v.length === 1 ? Array(n).fill(v[0]) : v.slice(0, n);
};
const dot = (a, b) => (typeof a === 'number' ? a * b : a.reduce((s, x, i) => s + x * b[i], 0));
const laenge = (a) => Math.sqrt(dot(a, a));
export const GLSL = {
  add: paar((a, b) => a + b), sub: paar((a, b) => a - b), mul: paar((a, b) => a * b), div: paar((a, b) => a / b),
  neg: jede((a) => -a), abs: jede(Math.abs), floor: jede(Math.floor), fract: jede((a) => a - Math.floor(a)), exp: jede(Math.exp), exp2: jede((a) => 2 ** a),
  sqrt: jede(Math.sqrt), inversesqrt: jede((a) => 1 / Math.sqrt(a)), sin: jede(Math.sin), cos: jede(Math.cos), sign: jede(Math.sign),
  atan: (y, x = 1) => Math.atan2(y, x),
  min: paar(Math.min), max: paar(Math.max), pow: paar(Math.pow), mod: paar((a, b) => a - b * Math.floor(a / b)), step: paar((k, x) => (x < k ? 0 : 1)),
  clamp: drei(klemme), saturate: jede((a) => klemme(a, 0, 1)), mix: drei((a, b, t) => a + (b - a) * t),
  smoothstep: drei((a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }),
  dot, length: laenge, distance: (a, b) => laenge(GLSL.sub(a, b)), normalize: (a) => a.map((x) => x / laenge(a)),
  reflect: (i, n) => { const d = 2 * dot(n, i); return i.map((x, k) => x - d * n[k]); },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  vec2: vec(2), vec3: vec(3), vec4: vec(4), float: Number,
  textureLod: (bild, uv, stufe) => bild(uv, stufe), texture2D: (bild, uv) => bild(uv),
};
const SWIZZLE = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3, s: 0, t: 1, p: 2, q: 3 };
const TYP = /^(float|int|bool|vec[234])$/;

/**
 * Eine DataTexture aus Bytes (R, RG, RGBA) zum Nachschlagen wie auf der Grafikkarte: bilinear, Rand nach wrapS und wrapT,
 * mit textureLod auch aus den verkleinerten Stufen (halb so groß je Stufe, dazwischen gemischt).
 */
export function bildVon(textur) {
  const stufen = [textur.image];
  const kanaele = textur.image.data.length / (textur.image.width * textur.image.height);
  const rand = (i, n, wrap) => (wrap === 1000 /* RepeatWrapping */ ? ((i % n) + n) % n : klemme(i, 0, n - 1));
  const stufe = (l) => {
    while (stufen.length <= l) {
      const { data, width: w, height: h } = stufen.at(-1);
      if (w === 1 || h === 1) return stufen.at(-1);
      const klein = new Float32Array(((w * h) / 4) * kanaele);
      for (let j = 0; j < h / 2; j++) for (let i = 0; i < w / 2; i++) for (let k = 0; k < kanaele; k++) {
        const p = (a, b) => data[((2 * j + b) * w + 2 * i + a) * kanaele + k];
        klein[((j * w) / 2 + i) * kanaele + k] = (p(0, 0) + p(1, 0) + p(0, 1) + p(1, 1)) / 4;
      }
      stufen.push({ data: klein, width: w / 2, height: h / 2 });
    }
    return stufen[l];
  };
  const lies = ({ data, width: w, height: h }, [u, v]) => {
    const x = u * w - 0.5;
    const y = v * h - 0.5;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const out = [0, 0, 0, 1];
    for (let k = 0; k < kanaele; k++) {
      const p = (i, j) => data[(rand(y0 + j, h, textur.wrapT) * w + rand(x0 + i, w, textur.wrapS)) * kanaele + k];
      out[k] = ((p(0, 0) * (1 - x + x0) + p(1, 0) * (x - x0)) * (1 - y + y0) + (p(0, 1) * (1 - x + x0) + p(1, 1) * (x - x0)) * (y - y0)) / 255;
    }
    return out;
  };
  return (uv, l = 0) => {
    const a = Math.floor(Math.max(l, 0));
    const t = Math.max(l, 0) - a;
    const fein = lies(stufe(a), uv);
    if (!t) return fein;
    const grob = lies(stufe(a + 1), uv);
    return fein.map((x, i) => x * (1 - t) + grob[i] * t);
  };
}

/**
 * Ein ganzer Bildpunkt-Shader mit seinen Funktionen und Konstanten: f(werte) → gl_FragColor, werte: Uniforms, Varyings und
 * was sonst fehlt (fwidth) nach Namen. Die Funktionen gibt es auch einzeln: f.hang(farbe, …); was sie dafür brauchen
 * (Texturen), steht in fest.
 */
export function bildpunkt(text, fest = {}) {
  const U = { ...fest };
  for (const [, name, wert] of text.matchAll(/^const float (\w+) = ([\d.]+);/gm)) U[name] = Number(wert);
  for (const [, name] of text.matchAll(/^(?:float|bool|vec[234])\s+(\w+)\s*\(/gm)) {
    const f = rechner(text, name);
    U[name] = (...a) => f(U, ...a);
  }
  const haupt = rechner(text, 'main');
  return Object.assign((werte) => haupt(Object.assign(U, werte)), U);
}

/**
 * Die Funktion name aus dem Text eines Shaders: f(umgebung, ...parameter), umgebung: Uniforms und Varyings nach Namen.
 * main gibt gl_FragColor zurück.
 */
export function rechner(text, name) {
  const kopf = new RegExp(`\\b(?:void|float|bool|vec[234])\\s+${name}\\s*\\(([^)]*)\\)\\s*\\{`).exec(text);
  if (!kopf) throw new Error(`Im Shader steht keine Funktion ${name}`);
  let ende = kopf.index + kopf[0].length;
  for (let tief = 1; tief; ende++) tief += text[ende] === '{' ? 1 : text[ende] === '}' ? -1 : 0;
  const rumpf = text.slice(kopf.index + kopf[0].length, ende - 1).replace(/\/\/.*|\/\*[^]*?\*\//g, '').replace(/^\s*#.*$/gm, '');
  const Z = rumpf.match(/\d*\.\d+(?:e[+-]?\d+)?|\d+\.?(?:e[+-]?\d+)?|\w+|[<>=!]=|&&|\|\||[+\-*/]=|\+\+|\S/g) ?? [];
  let i = 0;
  const frei = new Set();
  const eigen = new Set(kopf[1].split(',').map((p) => p.trim().split(/\s+/).pop()).filter(Boolean));
  if (name === 'main') eigen.add('gl_FragColor');
  const nimm = (was) => {
    if (Z[i] !== was) throw new Error(`${name}: „${was}“ erwartet statt „${Z[i]}“ (hinter „${Z.slice(Math.max(0, i - 6), i).join(' ')}“)`);
    i++;
  };
  const einfach = () => {
    const z = Z[i++];
    if (z === '(') {
      const e = ausdruck();
      nimm(')');
      return `(${e})`;
    }
    if (z === '-') return `G.neg(${nachsatz()})`;
    if (z === '+') return nachsatz();
    if (z === '!') return `!(${nachsatz()})`;
    if (/^[\d.]/.test(z)) return String(Number(z));
    if (z === 'true' || z === 'false') return z;
    if (!/^\w+$/.test(z)) throw new Error(`${name}: „${z}“ verstehe ich nicht`);
    if (Z[i] === '(') {
      i++;
      const a = [];
      while (Z[i] !== ')') {
        a.push(ausdruck());
        if (Z[i] === ',') i++;
      }
      i++;
      if (GLSL[z]) return `G.${z}(${a.join(', ')})`;
      frei.add(z);
      return `U.${z}(${a.join(', ')})`;
    }
    if (eigen.has(z)) return z;
    frei.add(z);
    return `U.${z}`;
  };
  const nachsatz = () => {
    let e = einfach();
    while (Z[i] === '.' || Z[i] === '[') {
      if (Z[i] === '[') {
        i++;
        e = `(${e})[${ausdruck()}]`;
        nimm(']');
        continue;
      }
      const s = Z[i + 1];
      i += 2;
      if (s.length > 4 || [...s].some((c) => SWIZZLE[c] === undefined)) e = `(${e}).${s}`; // (directLight.color)
      else e = s.length === 1 ? `(${e})[${SWIZZLE[s]}]` : `[${[...s].map((c) => `(${e})[${SWIZZLE[c]}]`).join(', ')}]`;
    }
    return e;
  };
  const stufe = (unten, ops) => () => {
    let e = unten();
    while (ops[Z[i]]) e = ops[Z[i++]](e, unten());
    return e;
  };
  const js = (op) => (a, b) => `(${a} ${op} ${b})`;
  const g = (f) => (a, b) => `G.${f}(${a}, ${b})`;
  const punkt = stufe(nachsatz, { '*': g('mul'), '/': g('div') });
  const strich = stufe(punkt, { '+': g('add'), '-': g('sub') });
  const vergleich = stufe(strich, { '<': js('<'), '>': js('>'), '<=': js('<='), '>=': js('>='), '==': js('==='), '!=': js('!==') });
  const oder = stufe(stufe(vergleich, { '&&': js('&&') }), { '||': js('||') });
  function ausdruck() {
    const e = oder();
    if (Z[i] !== '?') return e;
    i++;
    const ja = ausdruck();
    nimm(':');
    return `(${e} ? ${ja} : ${ausdruck()})`;
  }
  const satz = () => {
    if (Z[i] === '{') {
      i++;
      let s = '{ ';
      while (Z[i] !== '}') s += satz();
      i++;
      return `${s}} `;
    }
    if (Z[i] === 'if') {
      i++;
      nimm('(');
      const e = ausdruck();
      nimm(')');
      const dann = satz();
      if (Z[i] !== 'else') return `if (${e}) ${dann}`;
      i++;
      return `if (${e}) ${dann}else ${satz()}`;
    }
    if (Z[i] === 'for') {
      i++;
      nimm('(');
      nimm('int');
      const v = Z[i++];
      eigen.add(v);
      nimm('=');
      const von = ausdruck();
      for (const t of [';', v, '<']) nimm(t);
      const bis = ausdruck();
      for (const t of [';', v, '++', ')']) nimm(t);
      return `for (let ${v} = ${von}; ${v} < ${bis}; ${v}++) ${satz()}`;
    }
    if (Z[i] === 'return') {
      i++;
      const e = ausdruck();
      nimm(';');
      return `return ${e}; `;
    }
    if (Z[i] === 'const') i++;
    const neu = TYP.test(Z[i]);
    if (neu) i++;
    const v = Z[i++];
    if (neu) eigen.add(v);
    else if (!eigen.has(v)) throw new Error(`${name}: „${v}“ verstehe ich nicht`);
    const op = Z[i++];
    if (neu && op === ';') return `let ${v}; `;
    const e = ausdruck();
    nimm(';');
    if (op === '=') return `${neu ? 'let ' : ''}${v} = ${e}; `;
    const f = { '+=': 'add', '-=': 'sub', '*=': 'mul', '/=': 'div' }[op];
    if (!f) throw new Error(`${name}: „${v} ${op}“ verstehe ich nicht`);
    return `${v} = G.${f}(${v}, ${e}); `;
  };
  let code = name === 'main' ? 'let gl_FragColor; ' : '';
  while (i < Z.length) code += satz();
  if (name === 'main') code += 'return gl_FragColor; ';
  const par = kopf[1].split(',').map((p) => p.trim().split(/\s+/).pop()).filter(Boolean);
  const f = new Function('G', 'U', ...par, code);
  return Object.assign((U, ...a) => {
    for (const k of frei) if (!(k in U)) throw new Error(`${name} braucht ${k}`);
    return f(GLSL, U, ...a);
  }, { braucht: [...frei] });
}
