// Brüssel, die Grand-Place, wie man sie vom Platz aus sieht: in der Mitte das gotische Rathaus mit dem 96 m hohen Turm und dem goldenen
// Erzengel, links die Häuser Arbre d'Or, Cygne und Étoile, rechts Renard, Cornet und Louve mit ihren vergoldeten Giebeln.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Brunnen.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, spire } from './wahrzeichen-formen.js';
import { bogenlauf, DUNKEL } from './ortsbild-grossstadt.js';
import { beidseits, leiste, oval } from './ortsbild-landsberg.js';

const S = 0.42;
const HELL = mix(FASSADE.kalk, FASSADE.kiesel, 0.45);
const FARBE = {
  stein: HELL, kante: mix(HELL, FASSADE.weiss, 0.25), schaft: mix(HELL, STEIN.bruch, 0.22), figur: mix(HELL, STEIN.hellsand, 0.4), nische: mix(HELL, STEIN.bruch, 0.55),
  tief: mix(DUNKEL, STEIN.bruch, 0.12), laube: mix(HELL, DUNKEL, 0.55), blei: mix(P.glassDark, P.ink, 0.45), sprosse: mix(HELL, STEIN.bruch, 0.35), spitze: mix(HELL, DUNKEL, 0.38),
  dach: mix(DECKE.pech, DECKE.schieferhell, 0.35), gaube: mix(DECKE.pech, DECKE.holzschindel, 0.4), gold: P.gold, uhr: P.ink, tor: mix(HOLZ.braun, LACK.weinrot, 0.35),
  baum: mix(mix(STEIN.gelbsand, STEIN.bruch, 0.55), FASSADE.kalk, 0.3), schwan: mix(STEIN.hellsand, FASSADE.kalk, 0.55), stern: mix(FASSADE.kalk, FASSADE.kiesel, 0.7),
  fuchs: mix(STEIN.bruch, FASSADE.schiefer, 0.45), horn: mix(STEIN.hellsand, STEIN.bruch, 0.32), woelfin: mix(STEIN.hellsand, STEIN.bruch, 0.2),
  sims: mix(STEIN.bruch, P.ink, 0.25), weiss: mix(FASSADE.kiesel, FASSADE.weiss, 0.35), patina: mix(P.patina, FASSADE.kiesel, 0.45), rot: LACK.weinrot, schiefer: mix(DECKE.schiefer, DECKE.schieferhell, 0.3), holz: mix(HOLZ.dunkel, DUNKEL, 0.45),
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'kb' };
const ACHTEL = Math.PI / 8;
/** Achteck mit einer Kante nach vorn. */
const eck = r => ngon(8, r, ACHTEL);
const sechseck = r => ngon(6, r, Math.PI / 6);

// ---- Das Rathaus: Front 61 m, der Turm steht nicht in der Mitte, links sind es zehn Fenster, rechts acht -----------------------------
const [LINKS, T0, T1, RECHTS] = [-30.5, -0.95, 9.05, 30.5];
const TURMMITTE = (T0 + T1) / 2;
const [WAND, HINTEN] = [-2.4, -17]; // so weit steht die Wand hinter der Bogenhalle, dort ist die Rückwand
const [TERRASSE, TRAUFE, FIRST] = [6.9, 24.4, 35.4];
const TURMECK = 28.35; // Mitte der beiden Ecktürme, nach links und nach rechts

/** Eine kleine Figur aus Stein vor der Wandebene: Rumpf und Kopf. */
function figur(b, x, y, z, h, farbe = FARBE.figur) {
  const { F } = b;
  F.frust(x, y, z, h * 0.3, h * 0.22, h * 0.24, h * 0.16, h * 0.82, farbe, { skip: 'kbt' });
  F.box(x, y + h * 0.8, z, h * 0.15, h * 0.2, h * 0.15, farbe, { skip: 'kbt' });
}
/** Figur unter einem spitzen Baldachin: Fuß bei y, die Spitze reicht bis oben. */
function nischenfigur(b, x, y, h, oben) {
  if (b.lod) return;
  const { F } = b;
  figur(b, x, y, 0.34, h);
  F.frust(x, y + h + 0.1, 0.3, 0.64, 0.52, 0.06, 0.06, oben - y - h - 0.1, FARBE.kante, { skip: 'kbt' });
}
/** Fenster mit Bleiglas, Steinkreuz und einem Spitzbogen: blind heißt, der Bogen ist mit Stein gefüllt. */
function bogenfenster(b, x, y, w, h, blind) {
  const { F, G, lod } = b;
  const { kante, blei, sprosse, nische } = FARBE;
  const n = lod ? 2 : 6;
  const licht = b.brennt(x, y);
  if (!lod) F.extrude(arch(x, w + 0.62, y - 0.1, h + 0.55, n, true), 0.03, 0.04, kante, FLACH);
  const z = lod ? 0.04 : 0.07;
  if (blind) {
    F.extrude(arch(x, w, y, h, n, true), z - 0.01, z, nische, FLACH);
    G.rect(x, y, z + 0.02, w, h - w * 1.05, blei, { licht });
  } else G.extrude(arch(x, w, y, h, n, true), z - 0.01, z, blei, { ...FLACH, licht });
  if (lod) return;
  F.rect(x, y, z + 0.05, 0.14, h - (blind ? w * 1.05 : 0.35), sprosse);
  F.rect(x, y + (h - w) * 0.62, z + 0.04, w, 0.14, sprosse);
  if (!blind) F.rect(x, y + h - w * 0.98, z + 0.045, w, 0.12, sprosse);
}
/** Bogenhalle von x0 bis x1 mit n Spitzbögen, darüber die Brüstung der Terrasse. */
function bogenhalle(b, x0, x1, n, w, h) {
  const { F, lod } = b;
  const { stein, kante, laube, nische } = FARBE;
  const teil = (x1 - x0) / n;
  const umriss = [[x0, 0]];
  for (let i = 0; i < n; i++) umriss.push([x0 + (i + 0.5) * teil - w / 2, 0], ...arch(x0 + (i + 0.5) * teil, w, 0, h, lod ? 2 : 6, true).slice(2).reverse(), [x0 + (i + 0.5) * teil + w / 2, 0]);
  F.extrude([...umriss, [x1, 0], [x1, TERRASSE], [x0, TERRASSE]], -0.8, 0, stein, { caps: 'f' });
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, TERRASSE - 0.35, WAND / 2 - 0.4, l, 0.34, -WAND - 0.8, laube, { skip: 'lrf', bottom: true });
  F.rect(m, 0, WAND + 0.02, l, TERRASSE - 0.3, laube);
  // die Brüstung mit ihren schmalen Feldern
  F.box(m, TERRASSE, -0.25, l, 1.5, 0.5, stein, { skip: 'b' });
  leiste(b, m, TERRASSE - 0.22, l, 0.24, 0.2, kante);
  if (lod) return;
  leiste(b, m, TERRASSE + 1.3, l, 0.24, 0.16, kante);
  const k = Math.round(l / 0.62);
  for (let i = 0; i < k; i++) F.rect(x0 + ((i + 0.5) * l) / k, TERRASSE + 0.18, 0.02, 0.3, 1, nische);
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * teil;
    F.extrude(bogenlauf(x, w + 0.55, h + 0.42, w, h, 6).map(([p, q]) => [p, Math.max(q, h * 0.42)]), 0.03, 0.04, kante, FLACH);
    if (i) nischenfigur(b, x0 + i * teil, h * 0.62, 1.15, TERRASSE - 0.2);
  }
}
/** Die Wand über der Terrasse von x0 bis x1 mit n Fenstern; o: { blind: wie links, stark: jeder wievielte Pfeiler doppelt steht } */
function fluegelwand(b, x0, x1, n, o) {
  const { F, lod } = b;
  const { kante, schaft, nische, stein } = FARBE;
  const teil = (x1 - x0) / n;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  b.at(0, 0, WAND, 0, () => {
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * teil;
      if (o.blind) {
        b.G.rect(x, 8.6, 0.05, 1.4, 3.5, FARBE.blei, { licht: b.brennt(x, 8.6) });
        if (!lod) { F.rect(x, 8.6, 0.08, 0.14, 3.5, FARBE.sprosse); F.rect(x, 10.9, 0.075, 1.4, 0.14, FARBE.sprosse); leiste(b, x, 12.1, 1.9, 0.2, 0.22, kante); }
        bogenfenster(b, x, 17, 1.4, 5.6, true);
      } else {
        bogenfenster(b, x, 8.7, 1.3, 5.7, false);
        bogenfenster(b, x, 16.9, 1.3, 5.3, false);
      }
    }
    if (o.blind) {
      // das Band mit den vielen Figuren zwischen den beiden Fensterreihen
      F.rect(m, 12.7, 0.03, l, 3.7, nische);
      leiste(b, m, 12.6, l, 0.24, 0.34, kante);
      if (lod) F.rect(m, 13, 0.05, l, 1.9, mix(nische, FARBE.figur, 0.5));
      else {
        const k = Math.round(n * 2.7);
        for (let i = 0; i < k; i++) { const x = x0 + ((i + 0.5) * l) / k; figur(b, x, 12.84, 0.2, 1.95); F.frust(x, 15.05, 0.18, 0.5, 0.34, 0.06, 0.06, 1.35, kante, { skip: 'ktb' }); }
      }
    } else leiste(b, m, 15.5, l, 0.26, 0.26, kante);
    for (let i = lod ? 1 : 0; i <= n; i++) {
      const x = x0 + i * teil;
      const stark = i % o.stark === 0;
      if (lod && !stark) continue;
      F.box(x, TERRASSE, 0.14, stark ? 0.7 : 0.34, TRAUFE - TERRASSE, 0.3, stark ? stein : schaft, VORN);
      if (i % n === 0) continue;
      for (const s of stark ? [-0.42, 0.42] : [0]) { nischenfigur(b, x + s, 10.1, 1.8, 15.2); nischenfigur(b, x + s, 18.1, 1.8, 23.8); }
    }
    leiste(b, m, TRAUFE - 0.35, l, 0.36, 0.5, kante);
    // das offene Geländer vor dem Dach
    if (lod) return void F.box(m, TRAUFE, 0.2, l, 1.3, 0.2, kante, { skip: 'b' });
    F.box(m, TRAUFE, 0.24, l, 0.2, 0.3, kante, { skip: 'b' });
    F.box(m, TRAUFE + 1.62, 0.24, l, 0.18, 0.3, kante, { bottom: true });
    const k = Math.round(l / 0.68);
    for (let i = 0; i < k; i++) F.box(x0 + ((i + 0.5) * l) / k, TRAUFE + 0.2, 0.24, 0.2, 1.42 + (i % 2) * 0.5, 0.2, kante, { skip: 'kbt' });
    for (let i = 0; i <= n; i += o.stark) F.box(x0 + i * teil, TRAUFE, 0.26, 0.62, 2.35, 0.5, stein, { skip: 'b' });
  });
}
/** Das steile Dach mit vier Reihen kleiner Gauben und den Stufengiebeln an beiden Enden. */
function rathausdach(b) {
  const { F, lod } = b;
  const { dach, gaube, tief, stein, kante } = FARBE;
  const [zv, zh, zm] = [WAND - 0.5, HINTEN + 0.3, (WAND + HINTEN) / 2];
  const [x0, x1] = [-27.6, 27.6];
  const y0 = TRAUFE + 0.1;
  b.dach(() => {
    F.quad([x0, y0, zv], [x1, y0, zv], [x1, FIRST, zm], [x0, FIRST, zm], dach, { g: [0.94, 1.05] });
    F.quad([x1, y0, zh], [x0, y0, zh], [x0, FIRST, zm], [x1, FIRST, zm], dach);
  });
  const punkt = t => [y0 + (FIRST - y0) * t, zv + (zm - zv) * t];
  const reihen = lod ? [[0.06, 0], [0.42, 0.5]] : [[0.07, 0], [0.31, 0.5], [0.54, 0], [0.76, 0.5]];
  for (const [t, versatz] of reihen) for (const [xa, xb, n] of [[-26, -1.6, 10], [9.8, 26.2, 6]]) {
    if (lod && n === 6 && versatz) continue;
    for (let i = 0; i < n; i += lod ? 2 : 1) {
      const x = xa + ((i + 0.3 + versatz * 0.8) * (xb - xa)) / n;
      const [y, z] = punkt(t);
      const [w, h] = t < 0.1 ? [1.15, 1.6] : [0.95, 1.3];
      F.box(x, y, z - 0.45, w, h, 1.2, gaube, { skip: 'kbt' });
      F.rect(x, y + 0.25, z + 0.17, w * 0.68, h - 0.35, t < 0.1 ? tief : mix(gaube, DUNKEL, 0.35));
      b.dach(() => F.frust(x, y + h, z - 0.42, w + 0.06, 1.3, 0.1, 1, 0.55, dach, { skip: 'kbt' }));
    }
  }
  for (const s of [-1, 1]) {
    const stufen = lod ? 3 : 5;
    const halb = (zv - zh) / 2 + 0.3;
    for (let i = 0; i < stufen; i++) for (const q of [-1, 1]) {
      const breit = halb / stufen;
      const oben = y0 + ((FIRST - y0) * (i + 1)) / stufen + 1.1 + (i === stufen - 1 ? 1.4 : 0);
      F.box(s * 27.9, TRAUFE - 0.5, zm + q * (halb - (i + 0.5) * breit), 0.9, oben - TRAUFE + 0.5, breit - (q > 0 ? 0 : 0.006), stein, { skip: 'b' });
    }
  }
  if (!lod) for (const x of [15.2, 21.4]) { F.box(x, FIRST - 0.6, zm, 1.2, 1.5, 0.9, kante, { skip: 'b' }); F.box(x, FIRST + 0.9, zm, 1.5, 0.2, 1.2, gaube, { bottom: true }); }
}
/** Ein Kranz mit durchbrochener Brüstung um ein Achteck: Fuß bei y, außen r. */
function kranz(b, form, r, y, h, vor, felder = true) {
  const { F, lod } = b;
  const { kante, nische } = FARBE;
  loft(F, lod ? [[form(r + vor), y], [form(r + vor), y + h]] : [[form(r), y - vor * 1.4], [form(r + vor), y], [form(r + vor), y + h]], kante, { bottom: lod });
  if (lod || !felder) return;
  const rand = form(r + vor);
  for (let i = 0; i < 8; i++) {
    const [[ax, az], [bx, bz]] = [rand[i], rand[(i + 1) % 8]];
    const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
    if (mz < -0.3 * (r + vor)) continue;
    const l = Math.hypot(bx - ax, bz - az);
    b.at(mx * 1.004, 0, mz * 1.004, Math.atan2(mx, mz), () => { const n = l > 1.6 ? 3 : 2; for (let k = 0; k < n; k++) F.rect(((k + 0.5) / n - 0.5) * l * 0.9, y + h * 0.24, 0.012, (l * 0.55) / n, h * 0.52, nische); });
  }
}
/** Ein Eckturm der Front: drei Geschosse, die nach oben schmaler werden, drei Kränze und eine Spitze mit Krabben. */
function eckturm(b, s) {
  const { F, G, lod } = b;
  const { stein, schaft, kante, tief, spitze, gold, uhr } = FARBE;
  b.at(s * TURMECK, 0, WAND - 0.05, 0, () => {
    const geschosse = [[2.1, 0, 25.2, 2.4], [1.62, 25.2, 33.6, 1.7], [1.3, 33.6, 40.6, 1.5]];
    for (const [i, [r, y0, y1, h]] of geschosse.entries()) {
      loft(F, [[eck(r), y0], [eck(r), y1]], i ? FARBE.schaft : stein, { top: false });
      kranz(b, eck, r, y1, h, 0.42);
      if (lod) continue;
      for (const k of [-1, 0, 1]) b.at(0, 0, 0, k * 2 * ACHTEL, () => b.at(0, 0, r * Math.cos(ACHTEL), 0, () => {
        if (i) { F.extrude(bogenlauf(0, r * 0.62, 1.5, r * 0.44, 1.3, 4).map(([p, q]) => [p, q + y1 - 2.6]), 0, 0.05, kante, FLACH); if (k === 0) F.rect(0, y0 + 3.2, 0.03, 0.42, 1, tief); }
        else if (k) for (const [y, o] of [[10.2, 15], [19.4, 24.4]]) nischenfigur(b, 0, y, 1.8, o);
        else { F.rect(0, 11.6, 0.03, 0.62, 1.2, tief); F.rect(0, 21.4, 0.03, 0.6, 1.3, tief); }
      }));
    }
    b.dach(() => spire(F, eck(1.25), 42.1, 46.4, spitze));
    if (!lod) for (const y of [43, 44.3]) for (const k of [-3, 1, 5]) b.at(0, 0, 0, k * ACHTEL, () => F.box(0, y, (1.25 * (46.4 - y)) / 4.3 + 0.02, 0.2, 0.3, 0.24, schaft, { bottom: true }));
    F.box(0, 45.8, 0, 0.12, 3.2, 0.12, spitze, { skip: 'b' });
    G.box(0, 48.3, 0, 0.5, 0.42, 0.08, gold, { bottom: true });
    // am linken Turm sitzt die Uhr
    if (s < 0) b.at(0, 0, 2.1 * Math.cos(ACHTEL), 0, () => {
      F.extrude(circle(0.98, lod ? 8 : 16).map(([p, q]) => [p, q + 16.2]), 0, 0.12, kante, { caps: 'f' });
      G.disc(0, 16.2, 0.14, 0.82, uhr, { seg: lod ? 8 : 16 });
      if (lod) return;
      for (let i = 0; i < 12; i++) b.xf([0, 16.2, 0.16], [0, 0, (i * Math.PI) / 6], 1, () => G.rect(0, 0.56, 0, 0.09, 0.18, gold));
      for (const [a, l] of [[0.4, 0.42], [-2.9, 0.6]]) b.xf([0, 16.2, 0.17], [0, 0, a], 1, () => G.rect(0, 0, 0, 0.08, l, gold));
    });
  });
}
/** Das Portal am Fuß des Turms, etwas links von seiner Mitte: Spitzbogen, darin ein Relief mit fünf Figuren über dem Tor. */
function portal(b, x) {
  const { F, lod } = b;
  const { kante, schaft, figur: licht, tief, nische } = FARBE;
  const n = lod ? 4 : 10;
  F.extrude(bogenlauf(x, 5.3, 8.1, 4.5, 7.4, n), 0, 0.5, kante, { caps: 'f' });
  F.extrude(bogenlauf(x, 4.5, 7.4, 3.8, 6.7, n), 0, 0.26, schaft, { caps: 'f', sides: !lod });
  F.extrude(arch(x, 3.8, 0, 6.7, n, true), 0.03, 0.05, nische, FLACH);
  F.extrude(arch(x, 2.9, 0, 3.9, lod ? 4 : 8), 0.07, 0.08, tief, FLACH);
  leiste(b, x, 4, 3.7, 0.24, 0.24, kante);
  if (lod) return;
  for (let i = -2; i <= 2; i++) figur(b, x + i * 0.62, 4.25, 0.16, 1.7 - Math.abs(i) * 0.28, licht);
  for (const s of [-1, 1]) {
    F.box(x + s * 3.15, 0, 0.3, 0.5, 6.4, 0.6, schaft, VORN);
    F.frust(x + s * 3.15, 6.4, 0.3, 0.5, 0.5, 0.06, 0.06, 2.4, kante, { skip: 'b' });
  }
}
/** Die acht Seiten eines Achtecks (eine Ecke zeigt nach vorn) von y0 bis y1, in jeder Seite eine offene Spitzbogen-Öffnung. */
function offenesAchteck(b, r, y0, y1, w, fuss, h) {
  const { F, lod } = b;
  const { stein, kante, tief, sprosse, schaft } = FARBE;
  const ap = r * Math.cos(ACHTEL);
  const breit = 2 * r * Math.sin(ACHTEL);
  if (lod) loft(F, [[ngon(8, r), y0], [ngon(8, r), y1]], stein, { top: false });
  for (let i = 0; i < 8; i++) {
    b.at(0, 0, 0, (i * 2 + 1) * ACHTEL, () => {
      if (lod) return void F.extrude(arch(0, w, fuss, h, 2, true), ap + 0.03, ap + 0.04, tief, FLACH);
      const [innen, w2, kaempfer] = [ap - 0.5, w / 2, fuss + h - w * 0.86];
      F.extrude([[-breit / 2, y0], [breit / 2, y0], [breit / 2, y1], [-breit / 2, y1]], innen, ap, stein, { caps: 'fb', sides: false, holes: [arch(0, w, fuss, h, 4, true)] });
      if (i !== 3 && i !== 4) F.extrude(bogenlauf(0, w + 0.5, h + 0.45, w, h, 4).map(([p, q]) => [p, q + fuss]), ap + 0.02, ap + 0.03, kante, FLACH);
      F.quad([-w2, fuss, ap], [-w2, fuss, innen], [-w2, kaempfer, innen], [-w2, kaempfer, ap], schaft);
      F.quad([w2, fuss, innen], [w2, fuss, ap], [w2, kaempfer, ap], [w2, kaempfer, innen], schaft);
      F.quad([-w2, fuss, ap], [w2, fuss, ap], [w2, fuss, innen], [-w2, fuss, innen], schaft);
      F.quad([-w2, kaempfer, ap], [-w2, kaempfer, innen], [0, fuss + h, innen], [0, fuss + h, ap], schaft);
      F.quad([w2, kaempfer, innen], [w2, kaempfer, ap], [0, fuss + h, ap], [0, fuss + h, innen], schaft);
      F.rect(0, fuss, ap - 0.25, 0.14, h - 0.5, sprosse, { beide: true });
      F.rect(0, fuss + h * 0.46, ap - 0.24, w, 0.18, sprosse, { beide: true });
    });
    if (!lod) b.at(0, 0, 0, i * 2 * ACHTEL, () => F.box(0, y0, r, 0.42, y1 - y0 + 0.2, 0.42, schaft, { skip: 'kbt' }));
  }
}
/** Schlankes Türmchen am Turm: Fuß y0, Kränze bei jedem y aus ringe, Spitze bis oben, darauf ein goldenes Kreuz. */
function tuermchen(b, x, z, r, y0, ringe, oben, form = eck) {
  const { F, G, lod } = b;
  const { schaft, spitze, gold } = FARBE;
  b.at(x, 0, z, 0, () => {
    const ende = ringe.at(-1);
    loft(F, [[form(r), y0], [form(r), ende]], schaft, { top: false });
    for (const y of ringe) kranz(b, form, r, y, 1.15, 0.3, false);
    b.dach(() => spire(F, form(r * 0.9), ende + 1.15, oben, spitze));
    if (lod) return;
    G.box(0, oben - 0.25, 0, 0.14, 2.9, 0.14, gold, { skip: 'b' });
    G.box(0, oben + 1.5, 0, 0.56, 0.16, 0.12, gold, { bottom: true });
  });
}
/** Der goldene Erzengel Michael auf der Spitze: erhobenes Schwert, Schild, der Drache unter den Füßen. */
function michael(b, y) {
  const { F, G, lod } = b;
  const { gold, uhr } = FARBE;
  F.box(0, y, 0, 1.5, 0.32, 0.7, uhr, { skip: 'b' });
  G.frust(0, y + 0.2, 0, 0.7, 0.5, 0.86, 0.55, 1.7, gold, { bottom: true });
  G.ball(0, y + 2.2, 0, 0.3, gold, { ws: 6, hs: 4 });
  if (lod) return void G.rod([-0.3, y + 1.75, 0], [-1.3, y + 3.7, 0.05], 0.12, gold, { seg: 3 });
  G.rod([-0.3, y + 1.75, 0], [-0.62, y + 2.75, 0.05], 0.11, gold, { seg: 5 });
  G.rod([-0.62, y + 2.75, 0.05], [-1.3, y + 3.7, 0.05], 0.06, gold, { seg: 4 });
  G.rod([0.34, y + 1.7, 0], [0.72, y + 0.9, 0.2], 0.1, gold, { seg: 5 });
  G.box(-0.66, y + 0.75, 0.1, 0.16, 1.05, 0.7, gold, { bottom: true });
}
/** Der Turm: unten ein Geviert mit je zwei Fenstern, darüber drei offene Achtecke, vier Eck- und vier Seitentürmchen, der Helm mit goldenen Krabben. */
function turm(b) {
  const { F, G, lod } = b;
  const { stein, kante, schaft, nische, gold, spitze, tief } = FARBE;
  const [halb, oben] = [(T1 - T0) / 2, 43.8];
  b.at(TURMMITTE, 0, -0.6 - halb, 0, () => {
    F.box(0, 0, 0, 2 * halb, 24.9, 2 * halb, stein, { skip: 'tb' });
    F.box(0, 24.9, 0, 2 * halb - 0.5, oben - 24.9, 2 * halb - 0.5, stein, { skip: 'b' });
    b.at(0, 0, halb, 0, () => {
      portal(b, -0.7);
      for (const x of [-1.6, 1.6]) {
        G.rect(x, 9.3, 0.05, 1.5, 3.3, FARBE.blei, { licht: b.brennt(x, 9.3) });
        if (!lod) { F.rect(x, 9.3, 0.08, 0.14, 3.3, FARBE.sprosse); F.rect(x, 11.4, 0.075, 1.5, 0.14, FARBE.sprosse); }
        bogenfenster(b, x, 17.9, 1.5, 5.7, true);
      }
      F.rect(0, 13.3, 0.03, 9.2, 4, nische);
      leiste(b, 0, 13.1, 9.4, 0.24, 0.3, kante);
      if (lod) F.rect(0, 13.6, 0.05, 9, 1.9, mix(nische, FARBE.figur, 0.5));
      else for (let i = 0; i < 10; i++) { const x = (i - 4.5) * 0.9; figur(b, x, 13.36, 0.2, 1.95); F.frust(x, 15.6, 0.18, 0.5, 0.34, 0.06, 0.06, 1.4, kante, { skip: 'ktb' }); }
      for (const x of [-4.4, -3.3, 0, 3.3, 4.4]) {
        if (lod && x) continue;
        F.box(x, x ? 8.6 : 12.2, 0.16, 0.42, x ? 16.2 : 12.6, 0.34, schaft, { skip: 'k', bottom: true });
        nischenfigur(b, x, 18.6, 1.9, 24.4);
        if (x) nischenfigur(b, x, 10, 1.9, 15.4);
      }
    });
    // Geviert über dem Dach: auf jeder Seite zweimal zwei hohe Fenster
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, halb - 0.25, 0, () => {
      for (const y of [24.7, 34.2]) leiste(b, 0, y, 2 * halb - 0.5, 0.3, 0.4, kante);
      for (const [y, h] of [[25.7, 7.2], [35.2, 6.8]]) for (const x of [-1.6, 1.6]) {
        if (lod && i === 2) continue;
        F.extrude(arch(x, 2, y, h + 0.45, lod ? 2 : 6, true), 0.02, 0.03, kante, FLACH);
        F.extrude(arch(x, 1.4, y, h, lod ? 2 : 6, true), 0.05, 0.06, tief, FLACH);
        if (lod || i === 2) continue;
        F.rect(x, y, 0.08, 0.13, h - 0.6, FARBE.sprosse);
        F.rect(x, y, 0.1, 1.4, 0.95, FARBE.sprosse);
        F.rect(x, y + h * 0.5, 0.09, 1.4, 0.5, FARBE.sprosse);
      }
      if (!lod) for (const x of [-3, 0, 3]) F.box(x, 25, 0.16, 0.5, oben - 25, 0.32, schaft, VORN);
      // die Brüstung des Umgangs
      F.box(0, oben - 0.35, 0.1, 2 * halb, 0.4, 0.7, kante, { bottom: true });
      F.box(0, oben, 0.3, 2 * halb - 0.6, 1.7, 0.3, kante, { skip: 'b' });
      if (!lod) for (let k = 0; k < 9; k++) F.rect((k - 4) * 0.82, oben + 0.35, 0.47, 0.42, 1, nische);
    }));
    for (const x of [-1, 1]) for (const z of [-1, 1]) tuermchen(b, x * (halb - 0.55), z * (halb - 0.55), 1, 24.9, z > 0 ? [oben, 51.6, 56.8] : [oben, 56.8], 59.9);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; tuermchen(b, Math.sin(a) * (halb - 0.55), Math.cos(a) * (halb - 0.55), 0.62, oben, i === 2 ? [66] : [54, 60.4, 66], 69, sechseck); }
    // Strebebögen von den Seitentürmchen zum Achteck
    if (!lod) for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => { for (const y of [52.6, 63.6]) F.box(0, y, 3.6, 0.34, 0.6, 1.4, kante, { skip: 'kf', bottom: true }); });
    // die drei Achtecke
    offenesAchteck(b, 3.55, oben, 59.2, 1.7, 46.4, 10.6);
    kranz(b, r => ngon(8, r), 3.55, 59.2, 1.5, 0.45);
    offenesAchteck(b, 3.3, 60.6, 72.4, 1.6, 62, 8.4);
    kranz(b, r => ngon(8, r), 3.3, 72.4, 1.3, 0.4);
    offenesAchteck(b, 2.75, 73.6, 79.2, 1.3, 74.6, 3.7);
    // Fialen und kleine Giebel um den Fuß des Helms
    for (let i = 0; i < 8; i++) {
      if (!lod) b.at(0, 0, 0, i * 2 * ACHTEL, () => { F.box(0, 73.6, 3.1, 0.4, 6, 0.4, schaft, { skip: 'b' }); F.frust(0, 79.6, 3.1, 0.42, 0.42, 0.06, 0.06, 2.6, spitze, { skip: 'b' }); });
      b.at(0, 0, 0, (i * 2 + 1) * ACHTEL, () => F.extrude([[-1, 78.6], [1, 78.6], [0, 81.2]], 2.2, 2.62, kante, { caps: 'fb' }));
    }
    // der Helm: acht Rippen, dazwischen dunkle Schlitze
    const [h0, h1, r0, r1] = [79.1, 90.8, 2.35, 0.5];
    loft(F, [[ngon(8, r0 * 0.9), h0], [ngon(8, r1 * 0.8), h1]], stein, { top: false });
    const rippe = t => [h0 + (h1 - h0) * t, r0 + (r1 - r0) * t];
    for (let i = 0; i < 8; i++) {
      b.at(0, 0, 0, i * 2 * ACHTEL, () => {
        if (!lod) F.quad([-0.2, h0, r0 + 0.05], [0.2, h0, r0 + 0.05], [0.13, h1, r1 + 0.05], [-0.13, h1, r1 + 0.05], kante);
        for (let k = 0; k < (lod ? 3 : 7); k++) { const [y, r] = rippe((k + 0.6) / (lod ? 3 : 7.4)); G.frust(0, y, r + 0.08, 0.2, 0.3, 0.34, 0.42, 0.46, gold, { skip: 'kb' }); }
      });
      if (!lod) b.at(0, 0, 0, (i * 2 + 1) * ACHTEL, () => { const ap = Math.cos(ACHTEL) * 0.9; F.quad([-0.42, h0 + 1.2, r0 * ap * 0.93 + 0.02], [0.42, h0 + 1.2, r0 * ap * 0.93 + 0.02], [0.1, h0 + 7.4, r0 * ap * 0.49 + 0.03], [-0.1, h0 + 7.4, r0 * ap * 0.49 + 0.03], tief); });
    }
    loft(F, [[ngon(8, 0.45), 90.3], [ngon(8, 0.85), 91.5], [ngon(8, 0.85), 92.3]], schaft, { bottom: true });
    michael(b, 92.3);
  });
}
function rathaus(b) {
  const { F, lod } = b;
  const { stein, laube, blei, schaft } = FARBE;
  F.box(0, 0, (WAND + HINTEN) / 2, 56.4, TRAUFE, WAND - HINTEN, stein, { skip: 'b', g: [0.95, 1.03] });
  bogenhalle(b, LINKS, T0, 11, 2.15, 5.5);
  bogenhalle(b, T1, RECHTS, 6, 2.75, 5.8);
  // der Boden der beiden Hallen liegt eine Stufe höher als der Platz
  for (const [x0, x1] of [[LINKS + 0.1, T0], [T1, RECHTS - 0.1]]) F.box((x0 + x1) / 2, 0, WAND / 2 - 0.1, x1 - x0, 0.5, -WAND - 0.2, schaft, { skip: 'kb' });
  // links ist der erste Bogen zugemauert, rechts bleibt er offen
  F.rect(LINKS + 1.4, 0, -0.5, 2.4, 5.6, stein);
  for (const s of [-1, 1]) {
    b.at(s * 30.5, 0, 0, (s * Math.PI) / 2, () => F.box(s * 2.2, 0, -0.4, 4.4, TERRASSE + 1.5, 0.8, stein, { skip: 'b' }));
    F.box(s * 29.4, TERRASSE - 0.3, -3, 2.1, 0.3, 2.8, laube, { skip: 'lrf' });
  }
  fluegelwand(b, -26.3, T0, 10, { blind: true, stark: 2 });
  fluegelwand(b, T1, 26.4, 8, { stark: 3 });
  rathausdach(b);
  for (const s of [-1, 1]) {
    eckturm(b, s);
    b.at(s * 28.2, 0, (WAND + HINTEN) / 2, (s * Math.PI) / 2, () => { for (const x of [-3.6, 0, 3.6]) { F.extrude(arch(x, 1.3, 16.9, 5.2, lod ? 2 : 4, true), 0.03, 0.04, blei, FLACH); if (!lod) F.rect(x, 16.9, 0.06, 0.14, 4.8, FARBE.sprosse); } });
  }
  turm(b);
}

// ---- Die Zunfthäuser ----------------------------------------------------------------------------------------------------------------------
const TIEFE = 11.5;
/** Rumpf eines Hauses: Wand bis h, dahinter ein Satteldach mit dem Giebel zum Platz. */
function rumpf(b, w, h, first, farbe, dach = FARBE.schiefer) {
  const { F } = b;
  const [x, z0, z1] = [w / 2 - 0.03, -0.5, -TIEFE];
  F.box(0, 0, -TIEFE / 2, w - 0.04, h, TIEFE, farbe, { skip: 'b', g: [0.94, 1.03] });
  if (!first) return;
  b.dach(() => {
    F.quad([x, h, z0], [x, h, z1], [0, first, z1], [0, first, z0], dach);
    F.quad([-x, h, z1], [-x, h, z0], [0, first, z0], [0, first, z1], dach);
  });
  F.tri([x, h, z1 + 0.02], [-x, h, z1 + 0.02], [0, first, z1 + 0.02], farbe);
}
/** Fensterreihe mit Holzkreuzen: xs die Mitten, quer die Höhe des Querholzes (Anteil). */
function kreuzfenster(b, xs, y, w, h, quer = 0.62) {
  const { F, G, lod } = b;
  for (const x of xs) {
    G.rect(x, y, 0.03, w, h, FARBE.blei, { licht: b.brennt(x, y) });
    if (lod) continue;
    F.rect(x, y, 0.06, 0.12, h, FARBE.holz);
    F.rect(x, y + h * quer, 0.055, w, 0.12, FARBE.holz);
    for (const s of [-1, 1]) F.rect(x + s * w * 0.27, y, 0.045, 0.045, h, FARBE.sprosse);
    for (const q of [0.3, 0.81]) F.rect(x, y + h * q, 0.04, w, 0.045, FARBE.sprosse);
  }
}
/** Pfeiler vor der Wand mit Kapitell. */
function pfeiler(b, xs, y, h, w, farbe, kopf = FARBE.kante) {
  const { F, lod } = b;
  for (const x of xs) {
    F.box(x, y, 0.12, w, h, 0.26, farbe, VORN);
    if (lod) continue;
    F.frust(x, y + h - 0.5, 0.16, w + 0.02, 0.3, w + 0.2, 0.4, 0.48, kopf, { skip: 'kb' });
  }
}
/** Balustrade mit runden Docken als schmale helle Stäbe. */
function balustrade(b, x, y, w, h, vor, farbe) {
  const { F, lod } = b;
  F.box(x, y - 0.24, vor / 2, w, 0.26, vor, FARBE.sims, { skip: 'k', bottom: true });
  if (lod) return void F.box(x, y, vor - 0.12, w - 0.1, h, 0.16, farbe, { skip: 'b' });
  F.box(x, y + h - 0.16, vor - 0.14, w - 0.06, 0.18, 0.24, farbe, { bottom: true });
  // zwischen den Docken steht eine dunklere Platte, damit man von der Seite nicht hindurchsieht
  F.box(x, y, vor - 0.24, w - 0.2, h - 0.1, 0.03, mix(farbe, DUNKEL, 0.3), { skip: 'lrtb' });
  const n = Math.round(w / 0.48);
  for (let i = 0; i <= n; i++) F.box(x + (i / n - 0.5) * (w - 0.3), y + 0.02, vor - 0.14, i % 4 ? 0.15 : 0.3, h - 0.18, 0.16, farbe, { skip: 'ktb' });
}
/** Vase auf einem Sockel. */
const vase = (b, x, y, z, h, farbe) => b.F.lathe(x, y, z, [[0.16, 0], [0.09, 0.22], [0.3, 0.62], [0.24, 0.78], [0.12, 1]].map(([r, q]) => [r * h * 0.8, q * h]), farbe, { seg: b.lod ? 4 : 6 });
/** Große Figur auf einem Sockel oder vor einem Pfeiler. */
function statue(b, x, y, z, h, farbe) {
  if (b.lod) return void figur(b, x, y, z, h, farbe);
  b.F.lathe(x, y, z, [[0.19, 0], [0.15, 0.3], [0.18, 0.74], [0.07, 0.84], [0.075, 0.99]].map(([r, q]) => [r * h, q * h]), farbe, { seg: 5 });
  b.F.rod([x + h * 0.17, y + h * 0.74, z], [x + h * 0.08, y + h * 0.5, z + h * 0.2], h * 0.045, farbe, { seg: 3 });
}
/** Goldenes Gehänge an einem Pfeiler: drei kleine Körper untereinander. */
function gehaenge(b, x, y, h, z = 0.27, w = 0.42) {
  const { G, lod } = b;
  if (lod) return void G.rect(x, y, z + 0.02, w * 0.7, h, FARBE.gold);
  for (const [i, k] of [1, 0.7, 0.85, 0.55].entries()) G.box(x, y + h * (0.76 - i * 0.25), z, w * k, h * 0.21, 0.12, FARBE.gold, { skip: 'kbt' });
}
/** Giebelwand aus einem halben Umriss [x ≥ 0, y], unten beginnend. */
const giebel = (b, halb, farbe, dick = 0.6) => b.F.extrude(beidseits(halb), -dick, 0, farbe, { caps: 'fb' });

/** Nr. 10, L'Arbre d'Or, das Haus der Brauer: vier große Säulen, runder Giebel, darüber der goldene Reiter. */
function arbreDor(b, w) {
  const { F, G, lod } = b;
  const { baum, sims, gold, tief, tor, kante, patina, weiss, fuchs } = FARBE;
  const achsen = [-2.7, 0, 2.7];
  const saeulen = [-4.05, -1.38, 1.38, 4.05];
  rumpf(b, w, 16.4, 21, baum);
  for (const x of [-2.7, 2.7]) F.extrude(arch(x, 1.3, 1.7, 4, lod ? 4 : 8), 0.02, 0.03, tief, FLACH);
  F.rect(0, 0.6, 0.03, 1.6, 3.4, tor);
  F.rect(0, 4.1, 0.03, 1.6, 1.6, tief);
  if (!lod) { leiste(b, 0, 3.95, 1.9, 0.2, 0.2, sims); F.rect(0, 0.6, 0.05, 0.06, 3.4, tief); F.box(0, 0, 0.5, 2.2, 0.6, 1, kante, { skip: 'kb' }); }
  leiste(b, 0, 0, w - 0.1, 1.3, 0.16, kante);
  for (const x of saeulen) {
    // unten Säulen mit Bossen, darüber glatte Säulen über zwei Geschosse
    F.cyl(x, 1.3, 0.1, 0.42, 0.4, 4.6, baum, { seg: lod ? 6 : 8, top: false });
    if (!lod) for (const y of [1.9, 3.2, 4.5]) F.box(x, y, 0.2, 0.96, 0.55, 0.72, baum, { skip: 'k', bottom: true });
    F.box(x, 7.2, 0.24, 0.95, 1.3, 0.6, baum, VORN);
    F.cyl(x, 8.5, 0.12, 0.4, 0.34, 5.7, baum, { seg: lod ? 6 : 8, top: false });
    if (!lod) { F.cyl(x, 8.6, 0.12, 0.46, 0.46, 1.9, FARBE.schwan, { seg: 8 }); F.frust(x, 14.1, 0.14, 0.7, 0.6, 1, 0.8, 0.8, FARBE.schwan, { skip: 'k', bottom: true }); }
  }
  leiste(b, 0, 5.9, w - 0.02, 1.05, 0.5, baum);
  leiste(b, 0, 6.95, w + 0.1, 0.26, 0.75, sims);
  kreuzfenster(b, achsen, 7.5, 1.45, 3.6);
  kreuzfenster(b, achsen, 12, 1.45, 2.8);
  if (!lod) for (const x of achsen) F.box(x, 11.15, 0.08, 1.45, 0.75, 0.16, FARBE.schwan, { skip: 'k', bottom: true });
  leiste(b, 0, 14.9, w - 0.02, 1.4, 0.55, baum);
  G.rect(0, 15.4, 0.57, 6.8, 0.34, gold);
  leiste(b, 0, 16.3, w + 0.2, 0.26, 0.95, sims);
  // der flache runde Giebel
  const bogen = (r, h, n) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (i / n); return [r * Math.cos(a), 16.5 + h * Math.sin(a)]; });
  const n = lod ? 6 : 10;
  F.extrude(bogen(w / 2 + 0.05, 2.35, n), -0.5, 0.35, baum, { caps: 'fb' });
  F.extrude([...bogen(w / 2 + 0.1, 2.45, n), ...bogen(w / 2 - 0.35, 2.05, n).reverse()], -0.3, 0.9, sims, { caps: 'fb' });
  F.box(0, 16.7, 0.4, 3.4, 1.35, 0.14, mix(baum, gold, 0.3), { skip: 'kb' });
  if (!lod) for (const s of [-1, 1]) { F.ball(s * 2.25, 17, 0.42, 0.42, kante, { ws: 6, hs: 4 }); F.box(s * 2.85, 16.6, 0.45, 0.8, 0.6, 0.3, kante, { skip: 'kb' }); }
  // Aufsatz: zwei Mauerstücke mit Voluten, dazwischen der hohe Sockel mit goldenem Blattwerk
  b.at(0, 0, -0.9, 0, () => {
    F.box(0, 16.4, -0.3, 7.4, 3, 0.8, baum, { skip: 'b' });
    F.box(0, 19.4, -0.3, 7.7, 0.24, 1.1, sims, { bottom: true });
    for (const s of [-1, 1]) {
      F.extrude([[1.3, 19.6], [3.3, 19.6], [3.4, 20.3], [2.7, 20.6], [2.1, 20.3], [1.9, 21], [1.95, 22.4], [1.55, 23], [1.2, 22.4]].map(([x, y]) => [s * x, y]), -0.55, -0.1, fuchs);
      if (!lod) { F.rod([s * 4, 18.6, 0], [s * 4.35, 19.9, 0], 0.32, tief, { seg: 5 }); F.rod([s * 4.35, 19.8, 0], [s * 4, 21, 0], 0.16, tief, { seg: 5 }); }
    }
    F.frust(0, 18.4, 0.1, 3.4, 1.8, 2.7, 1.5, 1.3, patina, { bottom: true });
    F.box(0, 19.7, 0.1, 2.5, 2.4, 1.4, weiss, { skip: 'b' });
    F.box(0, 22.1, 0.1, 2.9, 0.5, 1.7, patina, { bottom: true });
    for (const s of [-1, 1]) G.box(s * 0.86, 19.9, 0.84, 0.6, 1.95, 0.12, gold, { skip: 'k', bottom: true });
    F.extrude(oval(0.32, 0.42, 8).map(([x, y]) => [x, y + 20.9]), 0.8, 0.88, sims, { caps: 'f' });
    reiter(b, 0, 22.6, 0.1);
  });
}
/** Der goldene Reiter, ganz aus runden Körpern, er schaut nach rechts. */
function reiter(b, x, y, z) {
  const { G, lod } = b;
  const g = FARBE.gold;
  const k = lod ? { ws: 5, hs: 3 } : { ws: 8, hs: 6 };
  b.at(x, y, z, 0, () => {
    G.ball(0, 0.98, 0, 0.42, g, { ...k, sx: 2 });
    for (const [px, qx] of [[-0.62, -0.7], [-0.45, -0.3], [0.52, 0.5], [0.6, 1.02]]) G.rod([px, 0.9, qx > 1 ? 0.16 : -0.12], [qx, qx > 1 ? 0.42 : 0, 0], 0.1, g, { seg: lod ? 3 : 5 });
    G.rod([0.62, 1.15, 0], [1, 1.75, 0], 0.22, g, { seg: lod ? 4 : 6 });
    G.rod([0.92, 1.78, 0], [1.35, 1.5, 0], 0.15, g, { seg: lod ? 4 : 6 });
    G.rod([-0.78, 1.1, 0], [-1.15, 0.55, 0], 0.13, g, { seg: 4 });
    G.frust(0.02, 1.25, 0, 0.42, 0.5, 0.5, 0.36, 0.85, g, { bottom: true });
    G.ball(0.02, 2.32, 0, 0.2, g, { ws: 6, hs: 4 });
    if (!lod) G.rod([-0.12, 2, 0.1], [-0.5, 2.8, 0.1], 0.08, g, { seg: 4 });
  });
}
/** Nr. 9, Le Cygne: der Schwan über der Tür, goldene Rosetten unter dem Dreiecksgiebel, runde Schieferhaube mit Geländer. */
function cygne(b, w) {
  const { F, G, lod } = b;
  const { schwan, sims, gold, tief, kante, rot, weiss, schiefer, holz } = FARBE;
  const achsen = [-2.7, 0, 2.7];
  rumpf(b, w, 21, 0, schwan);
  // Erdgeschoss mit Fugen
  if (!lod) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) F.rect(s * 2.72, 0.7 + i * 0.55, 0.014, 2.7, 0.05, sims);
  leiste(b, 0, 0, w - 0.1, 0.7, 0.14, kante);
  kreuzfenster(b, [-2.7, 2.7], 1.8, 1.4, 3);
  F.rect(0, 0.7, 0.05, 1.5, 3.6, mix(kante, LACK.taube, 0.4));
  if (!lod) { for (const s of [-1, 1]) F.box(s * 0.9, 0, 0.1, 0.26, 4.5, 0.24, kante, VORN); F.box(0, 0, 0.5, 2, 0.7, 1, kante, VORN); }
  // das Relief mit dem Schwan
  F.box(0, 4.75, 0.08, 2.4, 1.85, 0.2, gold, { skip: 'k', bottom: true });
  F.rect(0, 4.92, 0.2, 2.05, 1.5, mix(LACK.tanne, LACK.salbei, 0.5));
  F.ball(0, 5.45, 0.22, 0.4, weiss, { ws: lod ? 5 : 8, hs: lod ? 3 : 5, sx: 1.35 });
  F.rod([0.3, 5.55, 0.32], [0.36, 6.15, 0.36], 0.1, weiss, { seg: 4 });
  if (!lod) for (const s of [-1, 1]) F.rod([s * 0.35, 5.45, 0.3], [s * 0.8, 6, 0.3], 0.16, weiss, { seg: 4 });
  kreuzfenster(b, achsen, 6.5, 1.35, 1.6);
  leiste(b, 0, 8.45, w + 0.06, 0.35, 0.5, sims);
  balustrade(b, 0, 9, 2.9, 0.95, 0.95, kante);
  kreuzfenster(b, achsen, 9.7, 1.45, 2.9);
  for (const x of [-2.7, 2.7]) F.extrude([[x - 1.05, 12.95], [x + 1.05, 12.95], [x, 13.6]], 0, 0.34, sims, { caps: 'f', bottom: true });
  // Rote Felder mit Gold und in der Mitte das Wappen im Kranz
  for (const x of [-2.7, 2.7]) { F.box(x, 13.85, 0.04, 1.7, 0.7, 0.1, rot, { skip: 'k', bottom: true }); G.rect(x, 14.08, 0.1, 1.1, 0.24, gold); }
  const kreis = (q, n) => circle(q, n).map(([x, y]) => [x, y + 13.9]);
  F.extrude(kreis(1.05, lod ? 8 : 10), 0, 0.2, kante, { caps: 'f' });
  F.extrude(kreis(0.78, 10), 0.21, 0.22, sims, FLACH);
  if (!lod) G.extrude(kreis(0.78, 10), 0.23, 0.24, gold, { ...FLACH, holes: [kreis(0.6, 10)] });
  for (const q of [-0.6, 0.6]) b.xf([0, 13.9, 0.25], [0, 0, q], 1, () => G.rect(0, -0.5, 0, 0.2, 1, gold));
  kreuzfenster(b, achsen, 15, 1.45, 2.6);
  if (!lod) for (const x of achsen) for (const s of [-1, 1]) F.box(x + s * 0.88, 14.9, 0.05, 0.22, 2.9, 0.12, kante, { skip: 'k', bottom: true });
  // Gebälk mit goldenen Rosetten, Giebel mit rundem Fenster
  leiste(b, 0, 18.05, w - 0.02, 0.2, 0.2, sims);
  if (!lod) for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.92; G.extrude(circle(0.2, 6).map(([p, q]) => [x + p, 18.72 + q]), 0.02, 0.05, gold, FLACH); F.box(x + 0.46, 18.3, 0.14, 0.26, 0.9, 0.3, schwan, { skip: 'kt', bottom: true }); }
  leiste(b, 0, 19.2, w + 0.3, 0.26, 0.75, sims);
  F.extrude([[-w / 2 - 0.05, 19.4], [w / 2 + 0.05, 19.4], [0, 21.3]], -0.3, 0.3, schwan, { caps: 'fb' });
  F.extrude([[-w / 2 - 0.15, 19.46], [0, 21.35], [w / 2 + 0.15, 19.46], [w / 2 + 0.15, 19.8], [0, 21.75], [-w / 2 - 0.15, 19.8]], -0.3, 0.75, sims);
  F.extrude(circle(0.62, 12).map(([x, y]) => [x, y + 20.2]), 0.3, 0.36, kante, { caps: 'f' });
  G.extrude(circle(0.45, 12).map(([x, y]) => [x, y + 20.2]), 0.36, 0.38, FARBE.blei, { ...FLACH, licht: b.brennt(0, 20) });
  // die runde Haube, zwei Gauben, oben ein weißes Geländer, davor drei Figuren
  const haube = Array.from({ length: 11 }, (_, i) => { const a = (Math.PI * i) / 10; return [(w / 2 - 0.25) * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.62, 21 + 3.1 * Math.sin(a) ** 0.8]; });
  b.dach(() => F.extrude(haube, -TIEFE + 0.6, -1.2, schiefer, { crease: -1 }));
  F.box(0, 24, -2.4, 3.9, 1, 1.6, weiss, { skip: 'b' });
  for (const s of [-1, 1]) {
    F.box(s * 1.75, 21.6, -1.3, 1.1, 1.5, 0.7, holz, { skip: 'k', bottom: true });
    G.rect(s * 1.75, 21.75, -0.93, 0.72, 1.1, FARBE.blei, { licht: b.brennt(s, 21) });
    G.box(s * 1.75, 23.1, -1.2, 0.2, 0.5, 0.2, gold, { skip: 'b' });
    F.box(s * 3.6, 20.6, -0.56, 0.96, 0.75, 1, kante, { skip: 'b' });
    statue(b, s * 3.6, 21.35, -0.56, 1.9, FARBE.sprosse);
  }
  F.box(0, 21.3, -0.1, 1.2, 0.85, 0.9, kante, { skip: 'b' });
  statue(b, 0, 22.1, -0.1, 2, FARBE.sprosse);
  if (!lod) F.rect(0, 0.7, 0.07, 0.05, 3.6, tief);
}
/** Nr. 8, L'Étoile: das schmale Haus über dem offenen Bogen, auf dem Giebel der goldene Stern. */
function etoile(b, w) {
  const { F, G, lod } = b;
  const { stern, sims, gold, tief, kante, schiefer } = FARBE;
  const h = 12.1;
  F.box(0, 5.2, -TIEFE / 2, w - 0.04, h - 5.2, TIEFE, stern, { skip: 't', bottom: true });
  const n = lod ? 4 : 8;
  const a = arch(0, 3.2, 0, 4.7, n);
  F.extrude([[-w / 2 + 0.02, 0], ...a.slice(2).reverse().map(([x, y]) => [x, y]), [a[1][0], 0], [w / 2 - 0.02, 0], [w / 2 - 0.02, 5.2], [-w / 2 + 0.02, 5.2]].filter(([x, y], i, l) => !i || x !== l[i - 1][0] || y !== l[i - 1][1]), -0.8, 0, stern, { caps: 'fb' });
  for (const s of [-1, 1]) F.box(s * (w / 2 - 0.3), 0, -TIEFE / 2 - 0.4, 0.52, 5.2, TIEFE - 0.8, stern, { skip: 'tb' });
  F.rect(0, 0, -TIEFE + 0.4, w - 0.6, 5.2, tief);
  leiste(b, 0, 5.2, w + 0.04, 0.3, 0.4, sims);
  for (const y of [6.1, 9.2]) {
    kreuzfenster(b, [0], y, 1.35, 2.1);
    kreuzfenster(b, [-1.45, 1.45], y, 0.72, 2.1);
    pfeiler(b, [-1.98, -0.9, 0.9, 1.98], y - 0.3, 2.9, 0.24, stern, gold);
  }
  leiste(b, 0, 8.75, w, 0.16, 0.24, kante);
  leiste(b, 0, 11.85, w + 0.08, 0.3, 0.5, sims);
  G.box(0, 8.45, 0.12, 0.9, 0.3, 0.14, gold, { skip: 'k', bottom: true });
  giebel(b, [[2.05, 12.1], [2.05, 13], [1.7, 13.3], [1.4, 13.9], [1.25, 14.6]], stern);
  F.extrude(arch(0, 0.8, 12.35, 1.5, lod ? 4 : 8), 0.02, 0.03, tief, FLACH);
  F.extrude([[-1.45, 14.6], [1.45, 14.6], [0, 15.5]], -0.6, 0.25, sims, { caps: 'fb' });
  F.frust(0, 15.3, -0.2, 0.5, 0.4, 0.14, 0.14, 1, kante, { skip: 'b' });
  G.extrude(Array.from({ length: 10 }, (_, i) => { const [q, r] = [(i * Math.PI) / 5, i % 2 ? 0.2 : 0.46]; return [r * Math.sin(q), 16.6 + r * Math.cos(q)]; }).reverse(), -0.26, -0.12, gold, { caps: 'fb' });
  const x = w / 2 - 0.03;
  b.dach(() => {
    F.quad([x, h, -0.6], [x, h, -TIEFE], [0, 14.5, -TIEFE], [0, 14.5, -0.6], schiefer);
    F.quad([-x, h, -TIEFE], [-x, h, -0.6], [0, 14.5, -0.6], [0, 14.5, -TIEFE], schiefer);
  });
  F.tri([x, h, -TIEFE + 0.02], [-x, h, -TIEFE + 0.02], [0, 14.5, -TIEFE + 0.02], stern);
}
/** Nr. 7, Le Renard: dunkler Stein, fünf Figuren über dem Balkon, geschweifter Giebel mit Gold, darauf der Bischof aus Bronze. */
function renard(b, w) {
  const { F, G, lod } = b;
  const { fuchs, sims, gold, tief, kante, figur: licht, weiss, patina } = FARBE;
  const achsen = [-2.7, -0.9, 0.9, 2.7];
  const kanten = [-3.5, -1.8, 0, 1.8, 3.5];
  rumpf(b, w, 17.1, 20.4, fuchs);
  for (const x of achsen) { F.rect(x, 0.5, 0.03, 1.4, 3, tief); G.rect(x, 3.9, 0.03, 1.4, 1.2, FARBE.blei, { licht: b.brennt(x, 4) }); }
  pfeiler(b, kanten, 0, 5.3, 0.42, fuchs);
  balustrade(b, 0, 5.7, w - 0.1, 1, 0.85, mix(fuchs, gold, 0.25));
  kreuzfenster(b, achsen, 6.9, 1.2, 3.7);
  for (const x of kanten) { F.box(x, 6.7, 0.1, 0.4, 4, 0.22, fuchs, VORN); F.frust(x, 6.7, 0.42, 0.3, 0.3, 0.6, 0.6, 0.75, kante, VORN); statue(b, x, 7.45, 0.44, 2.2, licht); }
  leiste(b, 0, 10.75, w, 0.95, 0.3, mix(fuchs, gold, 0.18));
  leiste(b, 0, 11.7, w + 0.06, 0.2, 0.45, sims);
  if (!lod) G.extrude(circle(0.42, 8).map(([x, y]) => [x, y + 11.2]), 0.3, 0.38, gold, { caps: 'f' });
  kreuzfenster(b, achsen, 12, 1.2, 3.1);
  for (const [i, x] of kanten.entries()) {
    F.box(x, 11.9, 0.1, 0.4, 3.5, 0.22, fuchs, VORN);
    if (i % 2) statue(b, x, 13.2, 0.3, 1.9, kante);
    else gehaenge(b, x, 12.6, 2.3);
  }
  leiste(b, 0, 15.4, w + 0.12, 0.5, 0.6, sims);
  leiste(b, 0, 16.1, w - 0.02, 1, 0.14, kante);
  if (!lod) for (const s of [-1, 1]) F.box(s * 2.9, 16.25, 0.2, 1.2, 0.7, 0.14, licht, { skip: 'k', bottom: true });
  // der Giebel
  giebel(b, [[3.7, 17.1], [3.7, 18], [3.35, 18.5], [2.75, 18.4], [2.35, 18.9], [2.25, 19.8]], mix(fuchs, FASSADE.kalk, 0.45));
  F.extrude(arch(0, 1.4, 17.3, 2.7, lod ? 4 : 8), 0.02, 0.04, tief, FLACH);
  const n = lod ? 5 : 10;
  const bogen = (r, q) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (i / n); return [r * Math.cos(a), 19.7 + q * Math.sin(a)]; });
  F.extrude(bogen(2.75, 1.35), -0.6, 0.4, sims, { caps: 'fb' });
  F.extrude(bogen(2.2, 0.95), 0.4, 0.42, mix(fuchs, FASSADE.kalk, 0.45), FLACH);
  G.extrude(oval(0.55, 0.36, 8).map(([x, y]) => [x, y + 20.25]), 0.42, 0.5, gold, { caps: 'f' });
  for (const s of [-1, 1]) {
    gehaenge(b, s * 1.75, 17.5, 1.7, 0.08, 0.4);
    F.extrude(circle(0.4, 8).map(([x, y]) => [s * 3 + x, y + 17.6]), 0.02, 0.04, tief, FLACH);
    F.box(s * 3.6, 18, -0.3, 0.5, 0.5, 0.5, kante, { skip: 'b' });
    b.G.ball(s * 3.6, 18.95, -0.3, 0.2, gold, { ws: 5, hs: 4 });
    vase(b, s * 3.6, 18.45, -0.3, 0.75, weiss);
  }
  F.frust(0, 20.9, -0.15, 1.8, 0.9, 0.7, 0.6, 1.1, patina, { skip: 'b' });
  statue(b, 0, 22, -0.15, 1.75, mix(patina, LACK.tanne, 0.35));
  if (!lod) F.rod([0.42, 22.1, 0.05], [0.42, 24.1, 0.05], 0.05, sims, { seg: 4 });
}
/** Nr. 6, Le Cornet, das Haus der Schiffer: goldene Gehänge, runde Fenster, oben das Heck eines Schiffs mit goldenen Löwen. */
function cornet(b, w) {
  const { F, G, lod } = b;
  const { horn, sims, gold, tief, kante, weiss, figur: licht } = FARBE;
  const achsen = [-1.85, 0, 1.85];
  const kanten = [-2.78, -0.93, 0.93, 2.78];
  rumpf(b, w, 18.4, 22.4, horn);
  for (const x of achsen) { F.rect(x, 0.4, 0.03, 1.2, 2.5, tief); kreuzfenster(b, [x], 3.4, 1.2, 1.3); }
  pfeiler(b, kanten, 0, 5.4, 0.5, horn);
  leiste(b, 0, 5.5, w + 0.06, 0.3, 0.5, sims);
  kreuzfenster(b, achsen, 6.3, 1.25, 4);
  pfeiler(b, kanten, 5.8, 4.8, 0.46, horn);
  leiste(b, 0, 10.6, w + 0.08, 0.34, 0.6, kante);
  for (const x of achsen) {
    G.extrude(arch(x, 1.15, 11.6, 2.6, lod ? 4 : 8), 0.02, 0.03, FARBE.blei, { ...FLACH, licht: b.brennt(x, 12) });
    if (!lod) { F.rect(x, 11.6, 0.05, 0.1, 2.5, FARBE.holz); F.rect(x, 12.9, 0.045, 1.15, 0.08, FARBE.holz); F.extrude(oval(0.66, 0.6, 10).map(([p, q]) => [x + p, q + 14.95]), 0.03, 0.04, kante, FLACH); }
    F.extrude(oval(0.52, 0.46, lod ? 6 : 10).map(([p, q]) => [x + p, q + 14.95]), 0.05, 0.06, tief, FLACH);
  }
  for (const x of kanten) { F.box(x, 11, 0.1, 0.5, 4.6, 0.22, horn, VORN); gehaenge(b, x, 11.7, 3.2, 0.24, 0.45); }
  leiste(b, 0, 15.7, w + 0.14, 0.45, 0.65, sims);
  // Seepferde mit Reitern links und rechts, nur als helle Körper
  for (const s of [-1, 1]) { F.frust(s * 2.3, 16.15, 0.2, 1.4, 0.7, 0.5, 0.4, 1, licht, { skip: 'b' }); statue(b, s * 2.2, 16.7, 0.2, 1.5, licht); }
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 1.05; F.extrude(arch(x, 0.68, 16.5, 1.7, lod ? 4 : 6), 0.02, 0.03, tief, FLACH); if (!lod) F.box(x + 0.52, 16.2, 0.08, 0.2, 2.1, 0.18, kante, VORN); }
  // das Heck: Balkon auf goldenen Konsolen, fünf Bögen, darüber das schräge Feld
  if (!lod) for (let i = 0; i < 6; i++) G.box((i - 2.5) * 1.05, 18.15, 0.3, 0.26, 0.42, 0.5, gold, { skip: 'k', bottom: true });
  balustrade(b, 0, 18.75, w - 0.1, 1.1, 0.8, weiss);
  F.box(0, 18.4, -0.5, 5.4, 2.5, 1, weiss, { skip: 'b' });
  for (let i = 0; i < 5; i++) F.extrude(arch((i - 2) * 0.98, 0.66, 19.3, 1.4, lod ? 4 : 6), 0.02, 0.03, i % 4 ? tief : kante, FLACH);
  F.box(0, 20.85, -0.4, 5.7, 0.24, 1.4, kante, { bottom: true });
  F.extrude([[-2.6, 21], [2.6, 21], [1.85, 23.3], [-1.85, 23.3]], -0.9, 0, weiss, { caps: 'fb' });
  G.extrude([...oval(0.62, 0.74, lod ? 8 : 12)].map(([x, y]) => [x, y + 22.1]), 0, 0.1, gold, { caps: 'f' });
  F.extrude([...oval(0.44, 0.56, lod ? 8 : 12)].map(([x, y]) => [x, y + 22.1]), 0.1, 0.18, licht, { caps: 'f' });
  if (!lod) for (const s of [-1, 1]) for (const q of [-1, 1]) G.rod([s * 0.8, 22.1 + q * 0.45, 0.08], [s * 1.55, 22.1 + q * 0.95, 0.08], 0.09, gold, { seg: 4 });
  for (const s of [-1, 1]) statue(b, s * 2.45, 21.1, 0.05, 1.8, licht);
  F.box(0, 23.3, -0.35, 4.2, 0.26, 1.3, kante, { bottom: true });
  // zwei liegende Löwen und die Krone dazwischen
  for (const s of [-1, 1]) {
    G.ball(s * 1.2, 23.85, -0.1, 0.34, gold, { ws: lod ? 5 : 8, hs: lod ? 3 : 5, sx: 1.9 });
    G.ball(s * 0.62, 24.2, 0, 0.34, gold, { ws: lod ? 5 : 7, hs: lod ? 3 : 5 });
  }
  F.box(0, 23.5, -0.1, 0.66, 0.9, 0.4, mix(licht, gold, 0.5), { skip: 'b' });
  G.frust(0, 24.4, -0.1, 0.5, 0.36, 0.7, 0.44, 0.4, gold, {});
}
/** Nr. 5, La Louve, das Haus der Bogenschützen: vier Figuren, Dreiecksgiebel, darüber der Phönix auf dem hellen Sockel. */
function louve(b, w) {
  const { F, G, lod } = b;
  const { woelfin, sims, gold, tief, tor, kante, figur: licht, weiss, patina } = FARBE;
  const achsen = [-2.55, 0, 2.55];
  const kanten = [-3.95, -1.28, 1.28, 3.95];
  rumpf(b, w, 18.8, 21, woelfin);
  for (const x of [-2.55, 2.55]) { F.rect(x, 0.4, 0.03, 1.7, 2.5, tief); F.rect(x, 3.1, 0.03, 1.7, 0.9, mix(LACK.taube, tief, 0.4)); }
  F.extrude(arch(0, 1.6, 0.3, 2.7, lod ? 4 : 8), 0.02, 0.05, tor, { caps: 'f' });
  if (!lod) { F.extrude(bogenlauf(0, 2.2, 3.05, 1.6, 2.7, 6).map(([x, y]) => [x, y + 0.3]), 0, 0.2, kante, { caps: 'f' }); F.box(0, 3.5, 0.2, 1.4, 0.6, 0.4, licht, { skip: 'k', bottom: true }); }
  pfeiler(b, kanten, 0, 4.2, 0.6, woelfin);
  balustrade(b, 0, 4.6, w - 0.1, 1.05, 0.85, kante);
  kreuzfenster(b, achsen, 5.7, 1.65, 3.7);
  pfeiler(b, kanten, 5.2, 4.4, 0.5, woelfin);
  leiste(b, 0, 9.7, w - 0.02, 0.85, 0.24, woelfin);
  if (!lod) for (let i = 0; i < 13; i++) G.rect((i - 6) * 0.62, 9.94, 0.26, 0.32, 0.38, gold);
  leiste(b, 0, 10.55, w + 0.08, 0.24, 0.5, sims);
  kreuzfenster(b, achsen, 11.1, 1.65, 3.4);
  for (const x of kanten) { F.box(x, 10.8, 0.1, 0.7, 4, 0.22, woelfin, VORN); statue(b, x, 11.3, 0.42, 2.3, licht); }
  leiste(b, 0, 14.8, w + 0.06, 0.6, 0.45, woelfin);
  leiste(b, 0, 15.4, w + 0.1, 0.16, 0.6, sims);
  kreuzfenster(b, achsen, 15.8, 1.55, 2.2);
  for (const x of kanten) gehaenge(b, x, 15.9, 1.6, 0.04, 0.5);
  leiste(b, 0, 18.6, w + 0.3, 0.3, 0.8, sims);
  if (!lod) for (let i = 0; i < 8; i++) F.box((i - 3.5) * 1.12, 18.3, 0.24, 0.3, 0.28, 0.42, kante, { skip: 'kt', bottom: true });
  F.extrude([[-w / 2, 18.85], [w / 2, 18.85], [0, 20.75]], -0.4, 0.26, woelfin, { caps: 'fb' });
  F.extrude([[-w / 2 - 0.12, 18.9], [0, 20.8], [w / 2 + 0.12, 18.9], [w / 2 + 0.12, 19.25], [0, 21.2], [-w / 2 - 0.12, 19.25]], -0.4, 0.8, kante);
  if (!lod) { F.rod([-1.5, 19.15, 0.3], [0.1, 19.75, 0.3], 0.18, licht, { seg: 5 }); F.rod([0.1, 19.75, 0.3], [0.7, 19.35, 0.3], 0.13, licht, { seg: 5 }); F.ball(0.2, 20.1, 0.34, 0.2, licht, { ws: 5, hs: 4 }); }
  // der helle Sockel mit Grünspan und dem Vogel, der aus den Flammen steigt
  b.at(0, 0, -1, 0, () => {
    F.box(0, 19.2, -0.3, 4.1, 2.6, 1.2, weiss, { skip: 'b' });
    F.rect(0, 20.5, 0.32, 2.7, 1.25, mix(patina, weiss, 0.45));
    F.box(0, 21.8, -0.3, 4.5, 0.26, 1.5, patina, { bottom: true });
    F.frust(0, 22.06, -0.3, 2, 1, 1.4, 0.8, 0.45, patina, { skip: 'b' });
    for (const s of [-1, 1]) { gehaenge(b, s * 1.75, 20.2, 1.5, 0.36, 0.46); F.extrude([[2.05, 19.2], [3.4, 19.2], [2.6, 19.8], [2.2, 20.8], [2.05, 20.8]].map(([x, y]) => [s * x, y]), -0.6, 0, weiss, { caps: 'fb' }); F.box(s * 3.9, 19, 0.2, 0.85, 1.4, 0.8, weiss, { skip: 'b' }); vase(b, s * 3.9, 20.4, 0.2, 1.3, mix(kante, gold, 0.2)); }
    const bronze = mix(gold, HOLZ.dunkel, 0.4);
    G.frust(0, 22.5, -0.3, 0.4, 0.36, 0.3, 0.26, 0.9, bronze, { bottom: true });
    G.ball(0, 23.5, -0.24, 0.17, bronze, { ws: 5, hs: 4 });
    for (const s of [-1, 1]) G.extrude([[0.1, 22.9], [0.7, 23.1], [1.45, 23.25], [0.9, 23.5], [0.35, 23.45], [0.1, 23.3]].map(([x, y]) => [s * x, y]), -0.36, -0.26, gold, { caps: 'fb' });
  });
}

export const grandPlace = quader(bauwerk(46.8, 8.3, 40.7, b => b.xf([0, 0, -0.02], [0, 0, 0], S, () => {
  rathaus(b);
  for (const [bau, x0, x1] of [[arbreDor, -54.7, -45.8], [cygne, -45.8, -37.45], [etoile, -37.45, -33.1], [renard, 33.1, 40.6], [cornet, 40.6, 46.7], [louve, 46.7, 55.6]]) b.at((x0 + x1) / 2, 0, bau === cygne || bau === cornet ? -1.05 : -0.9, 0, () => bau(b, x1 - x0));
})), FARBE.stein, FARBE.schwan, FARBE.horn, FARBE.woelfin, FARBE.fuchs, FARBE.baum, FARBE.stern);
