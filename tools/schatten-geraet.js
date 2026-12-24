// Schatten auf der echten Grafikkarte: Fehlen beim Fahren in manchen Bildern ganze Schatten?
//
// Die Proben der CI zeichnen mit SwiftShader, einer Grafikkarte aus Software. Was ein Treiber falsch macht, sehen sie
// nicht. Auf dem Laptop des Eigentümers (Adreno X1-85, Windows auf ARM, Direct3D 11) fehlten der nahen Schattenkarte im
// Cockpit die Schatten eines Teils der Bäume, in Leuna in 39 von 40 Bildern, vor Saarbrücken in 16 von 24: Die Schatten
// flimmerten (Testfahrt 23.12.2026). Seit dem gl.flush() zwischen weiter und naher Karte (src/main/bild.js) sind es 0.
//
// So läuft sie: das Spiel mit ?debug auf dem Gerät öffnen, das geprüft werden soll (Fenster 16:9, Grafik „Hoch“), eine
// eigene Testfahrt im privaten Fenster starten. Diese Probe versetzt den Wagen, stellt Wetter und Uhr um und fährt
// weiter. Für jeden Vergleich dieselbe Fahrt neu starten. Diese Datei in der Konsole der Seite ausführen und dann
//   await __schattenGeraet()                 so, wie das Spiel zeichnet
//   await __schattenGeraet({ ohne: true })   Gegenprobe ohne gl.flush(): auf dem betroffenen Adreno trat der Fehler dann wieder auf
//   await __schattenGeraet({ ort: 'Leuna', vor: 300, kmh: 50, bilder: 40 })   andere Stelle, `vor` in Metern vor dem Brunnen
// Rückgabe: { falsch, von, groesste, punkte }. `punkte`: abweichende Bildpunkte im Messfeld je geprüftem Bild.
//
// Sie fährt im Takt von 16,7 ms. Schnell hintereinander gezeichnet stimmen die Bilder nämlich, der Fehler zeigt sich nur,
// wenn die Grafikkarte zwischen zwei Bildern kurz nichts zu tun hat. Jedes dritte Bild vergleicht sie mit demselben Stand,
// noch einmal gezeichnet und dabei nach jedem Durchgang auf die Grafikkarte gewartet: Das ist das Vergleichsbild.
(() => {
  const B = 960;
  const H = 540;
  // die Welt durch die Frontscheibe, ohne Spiegel, Dashcam und Bildschirm: Die haben ihren eigenen Takt
  const FELD = { x0: 210, x1: 560, y0: 30, y1: 313 };
  window.__schattenGeraet = async ({ ort = 'Saarbrücken', vor = 600, kmh = 50, bilder = 24, ohne = false } = {}) => {
    const M = window.__MA;
    if (M?.state !== 'drive') throw new Error('Zuerst eine Testfahrt mit ?debug starten.');
    const { renderer } = M;
    if (!renderer.shadowMap.enabled) throw new Error('Eine Grafikstufe mit Schatten wählen.');
    if (!Number.isInteger(bilder) || bilder < 1) throw new Error('Mindestens ein Bild prüfen.');
    const gl = renderer.getContext();
    const punkt = new Uint8Array(4);
    const blatt = document.createElement('canvas');
    blatt.width = B;
    blatt.height = H;
    const stift = blatt.getContext('2d', { willReadFrequently: true });
    const hol = () => {
      stift.drawImage(renderer.domElement, 0, 0, B, H);
      return stift.getImageData(0, 0, B, H).data;
    };
    const { render } = renderer;
    const mitWarten = (...a) => {
      render.apply(renderer, a);
      const ziel = renderer.getRenderTarget();
      renderer.setRenderTarget(null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punkt);
      renderer.setRenderTarget(ziel);
    };
    const punkte = [];
    const flush = Object.getOwnPropertyDescriptor(gl, 'flush');
    const { frozen, paused } = M;
    M.frozen = true;
    try {
      if (M.paused) M.resume();
      if (ort) {
        const ziel = M.xxl.target(ort);
        // warpTo hält auch am ersten Durchfahrtsort. Der Wagen kann noch außerhalb des Orts stehen.
        for (let i = 0; ; i++) {
          const halt = M.xxl.warpTo('spot', vor, 1500000);
          const stadt = halt && M.trip.cur.sections.find((c) => c.kind === 'stadt' && Math.round(c.spotS) === halt.at);
          if (stadt && M.orte[stadt.place]?.name === ziel) break;
          if (!stadt || i >= 19) throw new Error('Ziel der Messung nicht erreicht: ' + ziel);
          M.xxl.warp(2);
        }
      }
      M.view = 'cockpit';
      M.rain(0);
      M.game.clock = 840; // 14 Uhr, die Schatten sind kräftig
      if (ohne) gl.flush = () => {};
      for (let n = -8; n < bilder; n++) {
        let t = performance.now();
        for (let i = 0; i < 3; i++) {
          M.game.player.speed = kmh / 3.6;
          M.step(1 / 60, 1 / 60);
          t += 16.7;
          if (i < 2) while (performance.now() < t);
        }
        const bild = hol();
        renderer.render = mitWarten;
        M.redraw();
        renderer.render = render;
        const wahr = hol();
        let z = 0;
        for (let y = FELD.y0; y < FELD.y1; y++) {
          for (let x = FELD.x0; x < FELD.x1; x++) {
            const k = 4 * (y * B + x) + 1;
            if (Math.abs(bild[k] - wahr[k]) > 14) z++;
          }
        }
        if (n >= 0) punkte.push(z); // die ersten acht zum Anfahren
        await new Promise((weiter) => setTimeout(weiter, 0));
      }
    } finally {
      if (ohne) {
        if (flush) Object.defineProperty(gl, 'flush', flush);
        else delete gl.flush;
      }
      renderer.render = render;
      M.frozen = frozen;
      if (paused) M.pause();
    }
    return { falsch: punkte.filter((z) => z > 30).length, von: bilder, groesste: Math.max(...punkte), punkte: punkte.join(' ') };
  };
})();
