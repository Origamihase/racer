// Gegenprobe zur Bildzeit. Im selben Spiel abwechselnd das volle Bild bzw. nur ein Pixel der
// Perspektivkameras der Welt färben. Dieselben Netze und Materialien gehen an den Renderer.
// Orthografische Schattenkarten, Cockpit und Bildnachbearbeitung bleiben an. Das ist eine
// Eingrenzung der Kosten für die Bildfläche, keine Messung der Laufzeit einzelner Shader.
export function flaeche() {
  const { renderer } = __MA;
  const gl = renderer.getContext();
  const lesen = new Uint8Array(4);
  const uhr = () => Performance.prototype.now.call(performance);
  const alt = renderer.info.autoReset;
  const render = renderer.render;
  const direkt = renderer.renderBufferDirect;
  let eng = false;
  let betroffen = 0;
  let lauf = null;
  renderer.renderBufferDirect = function (kamera, szene, ...rest) {
    // Erst am ersten eigenen Objekt begrenzen. Vorher zeichnet three.js noch die feine Schattenkarte.
    if (eng && lauf && lauf.kamera === kamera && lauf.szene === szene && !lauf.box) {
      betroffen++;
      lauf.an = gl.isEnabled(gl.SCISSOR_TEST);
      const [x, y, z, w] = gl.getParameter(gl.SCISSOR_BOX);
      lauf.box = { x, y, z, w };
      renderer.state.scissor({ x: 0, y: 0, z: 1, w: 1 });
      renderer.state.setScissorTest(true);
    }
    return direkt.call(this, kamera, szene, ...rest);
  };
  renderer.render = function (szene, kamera) {
    const vor = lauf;
    lauf = szene === __MA.scene && kamera.isPerspectiveCamera ? { kamera, szene } : null;
    try {
      return render.call(this, szene, kamera);
    } finally {
      if (lauf?.box) {
        renderer.state.scissor(lauf.box);
        renderer.state.setScissorTest(lauf.an);
      }
      lauf = vor;
    }
  };
  const werte = [];
  const pixel = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, lesen);
  try {
    pixel();
    renderer.info.autoReset = false;
    // Ein Bild je Variante vorweg. Dann beide Reihenfolgen gegen die Schwankung am Spiegel.
    for (const [k, begrenzt] of [false, true, false, true, true, false].entries()) {
      eng = begrenzt;
      betroffen = 0;
      renderer.info.reset();
      window.__UHR.vor(1000 / 30);
      const start = uhr();
      __MA.step(1 / 30);
      pixel();
      const ende = uhr();
      const { calls, triangles } = renderer.info.render;
      if (gl.isContextLost() || !calls || gl.getError() !== gl.NO_ERROR) throw Error('Bild nicht vollständig gezeichnet');
      if (eng && !betroffen) throw Error('Keine Weltkamera begrenzt');
      if (k >= 2) werte.push([Number(eng), Math.round(ende - start), triangles, calls, betroffen]);
    }
    return { flaeche: werte };
  } finally {
    renderer.render = render;
    renderer.renderBufferDirect = direkt;
    renderer.info.autoReset = alt;
  }
}
