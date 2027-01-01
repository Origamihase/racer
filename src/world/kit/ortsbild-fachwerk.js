// Fachwerk aus einzelnen Balken für Bauten nach Fotos (Gelbensande, Lahnstein, Schriesheim, Burghaun). Anders als das Balkenwerk der
// Häuser an der Straße (haus-bau.js timber) steht es ein wenig vor der Wand, in der Farbe des Vorbilds und mit eigener Teilung.
const { hypot, floor, abs, min } = Math;
const beide = fn => { fn(-1); fn(1); };

/**
 * holz: Farbe der Balken, rahmen: Farbe der Fensterrahmen. Alles liegt auf der Wandebene z = 0 und schaut nach +z.
 * wand(b, w, y, h, felder): Geschoss um x = 0, w breit. felder von links: 1 Fenster, 2 Fenster ohne Streben darunter,
 *   0 gekreuzte Streben, 3 und 4 eine Strebe nach rechts oder links. Unter einer Traufe endet h in der Dachplatte, 10 bis 20 cm unter der
 *   Wandkrone: Der Balken steht 10 cm vor der Wand, dort ist das Dach schon tiefer, und er läge sonst als Strich auf den Ziegeln.
 * giebel(b, w, y, rh, fenster): Dreieck über w mit der Traufe y, rh hoch: Kehlbalken, Pfosten, Streben, in der Mitte die Fenster.
 */
export function fachwerk(holz, rahmen) {
  /** Schräger Balken von p nach q, t breit, flach vor der Wand. */
  const strebe = (b, [x0, y0], [x1, y1], t = 0.17) => {
    const l = hypot(x1 - x0, y1 - y0);
    const [nx, ny] = [-(y1 - y0) / l * t / 2, (x1 - x0) / l * t / 2];
    b.F.quad([x0 - nx, y0 - ny, 0.06], [x1 - nx, y1 - ny, 0.06], [x1 + nx, y1 + ny, 0.06], [x0 + nx, y0 + ny, 0.06], holz);
  };
  const wand = (b, w, y, h, felder) => {
    const { F, lod } = b;
    const f = w / felder.length;
    const brust = h * 0.36;
    for (const [u, t] of [[-0.03, 0.24], [brust, 0.15], [h - 0.24, 0.24]]) F.box(0, y + u, 0.04, w + 0.1, t, 0.12, holz, { bottom: true });
    for (let i = 0; i <= felder.length; i++) F.box(-w / 2 + i * f, y + 0.2, 0.03, 0.19, h - 0.4, 0.1, holz, { skip: 'kbt' });
    felder.forEach((art, i) => {
      const x = -w / 2 + (i + 0.5) * f;
      const [l, r] = [x - f / 2 + 0.09, x + f / 2 - 0.09];
      const licht = art === 1 || art === 2;
      if (licht) b.win(x, y + brust + 0.24, min(f - 0.5, 1.5), h - brust - 0.62, { frame: rahmen, cross: 2, sill: false });
      if (lod || art === 2) return;
      if (art > 2) { strebe(b, [art === 3 ? l : r, y + 0.2], [art === 3 ? r : l, y + h - 0.24]); return; }
      for (const [von, bis] of licht ? [[0.2, brust]] : [[0.2, brust], [brust + 0.12, h - 0.24]]) { strebe(b, [l, y + von], [r, y + bis]); strebe(b, [r, y + von], [l, y + bis]); }
    });
  };
  const giebel = (b, w, y, rh, fenster) => {
    const { F, lod } = b;
    const halb = u => (w / 2) * (1 - (u + 0.25) / rh); // (die Enden stecken im Dach)
    for (const u of [rh * 0.42, rh * 0.7]) F.box(0, y + u, 0.04, 2 * halb(u), 0.18, 0.12, holz, { bottom: true });
    const n = floor(w / 1.7);
    for (let i = 0; i <= n; i++) {
      const x = (i / n - 0.5) * (w - 1.4);
      const bis = min(rh * 0.42, rh * (1 - abs(x) / (w / 2)) - 0.35);
      if (bis > 0.5) F.box(x, y - 0.2, 0.03, 0.17, bis + 0.2, 0.1, holz, { skip: 'kbt' });
    }
    // Der Ortgang liegt mit seiner Oberkante in der Dachplatte und beginnt hinter dem Balken darunter
    const tief = (0.17 * hypot(w / 2, rh)) / (w / 2);
    beide(s => strebe(b, [s * (w / 2) * (1 + (0.25 - tief) / rh), y - 0.25], [0, y + rh - tief], 0.3));
    for (let i = 0; i < fenster; i++) b.win((i - (fenster - 1) / 2) * 1.15, y + 0.75, 0.9, rh * 0.42 - 1.1, { frame: rahmen, cross: 2, sill: false });
    if (lod) return;
    b.win(0, y + rh * 0.42 + 0.3, 1.1, rh * 0.28 - 0.4, { frame: rahmen, cross: 1, sill: false });
    beide(s => { strebe(b, [s * 0.7, y + rh * 0.42 + 0.14], [s * halb(rh * 0.7), y + rh * 0.7]); strebe(b, [s * (w / 2 - 0.9), y - 0.1], [s * w * 0.27, y + rh * 0.42]); });
  };
  return { strebe, wand, giebel };
}
