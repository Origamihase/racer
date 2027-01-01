// Bauwerke, die in echt an dem Platz stehen, dessen Brunnen das Spiel schon hat: das Fraumünster in Zürich, der
// Schlossturm mit St. Lambertus in Düsseldorf und die Kolonnaden mit dem Papstpalast am Petersplatz.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, klinker, quader } from './ortsbild-bau.js';
import { arch, archWin } from './haus-bau.js';
import { loft, ngon } from './wahrzeichen-formen.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';
import { bogenlauf, DUNKEL, fiale, loch, masswerk, strebepfeiler } from './ortsbild-grossstadt.js';

const TAU = Math.PI * 2;

/** Pultdach über x0 bis x1: hinten an der Wand bei z1 in Höhe y1, vorn an der Traufe bei z0 in Höhe y0, dazu die Wände darunter. */
export function pultdach(b, x0, x1, z0, y0, z1, y1, wand, dach) {
  // In der gedrehten Ebene zeigt die erste Achse zur Straße, die zweite nach oben
  b.at(0, 0, 0, -Math.PI / 2, () => {
    b.F.extrude([[z1, 0], [z0, 0], [z0, y0], [z1, y1]], -x1, -x0, wand, { g: [0.9, 1.04] });
    b.dach(() => b.F.extrude([[z1, y1 - 0.02], [z0 + 0.35, y0 - 0.2], [z0 + 0.35, y0 + 0.02], [z1, y1 + 0.2]], -x1 - 0.06, -x0 + 0.06, dach));
  });
}

/** Gebogene Dachhaut über einem Rundbogen: außen w breit ab Höhe y, dick stark, unten offen. */
export function bogenrand(w, y, dick, n) {
  const lauf = r => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI) * r, y + Math.sin((i / n) * Math.PI) * r]);
  return [...lauf(w / 2 + dick), ...lauf(w / 2).reverse()];
}

/** Turmuhr aus einem schwarzen Ring mit goldenen Rändern, Strichen und Zeigern. In der Mitte sieht man den Stein. */
export function ringUhr(b, x, y, r, stein) {
  const { G, lod } = b;
  const seg = lod ? 10 : 24;
  for (const [i, [f, farbe]] of [[1, P.gold], [0.95, P.ink], [0.62, P.gold], [0.58, stein]].entries()) G.disc(x, y, 0.04 + i * 0.015, r * f, farbe, { seg });
  if (lod) return;
  for (let i = 0; i < 12; i++) b.xf([x, y, 0.095], [0, 0, (i * TAU) / 12], 1, () => G.rect(0, r * 0.67, 0, r * (i % 3 ? 0.09 : 0.15), r * 0.22, P.gold));
  for (const [a, l] of [[2.2, 0.62], [1.95, 0.4], [-1.05, 0.34]]) b.xf([x, y, 0.105], [0, 0, a], 1, () => G.rect(0, 0, 0, r * 0.08, r * l, P.gold));
  G.disc(x, y, 0.11, r * 0.09, P.gold, { seg: 8 });
}

/** Ziffern aus geraden Strichen, Höhe h. Striche: oben, Mitte, unten, dann links oben, rechts oben, links unten, rechts unten. */
const STRICHE = { 1: '0000101', 2: '1110110', 3: '1110101', 7: '1000101' };
function ziffern(b, text, x, y, h, farbe) {
  const [w, t] = [h * 0.5, h * 0.13];
  for (const [i, zahl] of [...text].entries()) {
    const m = x + (i - (text.length - 1) / 2) * h * 0.85;
    for (const [k, an] of [...STRICHE[zahl]].entries()) {
      if (an === '0') continue;
      if (k < 3) b.G.rect(m, y + [h - t, (h - t) / 2, 0][k], 0.03, w, t, farbe);
      else b.G.rect(m + (k % 2 ? -1 : 1) * (w - t) / 2, y + (k < 5 ? h / 2 : 0), 0.035, t, h / 2, farbe);
    }
  }
}

// Zürich, das Fraumünster von Norden, wie man es am Brunnen auf dem Münsterhof sieht: links der schlanke Turm mit der grünen Nadel aus
// Kupfer, daneben die Stirn des Querhauses mit dem hohen Fenster, rechts das Langhaus mit Obergaden, Seitenschiff und Strebepfeilern.
// Das Münster ist etwa halb so groß wie in echt, der Chor zur Limmat und die Seite zum Kreuzgang fehlen.
const ZUERICH = { stein: FASSADE.kalk, turm: FASSADE.muschel, hell: FASSADE.duene, gesims: STEIN.bruch, dach: mix(DECKE.pech, FASSADE.nussbaum, 0.4), kupfer: mix(P.awning[2], P.water, 0.6), holz: HOLZ.braun };
export const fraumuensterZuerich = quader(bauwerk(35.6, 13.4, 40.3, b => {
  const { F, G, lod } = b;
  const { stein, turm, hell, gesims, dach, kupfer, holz } = ZUERICH;
  const zug = { g: [0.88, 1.05] };
  const n = lod ? 4 : 10;

  // Anbau östlich am Turm mit dem Bogenfenster zur Limmat
  pultdach(b, -17.5, -14.6, -1.95, 3.3, -6.1, 4.9, stein, dach);
  b.at(-17.5, 0, -3.9, -Math.PI / 2, () => masswerk(b, 0, 0.7, 1.7, 2.5, 3, gesims));
  b.at(-16, 0, -1.95, 0, () => archWin(b, 0, 0.9, 0.5, 1.9, { pointed: true, frame: hell, pane: P.petrol, cross: 0 }));

  // Der Turm: glatte Wände mit zwei Gurten, oben auf jeder Seite ein Schallfenster und die Uhr im geschweiften Giebel
  const [xt, zt, bt, traufe] = [-12.4, -3.9, 4.7, 18.4];
  b.at(xt, 0, zt, 0, () => {
    F.box(0, 0, 0, bt, 13.4, bt, turm, { ...zug, skip: 'tb' });
    F.box(0, 13.4, 0, bt - 0.16, traufe - 13.4, bt - 0.16, turm, { skip: 'tb' });
    for (const y of [9.2, 13.3]) F.box(0, y, 0, bt + 0.26, 0.24, bt + 0.26, gesims);
    // Kupfer: zwei gekreuzte Dächer hinter den vier Giebeln, vier Eckpfosten und darüber die achteckige Nadel
    const rand = [[2.42, 0], [1.72, 1.2], [1.05, 2.45], [0.45, 3.6], [0, 4.6]];
    const giebel = (f, u = traufe) => [...rand.map(([x, y]) => [x * f, u + y * f]), ...rand.slice(0, -1).map(([x, y]) => [-x * f, u + y * f]).reverse()];
    rundum(b, 4, bt / 2 - 0.08, () => {
      b.dach(() => F.extrude(giebel(1), -bt / 2, 0.02, kupfer, { caps: 'f' }));
      F.extrude(giebel(0.9, traufe + 0.03), 0, 0.09, turm, { caps: 'f' });
      masswerk(b, 0, 14.5, 1.15, 2.75, 2, hell, 0.14);
      b.at(0, 0, 0.09, 0, () => ringUhr(b, 0, traufe + 0.85, 1.5, turm));
      if (!lod) for (const [s, zahl] of [[-1, '17'], [1, '32']]) ziffern(b, zahl, s * 1.45, 17.15, 0.42, P.gold);
      if (!lod) b.at(0, 0, 0.08, 0, () => { for (const y of [5.4, 11.2]) loch(b, 0, y, 0.24, 1); }); // (unten ist der Turm auf jeder Seite 8 cm dicker)
    });
    for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) {
      b.dach(() => F.frust(x, traufe - 0.1, z, 1.1, 1.1, 0.5, 0.5, 4.75, kupfer, { skip: 'b' }));
      G.box(x, traufe + 4.6, z, 0.07, 1, 0.07, P.gold);
      G.ball(x, traufe + 5.6, z, 0.15, P.gold, { ws: 6, hs: 4 });
      // die kleinen Drachen aus Kupfer an den Ecken, durch die früher das Regenwasser lief
      if (!lod) F.rod([x * 1.1, traufe, z * 1.1], [x * 1.55, traufe - 0.15, z * 1.55], 0.16, kupfer, { seg: 4, caps: 'end' });
    }
    b.dach(() => loft(F, [[2.05, 20], [1.7, 21.6], [1.48, 23.2], [1.18, 26.6], [0.88, 29.6], [0.6, 32.6], [0.34, 35.4], [0.13, 37.8], [0.05, 38.8]].map(([r, y]) => [achteck(r), y]), kupfer));
    G.ball(0, 38.35, 0, 0.17, P.gold, { ws: 6, hs: 4 });
    G.ball(0, 39, 0, 0.31, P.gold, { ws: 8, hs: 6 });
    G.box(0, 39.2, 0, 0.06, 0.9, 0.06, P.gold);
    G.box(0.1, 39.75, 0, 0.62, 0.32, 0.05, P.gold);
  });

  // Querhaus: ein Block mit gewalmtem Ziegeldach, in der Stirn das hohe Fenster, darunter das Vordach aus Blech und die Pforte
  const [xq, bq, zq, hq] = [-6.25, 7.6, -0.95, 9.7];
  F.box(xq, 0, (zq - 12.6) / 2, bq, hq, zq + 12.6, stein, { ...zug, skip: 'tb' });
  F.box(xq, hq - 0.05, (zq - 12.6) / 2, bq + 0.3, 0.22, zq + 12.9, gesims);
  b.dach(() => F.frust(xq, hq + 0.16, (zq - 12.6) / 2, bq + 0.7, zq + 13.2, 0.3, 5.4, 4.4, dach, { g: [0.8, 1.1] }));
  b.at(xq, 0, zq, 0, () => {
    masswerk(b, -0.2, 4.3, 1.5, 4.5, 3, hell, 0.2);
    for (const s of [-1, 1]) b.at(s * (bq / 2 - 0.35), 0, 0, 0, () => strebepfeiler(b, [[0.9, 0], [0.9, 4], [0.55, 4.7], [0.55, 6.2], [0, 7.2]], 0.72, stein));
    F.extrude([[-3.3, 0], [0.33, 0], [0.33, 0.4], [-3.3, 0.4]], 0, 0.12, gesims, { caps: 'f' }); // (bis an die Pforte)
    b.at(0, 0, 0, -Math.PI / 2, () => F.extrude([[0, 4.15], [1, 3.45], [1, 3.55], [0, 4.28]], -2.6, 3.35, DECKE.blech));
    F.extrude(arch(1.15, 1.7, 0, 2.95, n, true), 0, 0.1, hell, { caps: 'f' });
    b.at(0, 0, 0.09, 0, () => loch(b, 1.15, 0, 1.25, 2.6, true, holz));
    loch(b, -0.7, 1.5, 0.6, 1.15);
    // Zackenfries unter der Traufe
    if (!lod) for (let i = 0; i < 17; i++) F.box((i - 8) * 0.44, hq - 0.42, 0.06, 0.2, 0.34, 0.12, hell, { skip: 'k' });
  });
  // die Westwand des Querhauses bis zum Seitenschiff
  if (!lod) b.at(xq + bq / 2, 0, zq, Math.PI / 2, () => { for (let i = 0; i < 12; i++) F.box(0.35 + i * 0.44, hq - 0.42, 0.06, 0.2, 0.34, 0.12, hell, { skip: 'k' }); });

  // Langhaus: Obergaden und Seitenschiff mit je sechs Fenstern, dazwischen Strebepfeiler
  const [x0, x1, zo, hinten, zs] = [-2.45, 17.05, -6.4, -12.8, -2.6];
  const [l, xm, zm, hn] = [x1 - x0, (x0 + x1) / 2, (zo + hinten) / 2, 9.5];
  F.box(xm, 0, zm, l, hn + 0.04, zo - hinten, stein, { ...zug, skip: 'tb' });
  F.box(xm, hn - 0.32, zm, l + 0.1, 0.24, zo - hinten + 0.24, gesims); // (endet in der Dachplatte)
  b.gable(xm, hn + 0.04, zm, l, zo - hinten, 4.1, dach, { axis: 'x', og: 0.1, oe: 0.4, giebel: stein });
  pultdach(b, x0, x1, zs, 5, zo, 7, stein, dach);
  const dx = l / 6;
  for (let i = 0; i < 6; i++) {
    const x = x0 + (i + 0.5) * dx;
    b.at(x, 0, zo, 0, () => masswerk(b, 0, 7.25, 1, 1.95, 2, hell, 0.12));
    b.at(x, 0, zs, 0, () => masswerk(b, 0, 2.35, 0.86, 2.3, 2, hell, 0.12));
    if (i) {
      b.at(x0 + i * dx, 0, zo, 0, () => strebepfeiler(b, [[0.62, 6.6], [0.62, 8.4], [0, 9.1]], 0.5, stein));
      b.at(x0 + i * dx, 0, zs, 0, () => {
        strebepfeiler(b, [[1, 0], [1, 3.6], [0.32, 4.7], [0, 4.75]], 0.62, stein);
        if (!lod) b.at(0, 0, 1, 0, () => F.extrude([[-0.36, 3.5], [0.36, 3.5], [0, 4.25]], -0.3, 0.04, hell));
      });
    }
  }
  // Portal unter dem dritten Fenster, Tür unter dem sechsten
  b.at(x0 + 2.36 * dx, 0, zs, 0, () => {
    F.extrude(bogenlauf(0, 1.5, 2.25, 1.02, 1.98, n), 0, 0.12, hell, { caps: 'f' });
    b.at(0, 0, 0.02, 0, () => loch(b, 0, 0, 1.04, 2, true));
  });
  b.at(x0 + 5.3 * dx, 0, zs, 0, () => { F.box(0, 0, 0.08, 1.2, 2.1, 0.16, hell, { skip: 'bk' }); F.rect(0, 0, 0.18, 0.8, 1.85, DUNKEL); });
  // am Ende des Seitenschiffs die hohe Fiale, dahinter die Westwand mit Fenster und Vierpass
  b.at(x1 - 0.45, 0, zs + 0.45, 0, () => {
    F.box(0, 0, 0, 0.9, 4.4, 0.9, stein, { skip: 'b' });
    F.frust(0, 4.4, 0, 0.98, 0.98, 0.5, 0.5, 0.45, hell);
    fiale(b, 0, 4.8, 0, 0.5, 4, hell);
    if (!lod) for (const y of [7, 7.9]) F.box(0, y, 0, 0.66, 0.12, 0.66, gesims);
  });
  b.at(x1, 0, zm, Math.PI / 2, () => {
    masswerk(b, 0, 4.4, 2.4, 5.2, 4, hell, 0.22);
    b.at(0, 0, 0, 0, () => { for (const [x, y] of [[-0.24, 11.4], [0.24, 11.4], [0, 11.64], [0, 11.16]]) G.disc(x, y, 0.03, 0.24, DUNKEL, { seg: 8 }); });
  });
}), ZUERICH.stein, ZUERICH.turm);

// Düsseldorf, der Burgplatz: rechts der runde Schlossturm mit seinem achteckigen Aufbau und der Laube aus rotem Sandstein, dahinter links
// St. Lambertus mit dem gedrehten Helm, davor die Häuser an der Rheinseite. Der Schlossturm hat etwa zwei Drittel seiner echten
// Größe, der Kirchturm die Hälfte wie die übrigen Kirchen. Das Kirchenschiff liegt wie auf dem Foto hinter den Häusern und fehlt.
const DUESSELDORF = { creme: FASSADE.creme, sockel: FASSADE.kalk, rot: DECKE.braun, dach: DECKE.pech, ziegel: FASSADE.klinker, rosa: STEIN.rotsand, patina: DECKE.blechgruen, tuff: DECKE.schindel, schiefer: P.darkMetal };
export const schlossturmDuesseldorf = klinker(bruchstein(quader(bauwerk(31, 16.7, 37.6, b => {
  const { F, G, lod } = b;
  const { creme, sockel, rot, dach, ziegel, rosa, patina, tuff, schiefer } = DUESSELDORF;
  const seg = lod ? 14 : 32;

  // Der Schlossturm: unten rund mit drei Gurten, darüber das Achteck mit Dreiviertelsäulen an den Ecken und die Laube mit den Bogenfenstern
  b.at(9.4, 0, -6.3, 0, () => {
    const R = 4.35;
    F.lathe(0, 0, 0, [[R + 0.12, 0], [R + 0.06, 1.35], [R, 1.45]], sockel, { seg, top: false });
    F.lathe(0, 1.4, 0, [[R, 0], [R - 0.06, 10.9]], creme, { seg, top: false });
    const ring = (y, h, vor, farbe) => F.lathe(0, y, 0, [[R - 0.1, 0], [R + vor, 0.02], [R + vor, h], [R - 0.1, h + 0.12]], farbe, { seg, top: false });
    ring(4.35, 0.16, 0.12, mix(rot, sockel, 0.5));
    ring(8.15, 0.16, 0.12, mix(rot, sockel, 0.5));
    if (!lod) for (const y of [7.75, 11.45]) ring(y, 0.08, 0.03, P.field[1]);
    ring(11.75, 0.2, 0.2, rot);
    F.lathe(0, 12.05, 0, [[R - 0.1, 0], [R + 0.36, 0], [R + 0.36, 0.2], [R - 0.3, 0.5]], rot, { seg, top: false });
    // kleine Fenster über dem Sockel, gerahmte Fenster zum Rhein
    for (const a of [-0.35, 0.95]) b.at(0, 0, 0, a, () => b.at(0, 0, R + 0.01, 0, () => { F.box(0, 1.75, 0, 0.42, 0.62, 0.1, rot, { skip: 'k' }); F.rect(0, 1.83, 0.06, 0.26, 0.46, DUNKEL); }));
    for (const y of [4.6, 8.4]) b.at(0, 0, 0, -1.45, () => b.at(0, 0, R - 0.05, 0, () => { F.box(0, y, 0.04, 1.4, 2.2, 0.24, rot, { skip: 'k' }); b.at(0, 0, 0.17, 0, () => b.win(0, y + 0.2, 0.8, 1.6, { frame: rot, cross: 1, sill: false })); }));
    // die lange Fahne des Museums, ohne Schrift
    b.at(0, 0, 0, -0.62, () => { F.box(0, 4.7, R + 0.55, 0.6, 5.1, 0.05, P.darkMetal); for (const y of [4.75, 9.72]) F.box(0, y, R + 0.25, 0.05, 0.05, 0.7, DUNKEL); });

    // Vorbau am Eingang: vier Säulen mit Gebälk und Balustrade, darüber das große gerahmte Fenster
    b.at(0, 0, 0, 0.6, () => {
      const v = R + 1.25;
      // (alles reicht bis in den runden Turm: Neben der Mitte liegt seine Wand bis zu 70 cm weiter hinten)
      F.box(0, 0, R + 0.5, 4.5, 0.18, 2.3, sockel, { skip: 'b' });
      F.box(0, 0.1, R - 0.2, 4, 3.7, 0.9, rot, { skip: 'k' });
      F.rect(0, 0.18, R + 0.26, 1.25, 2.75, DUNKEL);
      for (const x of [-1.87, -1.2, 1.2, 1.87]) {
        F.cyl(x, 0.42, v, 0.24, 0.2, 3.05, rot, { seg: lod ? 6 : 10, top: false });
        F.box(x, 0.18, v, 0.58, 0.26, 0.58, rot, { skip: 'b' });
        F.box(x, 3.45, v, 0.52, 0.2, 0.52, rot);
      }
      F.box(0, 3.62, R + 0.4, 4.35, 0.62, 2.2, rot);
      F.box(0, 4.22, R + 0.445, 4.7, 0.16, 2.4, rot);
      F.box(0, 4.38, v + 0.12, 4.4, lod ? 0.7 : 0.14, 0.2, rot, { skip: 'b' });
      if (!lod) {
        F.box(0, 4.94, v + 0.12, 4.4, 0.14, 0.24, rot);
        for (let i = 0; i < 9; i++) F.box((i - 4) * 0.5, 4.52, v + 0.12, i % 4 ? 0.14 : 0.42, 0.42, 0.14, rot, { skip: 'tb' });
      }
      for (const s of [-1, 1]) F.box(s * 2.1, 4.38, R + 0.35, 0.18, 0.7, 1.9, rot, { skip: 'b' });
      F.box(0, 4.3, R - 0.03, 2.3, 3, 0.4, rot, { skip: 'k' });
      F.box(0, 7.3, R + 0.1, 2.7, 0.2, 0.6, rot);
      b.at(0, 0, R + 0.18, 0, () => b.win(0, 5.1, 1.05, 1.9, { frame: DUNKEL, cross: 1, sill: false, licht: b.brennt(0, 5) }));
    });

    // Achteck
    const r = 4.5;
    const kranz = (y, h, mehr, farbe) => loft(F, [[achteck(r + mehr), y], [achteck(r + mehr), y + h]], farbe, { bottom: true });
    loft(F, [[achteck(r), 12.3], [achteck(r), 16.7]], creme, { top: false });
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * TAU) / 8;
      F.cyl(Math.sin(a) * (r - 0.08), 12.3, Math.cos(a) * (r - 0.08), 0.24, 0.22, 2.7, creme, { seg: lod ? 5 : 8, top: false });
      F.box(Math.sin(a) * (r - 0.3), 16.6, Math.cos(a) * (r - 0.3), 0.5, 2.8, 0.5, rot, { skip: 'tb' });
    }
    kranz(15, 0.24, 0.26, rot);
    kranz(15.68, 0.2, 0.36, rot);
    kranz(16.62, 0.12, 0.1, creme);
    rundum(b, 8, r * FLACH, i => {
      if (!lod) {
        // gezackter Rand unter dem Gesims und die kleinen Luken
        for (let j = 0; j < 5; j++) F.box((j - 2) * 0.62, 14.8, 0.06, 0.26, 0.22, 0.12, rot, { skip: 'kt' });
        for (const [x, y] of [[i % 2 ? 0.7 : 0.1, 13.95], [i % 2 ? -0.8 : -0.1, 12.75]]) { F.box(x, y, 0.02, 0.34, 0.46, 0.08, rot, { skip: 'k' }); F.rect(x, y + 0.07, 0.07, 0.2, 0.32, DUNKEL); }
      }
      // Laube: je zwei Bogenfenster in rotem Sandstein, darüber der helle Fries
      b.at(0, 0, -0.22, 0, () => {
        for (const s of [-1, 1]) archWin(b, s * 0.68, 16.95, 1, 2, { frame: mix(rot, P.chalk, 0.12), pane: P.glassDark, fw: 0.14, licht: b.brennt(s, 17 + i) });
        F.box(0, 16.74, 0.1, 0.24, 1.5, 0.2, rot, { skip: 'kb' });
        F.box(0, 19.4, 0.04, 2.6, 0.38, 0.12, creme, { skip: 'k' });
      });
    });
    loft(F, [[achteck(r - 0.25), 16.7], [achteck(r - 0.25), 19.9]], rot, { top: false });
    kranz(19.86, 0.2, 0.2, rot);
    b.dach(() => loft(F, [[achteck(r + 0.5), 20.02], [achteck(r + 0.56), 20.14], [achteck(0.08), 22]], dach, { bottom: true }));
    // Wetterfahne: der Bläser mit seiner langen Trompete
    const fahne = DECKE.kupfer;
    F.cyl(0, 21.9, 0, 0.05, 0.04, 1.5, DUNKEL, { seg: 5 });
    F.box(-0.12, 22.7, 0, 0.3, 0.75, 0.06, fahne);
    F.box(-0.42, 22.95, 0.01, 0.55, 0.3, 0.05, fahne);
    F.ball(0, 23.55, 0, 0.13, fahne, { ws: 6, hs: 4 });
    F.rod([0.05, 23.5, 0], [1.05, 23.95, 0], 0.07, fahne, { seg: 4 });
  });

  // St. Lambertus: Turm aus Tuff und Backstein mit Blendfeldern, darauf der schiefergraue Helm, der sich nach oben um seine Achse dreht
  b.at(-7.7, 0, -13.9, 0, () => {
    const [w, h] = [5.2, 19.6];
    F.box(0, 0, 0, w, h, w, tuff, { g: [0.85, 1.05], skip: 'tb' });
    for (const y of [8, 13.6, 18.9]) F.box(0, y, 0, w + 0.24, 0.24, w + 0.24, mix(tuff, DUNKEL, 0.3));
    F.box(0, h - 0.2, 0, w + 0.5, 0.3, w + 0.5, schiefer);
    rundum(b, 4, w / 2, () => {
      for (const s of [-1, 1]) {
        archWin(b, s * 1.05, 15.1, 0.9, 2.6, { frame: mix(tuff, P.stone, 0.4), pane: DUNKEL, cross: 0, fw: 0.16 });
        if (!lod) G.rect(s * 1.05, 15.1, 0.03, 0.12, 2, tuff);
        F.box(s * 2.42, 0, 0.05, 0.36, h - 0.3, 0.12, mix(tuff, DUNKEL, 0.35), { skip: 'kb' });
        for (const y of [8.7]) loch(b, s * 1.05, y, 1.1, 4.4, false, mix(tuff, DUNKEL, 0.22));
      }
      // Zifferblatt am Fuß des Helms unter einem kleinen Giebel
      F.extrude([[-1.25, h], [1.25, h], [1.25, h + 1.9], [0, h + 3.1], [-1.25, h + 1.9]], -1.6, 0.02, schiefer);
      b.at(0, 0, 0.03, 0, () => ringUhr(b, 0, h + 1.35, 0.95, P.ink));
    });
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const eck = f => ngon(8, f, TAU / 16, 0, 0, x * (w / 2 - 0.35), z * (w / 2 - 0.35));
      loft(F, [[eck(0.55), h - 0.1], [eck(0.55), h + 1.9]], schiefer, { top: false });
      loft(F, [[eck(0.66), h + 1.85], [eck(0.03), h + 4.6]], schiefer, { bottom: true });
    }
    // Jeder Ring steht gegen den darunter um ein paar Grad verdreht, die Mitte weicht ein wenig aus
    const helm = [[2.75, 0.1, 0], [2.2, 2.6, 0.1], [1.75, 5.2, 0.28], [1.36, 7.8, 0.5], [1.02, 10.2, 0.72], [0.8, 12, 0.88]];
    b.dach(() => loft(F, helm.map(([r, y, a]) => [ngon(8, r, TAU / 16 + a, 0, 0, 0.32 * Math.sin((y / 12) * Math.PI), 0), h + y]), schiefer, { top: false }));
    b.dach(() => loft(F, [[ngon(8, 0.8, TAU / 16 + 0.88), h + 12], [ngon(8, 0.42, TAU / 16 + 0.95), h + 13.6], [ngon(8, 0.16, TAU / 16 + 1), h + 15.4]], schiefer));
    if (!lod) for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4 + 0.5; F.frust(Math.sin(a) * 0.72, h + 11.2, Math.cos(a) * 0.72, 0.4, 0.4, 0.04, 0.04, 2.6, schiefer); }
    F.lathe(0, h + 15.2, 0, [[0.18, 0], [0.26, 0.3], [0.12, 0.8], [0.05, 1.2]], patina, { seg: 8 });
    F.box(0, h + 16.2, 0, 0.09, 1.75, 0.09, DUNKEL);
    F.box(0, h + 17.1, 0, 0.72, 0.09, 0.08, DUNKEL);
  });

  // Häuser davor: drei niedrige Giebel aus Backstein mit großen Fenstern
  for (const [i, [x, z]] of [[-13.45, -5.4], [-9.5, -6.2], [-5.6, -5.6]].entries()) {
    const [w, h] = [3.9 + (i % 2) * 0.1, 4.9 + (i % 2) * 0.35];
    F.box(x, 0, z - 2.7, w, h, 5.4, ziegel, { g: [0.88, 1.05], skip: 'tb' });
    b.gable(x, h, z - 2.7, w, 5.4, 1.35, dach, { axis: 'z', og: 0.12, oe: 0.12, giebel: ziegel, ridge: false });
    b.at(x, 0, z, 0, () => {
      if (i) b.win(0, 2.6, 2.4, 1.75, { frame: P.darkMetal, cross: 2, sill: false, licht: b.brennt(x, 2) });
      else for (const s of [-1, 1]) b.win(s * 0.9, 2.7, 0.9, 1.5, { frame: P.darkMetal, cross: 1, sill: false, licht: b.brennt(x + s, 2) });
      G.rect(0, 0.05, 0.03, 2.9, 1.95, P.glassDark, { licht: b.brennt(x, 0) });
      if (!lod) for (const s of [-1.45, -0.5, 0.5, 1.45]) F.box(s, 0.05, 0.05, 0.09, 1.95, 0.1, P.darkMetal, { skip: 'kb' });
    });
  }
  // das Haus mit dem weißen Erker und dem grünen Dach
  b.at(-0.5, 0, -6.3, 0, () => {
    const [w, h, t] = [6.1, 6.6, 5.6];
    F.box(0, 0, -t / 2, w, h + 0.1, t, rosa, { g: [0.88, 1.05], skip: 'tb' }); // (bis zum Fuß des Giebels, das Gesims endet darunter)
    F.box(0, h - 0.2, -t / 2, w + 0.3, 0.2, t + 0.3, P.chalk);
    b.gable(0, h + 0.1, -t / 2, w, t + 0.1, 3.1, patina, { axis: 'x', og: 0.15, oe: 0.2, giebel: rosa });
    for (let j = 0; j < 3; j++) for (const x of [-2.2, 2.2]) b.win(x, 0.45 + j * 2.1, 1.05, 1.4, { frame: P.chalk, cross: 1, sill: false, licht: b.brennt(x, j) });
    F.box(0, 0, 0.45, 2, 7.3, 1.1, P.chalk, { skip: 'bk' });
    F.extrude(arch(0, 2.3, 7.2, 1.35, lod ? 6 : 12), -1.4, 1.1, P.chalk);
    b.dach(() => F.extrude(bogenrand(2.5, 7.3, 0.12, lod ? 6 : 12), -1.6, 1.2, patina));
    b.at(0, 0, 1, 0, () => {
      for (let j = 0; j < 3; j++) b.win(0, 0.5 + j * 2.2, 1.4, 1.55, { frame: P.chalk, cross: 1, sill: false, licht: b.brennt(0, j) });
      b.at(0, 0, 0.1, 0, () => archWin(b, 0, 7.35, 1.3, 0.85, { frame: P.chalk, pane: P.glassDark, cross: 0 }));
    });
    if (!lod) for (let j = 1; j < 3; j++) F.box(0, j * 2.2 + 0.3, 1.2, 2, 0.1, 0.35, patina);
  });
}), DUESSELDORF.creme), DUESSELDORF.tuff), DUESSELDORF.ziegel, DUESSELDORF.rosa);

// Vatikanstadt, der Petersplatz vom Brunnen aus nach Norden: die geschwungenen Kolonnaden mit den Heiligen auf der Balustrade, darin der
// Mittelbau mit dem Wappen Alexanders VII., dahinter der Apostolische Palast mit seinen Fensterreihen. In echt stehen vier Säulenreihen
// hintereinander, hier zwei vor einer dunklen Wand. Von den Statuen steht wie in echt eine über jeder Säule.
const PETERSPLATZ = { travertin: FASSADE.duene, hell: FASSADE.creme, schatten: DECKE.holzschindel, putz: FASSADE.rosenstein, fries: P.maisfahne, dach: STEIN.bruch };
export const kolonnadenVatikan = bauwerk(42, 17, 20.6, b => {
  const { F, G, lod } = b;
  const { travertin, hell, schatten, putz, fries, dach } = PETERSPLATZ;
  // Alles steht auf Kreisen um einen Punkt weit vor dem Platz: Radius 44 ist die vordere Säulenreihe, größere Radien liegen dahinter
  const [R, zm, weit] = [44, 37.7, 0.49];
  const auf = (a, r, fn) => b.at(Math.sin(a) * r, 0, zm - Math.cos(a) * r, -a, fn);
  const rand = Math.sin(weit) * R; // beide Enden sind gerade abgeschnitten, sonst ragte die Rückseite seitlich hinaus
  /** Gebogenes Band zwischen zwei Radien, von y bis y + h. */
  const band = (r0, r1, y, h, farbe, [a0, a1] = [-weit, weit], opt) => {
    const n = Math.ceil(((a1 - a0) / weit) * (lod ? 5 : 11));
    const ende = (a, r) => (Math.abs(a) === weit ? Math.sign(a) * Math.asin(rand / r) : a);
    const lauf = r => Array.from({ length: n + 1 }, (_, i) => { const a = ende(a0, r) + ((ende(a1, r) - ende(a0, r)) * i) / n; return [Math.sin(a) * r, Math.cos(a) * r - zm]; });
    b.xf([0, y, 0], [-Math.PI / 2, 0, 0], 1, () => F.extrude([...lauf(r0), ...lauf(r1).reverse()], 0, h, farbe, opt));
  };
  const saeule = (x, z, unten, oben, fein) => {
    const h = oben - unten;
    F.cyl(x, unten + 0.3, z, 0.47, 0.4, h - 0.62, travertin, { seg: lod ? 6 : fein ? 12 : 8, top: false });
    F.box(x, unten, z, 1.12, 0.18, 1.12, hell, { skip: 'b' });
    if (lod || !fein) { F.box(x, oben - 0.36, z, 1, 0.36, 1, hell, { skip: 't' }); return; }
    F.cyl(x, unten + 0.18, z, 0.55, 0.48, 0.16, hell, { seg: 12, top: false });
    F.cyl(x, oben - 0.42, z, 0.42, 0.54, 0.2, hell, { seg: 12, bottom: true, top: false });
    F.box(x, oben - 0.22, z, 1.12, 0.22, 1.12, hell, { skip: 't' });
  };
  /** Heiliger auf seinem Sockel: jeder dreht sich ein wenig anders und hebt einen Arm. */
  const heiliger = (x, y, z, i) => b.at(x, y, z, ((i * 7) % 5 - 2) * 0.22, () => {
    const s = i % 2 ? 1 : -1;
    F.frust(0, 0, 0, 0.62, 0.52, 0.4, 0.32, 0.95, hell, { skip: 'b' });
    F.frust(0, 0.9, 0, 0.46, 0.36, 0.5, 0.3, 0.55, hell, { skip: 'b' });
    F.ball(0, 1.66, 0.02, 0.17, hell, { ws: 6, hs: 4 });
    if (lod) return;
    F.rod([s * 0.24, 1.36, 0], [s * 0.46, i % 3 ? 1.72 : 1.02, 0.2], 0.13, hell, { seg: 5, caps: 'end' });
    F.rod([-s * 0.24, 1.36, 0.02], [-s * 0.18, 0.92, 0.26], 0.13, hell, { seg: 5, caps: 'end' });
    F.rod([-0.2, 0.2, 0.2], [0.14, 1.1, 0.2], 0.12, travertin, { seg: 4 });
    if (i % 4 === 1) F.rod([s * 0.5, 0.5, 0.2], [s * 0.5, 2.15, 0.2], 0.05, hell, { seg: 4 });
  });

  // Der Mittelbau steht rechts, davor und daneben laufen die Säulen im gleichen Abstand weiter
  const [am, halb] = [0.285, 4.55 / R];
  const winkel = [];
  for (let i = 0; i < 12; i++) winkel.push(-weit + 0.012 + ((am - halb + weit - 0.012) * i) / 11);
  for (let i = 0; i < 3; i++) winkel.push(am + halb + ((weit - 0.012 - am - halb) * i) / 2);
  const [boden, oben, sims] = [0.3, 7.4, 9.1];
  band(R - 0.95, R + 6.2, 0, boden, travertin);
  band(R + 5.4, R + 6, boden - 0.05, oben - boden + 0.1, schatten);
  winkel.forEach((a, i) => auf(a, R, () => {
    saeule(0, 0, boden, oben, true);
    // Sockel auf der Balustrade mit dem Heiligen
    F.box(0, sims, 0.42, 0.72, 1.2, 0.62, travertin, { skip: 'b' });
    F.box(0, sims + 1.2, 0.42, 0.84, 0.12, 0.72, hell);
    heiliger(0, sims + 1.32, 0.42, i);
  }));
  // die zweite Säulenreihe, von der Straße aus zwischen den vorderen zu sehen
  if (!lod) for (const a of winkel) auf(Math.asin((Math.sin(a) * R) / (R + 2.7)), R + 2.7, () => saeule(0, 0, boden, oben, false));
  // Gebälk mit drei Streifen, darüber das Gesims
  band(R - 0.55, R + 6.1, oben, 0.62, travertin);
  band(R - 0.63, R + 6.05, oben + 0.62, 0.78, hell);
  band(R - 1.02, R + 6.2, oben + 1.4, 0.3, travertin);
  if (!lod) {
    const n = 110;
    for (let i = 0; i < n; i++) auf(-weit + ((i + 0.5) * 2 * weit) / n, R - 0.7, () => F.box(0, oben + 1.18, 0, 0.18, 0.22, 0.16, hell, { skip: 'kt' }));
  }
  // Balustrade: Docken nur im Vorbeifahren, von Weitem ein Band
  for (const [a0, a1] of [[-weit, am - 3.6 / R], [am + 3.6 / R, weit]]) {
    band(R - 0.58, R - 0.26, sims, lod ? 1.02 : 0.16, travertin, [a0, a1]);
    if (lod) continue;
    band(R - 0.6, R - 0.24, sims + 0.92, 0.14, hell, [a0, a1]);
    const n = Math.round(((a1 - a0) * R) / 0.34);
    for (let i = 0; i < n; i++) auf(a0 + ((a1 - a0) * (i + 0.5)) / n, R - 0.42, () => F.box(0, sims + 0.16, 0, 0.17, 0.76, 0.17, hell, { skip: 'tb' }));
  }

  // Mittelbau: zwei Säulenpaare vor dem Bogen, das Gebälk springt vor, darüber Inschrift und Wappen zwischen vier Heiligen
  auf(am, R, () => {
    const v = 0.95;
    F.box(0, 0, v - 0.1, 7.6, boden + 0.04, 2.2, travertin, { skip: 'b' });
    for (const x of [-2.95, -1.75, 1.75, 2.95]) {
      saeule(x, v, boden + 0.04, oben, true);
      if (!lod) saeule(x, -2.7, boden, oben, false);
    }
    F.box(0, oben, v - 0.35, 7.1, 1.42, 1.9, travertin);
    F.box(0, oben + 1.42, v - 0.3, 7.7, 0.34, 2.5, hell);
    F.box(0, sims + 0.06, v - 0.5, 6.9, 1.4, 1.7, travertin, { skip: 'b' });
    F.box(0, sims + 1.46, v - 0.5, 7.2, 0.16, 1.95, hell);
    if (!lod) for (let i = 0; i < 22; i++) if (![9, 13, 18].includes(i)) G.rect((i - 10.5) * 0.24, oben + 0.62, v + 0.61, i % 3 ? 0.13 : 0.06, 0.28, schatten);
    for (const [i, x] of [-2.95, -1.75, 1.75, 2.95].entries()) heiliger(x, sims + 1.62, v - 0.3, i + 3);
    // Wappen mit den Schlüsseln und der Tiara
    b.at(0, sims + 1.62, v - 0.3, 0, () => {
      F.box(0, 0, 0, 1.7, 0.25, 0.7, travertin, { skip: 'b' });
      F.extrude(Array.from({ length: lod ? 8 : 16 }, (_, i) => { const a = (i * TAU) / (lod ? 8 : 16); return [Math.cos(a) * 0.72, 1.2 + Math.sin(a) * 0.98]; }), -0.16, 0.2, hell);
      for (const s of [-1, 1]) {
        F.rod([s * 0.95, 0.35, 0.05], [-s * 0.62, 2.35, 0.05], 0.13, travertin, { seg: 5, caps: true });
        if (!lod) F.ball(s * 0.85, 0.9, 0.05, 0.3, hell, { ws: 6, hs: 4 });
      }
      F.lathe(0, 2.05, 0.05, [[0.3, 0], [0.42, 0.25], [0.36, 0.6], [0.14, 0.9], [0.02, 1]], hell, { seg: lod ? 6 : 10 });
      if (!lod) for (const [y, w] of [[0.55, 0.5], [0.95, 0.7], [1.35, 0.7]]) F.box(0, y, 0.2, w, 0.2, 0.1, travertin);
    });
  });

  // Der Apostolische Palast dahinter: verputzte Wand, helle Bänder, je zehn Fenster mit Giebel, darüber die kleinen Fenster und das Gesims
  const [xl, xr, zp, tief, hoch] = [-20.4, -2.6, -13.2, 3.7, 19];
  const [xw, wp] = [(xl + xr) / 2, xr - xl];
  F.box(xw, 0, zp - tief / 2, wp, hoch, tief, putz, { g: [0.94, 1.03], skip: 'tb' });
  b.at(xw, 0, zp, 0, () => b.sides(wp, tief, (w, seite) => {
    const n = seite === 'f' ? 10 : 2;
    for (const y of [12.1, 15.5]) F.box(0, y, 0.04, w - 0.02, 0.24, 0.12, hell, { skip: 'k' });
    F.box(0, hoch - 0.62, 0.05, w - 0.02, 0.3, 0.14, fries, { skip: 'k' });
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * (w - 0.7);
      for (const [y, k] of [[12.5, i % 2], [15.9, 1]]) {
        b.win(x, y, 0.66, 1.4, { frame: hell, cross: 1, sill: true, licht: b.brennt(x, y) });
        if (lod) { F.rect(x, y + 1.5, 0.05, 1.1, 0.26, hell); continue; }
        const g = k ? [[-0.6, 0], [0.6, 0], [0, 0.36]] : arch(0, 1.2, 0, 0.6, 6).map(([px, py]) => [px, py * 0.6]);
        F.extrude(g.map(([px, py]) => [x + px, y + 1.55 + py]), 0, 0.22, hell, { caps: 'f' });
        G.rect(x, y + 2.12, 0.03, 0.42, 0.34, DUNKEL);
      }
    }
    for (const s of [-1, 1]) for (let j = 0; j < (lod ? 0 : 12); j++) F.box(s * (w / 2 - (j % 2 ? 0.2 : 0.28)), 9.2 + j * 0.76, 0.03, j % 2 ? 0.4 : 0.56, 0.6, 0.1, hell, { skip: 'k' });
  }, 'frl'));
  F.box(xw, hoch - 0.3, zp - tief / 2, wp + 0.7, 0.3, tief + 0.7, hell);
  F.box(xw, hoch, zp - tief / 2, wp + 1.3, 0.3, tief + 1.3, travertin);
  b.dach(() => F.frust(xw, hoch + 0.3, zp - tief / 2, wp + 1, tief + 1, wp - 4, 0.4, 1.1, dach));
});
