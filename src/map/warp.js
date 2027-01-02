// Legt zwischengespeicherte Kartenausschnitte (2D-Leinwand, nordausgerichtet) mit WebGL schräg aufs Bild: genau
// perspektivisch und mit Mipmaps, damit dünne Linien in der Ferne nicht flimmern. Ein Dreieck über das ganze Bild, je
// Bildpunkt rückwärts: Bild → Boden (Persp) → Ausschnitt. Zwei Ausschnitte: 0 = der vordere im Maßstab der Ansicht,
// 1 = die Reserve im gröberen Maßstab, auf den die Ansicht hinauszoomt (sie deckt, wo der vordere endet; an seinem
// Rand blenden beide weich über). Oben geht der Boden in Dunst über.
// Ohne WebGL (oder nach Kontextverlust) liefert create() null bzw. draw() null; das Navi zeichnet dann flach.

/**
 * Seite eines Ausschnitts in Bildpunkten. Alle sind gleich groß: So passt jede Textur zu jedem, und in der Fahrt muss keine
 * neue entstehen (siehe textur).
 */
export const SEITE = 2560;

const VS = `attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `precision highp float;
uniform sampler2D T0;
uniform sampler2D T1;
uniform vec4 C;   // ox, oy, cos(tilt), sin(tilt)/F
uniform vec4 V;   // Bildhöhe, Bildpunkte je Einheit der Rechnung, Dunst ganz bis y, Dunst frei ab y
uniform vec4 P;   // Auto in Ausschnitt 0 (xy) und 1 (zw), in dessen Bildpunkten
uniform vec4 A0;  // Ausschnitt 0 je Bezugs-Bildpunkt gx (xy) und gz (zw)
uniform vec4 A1;  // dasselbe für Ausschnitt 1
uniform vec2 ON;  // Ausschnitt 0 / 1 vorhanden (1) oder nicht (0)
uniform vec2 E;   // Breite des weichen Rands von Ausschnitt 0 / 1 in dessen Bildpunkten
uniform vec3 FOG;
const float S = ${SEITE.toFixed(1)}; // Seite eines Ausschnitts
// 1 innen, 0 am Rand: weich über e Bildpunkte des Ausschnitts
float inside(vec2 q, float e) {
  vec2 d = min(q, 1.0 - q) * S;
  return smoothstep(0.0, 1.0, (min(d.x, d.y) - 2.0) / e);
}
void main() {
  vec2 sp = vec2(gl_FragCoord.x, V.x - gl_FragCoord.y) / V.y;
  float u = C.y - sp.y;
  float den = C.z - u * C.w;
  // über dem Horizont und im vollen Dunst nur Dunst (ohne frühes Ende: die Mipmap-Stufe braucht die Nachbarn)
  float vis = den > 0.0001 ? smoothstep(V.z, V.w, sp.y) : 0.0;
  den = max(den, 0.0001);
  float gz = u / den;
  float gx = (sp.x - C.x) * C.z / den;
  vec2 q0 = (P.xy + A0.xy * gx + A0.zw * gz) / S;
  vec2 q1 = (P.zw + A1.xy * gx + A1.zw * gz) / S;
  vec3 c0 = texture2D(T0, q0).rgb;
  vec3 c1 = texture2D(T1, q1).rgb;
  vec3 c = mix(FOG, c1, inside(q1, E.y) * ON.y);
  c = mix(c, c0, inside(q0, E.x) * ON.x);
  gl_FragColor = vec4(mix(FOG, c, vis), 1.0);
}`;

export class Warp {
  /** Neue Zeichenfläche w × h (Bildpunkte) mit WebGL, oder null. */
  static create(w, h) {
    if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') return null;
    try {
      const cv = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(w, h);
      const opt = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false };
      const gl2 = cv.getContext('webgl2', opt);
      const gl = gl2 || cv.getContext('webgl', opt);
      if (!gl) return null;
      const W = new Warp(cv, gl, !!gl2);
      W.resize(w, h);
      return W.ok ? W : null;
    } catch (e) {
      return null;
    }
  }
  constructor(canvas, gl, gl2) {
    this.canvas = canvas;
    this.gl = gl;
    this.gl2 = gl2;
    this.ok = false;
    this.tex = [null, null]; // je Ausschnitt die Textur, die draw zeigt …
    this.voll = [false, false]; // … sobald sie einen trägt
    this.neu = null; // die dritte: Darin entsteht der nächste, ob vorn oder Reserve
    this.lost = false;
    this.gen = 0; // wie oft WebGL wiederhergestellt wurde (danach sind die Texturen leer)
    if (canvas.addEventListener) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.lost = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        this.lost = false;
        this.gen++;
        this.init();
      });
    }
    this.init();
  }
  init() {
    const gl = this.gl;
    this.ok = false;
    this.voll = [false, false];
    // (Firefox mit Schutz vor Fingerabdrücken erlaubt nur 2048 Punkte: Die Ausschnitte passten nicht hinein, die Karte blieb leer, src/karg.js)
    if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < SEITE) return;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = sh(gl.VERTEX_SHADER, VS);
    const fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return;
    const pr = gl.createProgram();
    gl.attachShader(pr, vs);
    gl.attachShader(pr, fs);
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    for (const n of ['T0', 'T1', 'C', 'V', 'P', 'A0', 'A1', 'ON', 'E', 'FOG']) this.u[n] = gl.getUniformLocation(pr, n);
    for (let i = 0; i < 2; i++) {
      gl.uniform1i(this.u['T' + i], i);
      this.tex[i] = this.textur(i);
    }
    this.neu = this.textur(2);
    this.ok = !gl.isContextLost();
  }
  resize(w, h) {
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
  }
  get ready() {
    return this.ok && !this.lost && !this.gl.isContextLost();
  }
  /**
   * Eine leere Textur für einen Ausschnitt, an der Einheit i, mit Platz für ihre Mipmaps. Sie wird gleich gelöscht: Sonst
   * füllt der Browser sie vor dem ersten Stück selbst mit Nullen, und darauf wartete auf dem Laptop des Besitzers mitten in
   * der Fahrt ein Bild 50 bis 70 ms (24.12.2026; Anlegen und Löschen zusammen dort 10). Alle drei entstehen beim Laden
   * (MapPainter.vorwaermen) und wechseln sich dann ab.
   */
  textur(i) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    if (this.gl2) gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(SEITE)) + 1, gl.RGBA8, SEITE, SEITE);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SEITE, SEITE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    return t;
  }
  /**
   * Ein Stück des Ausschnitts, der gerade entsteht: die Leinwand src, ihre linke obere Ecke bei (x, y). Bis fertig(i) bleibt
   * der alte stehen. (Bis 24.12.2026 sammelte eine Leinwand alle Stücke, und erst das Hochladen am Ende ließ den Browser
   * alle 25 auf einmal rastern.)
   */
  stueck(src, x, y) {
    if (!this.ready) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.neu);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }
  /** Alle Stücke sind da: Ab jetzt zeigt draw sie als Ausschnitt i (0 vorn, 1 Reserve), mit Mipmaps wo möglich. */
  fertig(i) {
    if (!this.ready) return;
    const gl = this.gl;
    [this.tex[i], this.neu] = [this.neu, this.tex[i]];
    this.voll[i] = true;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[i]);
    if (!this.gl2) return; // (WebGL 1 kann das nur bei Zweierpotenzen)
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  /**
   * Zeichnet: cam (Persp, in Einheiten der Rechnung), ps = Bildpunkte je Einheit, L = [vorn, Reserve], je null oder
   * {p0: Auto im Ausschnitt, a, b: Ausschnitt-Bildpunkte je gx bzw. gz, e: Breite des weichen Rands in Bildpunkten des
   * Ausschnitts (ohne: 12)}; fog = [r, g, b] (0…1), fogY = [ganz, frei] (Bild-y). Liefert die Leinwand oder null.
   */
  draw(cam, ps, L, fog, fogY) {
    if (!this.ready) return null;
    const on = L.map((l, i) => (l && this.voll[i] ? 1 : 0));
    if (!on[0] && !on[1]) return null;
    const gl = this.gl;
    const cv = this.canvas;
    const z = { p0: [0, 0], a: [0, 0], b: [0, 0] };
    const [l0, l1] = L.map((l, i) => (on[i] ? l : z));
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform4f(this.u.C, cam.ox, cam.oy, cam.c, cam.k);
    gl.uniform4f(this.u.V, cv.height, ps, fogY[0], fogY[1]);
    gl.uniform4f(this.u.P, l0.p0[0], l0.p0[1], l1.p0[0], l1.p0[1]);
    gl.uniform4f(this.u.A0, l0.a[0], l0.a[1], l0.b[0], l0.b[1]);
    gl.uniform4f(this.u.A1, l1.a[0], l1.a[1], l1.b[0], l1.b[1]);
    gl.uniform2f(this.u.ON, on[0], on[1]);
    gl.uniform2f(this.u.E, l0.e || 12, l1.e || 12);
    gl.uniform3f(this.u.FOG, fog[0], fog[1], fog[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return cv;
  }
}
