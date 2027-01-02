// Vom kurzen Kai bis zum Horizont. Am Platz ist die freie Breite durch die beiden Häuserzeilen
// begrenzt. Dahinter weitet sich der Blick auf die Bucht, am Meer bis in den Dunst.
import { HAFEN, UFER } from './palette.js';
import { mix } from './citycore.js';
import { jahresbaum } from './parts.js';

const { nadel, gras, fels } = UFER;

function busch(F, x, y, z, r, i, o) {
  F.ball(x, y, z, r, o?.ton ?? (i % 2 ? UFER.busch[0] : UFER.busch[1]), { laub: true, ws: 6, hs: 3, sy: 0.88 + 0.12 * (i % 3), form: o?.form });
}

/** Ein Laubbaum am Ufer (parts.js jahresbaum). Weiter als 25 m vom Kai genügt im Winter das Holz der Fernform. */
export const uferbaum = (b, x, y, z, r, h, belaubt) => jahresbaum(b, x, y, z, r, h, belaubt, z < -25);

export function* seitenweg(b, halb, ort) {
  const { F } = b;
  const meer = ort === 'Binz' || ort === 'Hirtshals';
  const wald = ['Bergen', 'Oslo', 'Hellesylt'].includes(ort);
  const tiefe = meer ? 38 : 62;
  for (const s of [-1, 1]) {
    const x = s * (halb - 1.8);
    F.box(x, -0.02, -1 - tiefe / 2, 3.6, 0.175, tiefe - 2, meer ? UFER.sand : UFER.kies);
    // Am Meer flache Dünen, an den Fjorden Nadelgehölze. An den Stadtkais eine Baumreihe
    // mit Durchgängen zum Wasser. Die äußere Baumkrone endet vor der nächsten Häuserzeile.
    for (let j = 0; j < (meer ? 10 : 18); j++) {
      const t = j + (s > 0 ? 2 : 0);
      if (!meer && t % 6 === 4) continue;
      const z = -4 - j * 3.23;
      if (meer) {
        F.ball(x, 0.16, z, 1.7, UFER.duene, { ws: 7, hs: 4, sy: 0.55 + 0.26 * Math.cos(t * 3), sz: 1.47 });
        busch(F, x - 0.5 * s, 0.93, z - 0.45, 0.78, t);
      } else {
        busch(F, x + s * 0.35, 0.36, z, 1.24 + 0.24 * Math.sin(t * 4.8), t);
      }
    }
    for (let i = 0; i < (meer ? 3 : 7); i++) {
      const z = -6 - i * 8 + Math.sin(i * 42 + s);
      const y = 4.1 + 1.02 * Math.cos(i * 7.7 + s);
      const px = x - s * 0.53;
      const stamm = () => F.cyl(px, 0.15, z, 0.19, 0.12, y, UFER.stamm, { seg: 5 });
      if (wald && (i + s) % 3) {
        stamm();
        F.cyl(px, 1.26, z, 1.95, 0.15, y + 1, nadel, { seg: 7 });
        F.cyl(px, 3.41, z, 1.49, 0.04, y + 0.38, UFER.wipfel, { seg: 7 });
      } else uferbaum(b, px, 0.15, z, 2.2, y + 2.3, (o) => { stamm(); busch(F, px, y + 0.46, z, 2.26, i, o); });
    }
    yield;
  }
}

// Unterschiedlich steile Schichten mit verschobenen Graten. Die Dreiecke laufen vom Ufer
// über die Waldgrenze bis zum Kamm und auf der Rückseite wieder zum Boden.
export function* hang(b, profil, siedlung = false) {
  const { F } = b;
  const hoch = Math.max(...profil);
  const fjord = hoch > 30;
  const felsig = hoch > 18;
  const reihe = [];
  for (let i = 0; i <= 36; i++) {
    const x = (i - 18) * 5.2;
    const t = Math.abs(x) / 10;
    const u = Math.max(0, Math.min(profil.length - 1, (profil.length - 1) / 2 + x / 15));
    const a = Math.floor(u);
    const h = (profil[a] + ((profil[a + 1] ?? profil[a]) - profil[a]) * (u - a))
      * (0.96 + 0.09 * Math.sin(i * 0.83) + 0.042 * Math.cos(i * 2.3)) * (i === 0 || i === 36 ? 0 : 1);
    const z = -73 + 4.6 * Math.sin(0.7 * i) + 2.1 * Math.cos(0.31 * i);
    const seitlich = fjord && t > 1.8 ? Math.sign(x) * 4.7 : 0;
    const punkte = [
      [x, -0.11, z], [x, h * 0.16, z - 7 + 4 * Math.sin(i * 3.4)],
      [x + seitlich, h * (0.53 + 0.09 * Math.cos(i * 1.3)), z - 16 + 3 * Math.sin(i)],
      [x + seitlich, h, z - 27], [x, -0.15, z - 43],
    ];
    if (i > 0) {
      const vor = reihe[i - 1];
      for (let j = 0; j < 4; j++) {
        const farbe = j >= 2 && felsig ? fels : j === 0 ? gras : nadel;
        const c = mix(farbe, j >= 1 && felsig && i % 3 ? fels : gras, 0.14 + 0.14 * (1 + Math.cos(i * 2.8 + j)));
        F.tri(vor[j], punkte[j], punkte[j + 1], c);
        F.tri(vor[j], punkte[j + 1], vor[j + 1], mix(c, UFER.dunst, 0.17));
      }
    }
    reihe.push(punkte);
    if (i % 12 === 0) yield;
  }
  for (let i = 1; i < 36; i++) {
    const [x, , z] = reihe[i][0];
    const y = reihe[i][1][1];
    // Tannengruppen statt einer geraden Hecke am Fuß des Hangs.
    for (let j = 0; j < 2 + i % 3; j++) {
      const t = i * 7.3 + j * 4.9;
      const r = 1.47 + 0.58 * Math.sin(t);
      F.cyl(x + j * 1.32, 0, z - 2.7 + 1.64 * Math.cos(t), r, 0.04, r * 2.9 + y * 0.45, j % 2 ? nadel : UFER.wald, { seg: 5, top: false });
    }
    if (siedlung && i % 3 === 1) {
      const ton = i % 2 ? UFER.kalk : UFER.schwedenrot;
      const px = x + Math.cos(i) * 3.4;
      F.box(px, -0.1, z, 7.3, 0.58, 10.1, UFER.stein);
      b.at(px, 0.48, z + 1.7, Math.sin(i * 4) * 0.48, () => {
        F.box(0, 0, 0, 4.6, 3.35, 3.5, ton);
        b.gable(0, 3.35, 0, 4.6, 3.5, 1.93, i % 2 ? UFER.ziegel : UFER.schiefer, { oe: 0.27, og: 0.25, giebel: ton });
        for (const dx of [-1.4, 0, 1.4]) b.G.rect(dx, 1.7, 1.78, 0.8, 1.12, UFER.glas, { licht: b.brennt(dx, i) });
      });
    }
    if (i % 12 === 0) yield;
  }
}

export function* uferzeilen(b, nordisch) {
  // Häuser rechts und links der ausgearbeiteten Hafenfront, erst hinter der Stadttiefe.
  const { F, G } = b;
  const waende = nordisch ? HAFEN.giebel : HAFEN.traufe;
  for (const s of [-1, 1]) {
    F.box(s * 64, 0, -76, 80, 1.16, 20, UFER.kai);
    for (let i = 0; i < 9; i++) {
      const x = (i * 8.6 + 28) * s;
      const z = -71 - 1.1 * Math.sin(i * 1.8);
      const n = (nordisch ? 2 : 4) + (i % 3);
      const h = n * 2.9 + 1;
      const ton = waende[(i + 1 + s) % 4];
      F.box(x, 1.16, z - 4.2, 8.54, h, 8.4, ton);
      b.gable(x, 1.16 + h, z - 4.2, 8.54, 8.4, nordisch ? 4 : 2.5, i % 2 ? UFER.dachrot : UFER.blech, { axis: nordisch ? 'z' : 'x', giebel: ton, oe: 0.02, og: 0.02 });
      for (let j = 0; j < n; j++) for (let k = -1; k < 2; k++) G.rect(x + k * 2.6, 2 + 2.9 * j, z + 0.05, 1.46, 1.86, UFER.fenster, { licht: b.brennt(x + k, j) });
      if (i % 2) uferbaum(b, x, 1.16, -67, 2.1, 4.1, (o) => busch(F, x, 3, -67, 2.2, i, o));
    }
    yield;
  }
}
