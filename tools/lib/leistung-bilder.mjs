// Befehle und Simulator im Prüfbrowser messen. Die Spieluhr bleibt steuerbar. Die echte Uhr des Browsers läuft weiter.
// Erst ein Pixel aus dem gerade fertig gezeichneten Bild lesen, dann messen, sonst staut sich das Zeichnen im nächsten Bild.
export function messen([n, warm]) {
  const { renderer } = __MA;
  const gl = renderer.getContext();
  const rgba = new Uint8Array(4);
  const uhr = () => Performance.prototype.now.call(performance);
  const info = renderer.info;
  const alt = info.autoReset;
  const werte = [];
  const durchgaenge = [];
  // Nur im letzten Vorlauf die Beiträge aufsummieren. Der Zeitvergleich läuft ohne den Umweg.
  const render = renderer.render;
  function mitzaehlen(scene, kamera) {
    const { triangles, calls } = info.render;
    const ziel = renderer.getRenderTarget();
    const bild = ziel ? [ziel.width, ziel.height] : null;
    const art = scene === __MA.scene ? 'Welt' : scene === __MA.cockpit.scene ? 'Cockpit' : scene.name || scene.type;
    const ergebnis = render.call(this, scene, kamera);
    durchgaenge.push([art, bild, info.render.triangles - triangles, info.render.calls - calls]);
    return ergebnis;
  }
  if (__MA.save.settings.quality !== 'hoch' || gl.drawingBufferWidth !== 640 || gl.drawingBufferHeight !== 360) throw Error('Grafikstufe oder Fenstergröße abweichend');
  const lesen = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
  try {
    lesen();
    info.autoReset = false;
    for (let k = -warm; k < n; k++) {
      info.reset();
      window.__UHR.vor(1000 / 30);
      if (k === -1) renderer.render = mitzaehlen;
      const anfang = uhr();
      __MA.step(1 / 30);
      const gesendet = uhr();
      if (k === -1) renderer.render = render;
      lesen();
      const ende = uhr();
      if (gl.isContextLost() || !info.render.calls || gl.getError() !== gl.NO_ERROR) throw Error('Bild nicht vollständig gezeichnet');
      if (k >= 0) werte.push([ende - anfang, gesendet - anfang, info.render.triangles, info.render.calls]);
    }
    return { werte, durchgaenge, speicher: { ...info.memory } };
  } finally {
    info.autoReset = alt;
    renderer.render = render;
  }
}
