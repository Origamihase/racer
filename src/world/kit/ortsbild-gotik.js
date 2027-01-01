// Neugotische Kirchen, die in echt über dem Brunnen aufragen, den das Spiel schon hat: die Elisabethenkirche in Basel.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';
import { bogenlauf, DUNKEL, loch, masswerk, strebepfeiler } from './ortsbild-grossstadt.js';
import { kreuzfenster } from './ortsbild-schauseiten.js';

const TAU = Math.PI * 2;
/** Rechteck im Grundriss für loft, w und t sind halbe Maße. */
const rechteck = (w, t) => [[-w, t], [w, t], [w, -t], [-w, -t]];

/** Neugotische Fiale: Schaft, Kragen, steile Spitze und oben eine Kreuzblume. */
function fiale(b, x, y, z, w, h, farbe) {
  const { F, lod } = b;
  const s = y + h * 0.5;
  F.box(x, y, z, w, h * 0.5, w, farbe, { skip: 'b' });
  if (lod) return void F.frust(x, s, z, w * 1.2, w * 1.2, 0.05, 0.05, h * 0.5, farbe, { skip: 'b' });
  F.box(x, s - 0.06, z, w * 1.4, 0.12, w * 1.4, farbe);
  F.frust(x, s + 0.06, z, w * 0.96, w * 0.96, 0.05, 0.05, h * 0.42, farbe, { skip: 'b' });
  F.box(x, s + h * 0.36, z, w * 0.72, w * 0.26, w * 0.72, farbe);
}

/** Wimperg: spitzes Giebelfeld mit Maßwerk über einem Bogen, w breit, Fuß bei y, Spitze bei y + h. */
function wimperg(b, x, y, w, h, farbe, feld) {
  const { F, lod } = b;
  F.extrude([[x - w / 2, y], [x + w / 2, y], [x, y + h]], 0, 0.16, farbe);
  if (!lod) {
    F.extrude([[x - w * 0.3, y + h * 0.1], [x + w * 0.3, y + h * 0.1], [x, y + h * 0.72]], 0.16, 0.18, feld, { caps: 'f', sides: false });
    for (const s of [-1, 0, 1]) F.box(x + s * w * 0.1, y + h * 0.1, 0.19, 0.07, h * (s ? 0.34 : 0.56), 0.04, farbe, { skip: 'k' });
  }
  F.box(x, y + h - 0.12, 0.08, w * 0.09, h * 0.24, w * 0.09, farbe);
  F.box(x, y + h * 1.03, 0.08, w * 0.22, w * 0.07, w * 0.09, farbe);
}

// Basel, die Elisabethenkirche über dem Theaterplatz, von Westen über den Fasnachts-Brunnen gesehen: links der dunkle Turm mit dem
// durchbrochenen Helm, nach rechts das Schiff mit dem Blechdach und der Chor mit seinen Fialen. Davor steht das weiße Haus der Kunsthalle auf
// seinem Sockel aus Sandstein, rechts führt die Theatertreppe hinauf. Maßstab etwa 0,55, die Kirche ist nur gut halb so tief.
const BASEL = { wand: mix(STEIN.gelbsand, STEIN.bruch, 0.5), hell: mix(STEIN.gelbsand, STEIN.hellsand, 0.3), dunkel: mix(STEIN.bruch, DECKE.pech, 0.62), russ: mix(DECKE.pech, HOLZ.schwarz, 0.45), dach: mix(DECKE.zinn, FASSADE.anthrazit, 0.5), putz: FASSADE.weiss, sockel: mix(STEIN.hellsand, STEIN.bruch, 0.4), schiefer: mix(DECKE.pech, FASSADE.stahl, 0.45), glas: mix(P.petrol, DUNKEL, 0.6), beton: mix(FASSADE.kiesel, FASSADE.beton, 0.35), kante: mix(FASSADE.stahl, FASSADE.anthrazit, 0.5) };
export const elisabethenkircheBasel = quader(bauwerk(43, 17, 43.1, b => {
  const { F, G, lod } = b;
  const { wand, hell, dunkel, russ, dach, putz, sockel, schiefer, beton, kante, glas } = BASEL;
  const fenster = (x, y, w, h, bahnen, rand = 0.18) => masswerk(b, x, y, w, h, bahnen, dunkel, rand, glas);
  const zug = { g: [0.9, 1.04] };
  const boden = 2.4; // so hoch liegt der Kirchplatz über dem Theaterplatz
  const zm = -12.4; // Mitte der Kirche
  const trauf = 15.4;
  const [turm, x0, x1, x2] = [-12.4, -9, 9.6, 13.4]; // Turmachse, Schiff von x0 bis x1, bis x2 das Chorjoch
  const first = 20;

  // Schiff und Chorjoch
  F.box((x0 + x2) / 2, 0, zm, x2 - x0, trauf, 7.8, wand, { ...zug, skip: 'tb' });
  b.gable((x0 + x2) / 2, trauf, zm, x2 - x0, 7.8, first - trauf, dach, { axis: 'x', og: 0, oe: 0.25 });
  const joch = (x1 - x0) / 4;
  for (const s of [-1, 1]) b.at(0, 0, zm + s * 3.9, s > 0 ? 0 : Math.PI, () => {
    const mitte = (s * (x0 + x2)) / 2;
    // Gesims mit Blattfries, darüber die Traufe
    F.box(mitte, trauf - 1.05, 0.08, x2 - x0, 0.16, 0.24, dunkel, { skip: 'k' });
    F.box(mitte, trauf - 0.42, 0.16, x2 - x0, 0.5, 0.42, dunkel, { skip: 'k' });
    if (!lod) for (let i = 0; i < 34; i++) F.box(mitte + ((i - 16.5) * (x2 - x0)) / 34, trauf - 0.34, 0.39, 0.4, 0.26, 0.06, wand, { skip: 'k' });
    for (let i = 0; i < 4; i++) fenster(s * (x0 + (i + 0.5) * joch), 6.6, 2.15, 6.9, 4, 0.2);
    // Strebepfeiler, auf halber Höhe mit einem kleinen Giebel, über der Traufe mit einer Fiale
    for (let i = 1; i < 4; i++) {
      const x = s * (x0 + i * joch);
      b.at(x, 0, 0, 0, () => strebepfeiler(b, [[1.15, 0], [1.15, 9.6], [0.6, 11.2], [0.6, trauf - 0.2], [0, trauf]], 0.86, wand));
      if (!lod) b.at(0, 0, 1.15, 0, () => F.extrude([[x - 0.5, 9.3], [x + 0.5, 9.3], [x, 10.7]], -0.4, 0.06, hell));
      fiale(b, x, trauf - 0.3, 0.34, 0.58, 4.1, dunkel);
    }
  });
  // Stehfalze auf dem Blechdach und der Kamm auf dem First
  if (!lod) {
    const [tief, hoch] = [4.15, first - trauf];
    const falz = (z) => trauf + 0.08 + hoch * (1 - z / 3.9); // (auf dem Blech, am Dachrand schwebten sie 17 cm darüber)
    for (const s of [-1, 1]) for (let i = 1; i < 26; i++) {
      const x = x0 + (i * (x2 - x0)) / 26;
      b.dach(() => F.rod([x, falz(tief), zm + s * tief], [x, falz(0.05), zm + s * 0.05], 0.035, dach, { seg: 3 }));
    }
    for (let i = 0; i < 40; i++) F.box(x0 + 0.4 + (i * (x2 - x0 - 1)) / 40, first - 0.02, zm, 0.05, 0.3, 0.05, dunkel, { skip: 'b' });
  }

  // Chorjoch: zwei Pfeiler mit schlanken hellen Spitzen, dazwischen ein Giebel mit Maßwerk
  for (const s of [-1, 1]) b.at(0, 0, zm + s * 3.9, s > 0 ? 0 : Math.PI, () => {
    const m = (s * (x1 + x2)) / 2;
    const w = x2 - x1;
    F.box(m, 0, 0.25, w, trauf + 1.4, 0.5, wand, { ...zug, skip: 'bk' });
    F.box(m, trauf - 0.42, 0.55, w + 0.1, 0.36, 0.36, dunkel, { skip: 'k' });
    b.at(0, 0, 0.5, 0, () => {
      fenster(m, 6.6, 1.5, 6.3, 3, 0.18);
      wimperg(b, m, trauf + 0.9, w - 0.7, 3.4, wand, dunkel);
      if (!lod) for (let i = -2; i <= 2; i++) F.extrude(arch(m + i * 0.44, 0.3, trauf + 0.05, 0.86, 4, true), 0.02, 0.03, dunkel, { caps: 'f', sides: false });
    });
    for (const q of [-1, 1]) {
      const x = m + (q * w) / 2;
      F.box(x, 0, 0.45, 0.95, trauf + 1.6, 1.5, wand, { ...zug, skip: 'bk' });
      F.box(x, 10.2, 0.62, 1.1, 0.24, 1.5, hell, { skip: 'k' });
      F.box(x, trauf + 1.5, 0.45, 1.12, 0.22, 1.64, dunkel);
      fiale(b, x, trauf + 1.7, 0.5, 0.5, 4.4, hell);
    }
  });

  // Der Ostgiebel über dem Chor: gestaffelte Wimperge, zwischen ihnen hohe Fialen
  b.at(x2, 0, zm, Math.PI / 2, () => {
    F.extrude([[-3.9, trauf - 0.2], [3.9, trauf - 0.2], [3.9, trauf + 1.2], [2.4, trauf + 1.4], [2.4, trauf + 3], [0.95, trauf + 3.2], [0.95, first + 0.6], [-0.95, first + 0.6], [-0.95, trauf + 3.2], [-2.4, trauf + 3], [-2.4, trauf + 1.4], [-3.9, trauf + 1.2]], -0.5, 0.2, dunkel);
    for (const k of [0, Math.PI]) b.at(0, 0, k ? -0.5 : 0.2, k, () => {
      for (const [x, w, y] of [[0, 1.9, first + 0.4], [-1.68, 1.45, trauf + 2.85], [1.68, 1.45, trauf + 2.85], [-3.15, 1.5, trauf + 1.05], [3.15, 1.5, trauf + 1.05]]) {
        if (k && Math.abs(x) < 2) { if (x) continue; }
        wimperg(b, x, y, w, w * 1.45, dunkel, russ);
        if (!lod) loch(b, x, y - 1.9, w * 0.42, 1.75, true, russ);
      }
    });
    for (const [x, y, h] of [[-3.9, trauf + 0.6, 4.2], [-2.4, trauf + 1.4, 5], [-0.95, trauf + 3, 5.2], [0.95, trauf + 3, 5.2], [2.4, trauf + 1.4, 5], [3.9, trauf + 0.6, 4.2]]) fiale(b, x, y, 0, 0.46, h, dunkel);
  });

  // Chor: fünf Seiten eines Achtecks, jede mit hohem Fenster unter einem Wimperg, an jeder Ecke ein Pfeiler mit Fiale
  const r = 3.9;
  const chor = q => [[x2 - 0.05, zm + r * q], [x2 + r * 0.42 * q, zm + r * q], [x2 + r * q * 1.02, zm + r * 0.42 * q], [x2 + r * q * 1.02, zm - r * 0.42 * q], [x2 + r * 0.42 * q, zm - r * q], [x2 - 0.05, zm - r * q]];
  loft(F, [[chor(1), 0], [chor(1), 14.6]], wand, { ...zug, top: false });
  loft(F, [[chor(1.05), 14.3], [chor(1.05), 14.6]], dunkel, { bottom: true });
  loft(F, [[chor(1.05), 15.1], [chor(1.05), 15.35]], dunkel, { bottom: true });
  b.dach(() => loft(F, [[chor(0.99), 14.6], [chor(0.16), 17.2]], DECKE.kupfer, { top: false }));
  const ecken = chor(1);
  for (let i = 0; i < 5; i++) {
    const [[ax, az], [bx, bz]] = [ecken[i], ecken[i + 1]];
    const w = Math.hypot(bx - ax, bz - az);
    const a = Math.atan2(az - bz, bx - ax);
    b.at((ax + bx) / 2, 0, (az + bz) / 2, a, () => {
      if (!lod) for (let j = 0; j < 6; j++) F.box((j - 2.5) * (w / 6), 14.55, 0.12, 0.1, 0.6, 0.1, dunkel, { skip: 'tb' });
      if (i === 0 || i === 4) return;
      fenster(0, 5.4, 1.7, 7.9, 3, 0.2);
      b.at(0, 0, 0.14, 0, () => wimperg(b, 0, 12.7, 2.5, 3.7, hell, dunkel));
    });
  }
  for (let i = 1; i < 5; i++) {
    const [x, z] = ecken[i];
    const a = Math.atan2(x - x2 + 0.4, z - zm);
    b.at(x, 0, z, a, () => {
      strebepfeiler(b, [[1.3, 0], [1.3, 8.6], [0.8, 10], [0.8, 14.2], [0, 15.2]], 0.8, wand);
      if (!lod) b.at(0, 0, 1.3, 0, () => F.extrude([[-0.46, 8.4], [0.46, 8.4], [0, 9.7]], -0.4, 0.06, hell));
      fiale(b, 0, 14.2, 0.35, 0.72, 5.6, dunkel);
      if (!lod) F.box(0, 13.5, 1.1, 0.2, 0.22, 0.9, dunkel); // Wasserspeier
    });
  }

  // Turm
  b.at(turm, 0, zm, 0, () => {
    const h = 3.1; // halbe Breite
    const uhr = 18.7;
    loft(F, [[rechteck(h, h), 0], [rechteck(h, h), 13.6]], wand, { ...zug, top: false });
    loft(F, [[rechteck(h, h), 13.6], [rechteck(h - 0.2, h - 0.2), 14.2], [rechteck(h - 0.2, h - 0.2), 20.2]], dunkel, { top: true });
    rundum(b, 4, h, i => {
      if (i === 1) return; // dahinter liegt das Schiff
      fenster(0, 6.6, 1.5, 6.4, 3, 0.18);
      F.box(0, 13.4, 0.1, 2 * h + 0.2, 0.24, 0.24, dunkel, { skip: 'k' });
    });
    rundum(b, 4, h - 0.2, i => {
      if (!lod) for (let j = -2; j <= 2; j++) loch(b, j * 0.52, 14.5, 0.34, 1.5, true, russ);
      wimperg(b, 0, 15.6, 2.6, 2.5, dunkel, russ);
      if (i === 1 && lod) return;
      F.box(0, uhr - 0.86, 0.1, 1.9, 1.75, 0.24, dunkel, { skip: 'k' });
      b.at(0, 0, 0.23, 0, () => blaueUhr(b, 0, uhr, 0.72));
      F.box(0, 20.1, 0.1, 2 * h - 0.1, 0.26, 0.5, russ, { skip: 'k' });
    });
    // Eckpfeiler, zwei je Ecke, die sich nach oben in Fialen auflösen
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.at(sx * (h - 0.1), 0, sz * (h - 0.1), 0, () => {
        F.box(0, 0, 0, 1.35, 13.6, 1.35, wand, { ...zug, skip: 'tb' });
        F.frust(0, 13.6, 0, 1.35, 1.35, 1.12, 1.12, 0.5, dunkel, { skip: 'b' });
        F.box(0, 14.1, 0, 1.12, 7.36, 1.12, dunkel, { skip: 'b' });
        if (!lod) {
          F.box(0, 9.4, 0, 1.52, 0.24, 1.52, hell);
          for (const y of [17.4, 21.3]) F.box(0, y, 0, 1.3, 0.2, 1.3, russ);
        }
        // Ecktürmchen dicht am Achteck, umstellt von kleineren Fialen
        b.at(-sx * 0.42, 0, -sz * 0.42, 0, () => {
          F.box(0, 20, 0, 1.15, 6.1, 1.15, russ, { skip: 'b' });
          if (!lod) for (const y of [23.8, 25.9]) F.box(0, y, 0, 1.36, 0.2, 1.36, dunkel);
          fiale(b, 0, 26, 0, 0.7, 4.9, russ);
          if (!lod) for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) fiale(b, dx * 0.6, 20, dz * 0.6, 0.34, 7.8, russ);
          F.box(-sx * 0.75, 26.6, -sz * 0.75, 0.3, 0.5, 0.3, russ); // Strebebogen zum Achteck
        });
      });
    }
    // Glockengeschoss: ein Achteck mit hohen offenen Fenstern
    const [r0, y0, y1] = [2.62, 20.3, 28.9];
    loft(F, [[achteck(r0), y0], [achteck(r0), y0 + 1.1]], russ);
    loft(F, [[achteck(r0), y1 - 1.5], [achteck(r0), y1]], russ, { bottom: true });
    loft(F, [[achteck(r0 + 0.16), y1 - 0.1], [achteck(r0 + 0.16), y1 + 0.2]], dunkel, { bottom: true });
    F.box(0, y0 + 1, 0, 1.5, 4.6, 1.5, DUNKEL, { skip: 'b' }); // der Glockenstuhl
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * TAU) / 8;
      b.at(Math.sin(a) * (r0 - 0.28), 0, Math.cos(a) * (r0 - 0.28), a, () => F.box(0, y0 + 1, 0, 0.72, y1 - y0 - 2.2, 0.5, dunkel, { skip: 'tb' }));
    }
    rundum(b, 8, r0 * FLACH, i => {
      const w = 2 * r0 * Math.sin(TAU / 16);
      // Spitzbogen im oberen Band, darüber der Wimperg, der in den Helm hineinragt
      b.at(0, y0 + 1.1, -0.34, 0, () => F.extrude(bogenlauf(0, w - 0.3, y1 - y0 - 2.5, w - 0.86, y1 - y0 - 3.2, lod ? 3 : 6), 0, 0.3, dunkel));
      if (!lod) F.box(0, y0 + 1, -0.2, 0.12, 5.2, 0.12, dunkel, { skip: 'b' });
      if (!lod && i % 2 === 0) for (const y of [2.6, 4.2]) F.box(0, y0 + y, -0.2, w - 0.9, 0.1, 0.1, dunkel);
      wimperg(b, 0, y1 - 1.7, w * 0.92, 3.1, dunkel, russ);
    });
    // Der durchbrochene Helm: acht Rippen mit Krabben, dazwischen Ringe und Stäbe, durch die der Himmel scheint
    const [s0, s1, rs] = [y1 + 0.1, 41.2, 2.15];
    const radius = y => rs * (1 - (y - s0) / (s1 - s0)) + 0.1;
    const punkt = (i, y) => [Math.sin((i * TAU) / 8) * radius(y), y, Math.cos((i * TAU) / 8) * radius(y)];
    const stufen = lod ? 4 : 9;
    for (let i = 0; i < 8; i++) {
      F.rod(punkt(i + 0.5, s0), punkt(i + 0.5, s1), 0.2, russ, { seg: lod ? 3 : 5, r1: 0.1 });
      if (!lod) for (let k = 1; k < 13; k++) {
        const [x, y, z] = punkt(i + 0.5, s0 + (k * (s1 - s0)) / 13.4);
        b.at(x * 1.06, y, z * 1.06, ((i + 0.5) * TAU) / 8, () => F.box(0, -0.06, 0.1, 0.13, 0.17, 0.3, russ));
      }
    }
    for (let k = 1; k <= stufen; k++) {
      const y = s0 + ((s1 - s0) * k) / (stufen + 1.2);
      const [ra, rb] = [radius(y) + 0.03, Math.max(0.02, radius(y) - 0.2)];
      loft(F, [[achteck(ra), y], [achteck(ra), y + 0.24], [achteck(rb), y + 0.24], [achteck(rb), y], [achteck(ra), y]], russ, { top: false });
      if (lod || k > 6) continue;
      const oben = s0 + ((s1 - s0) * (k + 1)) / (stufen + 1.2);
      for (let i = 0; i < 8; i++) {
        const [p, q] = [punkt(i, y), punkt(i, oben)];
        // zwei Stäbe je Feld, ein wenig zur Seite gerückt
        for (const t of k > 4 ? [0] : [-0.13, 0.13]) {
          const [c, d] = [Math.cos((i * TAU) / 8) * t, -Math.sin((i * TAU) / 8) * t];
          F.rod([p[0] * FLACH + c * radius(y), y + 0.1, p[2] * FLACH + d * radius(y)], [q[0] * FLACH + c * radius(oben), oben + 0.05, q[2] * FLACH + d * radius(oben)], 0.07, russ, { seg: 3 });
        }
      }
    }
    F.cyl(0, s1 - 1.4, 0, 0.24, 0.14, 1.7, russ, { seg: 8, bottom: true });
    // Kreuzblume
    F.box(0, s1 + 0.2, 0, 0.2, 1.7, 0.2, russ);
    F.box(0, s1 + 0.7, 0, 0.86, 0.24, 0.86, russ);
    F.box(0, s1 + 1.25, 0, 0.62, 0.22, 0.62, russ);
  });

  // Kunsthalle: Sockel aus Sandstein mit drei Toren, darüber die weiße Fensterreihe, zurückgesetzt das Obergeschoss unter dem Walmdach
  const [k0, k1] = [-21.2, 7.4];
  const km = (k0 + k1) / 2;
  const kb = k1 - k0;
  const zk = -0.7;
  const hinten = -8.2;
  F.box(km, 0, (zk + hinten) / 2, kb, 2.9, zk - hinten, sockel, { ...zug, skip: 'tb' });
  F.box(km, 2.9, (zk + hinten) / 2 - 0.05, kb - 0.1, 2.75, zk - hinten - 0.1, putz, { skip: 'b' });
  F.box(km, 2.8, (zk + hinten) / 2, kb + 0.3, 0.2, zk - hinten + 0.3, sockel);
  F.box(km, 5.5, (zk + hinten) / 2, kb + 0.24, 0.18, zk - hinten + 0.24, schiefer);
  const zo = zk - 1.5;
  F.box(km, 5.6, (zo + hinten) / 2, kb - 0.4, 1.75, zo - hinten, putz, { skip: 'b' });
  b.dach(() => b.at(km, 0, (zo + hinten) / 2, 0, () => loft(F, [[rechteck(kb / 2 + 0.35, (zo - hinten) / 2 + 0.4), 7.2], [rechteck(kb / 2 + 0.35, (zo - hinten) / 2 + 0.4), 7.38], [rechteck(kb / 2 - 3.2, 0.1), 10.2]], schiefer, { bottom: true })));
  b.at(0, 0, zk, 0, () => {
    // drei Tore, das mittlere ist der Eingang
    for (const [x, w] of [[-17, 2.3], [-6.4, 2.3], [2, 2.6]]) {
      F.extrude(bogenlauf0(x, w + 0.36, 2.52, w, 2.32, lod ? 4 : 8), 0, 0.07, sockel);
      F.extrude(arch(x, w, 0, 2.32, lod ? 4 : 8), 0.014, 0.02, DUNKEL, { caps: 'f', sides: false });
      if (!lod) for (const q of [-1, 1]) G.rect(x + q * w * 0.22, 0.1, 0.03, w * 0.36, 1.5, P.glassDark, { licht: b.brennt(x, q) });
    }
    if (!lod) {
      for (const y of [0.55, 1.05, 1.55, 2.05]) for (const [a, e] of [[k0 + 0.1, -18.4], [-15.6, -7.8], [-5, 0.5], [3.5, k1 - 0.1]]) F.box((a + e) / 2, y, 0.005, e - a, 0.05, 0.03, mix(sockel, STEIN.bruch, 0.45), { skip: 'k' });
      // Plakate neben dem Eingang
      for (const x of [-0.2, 4.4]) {
        F.box(x, 0.75, 0.03, 0.72, 1.05, 0.06, putz, { skip: 'k' });
        F.rect(x, 0.86, 0.065, 0.56, 0.72, P.signBlue);
      }
    }
    // Fensterreihe zwischen weißen Pfeilern
    b.at(0, 0, -0.1, 0, () => { for (let i = 0; i < 17; i++) kreuzfenster(b, k0 + 1.5 + i * 1.6, 3.35, 1.02, 1.8, 2, [0.62, 1.2], FASSADE.stahl, { rand: 0.05, licht: b.brennt(i, 3) }); }); // (der Putz liegt 10 cm hinter dem Sockel)
    // Geländer der Dachterrasse
    if (!lod) {
      F.box(km, 6.16, -0.12, kb - 0.3, 0.05, 0.05, FASSADE.stahl);
      for (let i = 0; i < 30; i++) F.box(k0 + 0.3 + (i * (kb - 0.6)) / 29, 5.66, -0.12, 0.04, 0.52, 0.04, FASSADE.stahl, { skip: 'tb' });
    }
  });
  b.at(0, 0, zo, 0, () => {
    for (const x of [-18.8, -14.4, -10, -5.6, -1.2, 3.2, 5.8]) kreuzfenster(b, x, 5.9, 0.95, 1.1, 2, [0.55], FASSADE.stahl, { rand: 0.05, licht: b.brennt(x, 5) });
  });
  // Glasdächer der Säle, der Lüfter und zwei kleine Gauben, sie liegen auf der Dachschräge
  const neigung = Math.atan2(10.2 - 7.38, (zo - hinten) / 2 + 0.3);
  b.xf([0, 7.38, zo + 0.4], [neigung - Math.PI / 2, 0, 0], 1, () => {
    for (const x of [-14.6, -8.8, -3]) {
      F.box(x, 1, 0.04, 4.7, 2.4, 0.1, FASSADE.blech, { skip: 'k' });
      G.rect(x, 1.1, 0.1, 4.5, 2.2, DECKE.blech);
      if (!lod) for (let i = 1; i < 8; i++) F.box(x - 2.25 + i * 0.5625, 1.1, 0.1, 0.05, 2.2, 0.05, FASSADE.blech, { skip: 'k' });
    }
    if (!lod) for (const x of [-11.7, -5.9, 0.6, 2.4]) F.extrude([[x - 0.22, 0.45], [x + 0.22, 0.45], [x, 0.8]], 0, 0.12, FASSADE.zink);
  });
  F.box(0.9, 8.9, zo - 1.9, 0.8, 0.75, 0.8, FASSADE.stahl, { skip: 'b' });
  b.dach(() => b.gable(0.9, 9.65, zo - 1.9, 0.8, 0.8, 0.35, DECKE.kupfer, { axis: 'z', og: 0.12, oe: 0.12, giebel: FASSADE.stahl }));
  // Seiten: rechts die hohen Fenster und darüber die mit den Klappläden
  for (const s of [-1, 1]) {
    b.at(s > 0 ? k1 : k0, 0, (zk + hinten) / 2, (s * Math.PI) / 2, () => {
      for (let i = 0; i < 4; i++) kreuzfenster(b, (i - 1.5) * 1.65, 3.35, 0.95, 1.8, 2, [0.62, 1.2], FASSADE.stahl, { rand: 0.05, licht: b.brennt(i, 8 + s) });
      for (const q of [-0.36, 0.36]) kreuzfenster(b, -s * 2.75 + q, 1.15, 0.5, 0.95, 1, [], FASSADE.stahl, { rand: 0.05 });
    });
    b.at(s > 0 ? k1 - 0.2 : k0 + 0.2, 0, (zo + hinten) / 2, (s * Math.PI) / 2, () => {
      for (const x of [-1.9, 0, 1.9]) {
        kreuzfenster(b, x, 5.98, 0.7, 0.9, 2, [0.45], FASSADE.stahl, { rand: 0.05, licht: b.brennt(x, 9 + s) });
        if (!lod) for (const q of [-1, 1]) F.box(x + q * 0.58, 5.95, 0.03, 0.36, 0.96, 0.06, FASSADE.nebel, { skip: 'k' });
      }
    });
  }

  // Theaterplatz: Terrasse aus Sichtbeton mit der Glaswand des Foyers, rechts die breite Treppe, darauf zwei Kandelaber
  const [t0, t1, t2] = [k1 - 0.1, 14.6, 21.2];
  const zt = -3.6;
  F.box((t0 + t2) / 2, 0, (zt - 17) / 2, t2 - t0, boden, zt + 17, beton, { skip: 'b' });
  F.box((t0 + t1) / 2, boden - 0.5, zt + 0.5, t1 - t0, 0.7, 1.4, beton);
  b.at(0, 0, zt, 0, () => {
    G.rect((t0 + t1) / 2, 0.2, 0.03, t1 - t0 - 0.6, boden - 0.8, P.glassDark, { licht: 1 });
    for (let i = 0; i <= 5; i++) F.box(t0 + 0.35 + (i * (t1 - t0 - 0.7)) / 5, 0, 0.1, 0.12, boden - 0.5, 0.2, kante, { skip: 'tb' });
    F.box((t0 + t1) / 2, 0, 0.12, t1 - t0 - 0.2, 0.22, 0.3, beton, { skip: 'b' });
  });
  F.box((k1 + t1) / 2, 0, zt / 2 - 0.1, t1 - k1, 0.09, -zt - 0.2, FASSADE.kiesel, { skip: 'b' }); // gepflasterter Vorplatz
  const stufen = lod ? 4 : 10;
  for (let i = 0; i < stufen; i++) {
    const [h, t] = [boden / stufen, (-zt - 0.3) / stufen];
    F.box((t1 + t2) / 2, i ? i * h - 0.02 : 0, (zt - 0.3 - i * t) / 2, t2 - t1 - 0.7, h + (i ? 0.02 : 0), -zt - 0.3 - i * t, i % 2 ? beton : mix(beton, FASSADE.kiesel, 0.6), { skip: 'bk' });
  }
  for (const x of [t1 + 0.16, t2 - 0.16]) {
    b.at(x, 0, 0, -Math.PI / 2, () => F.extrude([[-0.2, 0], [-0.2, 0.75], [zt + 0.2, boden + 0.75], [zt - 0.2, boden + 0.75], [zt - 0.2, 0]], -0.17, 0.17, beton));
  }
  if (!lod) for (const x of [t1 + 0.55, (t1 + t2) / 2, t2 - 0.55]) {
    F.rod([x, 0.95, -0.35], [x, boden + 0.95, zt - 0.05], 0.035, FASSADE.stahl, { seg: 4, caps: true });
    for (const q of [0.06, 0.36, 0.66, 0.96]) F.box(x, q * boden, -0.35 + q * (zt + 0.3), 0.05, 0.98, 0.05, FASSADE.stahl, { skip: 'b' });
  }
  // Geländer der Terrasse
  F.box((t0 + t1) / 2, boden + 0.86, zt + 1.1, t1 - t0, 0.06, 0.06, FASSADE.stahl);
  for (let i = 0; i <= (lod ? 3 : 10); i++) F.box(t0 + 0.1 + (i * (t1 - t0 - 0.2)) / (lod ? 3 : 10), boden + 0.2, zt + 1.1, 0.05, 0.68, 0.05, FASSADE.stahl, { skip: 'b' });
  for (const x of [15.6, 20.1]) kandelaber(b, x, boden, zt - 0.9);
}), BASEL.wand, BASEL.dunkel, BASEL.russ, BASEL.sockel);

/** Bogenlauf mit rundem Bogen, unten offen. */
function bogenlauf0(x, w, h, wi, hi, n) {
  const [a, i] = [arch(x, w, 0, h, n), arch(x, wi, 0, hi, n)];
  return [...a.slice(1), a[0], i[0], ...i.slice(1).reverse()];
}

/** Turmuhr: blaues Blatt im dunklen Stein, goldener Ring mit zwölf Strichen und goldene Zeiger. */
function blaueUhr(b, x, y, r) {
  const { G, lod } = b;
  const seg = lod ? 10 : 20;
  G.disc(x, y, 0.02, r, P.gold, { seg });
  G.disc(x, y, 0.035, r * 0.93, mix(P.signBlue, FASSADE.zink, 0.25), { seg });
  G.disc(x, y, 0.05, r * 0.56, mix(P.signBlue, DUNKEL, 0.5), { seg });
  if (lod) return;
  for (let i = 0; i < 12; i++) b.xf([x, y, 0.055], [0, 0, (i * TAU) / 12], 1, () => G.rect(0, r * 0.62, 0, r * 0.08, r * 0.24, P.gold));
  for (const [a, l] of [[0.9, 0.42], [-1.9, 0.7]]) b.xf([x, y, 0.07], [0, 0, a], 1, () => G.rect(0, 0, 0, r * 0.09, r * l, P.gold));
}

/** Schwarzer Kandelaber mit vier Laternen um eine höhere. */
function kandelaber(b, x, y, z) {
  const { F, G, lod } = b;
  b.at(x, y, z, 0, () => {
    F.cyl(0, 0, 0, 0.24, 0.13, 0.5, P.ink, { seg: 8 });
    F.cyl(0, 0.5, 0, 0.09, 0.07, 1.9, P.ink, { seg: 6 });
    F.cyl(0, 2.3, 0, 0.2, 0.2, 0.12, P.ink, { seg: 6, bottom: true });
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 4;
      const [lx, lz, ly] = i < 4 ? [Math.sin(a) * 0.55, Math.cos(a) * 0.55, 2.45] : [0, 0, 2.95];
      if (i < 4) F.rod([0, 2.3, 0], [lx, 2.42, lz], 0.05, P.ink, { seg: 4 });
      else F.cyl(0, 2.4, 0, 0.05, 0.05, 0.56, P.ink, { seg: 4 });
      G.frust(lx, ly, lz, 0.2, 0.2, 0.32, 0.32, 0.42, FASSADE.licht, { licht: 1 });
      F.frust(lx, ly + 0.42, lz, 0.4, 0.4, 0.08, 0.08, lod ? 0.16 : 0.2, P.ink);
    }
  });
}
