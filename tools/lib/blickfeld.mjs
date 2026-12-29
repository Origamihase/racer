// Was eine Kamera nicht sehen kann, zeichnet sie nicht (src/world/blickfeld.js). Ob dabei nie etwas fehlt, sieht man nur am
// Bild: Denselben Stand einmal so zeichnen und einmal mit allem, dann jedes Zielbild der Welt Punkt für Punkt vergleichen
// (Welt, Rückspiegel, Seitenfenster, Facecam, Rückfahrkamera; Halb-Fließkomma, vor der Komposition).
// Läuft in der Seite (tools/welt-probe.mjs, Prüfung 11): s.ev(blickVergleich, mitFacecam).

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
  __MA.blickfeld = false;
  const alles = zeichne();
  __MA.blickfeld = true;
  zeichne(); // (was sich seit dem letzten Bild geändert hat, geht einmal durch)
  __MA.blickZahl; // eslint-disable-line no-unused-expressions -- setzt den Zähler zurück
  const ohne = zeichne();
  const { weg, gefragt } = __MA.blickZahl;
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
