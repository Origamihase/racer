// Welt-Probe, vor dem ersten Script. Nur im Prüfbrowser. Auch das größte Bild aus dem Ladepark und die
// inzwischen freigegebenen Programme der Fahrt zählen. Keine neue Zeichnung, kein Lesen von Bildpunkten.
export function grafikMitschreiben() {
  const GL = WebGL2RenderingContext.prototype;
  const sampler = new Set([
    GL.SAMPLER_2D, GL.SAMPLER_3D, GL.SAMPLER_CUBE, GL.SAMPLER_2D_ARRAY,
    GL.SAMPLER_2D_SHADOW, GL.SAMPLER_CUBE_SHADOW, GL.SAMPLER_2D_ARRAY_SHADOW,
    GL.INT_SAMPLER_2D, GL.INT_SAMPLER_3D, GL.INT_SAMPLER_CUBE, GL.INT_SAMPLER_2D_ARRAY,
    GL.UNSIGNED_INT_SAMPLER_2D, GL.UNSIGNED_INT_SAMPLER_3D, GL.UNSIGNED_INT_SAMPLER_CUBE, GL.UNSIGNED_INT_SAMPLER_2D_ARRAY,
  ]);
  const spalten = new Map([
    [GL.FLOAT_MAT2, 2], [GL.FLOAT_MAT2x3, 2], [GL.FLOAT_MAT2x4, 2],
    [GL.FLOAT_MAT3, 3], [GL.FLOAT_MAT3x2, 3], [GL.FLOAT_MAT3x4, 3],
    [GL.FLOAT_MAT4, 4], [GL.FLOAT_MAT4x2, 4], [GL.FLOAT_MAT4x3, 4],
  ]);
  let probe;
  // Das Navi (map/warp.js) hat einen eigenen Kontext und größere Ausschnitte als die Texturen im Spielbild.
  const kontexte = new Map();
  function stand(gl) {
    if (!kontexte.has(gl)) kontexte.set(gl, { offen: new Set(), gelesen: [], kante: 0, feld: 0 });
    return kontexte.get(gl);
  }
  for (const art of ['texStorage2D', 'texStorage3D', 'texImage2D', 'texImage3D', 'compressedTexImage2D', 'compressedTexImage3D', 'copyTexImage2D']) {
    const echt = GL[art];
    GL[art] = function (...a) {
      // Bei einem Bild als Quelle hat texImage2D nur sechs Argumente. copyTexImage2D hat zuerst x und y.
      const quelle = art === 'texImage2D' && a.length === 6 ? a[5] : null;
      const i = art === 'copyTexImage2D' ? 5 : 3;
      const w = quelle ? quelle.videoWidth || quelle.naturalWidth || quelle.width : a[i];
      const h = quelle ? quelle.videoHeight || quelle.naturalHeight || quelle.height : a[i + 1];
      const s = stand(this);
      if (a[0] === GL.TEXTURE_2D_ARRAY || a[0] === GL.TEXTURE_3D) s.feld = Math.max(s.feld, w, h, a[5]);
      else s.kante = Math.max(s.kante, w, h);
      return echt.apply(this, a);
    };
  }
  const binden = GL.linkProgram;
  GL.linkProgram = function (p) {
    if (this !== probe) stand(this).offen.add(p);
    return binden.call(this, p);
  };
  // Viele Materialien haben in three.js nur einen Typ. Den ersten Einsatz im Bild dazuschreiben,
  // damit man z. B. zwei verschiedene MeshStandardMaterial im Fehlerbericht auseinanderhalten kann.
  const einsatz = new WeakMap();
  const nutzen = GL.useProgram;
  GL.useProgram = function (p) {
    const netz = window.__FASSUNGEN?.aufruf?.netz;
    if (p && netz && !einsatz.has(p)) {
      const pfad = [];
      for (let o = netz; o && pfad.length < 4; o = o.parent) pfad.push(o.name || o.type);
      einsatz.set(p, netz.userData.probe ? 'Bildpunktprobe' : pfad.join(' < '));
    }
    return nutzen.call(this, p);
  };
  const loeschen = GL.deleteProgram;
  GL.deleteProgram = function (p) {
    const s = kontexte.get(this);
    if (s?.offen.delete(p)) s.gelesen.push(lesen(this, p));
    return loeschen.call(this, p);
  };

  function lesen(gl, p) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('Shader-Programm nicht gebunden');
    const frag = gl.getAttachedShaders(p).find((s) => gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER);
    const text = gl.getShaderSource(frag);
    const typ = text.match(/#define SHADER_NAME[ \t]+(\S+)/)?.[1] || text.match(/#define SHADER_TYPE[ \t]+(\S+)/)?.[1] || 'Shader';
    const name = einsatz.has(p) ? typ + ' an ' + einsatz.get(p) : typ;
    return { name, text, werte: werte(gl, p) };
  }
  function werte(gl, p) {
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    const liste = [];
    for (let i = 0; i < n; i++) {
      const { name, size, type } = gl.getActiveUniform(p, i);
      liste.push({ name, size, sampler: sampler.has(type), spalten: spalten.get(type) ?? 1 });
    }
    return liste;
  }

  // WebGL meldet aktive Uniforms, aber keine Liste der vom Fragmentshader gelesenen Varyings. three.js
  // setzt vor jeden Fragmentshader "#define varying in". Dieselbe Quelle ein zweites Mal binden, diesmal
  // mit Uniforms an den Eingängen. So berücksichtigt der Browser selbst #ifdef, Arrays und ungenutzte Namen.
  // Nur im zweiten Programm zusätzlich aktive Namen zählen. Ein eigener Kontext lässt das Spiel unberührt.
  function eingaenge(gl, text, name) {
    const p = gl.createProgram();
    function stufe(typ, code) {
      const s = gl.createShader(typ);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(name + ' · ' + gl.getShaderInfoLog(s));
    }
    try {
      // Das Navi verwendet auch mit WebGL2 noch GLSL ES 1.00.
      const version = /^\s*#version 300 es\b/.test(text) ? '#version 300 es\n' : '';
      const quelle = version ? text.replace('#define varying in', '#define varying uniform') : text.replace(/\bvarying\b/g, 'uniform');
      stufe(gl.VERTEX_SHADER, version + 'void main() { gl_Position = vec4(0.0); }');
      stufe(gl.FRAGMENT_SHADER, quelle.replace(/\b(flat|smooth|centroid)\s+(?=varying\b)/g, ''));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(name + ' · ' + gl.getProgramInfoLog(p));
      return werte(gl, p);
    } finally {
      gl.deleteProgram(p);
    }
  }

  window.__grafikLesen = () => {
    const haupt = window.__MA.renderer.getContext();
    const programme = [];
    let karte = 0;
    for (const [gl, s] of kontexte) {
      if (gl !== haupt) karte = Math.max(karte, s.kante, s.feld);
      for (const p of [...s.gelesen, ...[...s.offen].map((q) => lesen(gl, q))]) {
        programme.push(gl === haupt ? p : { ...p, name: 'Navi ' + p.name });
      }
    }
    probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) throw Error('Kein WebGL2 für die Probe der Varyings');
    const schon = new Map();
    const liste = programme.map(({ name, text, werte }, i) => {
      if (!schon.has(text)) schon.set(text, eingaenge(probe, text, name));
      const bekannt = new Set(werte.map((w) => w.name));
      const neu = schon.get(text).filter((w) => !bekannt.has(w.name));
      return { name: name + ' Nr. ' + (i + 1), werte, neu };
    });
    const { kante, feld } = stand(haupt);
    return { liste, kante, feld, karte };
  };
}

// Sampler zählen je Textur, Matrizen je Spalte, Felder je Element. Eine Zahl belegt hier vorsorglich
// einen Vektor. Die tatsächliche Packung kann der Treiber günstiger wählen.
export function grafikGrenzen({ liste, kante, feld, karte }, grenzen) {
  const fehler = [];
  const hoch = { sampler: 0, uniforms: 0, varyings: 0 };
  const summe = (werte) => werte.reduce((n, w) => n + w.size * w.spalten, 0);
  for (const { name, werte, neu } of liste) {
    const sampler = werte.filter((w) => w.sampler);
    const zahlen = { sampler: summe(sampler), uniforms: summe(werte.filter((w) => !w.sampler)), varyings: summe(neu) };
    for (const [k, n] of Object.entries(zahlen)) {
      hoch[k] = Math.max(hoch[k], n);
      if (!(n <= grenzen[k])) {
        const namen = k === 'sampler' ? ' (' + sampler.map((w) => w.name).join(', ') + ')' : '';
        fehler.push(`${name} · ${k} ${n} über ${grenzen[k]}${namen}`);
      }
    }
  }
  if (!(kante > 0 && kante <= grenzen.kante)) fehler.push(`Texturkante ${kante} px, Grenze ${grenzen.kante} px`);
  if (!(feld > 0 && feld <= grenzen.feld)) fehler.push(`Texturfeld ${feld} px, Grenze ${grenzen.feld} px`);
  if (!(karte > 0 && karte <= grenzen.karte)) fehler.push(`Kartenausschnitt ${karte} px, Grenze ${grenzen.karte} px`);
  if (!(liste.length > 0 && liste.length <= grenzen.programme)) fehler.push(`${liste.length} Programme, Grenze ${grenzen.programme}`);
  for (const [k, n] of Object.entries(hoch)) if (!n) fehler.push('Messung fehlt für ' + k);
  return { hoch, fehler };
}
