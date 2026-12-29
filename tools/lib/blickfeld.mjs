// Was eine Kamera nicht sehen kann, zeichnet sie nicht (src/world/blickfeld.js). Ob dabei nie etwas fehlt, sieht man nur am
// Bild: Denselben Stand einmal so zeichnen und einmal mit allem, dann jedes Zielbild der Welt Punkt für Punkt vergleichen
// (Welt, Rückspiegel, Seitenfenster, Facecam, Rückfahrkamera; Halb-Fließkomma, vor der Komposition).
// Läuft in der Seite (tools/welt-probe.mjs --facecam, Prüfung 11): s.ev(blickVergleich, mitFacecam).

/** { ziele: [[Breite, Höhe], …], weg, gefragt, anders: [{ breite, hoehe, punkte, wo: [x, y] }], schuld: [Name des Netzes, …] } */
export function blickVergleich(mitFacecam) {
  const R = __MA.renderer;
  const { HalfFloatType } = __MA.THREE;
  const zeichne = () => {
    const ziele = new Set();
    const setze = R.setRenderTarget;
    R.setRenderTarget = (z, ...a) => {
      if (z?.samples > 0) ziele.add(z);
      setze.call(R, z, ...a);
    };
    try {
      __MA.redraw(mitFacecam);
    } finally {
      R.setRenderTarget = setze;
    }
    return [...ziele].map((z) => {
      const daten = z.texture.type === HalfFloatType ? new Uint16Array(z.width * z.height * 4) : new Uint8Array(z.width * z.height * 4);
      R.readRenderTargetPixels(z, 0, 0, z.width, z.height, daten);
      return { breite: z.width, hoehe: z.height, daten };
    });
  };
  const vergleiche = (A, B) => {
    const anders = [];
    for (let i = 0; i < A.length; i++) {
      const { breite, hoehe, daten } = A[i];
      let punkte = 0;
      let wo = null;
      for (let p = 0; p < daten.length; p += 4) {
        const d = B[i].daten;
        if (daten[p] === d[p] && daten[p + 1] === d[p + 1] && daten[p + 2] === d[p + 2]) continue;
        punkte++;
        wo ??= [(p / 4) % breite, hoehe - 1 - Math.floor(p / 4 / breite)];
      }
      if (punkte) anders.push({ breite, hoehe, punkte, wo });
    }
    return anders;
  };
  // (zuerst weglassen: Was seit dem letzten Bild neu ist, geht dabei einmal durch, danach zählt es)
  zeichne();
  __MA.blickZahl; // eslint-disable-line no-unused-expressions -- setzt den Zähler zurück
  const ohne = zeichne();
  const { weg, gefragt } = __MA.blickZahl;
  __MA.blickfeld = false;
  const alles = zeichne();
  __MA.blickfeld = true;
  const anders = vergleiche(alles, ohne);
  const schuld = [];
  if (anders.length) {
    // Welches Netz fehlt? Halbweise wieder immer zeichnen, bis eines übrig ist
    let netze = [];
    __MA.scene.traverse((o) => {
      if (Object.hasOwn(o, 'intersectsFrustum')) netze.push(o);
    });
    const mit = (liste) => {
      const alt = liste.map((o) => o.intersectsFrustum);
      for (const o of liste) o.intersectsFrustum = () => true;
      const gleich = !vergleiche(alles, zeichne()).length;
      liste.forEach((o, i) => (o.intersectsFrustum = alt[i]));
      return gleich;
    };
    while (netze.length > 1) {
      const halb = netze.slice(0, netze.length >> 1);
      netze = mit(halb) ? halb : netze.slice(netze.length >> 1);
    }
    for (const o of netze) schuld.push(`${o.name || o.type} in ${o.parent?.name || 'einer Gruppe'}`);
  }
  return { ziele: ohne.map((z) => [z.breite, z.hoehe]), weg, gefragt, anders, schuld };
}

/**
 * So viele Bildpunkte dürfen im Cockpit je Bild abweichen (rangVergleich). Schaut man genau auf die Kante einer Fläche, trifft
 * sie manchmal eine einzelne der vier Proben eines Bildpunkts, und ihre Tiefe liegt dort jenseits des Anschlags. Früher blieb
 * diese Probe stehen, jetzt deckt das Weltbild sie zu. Am 29.12.2026 traf das 2 von 35 Bildern, je einen Punkt von 230.400.
 * Liegt das Weltbild wirklich vor etwas, sind es viel mehr (die Gegenprobe verlangt über 1.000).
 */
export const RANG_PUNKTE = 3;

/**
 * Dasselbe für die Reihenfolge am Bildschirm: Seit dem 29.12.2026 zeichnet das Cockpit zuerst und das Weltbild füllt, was es
 * frei lässt (main/bild.js renderCockpit). Hier derselbe Stand noch einmal in der Reihenfolge von vorher, das Weltbild zuerst
 * auf dem ganzen Schirm und das Cockpit darüber: { punkte, breite, hoehe, wo }. Höchstens RANG_PUNKTE dürfen abweichen.
 */
export function rangVergleich() {
  const R = __MA.renderer;
  const T = __MA.THREE;
  const gl = R.getContext();
  const innen = __MA.cockpit.scene;
  const lies = () => {
    __MA.redraw();
    R.setRenderTarget(null);
    const [breite, hoehe] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    const daten = new Uint8Array(breite * hoehe * 4);
    gl.readPixels(0, 0, breite, hoehe, gl.RGBA, gl.UNSIGNED_BYTE, daten);
    return { breite, hoehe, daten };
  };
  lies();
  const neu = lies();
  const weltbild = innen.getObjectByName('Weltbild');
  // (neue Teile von three.js würfeln ihre Kennung: nicht aus der Zufallsfolge des Spiels)
  const wurf = Math.random;
  Math.random = () => 0.5;
  const zuerst = new T.Scene();
  zuerst.add(new T.Mesh(weltbild.geometry, weltbild.material));
  zuerst.children[0].frustumCulled = false;
  const kamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  Math.random = wurf;
  const zeichne = R.render;
  let mal = 0;
  R.render = function (szene, cam) {
    if (szene !== innen) return zeichne.call(R, szene, cam);
    mal++;
    weltbild.visible = false;
    const klar = R.autoClear;
    zeichne.call(R, zuerst, kamera);
    R.autoClear = false;
    R.clearDepth();
    zeichne.call(R, szene, cam);
    R.autoClear = klar;
    weltbild.visible = true;
  };
  let alt;
  try {
    alt = lies();
  } finally {
    R.render = zeichne;
  }
  let punkte = 0;
  let wo = null;
  for (let p = 0; p < alt.daten.length; p += 4) {
    if (alt.daten[p] === neu.daten[p] && alt.daten[p + 1] === neu.daten[p + 1] && alt.daten[p + 2] === neu.daten[p + 2]) continue;
    punkte++;
    wo ??= [(p / 4) % alt.breite, alt.hoehe - 1 - Math.floor(p / 4 / alt.breite)];
  }
  return { punkte, wo, mal, breite: alt.breite, hoehe: alt.hoehe };
}
