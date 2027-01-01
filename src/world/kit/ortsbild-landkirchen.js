// Vier Kirchen nach ihren Fotos (#680, Runde 6): die blaue Marktkirche aus Holz in Clausthal, das Marienmünster in Dießen, St. Ursula in
// Auerswalde und die Bergkirche St. Michael in Büsingen. Bis zum 1.1.2027 standen dort Kirchenschiff und Turm aus dem Baukasten.
// Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BRUCHSTEIN, RINDE } from '../../curve.js';
import { DECKE, FASSADE, HAFEN, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch, clock } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { abs, cos, sin, max, min, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const acht = (r, x, z) => ngon(8, r / cos(PI / 8), PI / 8, 0, 0, x, z);
/** Viereck, dessen acht Punkte zu denen von acht passen. */
const vier = (r, x, z) => acht(1, 0, 0).map(([u, v]) => { const k = r / max(abs(u), abs(v)); return [x + u * k, z + v * k]; });

// ==== Marktkirche zum Heiligen Geist, Clausthal ===========================================================================================
const blau = mix(HAFEN.tuerkis, P.skyTop, 0.42);
const fuge = mix(HAFEN.tuerkis, P.ink, 0.22);
const zinkdach = mix(DECKE.blech, DECKE.schieferhell, 0.35);
const falz = mix(DECKE.blech, DECKE.schiefer, 0.6);
const grauholz = mix(HOLZ.schwarz, DECKE.zinn, 0.45);
const sockelstein = mix(STEIN.gelbsand, STEIN.bruch, 0.45);

/** Fenster aus weißen Sprossen, n Felder breit und m hoch. */
function sprossen(b, x, y, w, h, n, m) {
  const { F, G, lod } = b;
  F.box(x, y - 0.12, 0.02, w + 0.3, h + 0.24, 0.1, FASSADE.weiss, { skip: 'k', bottom: true });
  G.rect(x, y, 0.075, w, h, dunkel, { licht: b.brennt(x, y) });
  for (let i = 1; i < n; i++) F.rect(x - w / 2 + i * w / n, y, 0.085, n > 4 && i === n / 2 ? 0.2 : 0.07, h, FASSADE.weiss);
  if (!lod) for (let i = 1; i < m; i++) F.rect(x, y + i * h / m - 0.03, 0.09, w, 0.06, FASSADE.weiss);
}
/** Wand aus waagrechten Brettern: je Lage eine dunkle Fuge. */
function bretterwand(b, x, y0, y1, w, z, d) {
  b.F.box(x, y0, z - d / 2, w, y1 - y0, d, blau, { skip: 'b' });
  if (!b.lod) for (let y = y0 + 0.42; y < y1 - 0.1; y += 0.42) b.F.rect(x, y, z + 0.012, w, 0.035, fuge);
}
/** Gaube mit kleinem Satteldach, ihr Fenster bei z. */
function gaube(b, x, y, z, w = 1.05) {
  const { F } = b;
  F.box(x, y, z - 0.9, w, 1.05, 1.8, grauholz, { skip: 'b' });
  F.box(x, y + 0.28, z + 0.01, w * 0.66, 0.66, 0.06, FASSADE.weiss, { skip: 'k', bottom: true });
  if (!b.lod) { F.rect(x - w * 0.15, y + 0.33, z + 0.05, w * 0.24, 0.56, dunkel); F.rect(x + w * 0.15, y + 0.33, z + 0.05, w * 0.24, 0.56, dunkel); }
  b.dach(() => F.extrude([[x - w * 0.75, y + 0.98], [x + w * 0.75, y + 0.98], [x, y + 1.62]], z - 1.6, z + 0.2, zinkdach));
}
/** Bauchige Haube über einer offenen Laterne, oben die goldene Kugel mit der Fahne. */
function laterne(b, x, y, z, r, h) {
  const { F, lod } = b;
  F.lathe(x, y, z, [[r * 1.3, 0], [r * 1.14, 0.2], [r, 0.3]], zinkdach, { seg: 8, facet: true, a0: PI / 8, bottom: true });
  loft(F, [[acht(r * 0.72, x, z), y + 0.2], [acht(r * 0.72, x, z), y + h]], dunkel, { smooth: 2 });
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; F.box(x + sin(a) * r, y + 0.25, z + cos(a) * r, 0.34, h - 0.25, 0.34, grauholz, { skip: 'b' }); }
  loft(F, [[acht(r * 1.02, x, z), y + 0.25], [acht(r * 1.02, x, z), y + 0.62]], grauholz, { smooth: 2 });
  loft(F, [[acht(r * 1.04, x, z), y + h - 0.35], [acht(r * 1.04, x, z), y + h]], grauholz, { smooth: 2, bottom: true });
  b.dach(() => loft(F, [[acht(r * 1.22, x, z), y + h], [acht(r * 1.16, x, z), y + h + 0.3], [acht(r * 1.18, x, z), y + h + 0.9], [acht(r * 0.95, x, z), y + h + 1.5], [acht(r * 0.45, x, z), y + h + 1.95], [acht(0.1, x, z), y + h + 2.4]], zinkdach, { smooth: 2, bottom: true }));
  const k = y + h + 2.4;
  F.rod([x, k - 0.2, z], [x, k + 2.3, z], 0.05, LACK.graphit, { seg: 4 });
  F.ball(x, k + 0.35, z, 0.24, P.gold, { ws: 8, hs: 6 });
  if (!lod) F.quad([x - 0.9, k + 1.55, z], [x - 0.08, k + 1.45, z], [x - 0.08, k + 1.95, z], [x - 0.9, k + 2.1, z], P.gold, { beide: true });
}

export const marktkircheClausthal = davorFrei(teil(43, 17, 21.5, b => {
  const { F, lod } = b;
  // Das lange Schiff: links liegt unter den oberen Fenstern noch ein Seitendach, rechts zieht das Hauptdach bis zur Traufe herunter
  const [x0, x1, vorn, hinten, mitte] = [-19.6, 20.8, -2.4, -16.2, -9.3];
  const [traufe, first, links, rechts] = [7.1, 15.4, 5.1, 16.1];
  F.box((x0 + x1) / 2, 0, (vorn + hinten) / 2, x1 - x0 + 0.1, 1.15, vorn - hinten + 0.1, sockelstein, { skip: 'b' });
  bretterwand(b, (x0 + x1) / 2, 1.1, traufe, x1 - x0, vorn, vorn - hinten);
  const ost = (y, zz) => { const t = (y - traufe) / (first - traufe); return [x1 + 0.45 - t * 4.9, zz]; };
  const fuss = traufe - 0.12;
  const tiefe = y => vorn + 0.5 - (y - fuss) / (first - fuss) * (vorn + 0.5 - mitte); // wo die Dachfläche in der Höhe y liegt
  const dach = o => {
    // rechte Hälfte
    F.quad([links, traufe - 0.12, vorn + 0.5], [x1 + 0.45, traufe - 0.12, vorn + 0.5], [ost(12.2)[0] + 0.9, 12.2, tiefe(12.2)], [links, 12.2, tiefe(12.2)], zinkdach, o);
    F.quad([links, 12.2, tiefe(12.2)], [ost(12.2)[0] + 0.9, 12.2, tiefe(12.2)], [rechts, first, mitte], [links, first, mitte], zinkdach, o);
    // rechts der Walm mit seinem Knick
    const [ka, kx] = [vorn + 0.5 - tiefe(12.2), ost(12.2)[0] + 0.9];
    F.quad([x1 + 0.45, traufe - 0.12, vorn + 0.5], [x1 + 0.45, traufe - 0.12, hinten - 0.5], [kx, 12.2, hinten - 0.5 + ka], [kx, 12.2, vorn + 0.5 - ka], zinkdach, o);
    F.tri([kx, 12.2, vorn + 0.5 - ka], [kx, 12.2, hinten - 0.5 + ka], [rechts, first, mitte], zinkdach, o);
    // links: das Hauptdach beginnt erst über den oberen Fenstern
    F.quad([-15.2, 10.7, vorn - 2.55], [links, 10.7, vorn - 2.55], [links, first, mitte], [-11, first, mitte], zinkdach, o);
    F.quad([x0 - 0.45, traufe - 0.12, hinten - 0.5], [-11, first, mitte], [rechts, first, mitte], [x1 + 0.45, traufe - 0.12, hinten - 0.5], zinkdach, o);
    F.tri([x0 - 0.45, traufe - 0.12, hinten - 0.5], [x0 - 0.45, traufe - 0.12, vorn + 0.5], [-11, first, mitte], zinkdach, o);
    F.tri([x0 - 0.45, traufe - 0.12, vorn + 0.5], [-15.2, 10.7, vorn - 2.55], [-11, first, mitte], zinkdach, o);
    F.quad([x0 - 0.45, traufe - 0.12, vorn + 0.5], [-12, traufe - 0.12, vorn + 0.5], [-12, 10.7, vorn - 2.55], [-15.2, 10.7, vorn - 2.55], zinkdach, o);
    F.quad([-12, traufe - 0.12, vorn + 0.5], [links, traufe - 0.12, vorn + 0.5], [links, 9.15, vorn - 2.35], [-12, 9.15, vorn - 2.35], zinkdach, o);
  };
  b.dach(() => dach());
  bretterwand(b, -3.45, 9, 10.75, 17.1, vorn - 2.35, 0.6);
  F.box(-3.45, 10.5, vorn - 2.3, 17.1, 0.24, 0.3, FASSADE.weiss, { skip: 'k', bottom: true });
  F.box(links - 0.02, traufe, vorn - 1.5, 0.14, 2.2, 3, grauholz, { skip: 'b' });
  // Stehfalze laufen von der Traufe zum First
  if (!lod) for (let i = 0; i < 27; i++) {
    const x = 5.6 + i * 0.56;
    const bis = x > rechts ? 12.1 : first;
    if (x < 19.6) { F.rod([x, fuss + 0.02, vorn + 0.5], [x, bis + 0.02, tiefe(bis)], 0.05, falz, { seg: 3 }); }
  }
  if (!lod) for (let i = 0; i < 30; i++) { const x = -11.6 + i * 0.56; if (x < links) { F.rod([x, traufe - 0.05, vorn + 0.45], [x, 9.14, vorn - 2.33], 0.045, falz, { seg: 3 }); F.rod([x, 10.75, vorn - 2.55], [x, first, mitte], 0.045, falz, { seg: 3 }); } }
  F.box((rechts - 11) / 2, first - 0.1, mitte, rechts + 11, 0.22, 0.4, falz, { bottom: true });
  b.at(0, 0, vorn, 0, () => {
    // Die hohen Fenster, links einzeln, rechts zu zweit
    for (const x of [-11.1, -8.5, -6.3, -3.9, -1.3, 0.9]) sprossen(b, x, 3.2, 0.9, 3.5, 2, 6);
    for (const [x, w] of [[-16.2, 1.5], [6.7, 2.2], [11.7, 1], [14.3, 1], [17.6, 2.3]]) sprossen(b, x, 3.2, w, 3.4, w > 2 ? 6 : w > 1.2 ? 4 : 2, 6);
    b.at(0, 0, -2.33, 0, () => { for (const [x, n] of [[-9.2, 2], [-7, 2], [-4, 4], [-0.9, 2], [1.1, 1]]) for (let i = 0; i < n; i++) { F.box(x + (i - (n - 1) / 2) * 0.72, 9.45, 0.02, 0.58, 0.7, 0.06, FASSADE.weiss, { skip: 'k', bottom: true }); F.rect(x + (i - (n - 1) / 2) * 0.72, 9.53, 0.06, 0.42, 0.54, dunkel); } });
    for (const x of lod ? [] : [-10.1, 0.1, 12.95]) F.cyl(x, 1, 0.16, 0.07, 0.07, 6, DECKE.blech, { seg: 5 });
  });
  // Zwei Treppenhäuser mit dem Obergeschoss aus dunklem Holz und dem runden Dach, davor Stufen
  for (const x of [-13.9, 3.4]) {
    const z = vorn + 1.5;
    F.box(x, 0, z - 1, 3.5, 1.15, 2.1, sockelstein, { skip: 'b' });
    bretterwand(b, x, 1.1, 7.6, 3.4, z, 2.4);
    F.box(x, 7.5, z - 1.2, 3.7, 2.05, 2.6, grauholz, { bottom: true });
    const bogen = Array.from({ length: 9 }, (_, i) => { const a = PI * i / 8; return [x + cos(a) * 2.1, 9.5 + sin(a) * 1.5]; });
    b.dach(() => F.extrude([...bogen, [x - 2.1, 9.35], [x + 2.1, 9.35]], z - 4.6, z + 0.32, grauholz));
    F.ball(x, 11.12, z + 0.1, 0.17, P.gold, { ws: 6, hs: 5 });
    b.at(x, 0, z, 0, () => {
      for (const u of [-0.65, 0.65]) { F.box(u, 7.85, 0.12, 0.86, 1.25, 0.08, FASSADE.weiss, { skip: 'k', bottom: true }); F.rect(u, 7.95, 0.17, 0.66, 1.05, dunkel); if (!lod) { F.rect(u, 7.95, 0.18, 0.07, 1.05, FASSADE.weiss); F.rect(u, 8.45, 0.18, 0.66, 0.07, FASSADE.weiss); } }
      sprossen(b, x < 0 ? 0.6 : -0.7, 5.2, 0.75, 1.1, 2, 2);
    });
    for (let i = 0; i < 5; i++) F.box(x - 1.1, 0, z + 0.3 + (4 - i) * 0.34, 1.8, 0.24 * (i + 1), 0.36, sockelstein, { skip: 'bk' });
    F.box(x - 1.1, 1.2, z + 0.03, 1.1, 2.2, 0.08, grauholz, { skip: 'k', bottom: true });
  }
  // Der niedrige Anbau rechts
  bretterwand(b, 8.6, 0.05, 2.5, 7, vorn + 1.7, 1.8);
  b.dach(() => F.quad([4.9, 2.45, vorn + 1.95], [12.3, 2.45, vorn + 1.95], [12.3, 3.05, vorn + 0.02], [4.9, 3.05, vorn + 0.02], zinkdach));
  F.box(8.6, 2.35, vorn + 1.9, 7.4, 0.14, 0.12, grauholz, { bottom: true });
  // Gauben im Dach
  for (const [x, y] of [[9.7, 8.3], [13.3, 8.35], [16.8, 8.4], [11.4, 10.4], [14.7, 10.5]]) gaube(b, x, y, vorn + 0.95 - (y - traufe) * 0.88);
  for (const [x, y] of [[-7.6, 12.1], [0.4, 12.3]]) gaube(b, x, y, vorn + 0.95 - (y - traufe) * 0.88, 0.95);
  for (const x of [-17.5, -16.1]) gaube(b, x, 8.1, vorn + 0.3, 0.85);
  F.rod([rechts, first, mitte], [rechts, first + 2.4, mitte], 0.05, LACK.graphit, { seg: 4 });
  F.ball(rechts, first + 0.8, mitte, 0.22, P.gold, { ws: 8, hs: 6 });
  // Der Dachreiter mit der Uhr
  const rx = -12.7;
  F.box(rx, 11.6, mitte + 1, 2.7, 4, 2.7, grauholz, { skip: 'b' });
  b.at(rx, 0, mitte + 2.36, 0, () => { F.box(0, 12.95, 0, 1.45, 1.45, 0.08, P.ink, { skip: 'k', bottom: true }); b.at(0, 0, 0.05, 0, () => { F.extrude(Array.from({ length: 12 }, (_, i) => { const a = i * PI / 6; return [cos(a) * 0.6, 13.68 + sin(a) * 0.6]; }), 0, 0.01, P.gold, { ...EBEN, holes: [Array.from({ length: 12 }, (_, i) => { const a = i * PI / 6; return [cos(a) * 0.48, 13.68 + sin(a) * 0.48]; })] }); F.rod([0, 13.68, 0.03], [0, 14.1, 0.03], 0.035, P.gold, { seg: 4 }); F.rod([0, 13.68, 0.03], [-0.26, 13.84, 0.03], 0.035, P.gold, { seg: 4 }); }); for (const u of [-0.8, -0.27, 0.27, 0.8]) { F.box(u, 14.7, 0.01, 0.42, 0.55, 0.05, FASSADE.weiss, { skip: 'k', bottom: true }); F.rect(u, 14.78, 0.045, 0.28, 0.39, dunkel); } });
  laterne(b, rx, 15.55, mitte + 1, 1.15, 1.9);
  // Der Glockenturm steht links hinter dem Schiff, sein breiter Bauch ist mit Zink gedeckt
  const [tx, tz] = [-18.3, -8.6];
  bretterwand(b, tx, 0, 10.9, 5.6, tz + 2.8, 5.6);
  bretterwand(b, -21, 0, 9.4, 0.9, tz + 2.2, 4);
  for (const u of [-1.2, 1.2]) F.rect(tx + u, 9.6, tz + 2.83, 0.9, 0.7, FASSADE.weiss);
  b.dach(() => loft(F, [[vier(3.05, tx, tz), 10.9], [acht(2.72, tx, tz), 11.3], [acht(3.02, tx, tz), 12.2], [acht(3, tx, tz), 13.1], [acht(2.5, tx, tz), 14.2], [acht(1.8, tx, tz), 15], [acht(1.35, tx, tz), 15.6]], zinkdach, { smooth: 2, bottom: true }));
  laterne(b, tx, 15.55, tz, 1.25, 1.85);
}));

// ==== Marienmünster in Dießen =============================================================================================================
const muensterweiss = mix(FASSADE.weiss, P.tuenche[0], 0.6);
const feldgrau = mix(FASSADE.zink, FASSADE.blech, 0.42);
const blechdach = mix(DECKE.anthrazit, DECKE.zinn, 0.35);
const rosastein = mix(STEIN.tufflicht, FASSADE.sandstein, 0.35);

/** Urne aus Stein auf einem Sockel, oben eine goldene Kugel. */
function urne(b, x, y, z, s = 1) {
  b.F.box(x, y, z, 0.8 * s, 0.5 * s, 0.8 * s, muensterweiss, { bottom: true });
  b.F.lathe(x, y + 0.48 * s, z, [[0.22, 0], [0.3, 0.2], [0.16, 0.4], [0.5, 0.95], [0.56, 1.1], [0.3, 1.2]].map(([r, h]) => [r * s, h * s]), muensterweiss, { seg: b.lod ? 6 : 10 });
  b.F.ball(x, y + 1.85 * s, z, 0.2 * s, P.gold, { ws: 7, hs: 5 });
}

export const marienmuenster = davorFrei(teil(38, 17, 44.5, b => {
  const { F, G, lod } = b;
  // Die Schauseite von Johann Michael Fischer: in der Mitte tritt sie vor, links und rechts schwingt sie zurück
  const z = -2.2;
  const halb = 10.4;
  const vor = x => { const t = abs(x) / halb; return z - 1.15 * t * t; };
  const wand = (y0, y1, farbe, r = halb, dz = 0) => {
    const n = lod ? 6 : 14;
    for (let i = 0; i < n; i++) { const [a, c] = [r * (2 * i / n - 1), r * (2 * (i + 1) / n - 1)]; F.quad([a, y0, vor(a) + dz], [c, y0, vor(c) + dz], [c, y1, vor(c) + dz], [a, y1, vor(a) + dz], farbe); }
  };
  const gesims = (y, h, r, aus) => {
    const n = lod ? 6 : 14;
    const pts = [...Array.from({ length: n + 1 }, (_, i) => { const x = r * (2 * i / n - 1); return [x, vor(x) + aus]; }), [r, -7], [-r, -7]];
    loft(F, [[pts, y], [pts, y + h]], muensterweiss, { bottom: true });
  };
  F.box(0, 0, -8, 2 * halb, 16.6, 9.4, muensterweiss, { skip: 'tbf' });
  wand(0, 16.6, muensterweiss);
  gesims(0, 0.5, halb + 0.15, 0.3);
  gesims(3, 0.35, halb + 0.1, 0.35);
  gesims(13.9, 0.3, halb + 0.1, 0.3);
  gesims(15.8, 0.45, halb + 0.35, 0.65);
  b.dach(() => gesims(16.25, 0.22, halb + 0.55, 0.85));
  // Pilaster mit Kapitellen, dazwischen die grauen Felder
  const an = (x, fn) => b.at(x, 0, vor(x), 0.22 * x / halb, fn);
  beide(s => {
    for (const x of [2.95, 6.1, 9.6]) an(s * x, () => {
      F.box(0, 0.5, 0.1, 1.5, 2.5, 0.5, muensterweiss, { skip: 'kb' });
      F.box(0, 3.3, 0.1, 1.05, 9.6, 0.42, muensterweiss, { skip: 'kb' });
      F.box(0, 3.35, 0.12, 1.25, 0.5, 0.5, muensterweiss, { skip: 'kb' });
      F.box(0, 12.7, 0.12, 1.25, 0.3, 0.5, muensterweiss, { skip: 'k', bottom: true });
      F.box(0, 13, 0.12, 1.45, 0.95, 0.56, muensterweiss, { skip: 'k', bottom: true });
      F.box(0, 14.2, 0.12, 1.2, 1.6, 0.5, muensterweiss, { skip: 'k', bottom: true });
    });
    an(s * 7.85, () => { F.box(0, 4, 0.04, 1.55, 8.6, 0.1, feldgrau, { skip: 'k', bottom: true }); F.box(0, 0.9, 0.04, 1.4, 1.7, 0.1, feldgrau, { skip: 'k', bottom: true }); F.box(0, 14.4, 0.04, 1.5, 1.1, 0.1, feldgrau, { skip: 'k', bottom: true }); });
    // Je ein hohes Fenster, darunter das ovale
    const ecken = lod ? 10 : 20;
    an(s * 4.55, () => {
      F.box(0, 7.9, 0.04, 1.9, 5, 0.12, muensterweiss, { skip: 'k', bottom: true });
      G.rect(0, 8.1, 0.12, 1.45, 4.6, mix(dunkel, FASSADE.schiefer, 0.55), { licht: b.brennt(s, 8) });
      const oval = r => Array.from({ length: ecken }, (_, i) => [cos(i * 2 * PI / ecken) * r * 0.76, 5.9 + sin(i * 2 * PI / ecken) * r]);
      F.extrude(oval(1.35), 0, 0.14, muensterweiss, { caps: 'f' });
      G.extrude(oval(1.08), 0.145, 0.15, mix(dunkel, FASSADE.schiefer, 0.55), { ...EBEN, licht: b.brennt(s, 5) });
      F.box(0, 1, 0.04, 1.5, 1.6, 0.1, feldgrau, { skip: 'k', bottom: true });
      if (!lod) for (let i = 1; i < 5; i++) F.rect(0, 8.1 + i * 0.92, 0.13, 1.45, 0.06, feldgrau);
    });
  });
  b.at(0, 0, z, 0, () => {
    // Das mittlere Fenster, darunter das Portal aus rötlichem Stein mit dem gebogenen Giebel
    F.box(0, 7.6, 0.04, 2.9, 5.8, 0.14, muensterweiss, { skip: 'k', bottom: true });
    G.rect(0, 7.9, 0.14, 2.3, 5.3, mix(dunkel, FASSADE.schiefer, 0.55), { licht: true });
    if (!lod) { for (let i = 1; i < 6; i++) F.rect(0, 7.9 + i * 0.88, 0.15, 2.3, 0.06, feldgrau); for (const u of [-0.5, 0.5]) F.rect(u, 7.9, 0.15, 0.06, 5.3, feldgrau); }
    const n = lod ? 5 : 10;
    F.extrude([[-1.75, 0], [1.75, 0], [1.75, 5.5], ...arch(0, 3.5, 5, 2.4, n).slice(2), [-1.75, 5.5]], 0, 0.42, rosastein, { caps: 'f' });
    F.extrude([...arch(0, 4.1, 6.6, 1.5, n).slice(2), ...arch(0, 3.7, 6.35, 1.4, n).slice(2).reverse()], 0, 0.75, muensterweiss, { caps: 'f' });
    F.extrude(arch(0, 2.35, 0.25, 4.5, n), 0.425, 0.43, mix(dunkel, FASSADE.schiefer, 0.3), EBEN);
    F.box(0, 0.25, 0.44, 2.1, 3, 0.06, mix(LACK.graphit, FASSADE.blech, 0.35), { skip: 'k' });
    F.box(0, 0.25, 0.5, 0.08, 3, 0.03, P.ink, { skip: 'k' });
    F.ball(0, 6, 0.45, 0.55, muensterweiss, { ws: 9, hs: 7, laub: false });
    F.box(0, 0.01, 0.7, 3.2, 0.26, 0.6, STEIN.granit, { skip: 'bk' });
    // Über dem mittleren Fenster hebt sich das Gesims zu einem Giebel, darin das goldene Wappen
    F.extrude([[-3.7, 15.75], [-2.9, 15.75], [0, 17.5], [2.9, 15.75], [3.7, 15.75], [3.7, 16.25], [3, 16.3], [0, 18.1], [-3, 16.3], [-3.7, 16.25]], 0, 0.95, muensterweiss, { caps: 'f' });
    F.extrude([[-2.7, 15.75], [2.7, 15.75], [0, 17.45]], 0, 0.3, feldgrau, { caps: 'f' });
    b.organisch(() => {
      F.extrude(Array.from({ length: 14 }, (_, i) => { const a = i * PI / 7; return [cos(a) * (i % 2 ? 0.95 : 1.25), 15.4 + sin(a) * (i % 2 ? 1.35 : 1.7)]; }), 0.3, 0.72, P.gold, { caps: 'f' });
      F.extrude(Array.from({ length: 12 }, (_, i) => { const a = i * PI / 6; return [cos(a) * 0.6, 15.5 + sin(a) * 0.95]; }), 0.72, 0.84, muensterweiss, { caps: 'f' });
      F.ball(0, 15.5, 0.84, 0.36, P.gold, { ws: 7, hs: 5, sz: 0.5 });
    });
  });
  // Der geschwungene Giebel mit dem heiligen Augustinus in seiner Nische
  const n = lod ? 5 : 12;
  const schwung = s => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [s * (9.3 - 5.5 * (1 - (1 - t) ** 1.7)), 17.5 + 7 * t ** 1.9]; });
  const giebel = [[-9.3, 16.4], [9.3, 16.4], ...schwung(1), [3.9, 24.9], ...schwung(-1).reverse().map(([x, y], i) => i ? [x, y] : [-3.9, 24.9])];
  F.extrude(giebel, -4.6, -3.5, muensterweiss);
  const innen = [[-8.3, 17.6], [-3.5, 17.6], [-3.5, 23.2], ...schwung(-1).filter(([, y]) => y < 23).reverse().map(([x, y]) => [x + 0.75, y + 0.05])].filter(([x, y]) => y >= 17.6);
  beide(s => F.extrude(innen.map(([x, y]) => [s * x * -1, y]), -3.5, -3.46, feldgrau, EBEN));
  b.at(0, 0, -3.5, 0, () => {
    beide(s => { F.box(s * 3.2, 17.5, 0.15, 1.3, 7, 0.5, muensterweiss, { skip: 'k' }); F.box(s * 3.2, 18.6, 0.42, 0.7, 4.8, 0.06, feldgrau, { skip: 'k', bottom: true }); F.box(s * 1.95, 18.3, 0.1, 0.5, 6, 0.4, muensterweiss, { skip: 'k' }); });
    F.box(0, 17.5, 0.2, 5.2, 1.7, 0.7, muensterweiss, { skip: 'k' });
    F.box(0, 17.8, 0.57, 4, 1, 0.05, feldgrau, { skip: 'k', bottom: true });
    beide(s => F.box(s * 3, 24.4, 0.3, 2.4, 0.5, 1.1, muensterweiss, { skip: 'k', bottom: true }));
    // oberer Abschluss im Bogen
    const bog = (r, y, k) => Array.from({ length: n + 1 }, (_, i) => { const a = PI * i / n; return [cos(a) * r, y + sin(a) * k]; });
    F.extrude([[-4, 24.8], [4, 24.8], [4, 26.5], ...bog(3.6, 26.5, 2), [-4, 26.5]], -1.1, 0.1, muensterweiss, { holes: [] });
    F.extrude([...bog(4.05, 26.5, 2.35), ...bog(3.5, 26.3, 1.95).reverse()], -1.1, 0.7, muensterweiss, { caps: 'fb' });
    beide(s => F.box(s * 4, 26.1, -0.2, 1.3, 0.45, 1.8, muensterweiss, { bottom: true }));
    F.extrude(arch(0, 2.9, 19.5, 6.7, n), 0.11, 0.14, feldgrau, EBEN);
    F.extrude([...arch(0, 3.5, 23.8, 2.7, n).slice(2), ...arch(0, 2.7, 23.8, 2.3, n).slice(2).reverse()], 0.1, 0.45, muensterweiss, { caps: 'f' });
    F.extrude([...arch(0, 2.5, 23.6, 2.2, n)], 0.145, 0.2, mix(P.gold, HOLZ.eiche, 0.35), { caps: 'f' });
    F.lathe(0, 19.2, 0.75, [[0.95, 0], [0.75, 0.3], [0.6, 0.9], [0.8, 1.1]], muensterweiss, { seg: 8 });
    b.organisch(() => {
      const bronze = mix(P.ink, DECKE.zinn, 0.4);
      F.lathe(0, 20.3, 0.75, [[0.62, 0], [0.55, 1.2], [0.62, 1.9], [0.32, 2.45]], bronze, { seg: 10 });
      F.ball(0, 23, 0.8, 0.3, bronze, { ws: 8, hs: 7 });
      F.rod([-0.3, 22.2, 1], [-0.85, 21.7, 1.3], 0.16, bronze, { seg: 5, caps: true });
      F.box(-0.9, 21.7, 1.3, 0.5, 0.65, 0.16, bronze, { bottom: true });
      for (let i = 0; i < 7; i++) { const a = PI * (i + 0.5) / 7; F.rod([0, 24, 0.24], [cos(a) * 1.05, 24 + sin(a) * 1.5, 0.24], 0.06, P.gold, { seg: 4 }); }
    });
    F.lathe(0, 28.6, -0.3, [[0.8, 0], [0.6, 0.5], [0.35, 1.2], [0.12, 1.6]], muensterweiss, { seg: 8 });
    F.rod([0, 30, -0.3], [0, 31.4, -0.3], 0.07, P.gold, { seg: 5 });
    F.ball(0, 30.6, -0.3, 0.26, P.gold, { ws: 8, hs: 6 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; F.rod([cos(a) * 0.1, 31.4 + sin(a) * 0.1, -0.3], [cos(a) * 0.55, 31.4 + sin(a) * 0.55, -0.3], 0.06, P.gold, { seg: 4, r1: 0.02 }); }
  });
  beide(s => { urne(b, s * 9, 17.3, -4, 1); urne(b, s * 4, 26.5, -3.8, 0.75); });
  // Der schlanke Turm rechts dahinter: unten glatt, oben mit Pilastern, Uhr und der dunklen Zwiebel
  const [tx, tz, r] = [8.4, -13.2, 2.35];
  F.box(tx, 0, tz, 2 * r, 32.2, 2 * r, muensterweiss, { skip: 'tb' });
  for (const [y, e] of [[24, 0.35], [25.6, 0.2]]) F.box(tx, y, tz, 2 * r + e, 0.4, 2 * r + e, muensterweiss, { bottom: true });
  for (let i = 0; i < 4; i++) b.at(tx, 0, tz, i * PI / 2, () => b.at(0, 0, r, 0, () => {
    F.box(0, 16.5, 0.01, 3.3, 7, 0.08, feldgrau, { skip: 'k', bottom: true });
    F.extrude(arch(0, 0.95, 21, 1.5, lod ? 4 : 7), 0.05, 0.12, mix(dunkel, FASSADE.schiefer, 0.4), { caps: 'f' });
    F.box(0, 24.5, 0.01, 3.1, 0.95, 0.08, feldgrau, { skip: 'k', bottom: true });
    beide(s => { F.box(s * 1.85, 26, 0.08, 0.85, 6.1, 0.34, muensterweiss, { skip: 'k' }); F.box(s * 1.85, 31.2, 0.12, 1.1, 0.5, 0.44, muensterweiss, { skip: 'k', bottom: true }); });
    F.box(0, 26.1, 0.01, 2.6, 5.9, 0.08, feldgrau, { skip: 'k', bottom: true });
    F.extrude(arch(0, 1.75, 26.3, 3.9, lod ? 4 : 8), 0.05, 0.14, muensterweiss, { caps: 'f' });
    F.extrude(arch(0, 1.3, 26.4, 3.6, lod ? 4 : 8), 0.145, 0.15, mix(HOLZ.dunkel, dunkel, 0.4), EBEN);
    b.at(0, 0, 0.16, 0, () => clock(b, 0, 31.35, 0.95));
    F.extrude([[-2.9, 32.2], [-1.7, 32.2], [0, 33.5], [1.7, 32.2], [2.9, 32.2], [2.9, 32.75], [1.5, 32.9], [0, 34], [-1.5, 32.9], [-2.9, 32.75]], -0.1, 0.5, muensterweiss, { caps: 'f' });
  }));
  F.box(tx, 32.1, tz, 2 * r + 0.3, 1, 2 * r + 0.3, muensterweiss);
  b.dach(() => loft(F, [
    [vier(2.95, tx, tz), 32.95], [acht(2.35, tx, tz), 33.6], [acht(2.75, tx, tz), 34.6], [acht(2.85, tx, tz), 35.5], [acht(2.45, tx, tz), 36.5], [acht(1.5, tx, tz), 37.2], [acht(0.9, tx, tz), 37.8],
    [acht(1.15, tx, tz), 38.4], [acht(1.2, tx, tz), 39.2], [acht(0.75, tx, tz), 39.9], [acht(0.72, tx, tz), 40.2], [acht(0.06, tx, tz), 43.4],
  ], blechdach, { smooth: 2, bottom: true, top: false }));
  F.rod([tx, 43.2, tz], [tx, 44.5, tz], 0.05, P.gold, { seg: 4, caps: true });
  for (const [y, hw] of [[43.9, 0.3], [44.15, 0.2]]) F.box(tx, y, tz, 2 * hw, 0.07, 0.07, P.gold, { bottom: true });
  // Das Kirchenschiff hinter der Schauseite, daneben die Flügel des alten Stifts
  b.gable(-1.6, 16.4, -13, 15.4, 7.6, 7.6, DECKE.rot, { axis: 'z', oe: 0.3, og: 0.2, ridge: false, giebel: muensterweiss });
  F.box(-1.6, 0, -13, 15.2, 16.5, 7.4, muensterweiss, { skip: 'tb' });
  beide(s => {
    const [x, w, h] = [s * 14.6, 8.4, s < 0 ? 6.2 : 7.6];
    F.box(x, 0, -8.2, w, h, 7, PUTZ.hell[2], { skip: 'tb' });
    b.hip(x, h - 0.05, -8.2, w, 7, 4.6, s < 0 ? DECKE.hellrot : DECKE.moench, { oe: 0.35 });
    b.at(x, 0, -4.7, 0, () => { for (const u of [-2.6, 0, 2.6]) for (const y of s < 0 ? [1.3, 4] : [1.2, 3.4, 5.6]) b.win(u, y, 0.95, 1.3, { frame: FASSADE.weiss, cross: 2 }); });
  });
  b.organisch(() => beide(s => F.box(s * 14.6, 0, -2.4, 8.6, 0.28, 4.4, P.grass[1], { skip: 'b' })), RINDE);
  for (const [x, zz, g] of [[-17, -3, 1.3], [-13.6, -2.2, 1.1], [16.8, -2.6, 1.4], [13.8, -2.3, 1]]) busch(b, x, 0.3 + g * 0.5, zz, g);
}));

// ==== St. Ursula in Auerswalde ============================================================================================================
const kalkweiss = mix(FASSADE.weiss, PUTZ.hell[2], 0.4);
const schieferblau = mix(DECKE.schiefer, DECKE.pech, 0.2);
const rotstein = mix(STEIN.rotsand, STEIN.bruch, 0.25);

/** Satteldach aus zwei Flächen über einem Schiff längs der Straße: x0 bis x1, Mitte zm, halbe Tiefe, Traufe, First. */
export function langdach(b, x0, x1, zm, halb, traufe, first, farbe, ueber = 0.45) {
  const k = (first - traufe) / halb;
  // 8 cm höher, sonst endeten die Mauern genau in der Dachfläche
  b.at(0, 0.08, zm, PI / 2, () => b.dach(() => b.F.extrude([[-halb - ueber, traufe - ueber * k], [0, first], [halb + ueber, traufe - ueber * k], [halb + ueber, traufe - ueber * k - 0.26], [0, first - 0.3], [-halb - ueber, traufe - ueber * k - 0.26]], x0, x1, farbe)));
}
/** Giebelwand, die ein Stück über das Dach ragt, mit ihrer Abdeckung. */
function giebelwand(b, x, zm, halb, traufe, first, farbe, hoch = 0.35, oben = farbe) {
  const k = (first - traufe) / halb;
  b.at(x, 0, zm, PI / 2, () => {
    b.F.extrude([[-halb, 0], [halb, 0], [halb, traufe - 0.05], [0, first + hoch], [-halb, traufe - 0.05]], -0.28, 0.28, farbe);
    beide(s => b.F.extrude([[s * (halb + 0.12), traufe - 0.3], [s * (halb + 0.12), traufe + 0.12 + hoch * 0.4], [0, first + hoch + 0.22 * Math.hypot(1, k)], [0, first + hoch - 0.02]], -0.36, 0.36, oben));
  });
}
/** Hohes Fenster mit rundem Bogen: graues Gewände, dunkles Glas, weiße Sprossen. */
export function rundfenster(b, x, y, w, h, gewaende, n = 4) {
  const k = b.lod ? 5 : 9;
  b.F.extrude(arch(x, w + 0.36, y - 0.16, h + 0.34, k), 0, 0.07, gewaende, { caps: 'f' });
  b.G.extrude(arch(x, w, y, h, k), 0.075, 0.08, dunkel, { ...EBEN, licht: b.brennt(x, y) });
  if (b.lod) return;
  b.F.rect(x, y, 0.09, 0.08, h - w * 0.1, FASSADE.weiss);
  for (let i = 1; i < n; i++) b.F.rect(x, y + i * (h - w / 2) / (n - 1) - 0.06, 0.095, w, 0.12, FASSADE.weiss);
}

export const ursulaAuerswalde = davorFrei(teil(31, 17, 32, b => {
  const { F, lod } = b;
  const zm = -10;
  // Rechts das hohe Schiff, links der niedrigere Chor mit der Apsis
  const [n0, n1, nh, nt, nf] = [-4.4, 11.4, 5.6, 7.2, 16.4];
  const [c0, ch, ct, cf] = [-12.6, 4.5, 7, 14];
  F.box((n0 + n1) / 2, 0, zm, n1 - n0, nt, 2 * nh, kalkweiss, { skip: 'tb' });
  F.box((c0 + n0) / 2, 0, zm, n0 - c0, ct, 2 * ch, kalkweiss, { skip: 'tb' });
  F.box((n0 + n1) / 2, 0, zm, n1 - n0 + 0.2, 0.9, 2 * nh + 0.2, STEIN.grauwacke, { skip: 'b' });
  F.box((c0 + n0) / 2, 0, zm, n0 - c0 + 0.2, 0.9, 2 * ch + 0.2, STEIN.grauwacke, { skip: 'b' });
  langdach(b, n0 + 0.25, n1 + 0.35, zm, nh, nt, nf, schieferblau);
  langdach(b, c0 + 0.25, n0, zm, ch, ct, cf, schieferblau);
  giebelwand(b, n0, zm, nh, nt, nf, kalkweiss, 0.25);
  giebelwand(b, c0, zm, ch, ct, cf, kalkweiss, 0.3, mix(kalkweiss, rotstein, 0.45));
  b.at(n1 - 0.02, 0, zm, PI / 2, () => F.extrude([[-nh, nt - 0.1], [nh, nt - 0.1], [0, nf - 0.35]], -0.2, 0, kalkweiss, { caps: 'f' }));
  F.frust(c0, cf + 0.5, zm, 0.7, 0.7, 0.34, 0.34, 1.1, rotstein);
  // Ecksteine aus rotem Porphyr
  for (const [x, z] of [[c0 + 0.1, zm + ch], [n1 - 0.1, zm + nh]]) for (let i = 0; i < (lod ? 0 : 8); i++) F.box(x, 1 + i * 0.74, z, i % 2 ? 0.95 : 0.62, 0.7, i % 2 ? 0.34 : 0.5, rotstein, { skip: 'b' });
  // Apsis: halbrund, mit eigenem Kegeldach
  const seg = lod ? 8 : 14;
  F.lathe(c0, 0, zm, [[2.9, 0], [2.9, 4.6], [3.05, 4.7], [3.05, 5]], [kalkweiss, rotstein, rotstein], { seg, a0: PI, a1: 2 * PI });
  b.dach(() => F.lathe(c0, 4.95, zm, [[3.35, 0], [1.9, 2.3], [0.1, 4.6]], schieferblau, { seg, a0: PI, a1: 2 * PI }));
  F.box(c0 - 0.35, 9.3, zm, 0.34, 0.7, 0.34, rotstein);
  b.at(0, 0, zm + nh, 0, () => {
    for (const u of [2.9, 6, 9.1]) rundfenster(b, u, 1.9, 1.15, 5, FASSADE.zink);
    // Zwei kleine Gauben
    for (const u of [2.4, 7.6]) { F.box(u, 7.85, -1.3, 1.05, 1.1, 1.9, schieferblau, { skip: 'b' }); F.box(u, 8.1, -0.34, 0.62, 0.66, 0.06, FASSADE.weiss, { skip: 'k', bottom: true }); F.rect(u, 8.17, -0.295, 0.46, 0.5, dunkel); b.dach(() => F.extrude([[u - 0.8, 8.9], [u + 0.8, 8.9], [u, 9.65]], -2.2, -0.15, schieferblau)); }
  });
  b.at(0, 0, zm + ch, 0, () => rundfenster(b, -9, 1.7, 1.3, 5, FASSADE.zink));
  // Davor der Anbau mit dem Kreuz auf dem Giebel, an seiner linken Seite die kleine Tür
  const [ax, aw, a1, at, af] = [-3.6, 6.4, -1.9, 5.3, 10.6];
  F.box(ax, 0, a1 - 2.6, aw, at - 0.08, 5.2, kalkweiss, { skip: 'tbk' });
  F.extrude([[ax - aw / 2, 0], [ax + aw / 2, 0], [ax + aw / 2, at], [ax, af + 0.15], [ax - aw / 2, at]], a1 - 0.3, a1, kalkweiss);
  const ka = (af - at) / (aw / 2);
  b.dach(() => F.extrude([[ax - aw / 2 - 0.4, at - 0.4 * ka], [ax, af], [ax + aw / 2 + 0.4, at - 0.4 * ka], [ax + aw / 2 + 0.4, at - 0.4 * ka - 0.25], [ax, af - 0.3], [ax - aw / 2 - 0.4, at - 0.4 * ka - 0.25]], a1 - 6.6, a1 - 0.1, schieferblau));
  F.box(ax, af, a1 - 0.15, 0.24, 1.35, 0.24, FASSADE.weiss); F.box(ax, af + 0.75, a1 - 0.15, 0.95, 0.24, 0.23, FASSADE.weiss, { bottom: true });
  b.at(0, 0, a1, 0, () => { rundfenster(b, ax + 1.5, 1.8, 0.8, 2.2, FASSADE.zink, 3); F.extrude(arch(ax - 1.6, 0.42, 6, 0.9, lod ? 4 : 6), 0, 0.05, dunkel, { caps: 'f' }); });
  b.at(ax - aw / 2, 0, a1 - 2.3, -PI / 2, () => {
    F.extrude([[-1.1, 0], [1.1, 0], [1.1, 2.9], [0, 4.3], [-1.1, 2.9]], 0, 0.9, kalkweiss);
    b.dach(() => beide(s => F.quad(...(s > 0 ? [[1.3, 2.68, 1.05], [1.3, 2.68, -0.05], [0, 4.5, -0.05], [0, 4.5, 1.05]] : [[-1.3, 2.68, -0.05], [-1.3, 2.68, 1.05], [0, 4.5, 1.05], [0, 4.5, -0.05]]), schieferblau)));
    F.box(0, 0.3, 0.9, 1.1, 2.3, 0.08, mix(HOLZ.dunkel, P.ink, 0.3), { skip: 'k', bottom: true });
    F.box(0, 2.62, 0.9, 1.5, 0.2, 0.16, FASSADE.zink, { skip: 'k', bottom: true });
    F.box(0, 0, 1.15, 1.7, 0.3, 0.6, STEIN.granit, { skip: 'b' });
    for (const u of [-1.55, 1.6]) for (const y of [0.9, 3.7]) if (y > 3 || u > 0) F.extrude(arch(u, 0.5, y, 1.1, lod ? 4 : 6), 0, 0.05, dunkel, { caps: 'f' });
  });
  // Rechts am Ende der niedrige Anbau
  F.box(n1 + 1.4, 0, zm + 2.2, 2.8, 3, 4.6, kalkweiss, { skip: 'tb' });
  b.dach(() => F.quad([n1 - 0.02, 4, zm + 4.8], [n1 + 3.1, 2.95, zm + 4.8], [n1 + 3.1, 2.95, zm - 0.4], [n1 - 0.02, 4, zm - 0.4], schieferblau));
  F.tri([n1, 3, zm + 4.5], [n1 + 2.8, 3, zm + 4.5], [n1, 3.95, zm + 4.5], kalkweiss);
  b.at(n1 + 1.4, 0, zm + 4.5, 0, () => { for (const u of [-0.45, 0.45]) { F.box(u, 1.3, 0, 0.7, 1.05, 0.08, FASSADE.zink, { skip: 'k', bottom: true }); F.rect(u, 1.4, 0.05, 0.5, 0.85, dunkel); } });
  // Der achteckige Dachreiter: unten verschiefert mit Schallläden, darüber die schlanke Spitze
  const tx = -0.6;
  loft(F, [[acht(1.75, tx, zm), 12.6], [acht(1.7, tx, zm), 21.6]], schieferblau, { smooth: 2 });
  b.dach(() => loft(F, [[acht(2, tx, zm), 21.5], [acht(1.55, tx, zm), 22.5], [acht(1.3, tx, zm), 24], [acht(0.07, tx, zm), 31.2]], schieferblau, { smooth: 2, bottom: true, top: false }));
  F.ball(tx, 31.3, zm, 0.2, P.gold, { ws: 7, hs: 5 });
  for (let i = 0; i < 8; i++) b.at(tx, 0, zm, i * PI / 4, () => { if (i % 2 === 0) { F.box(0, 19.4, 1.72, 0.72, 1.5, 0.06, mix(HOLZ.dunkel, P.ink, 0.35), { skip: 'k', bottom: true }); if (!lod) for (let k = 0; k < 4; k++) F.box(0, 19.5 + k * 0.36, 1.76, 0.72, 0.08, 0.08, HOLZ.grau, { bottom: true }); F.box(0, 23.4, 1.38, 0.4, 0.7, 0.14, mix(HOLZ.dunkel, P.ink, 0.35), { skip: 'k', bottom: true }); } });
  b.at(tx, 0, zm, PI / 8, () => F.box(0.2, 17.6, 1.66, 0.34, 0.56, 0.18, FASSADE.weiss, { skip: 'k', bottom: true }));
  // Der Kirchhof davor: Rasen, geschnittene Büsche und die schmale Tanne am Giebel
  b.organisch(() => { F.box(3.6, 0, -1.6, 7.8, 0.26, 3, P.grass[1], { skip: 'b' }); F.box(-11, 0, -3, 8.6, 0.26, 4.6, P.grass[1], { skip: 'b' }); F.box(11.4, 0, -2.3, 7, 0.26, 4.2, P.grass[1], { skip: 'b' }); }, RINDE);
  for (const [x, z, g] of [[9, -1.5, 1], [10.6, -1.9, 1.2], [13.4, -2.4, 1], [-13.4, -3, 1.4], [-10.6, -2.4, 1.2]]) busch(b, x, 0.3 + g * 0.45, z, g);
}));

// ==== Bergkirche St. Michael in Büsingen ==================================================================================================
const kirchputz = mix(PUTZ.hell[3], FASSADE.weiss, 0.35);
const altziegel = mix(DECKE.braun, DECKE.holzschindel, 0.45);
const ufergrau = mix(STEIN.bruch, STEIN.gelbsand, 0.3);
const gewaendegrau = mix(STEIN.bruch, FASSADE.muschel, 0.5);

export const bergkircheBuesingen = davorFrei(teil(33, 17, 29.5, b => {
  const { F, lod } = b;
  // Die Kirche steht oben auf der grünen Kuppe, vorn hält sie eine alte Mauer
  const grund = (r, y) => [Array.from({ length: 14 }, (_, i) => { const a = i * 2 * PI / 14; return [cos(a) * r * 1.04 + 1, min(-9.6 + sin(a) * r * 0.46, -4.1)]; }), y];
  b.organisch(() => loft(F, [grund(15.3, 0), grund(14.6, 1.3), grund(13.2, 2.4), grund(12, 2.7)], P.grass[1], { smooth: 0.6 }), RINDE);
  const [y, x0, x1, zm, halb] = [2.6, -8.6, 8.8, -10.9, 3.7];
  const [traufe, first] = [y + 7.9, y + 12.2];
  F.box((x0 + x1) / 2, y - 0.6, zm, x1 - x0, traufe - y + 0.6, 2 * halb, kirchputz, { skip: 'tb' });
  langdach(b, x0 - 0.3, x1 + 0.3, zm, halb, traufe, first, altziegel, 0.5);
  beide(s => b.at(s > 0 ? x1 : x0, 0, zm, s * PI / 2, () => F.extrude([[-halb, traufe - 0.1], [halb, traufe - 0.1], [0, first - 0.3]], -0.2, 0, kirchputz, { caps: 'f' })));
  b.at(0, 0, zm + halb, 0, () => {
    // Oben fünf kleine Fenster, unten links der gotische Bogen und rechts zwei kleine Öffnungen
    const klein = (u, v, w, h) => { F.extrude(arch(u, w + 0.3, v - 0.14, h + 0.3, lod ? 4 : 7), 0, 0.05, gewaendegrau, { caps: 'f' }); F.extrude(arch(u, w, v, h, lod ? 4 : 7), 0.055, 0.06, dunkel, EBEN); };
    for (const u of [-6.1, -3.9, -1.7, 0.6]) klein(u, y + 5.5, 0.44, 1.2);
    klein(4.5, y + 5.3, 0.62, 1.5); klein(4.5, y + 1.7, 0.62, 1.5); klein(7, y + 5.3, 0.62, 1.5);
    F.extrude(arch(-7.5, 1.3, y + 2.6, 2.9, lod ? 5 : 8, true), 0, 0.06, gewaendegrau, { caps: 'f' });
    F.extrude(arch(-7.5, 0.9, y + 2.8, 2.5, lod ? 5 : 8, true), 0.065, 0.07, dunkel, EBEN);
    F.box(-0.5, y + 1.3, 0.02, 1, 1.3, 0.08, gewaendegrau, { skip: 'k', bottom: true }); F.rect(-0.5, y + 1.45, 0.065, 0.66, 1, dunkel);
    F.cyl(6, y, 0.14, 0.07, 0.07, 7.6, LACK.graphit, { seg: 5 });
  });
  b.at(x1, 0, zm, PI / 2, () => { F.extrude(arch(0, 1.5, y, 2.9, lod ? 5 : 8), 0, 0.06, gewaendegrau, { caps: 'f' }); F.extrude(arch(0, 1.1, y, 2.6, lod ? 5 : 8), 0.065, 0.07, mix(HOLZ.dunkel, HOLZ.braun, 0.4), EBEN); });
  // Der Turm hinter dem Schiff: gekuppelte Fenster und ein Helm, der unten weit ausschwingt
  const [tx, tz, r] = [2.2, -13.4, 2.45];
  F.box(tx, 0, tz, 2 * r, 18.4, 2 * r, kirchputz, { skip: 'tb' });
  for (let i = 0; i < 4; i++) b.at(tx, 0, tz, i * PI / 2, () => b.at(0, 0, r, 0, () => {
    F.box(0, 15.9, 0.01, 2.3, 0.2, 0.14, gewaendegrau, { skip: 'k', bottom: true });
    for (const u of [-0.52, 0.52]) { F.extrude(arch(u, 1.08, 16.1, 1.85, lod ? 4 : 8), 0, 0.06, gewaendegrau, { caps: 'f' }); F.extrude(arch(u, 0.7, 16.15, 1.6, lod ? 4 : 8), 0.065, 0.07, dunkel, EBEN); }
  }));
  const v = k => [[tx - k, tz - k], [tx + k, tz - k], [tx + k, tz + k], [tx - k, tz + k]];
  b.dach(() => loft(F, [[v(3.35), 18.2], [v(2.6), 19], [v(2), 20.5], [v(1.25), 23.5], [v(0.55), 26.3], [v(0.05), 28]], altziegel, { top: false, bottom: true }));
  F.ball(tx, 28.1, tz, 0.24, P.gold, { ws: 8, hs: 6 });
  F.rod([tx, 28, tz], [tx, 29.4, tz], 0.04, LACK.graphit, { seg: 4 });
  F.quad([tx + 0.06, 28.8, tz], [tx + 0.75, 28.95, tz], [tx + 0.75, 29.3, tz], [tx + 0.06, 29.3, tz], FASSADE.weiss, { beide: true });
  // Davor unten am Hang die Scheune: Sockel aus Bruchstein, Fachwerk, langes Ziegeldach
  const [sx, sz, sw, sd, su] = [-9, -4.1, 8.6, 5.6, 1.7];
  b.mauerwerk([ufergrau], () => { F.box(sx, 0, sz, sw, su, sd, ufergrau, { skip: 'b' }); F.box(3.8, 0, -3.9, 17, 2.3, 0.7, ufergrau, { skip: 'b' }); }, BRUCHSTEIN);
  F.box(3.8, 2.28, -3.9, 17.2, 0.2, 0.9, altziegel);
  F.box(sx, su, sz, sw - 0.1, 2.5, sd - 0.1, kirchputz, { skip: 'tb' });
  const holzgrau = mix(HOLZ.grau, HOLZ.eiche, 0.5);
  langdach(b, sx - sw / 2 - 0.35, sx + sw / 2 + 0.35, sz, sd / 2, su + 2.5, su + 6.4, altziegel, 0.5);
  const fachwand = (w, u0) => {
    for (const q of [0, 1.2, 2.3]) F.box(0, su + q, 0.01, w, 0.2, 0.08, holzgrau, { skip: 'k', bottom: true });
    const n = Math.round(w / u0);
    for (let i = 0; i <= n; i++) F.box((i / n - 0.5) * (w - 0.2), su + 0.1, 0.02, 0.2, 2.3, 0.08, holzgrau, { skip: 'k', bottom: true });
    beide(s => F.rod([s * (w / 2 - 0.1), su + 0.15, 0.03], [s * (w / 2 - 1.2), su + 2.3, 0.03], 0.09, holzgrau, { seg: 4 }));
  };
  b.at(sx, 0, sz + sd / 2 - 0.05, 0, () => fachwand(sw - 0.1, 2.1));
  beide(s => b.at(sx + s * (sw / 2 - 0.05), 0, sz, s * PI / 2, () => {
    F.extrude([[-sd / 2 + 0.05, su + 2.4], [sd / 2 - 0.05, su + 2.4], [0, su + 6.1]], -0.2, 0, kirchputz, { caps: 'f' });
    fachwand(sd - 0.1, 1.7);
    F.box(0, su + 2.4, 0.02, 0.2, 3.5, 0.08, holzgrau, { skip: 'k', bottom: true }); F.box(0, su + 4, 0.01, 2.8, 0.18, 0.08, holzgrau, { skip: 'k', bottom: true });
  }));
  for (const [x, yy, z, g] of [[-2, 2.6, -5.2, 1.4], [10.6, 2.5, -6, 1.7], [13.2, 1.9, -7.4, 1.5], [-13.6, 1.6, -9.4, 1.6], [7.6, 2.5, -5.4, 1.1]]) busch(b, x, yy + g * 0.4, z, g);
}));
