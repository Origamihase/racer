// Kaputte Bildpunkte im Weltbild (tools/welt-probe.mjs, Prüfung 9, und jedes Bild aus lib/spielseite.mjs): keine Zahl,
// unendlich oder Licht unter null. Sie entstehen im Shader, meist durch eine Teilung durch null oder eine Deckkraft unter
// null: Die Kantenglättung rechnet an einer Kante auch neben der Fläche, und was dort herauskommt, steht in keinem Netz.
// Im fertigen Bild sind sie ein schwarzer Punkt für ein Bild, durch die nasse Scheibe wurde daraus eine große schwarze
// Fläche. Gelesen wird deshalb das Weltbild vor der Komposition (Halb-Fließkomma, es endet bei 65504). Sehr hell allein ist
// nicht kaputt: Ein Sonnenblitz auf dem Klarlack des Teslas hatte am 22.12.2026 den Wert 2564.
// Beide Funktionen laufen in der Seite; einrichten() legt sie dort ab.

/** Zählt die kaputten Bildpunkte des letzten Weltbilds: { n, orte: [[x, y, r, g, b], …] }. */
function kaputtePunkte() {
  const { THREE: T, renderer } = __MA;
  const quelle = __MA.windshield.uniforms.tScene.value;
  const { width: w, height: h } = quelle.image;
  let x = window.__PUNKTE;
  if (!x || x.ziel.width !== w || x.ziel.height !== h) {
    // (three.js zieht für die Kennung jedes Objekts Zufall: Der gehört dem Spiel, sonst liefe die Fahrt danach anders)
    const wurf = Math.random;
    Math.random = () => 0.5;
    try {
      const mat = new T.ShaderMaterial({
        glslVersion: T.GLSL3, uniforms: { t: { value: null } }, depthTest: false, depthWrite: false,
        vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: 'precision highp float; uniform sampler2D t; out vec4 o; void main() { o = texelFetch(t, ivec2(gl_FragCoord.xy), 0); }',
      });
      const blatt = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
      blatt.frustumCulled = false;
      blatt.userData.probe = true; // (lib/fassungen.mjs)
      const szene = new T.Scene();
      szene.add(blatt);
      const ziel = new T.WebGLRenderTarget(w, h, { type: T.FloatType, depthBuffer: false });
      x = window.__PUNKTE = { mat, szene, ziel, kamera: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), daten: new Float32Array(w * h * 4) };
    } finally {
      Math.random = wurf;
    }
  }
  x.mat.uniforms.t.value = quelle;
  const vorher = renderer.getRenderTarget();
  renderer.setRenderTarget(x.ziel);
  renderer.render(x.szene, x.kamera);
  renderer.readRenderTargetPixels(x.ziel, 0, 0, w, h, x.daten);
  renderer.setRenderTarget(vorher);
  const orte = [];
  let n = 0;
  // (so herum: Was keine Zahl ist, erfüllt keinen Vergleich. Der Rechner der CI schreibt dafür −65504. Unter null darf auch
  // ein Umriss nicht liegen: curve.js lässt jede Oberfläche der Welt bei null enden, und die Ringe im Brunnenwasser kamen am
  // 23.12.2026 beim Bau auf −0,5 bis −8)
  const heil = (v) => v > -0.001 && v < 60000;
  for (let i = 0; i < w * h; i++) {
    const [r, g, b] = [x.daten[i * 4], x.daten[i * 4 + 1], x.daten[i * 4 + 2]];
    if (heil(r) && heil(g) && heil(b)) continue;
    if (n++ < 4) orte.push([i % w, h - 1 - Math.floor(i / w), r, g, b].map((v) => +v.toPrecision(4)));
  }
  return { n, orte };
}

/** Wer malt sie? Blendet die Netze halbweise aus und zeichnet denselben Stand neu: Pfad und Material des einen Netzes. */
function werMaltSie() {
  const da = () => {
    __MA.redraw();
    return window.__kaputtePunkte().n > 0;
  };
  if (!da()) return 'beim zweiten Zeichnen desselben Stands nicht mehr da';
  let netze = [];
  __MA.scene.traverseVisible((o) => {
    if (o.isMesh || o.isPoints || o.isLine || o.isSprite) netze.push(o);
  });
  while (netze.length > 1) {
    const halb = netze.slice(0, netze.length >> 1);
    for (const o of halb) o.visible = false;
    const noch = da();
    for (const o of halb) o.visible = true;
    netze = noch ? netze.slice(halb.length) : halb;
  }
  const pfad = [];
  for (let o = netze[0]; o; o = o.parent) pfad.push(o.name || o.type);
  return `${pfad.join(' < ')}, ${[netze[0].material].flat().map((m) => m.customProgramCacheKey().slice(0, 120) || m.type).join(' + ')}`;
}

/** Legt beide in der Seite s (lib/spielseite.mjs) ab: window.__kaputtePunkte und window.__werMaltSie. */
export async function einrichten(s) {
  await s.ev(`window.__kaputtePunkte = ${kaputtePunkte}; window.__werMaltSie = ${werMaltSie}; null`);
  await s.ev(() => window.__kaputtePunkte()); // (sein Shader-Programm gleich mit)
}
