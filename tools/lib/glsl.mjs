// Kleiner Rechner für GLSL: macht aus dem Text einer Shader-Funktion eine Funktion für Node. Ein Prüfstand rechnet damit
// die Formel nach, die im Spiel wirklich läuft, statt sie abzuschreiben; ändert sich der Shader, ändert sich die
// Rechnung mit. Er kann, was solche Funktionen brauchen: Zahlen, Vektoren und Matrizen (Felder von Spalten, wie in GLSL),
// + − * /, Vergleiche, ? :, if, Swizzles (a.xz, t.rgb; auch schreiben: p.y = …, f.yzw = …), Felder (a[i]), einfache
// Zählschleifen (for ( int i = 0; i < N; i++ )) mit break, die üblichen Funktionen und textureLod auf einer DataTexture
// aus Bytes. Ein Vertex-Shader schreibt seine Varyings in die Umgebung.
//
//   import { rechner, bildVon } from './lib/glsl.mjs';
//   const f = rechner(text, 'cwLaternen');            // text: der ganze Shader oder nur die Funktion
//   f({ uLampe: 1, vCwGerade: [x, y, z], uLichtTex: bildVon(textur) }, [0, 1, 0]);   // Uniforms und Varyings, dann die Parameter
//
// Ruft sie eine andere Funktion des Shaders, steht diese als JavaScript mit in der Umgebung. Was er nicht kennt
// (out-Parameter), meldet er mit einem Fehler. bildpunkt(text) rechnet den ganzen Shader eines Bildpunkts.

/**
 * Was der Übersetzer vor dem Übersetzen tut: #ifdef und #if entscheiden, #define einsetzen. Zurück kommt der Text, der wirklich
 * gilt, ohne Kommentare und ohne Zeilen mit #. (rechner und bildpunkt lassen diese Zeilen nur weg, hier zählt, was sie sagen.)
 */
export function vorab(text) {
  const makros = new Map();
  const klammer = (t, i) => {
    for (let tief = 0; i < t.length; i++) if (t[i] === '(') tief++;
    else if (t[i] === ')' && !--tief) return i;
    throw new Error('Im Shader fehlt eine Klammer');
  };
  const einsetzen = (t, gesperrt = new Set()) => {
    let aus = '';
    const re = /[A-Za-z_]\w*/g;
    let bis = 0;
    for (let m = re.exec(t); m; m = re.exec(t)) {
      const M = makros.get(m[0]);
      if (!M || gesperrt.has(m[0])) continue;
      let ende = re.lastIndex;
      let wert = M.wert;
      if (M.namen) {
        const auf = /^\s*\(/.exec(t.slice(ende));
        if (!auf) continue;
        const zu = klammer(t, ende);
        const werte = [''];
        let tief = 0;
        for (const c of t.slice(ende + auf[0].length, zu)) {
          if (c === ',' && !tief) werte.push('');
          else {
            tief += c === '(' ? 1 : c === ')' ? -1 : 0;
            werte[werte.length - 1] += c;
          }
        }
        wert = wert.replace(/[A-Za-z_]\w*/g, (n) => (M.namen.includes(n) ? einsetzen(werte[M.namen.indexOf(n)].trim(), gesperrt) : n));
        ende = zu + 1;
      }
      aus += t.slice(bis, m.index) + einsetzen(wert, new Set([...gesperrt, m[0]]));
      re.lastIndex = bis = ende;
    }
    return aus + t.slice(bis);
  };
  const gilt = (e) => {
    const t = einsetzen(e.replace(/\bdefined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g, (_, a, b) => (makros.has(a ?? b) ? '1' : '0'))).replace(/[A-Za-z_]\w*/g, '0');
    if (!/^[\d\s()<>=!&|+\-*/%.]+$/.test(t)) throw new Error(`#if verstehe ich nicht: ${e}`);
    return !!new Function(`return (${t})`)();
  };
  const ebenen = []; // je #if: [gilt dieser Zweig, galt schon einer]
  const an = () => ebenen.every((e) => e[0]);
  let aus = '';
  let offen = '';
  for (const zeile of text.replace(/\/\*[^]*?\*\//g, (k) => k.replace(/[^\n]/g, '')).replace(/\/\/.*/g, '').split('\n')) {
    const m = /^\s*#\s*(\w+)\s*(.*?)\s*$/.exec(zeile);
    if (!m) {
      if (an()) offen += zeile + '\n';
      continue;
    }
    aus += einsetzen(offen);
    offen = '';
    const [, was, rest] = m;
    const oben = ebenen.at(-1);
    if (was === 'ifdef' || was === 'ifndef' || was === 'if') {
      const ja = an() && (was === 'if' ? gilt(rest) : makros.has(rest) === (was === 'ifdef'));
      ebenen.push([ja, ja]);
    } else if (was === 'elif' || was === 'else') {
      oben[0] = false;
      oben[0] = !oben[1] && ebenen.slice(0, -1).every((e) => e[0]) && (was === 'else' || gilt(rest));
      oben[1] ||= oben[0];
    } else if (was === 'endif') ebenen.pop();
    else if (an() && was === 'define') {
      const [, name, namen, wert] = /^(\w+)(?:\(([^)]*)\))?\s*([^]*)$/.exec(rest);
      makros.set(name, { namen: namen === undefined ? null : namen.split(',').map((n) => n.trim()), wert });
    } else if (an() && was === 'undef') makros.delete(rest);
  }
  if (ebenen.length) throw new Error('Im Shader fehlt ein #endif');
  return aus + einsetzen(offen);
}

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
/** Matrix (Feld von Spalten) mal Vektor oder Matrix. (Vektor mal Matrix: jede Spalte mit ihm.) */
const matMal = (m, b) => (Array.isArray(b[0]) ? b.map((s) => matMal(m, s)) : m[0].map((_, j) => m.reduce((s, spalte, i) => s + spalte[j] * b[i], 0)));
const mal = paar((a, b) => a * b);
/** mat3(m) schneidet eine größere Matrix zu, mat3(a, b, c) nimmt Spalten. */
const mat = (n) => (...teile) => (teile.length === 1 ? teile[0].slice(0, n).map((s) => s.slice(0, n)) : teile);
export const GLSL = {
  add: paar((a, b) => a + b), sub: paar((a, b) => a - b), mul: (a, b) => (Array.isArray(a) && Array.isArray(a[0]) ? matMal(a, b) : Array.isArray(b) && Array.isArray(b[0]) ? b.map((s) => dot(a, s)) : mal(a, b)), div: paar((a, b) => a / b),
  neg: jede((a) => -a), abs: jede(Math.abs), floor: jede(Math.floor), fract: jede((a) => a - Math.floor(a)), exp: jede(Math.exp), exp2: jede((a) => 2 ** a), log2: jede(Math.log2),
  sqrt: jede(Math.sqrt), inversesqrt: jede((a) => 1 / Math.sqrt(a)), sin: jede(Math.sin), cos: jede(Math.cos), sign: jede(Math.sign),
  atan: (y, x = 1) => Math.atan2(y, x),
  min: paar(Math.min), max: paar(Math.max), pow: paar(Math.pow), mod: paar((a, b) => a - b * Math.floor(a / b)), step: paar((k, x) => (x < k ? 0 : 1)),
  clamp: drei(klemme), saturate: jede((a) => klemme(a, 0, 1)), mix: drei((a, b, t) => a + (b - a) * t),
  smoothstep: drei((a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }),
  dot, length: laenge, distance: (a, b) => laenge(GLSL.sub(a, b)), normalize: (a) => a.map((x) => x / laenge(a)),
  reflect: (i, n) => { const d = 2 * dot(n, i); return i.map((x, k) => x - d * n[k]); },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  vec2: vec(2), vec3: vec(3), vec4: vec(4), mat3: mat(3), mat4: mat(4), float: Number, int: Math.trunc,
  textureLod: (bild, uv, stufe) => bild(uv, stufe), texture2D: (bild, uv, stufe = 0) => bild(uv, stufe),
  // (p.y = …, f.yzw = …: ein neues Feld, denn vec3 a = b ist in GLSL eine Kopie)
  setze: (a, stellen, x) => a.map((alt, k) => (!stellen.includes(k) ? alt : stellen.length > 1 ? x[stellen.indexOf(k)] : x)),
};
const SWIZZLE = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3, s: 0, t: 1, p: 2, q: 3 };
const TYP = /^(float|int|bool|vec[234]|mat[34])$/;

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
 * main gibt gl_FragColor zurück, null bei discard.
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
  if (name === 'main') for (const v of ['gl_FragColor', 'gl_FragDepth']) eigen.add(v);
  // schreiben darf er die Varyings (hinter vorab heißen sie out) und was der Shader außerhalb der Funktionen anlegt
  // (gleichnamige eigene Werte gehen vor)
  const varyings = new Set([...text.matchAll(/^\s*(?:(?:(?:flat|centroid)\s+)?(?:varying|out)\s+\w+|float|vec[234])\s+(\w+)\s*(?:\[[^\]]*\])?\s*;/gm)].map((m) => m[1]));
  const geschrieben = new Set();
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
    if (Z[i] === 'break' || Z[i] === 'discard') {
      const raus = Z[i++] === 'break' ? 'break; ' : 'return null; ';
      nimm(';');
      return raus;
    }
    if (Z[i] === 'const') i++;
    const neu = TYP.test(Z[i]);
    if (neu) i++;
    let v = Z[i++];
    if (neu) eigen.add(v);
    else if (!eigen.has(v) && varyings.has(v)) {
      geschrieben.add(v);
      v = `U.${v}`;
    } else if (!eigen.has(v)) throw new Error(`${name}: „${v}“ verstehe ich nicht`);
    let stelle = null; // (p.y = …, f.yzw = …, a[ 0 ] = …)
    if (Z[i] === '.') {
      stelle = [...Z[i + 1]].map((c) => SWIZZLE[c]);
      i += 2;
    } else if (Z[i] === '[') {
      i++;
      stelle = [ausdruck()];
      nimm(']');
    }
    const op = Z[i++];
    if (neu && op === ';') return `let ${v}; `;
    let e = ausdruck();
    nimm(';');
    const f = { '=': '', '+=': 'add', '-=': 'sub', '*=': 'mul', '/=': 'div' }[op];
    if (f === undefined || stelle?.includes(undefined)) throw new Error(`${name}: „${v} ${op}“ verstehe ich nicht`);
    const alt = stelle === null ? v : stelle.length > 1 ? `[${stelle.map((k) => `${v}[${k}]`).join(', ')}]` : `${v}[${stelle[0]}]`;
    if (f) e = `G.${f}(${alt}, ${e})`;
    return `${neu ? 'let ' : ''}${v} = ${stelle === null ? e : `G.setze(${v}, [${stelle.join(', ')}], ${e})`}; `;
  };
  let code = name === 'main' ? 'let gl_FragColor, gl_FragDepth; ' : '';
  while (i < Z.length) code += satz();
  if (name === 'main') code += 'return gl_FragColor; ';
  const par = kopf[1].split(',').map((p) => p.trim().split(/\s+/).pop()).filter(Boolean);
  const f = new Function('G', 'U', ...par, code);
  return Object.assign((U, ...a) => {
    for (const k of frei) if (!(k in U) && !geschrieben.has(k)) throw new Error(`${name} braucht ${k}`);
    return f(GLSL, U, ...a);
  }, { braucht: [...frei] });
}
