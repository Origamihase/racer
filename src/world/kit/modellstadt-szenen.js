// Szenen und Läden der SkylineTV-LIVE-Stadt (Lageplan und Quellen: modellstadt-plan.js SZENEN), dazu die Sachen des
// Modellbauers hinter der Hochbahn. Jede Szene steht wie ein Haus an der Häuserflucht: Front bei z = 0, +z zeigt zur
// Straße, x läuft längs. Menschen, Tannen und Papphaufen darin sind Bausteine der anderen Orte: info.zutaten nennt sie als
// [Baustein, x, y, z, ry, Farbe?] im Rahmen der Szene, der Plan (layout.js) setzt sie mit ihr in die Ortsstücke.
// SZENEN_BAU[name] = [Art, Angaben, make(b, lod)] (modellstadt-bauten.js trägt sie in seinen Baukasten ein).
import { PAL, CITY, mix } from './citycore.js';
import { clock } from './haus-bau.js';
import { bench, duck, tub, lantern, spruce } from './parts.js';
import { loft } from './wahrzeichen-formen.js';
import { brett, schriftAspekt } from './modellstadt-schrift.js';

const ZIEGEL = mix(PAL.brick, CITY.redStone, 0.4);
const HOLZ = mix(PAL.wood, CITY.sand, 0.45);
const KEKS = mix(PAL.orange, CITY.sand, 0.32);
const STAHL = mix(PAL.petrol, PAL.water, 0.32);
const DUNKEL = mix(PAL.glassDark, PAL.ink, 0.45);
// Flächen im Eimer der Scheiben (G), die abends von innen leuchten (citycore.js fensterlicht)
const ABENDS = { licht: true };
// die Farben der Kunststoffteile aus dem Bausatz
const GUSS = [PAL.chalk, PAL.signYellow, PAL.red, PAL.signBlue];

/** Tafel auf zwei Pfosten: Mitte (x, y, z), w breit. */
function standtafel(b, key, x, y, z, w, { rand = PAL.darkMetal, pfosten = PAL.timber, dick = 0.14, ry = 0 } = {}) {
  const h = w / schriftAspekt(key);
  b.at(x, 0, z, ry, () => {
    for (const s of [-1, 1]) b.F.box(s * w * 0.36, 0, -0.13, dick, y + h / 2 + 0.1, dick, pfosten, { skip: 'b' });
  });
  return brett(b, key, x, y, z, w, { rand, ry });
}

/** Rechteck als Loch oder Umriss für extrude. */
const eck = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
/** Rundbogen als Loch: Breite w, bis zum Kämpfer h, Fuß y. */
function bogen(x, y, w, h, n) {
  const r = w / 2;
  const pts = [[x - r, y], [x + r, y], [x + r, y + h]];
  for (let i = 1; i < n; i++) pts.push([x + Math.cos((i / n) * Math.PI) * r, y + h + Math.sin((i / n) * Math.PI) * r]);
  pts.push([x - r, y + h]);
  return pts;
}

/** Glatte Röhre vom Halbmesser r längs weg = [[x, y, z], …], an beiden Enden rund. */
function schlauch(part, weg, r, col, { seg = 8 } = {}) {
  const P = [];
  const N = [];
  const I = [];
  const norm = (v) => {
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  let q = null; // Normale, die der Weg mitführt
  weg.forEach((p, i) => {
    const a = weg[Math.max(0, i - 1)];
    const e = weg[Math.min(weg.length - 1, i + 1)];
    const t = norm([e[0] - a[0], e[1] - a[1], e[2] - a[2]]);
    q ??= Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const k = q[0] * t[0] + q[1] * t[1] + q[2] * t[2];
    q = norm([q[0] - k * t[0], q[1] - k * t[1], q[2] - k * t[2]]);
    const c = [t[1] * q[2] - t[2] * q[1], t[2] * q[0] - t[0] * q[2], t[0] * q[1] - t[1] * q[0]];
    for (let j = 0; j <= seg; j++) {
      const [co, si] = [Math.cos((j / seg) * Math.PI * 2), Math.sin((j / seg) * Math.PI * 2)];
      const n = [0, 1, 2].map((m) => q[m] * co + c[m] * si);
      P.push(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r);
      N.push(...n);
      if (i && j) {
        const m = i * (seg + 1) + j;
        I.push(m - seg - 2, m - 1, m, m - seg - 2, m, m - seg - 1);
      }
    }
  });
  part._tris(P, N, I, col, {});
  for (const p of [weg[0], weg[weg.length - 1]]) part.ball(...p, r, col, { ws: seg, hs: Math.max(3, seg >> 1) });
}

/** Vorplatz einer Szene: w × d hinter z = 0, h hoch, nah in Platten von rund s Metern leicht verschieden hell. */
function platten(b, w, d, h, s, col) {
  const { F } = b;
  F.box(0, 0, -d / 2, w, h, d, col, { skip: b.lod ? 'b' : 'bt' });
  if (b.lod) return;
  const nx = Math.round(w / s);
  const nz = Math.round(d / s);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const [x0, x1, z0, z1] = [(i / nx - 0.5) * w, ((i + 1) / nx - 0.5) * w, (-j / nz) * d, (-(j + 1) / nz) * d];
      F.quad([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], col, { k: [1.03, 0.96, 1, 0.93, 1.05][(i * 2 + j * 3) % 5] });
    }
  }
}

/** Treppe von (y0, z0) nach (y1, z1) mit n Stufen, w breit, Mitte x; fern eine Rampe. */
function treppe(b, x, w, y0, z0, y1, z1, n, col) {
  const { F } = b;
  if (b.lod) {
    F.quad([x - w / 2, y0, z0], [x + w / 2, y0, z0], [x + w / 2, y1, z1], [x - w / 2, y1, z1], col);
    return;
  }
  for (let i = 0; i < n; i++) {
    const y = y0 + ((i + 1) / n) * (y1 - y0);
    const h = (y1 - y0) / n;
    const za = z0 + (i / n) * (z1 - z0);
    const zb = z0 + ((i + 1) / n) * (z1 - z0);
    F.quad([x - w / 2, y - h, za], [x + w / 2, y - h, za], [x + w / 2, y, za], [x - w / 2, y, za], col, { k: 0.82 });
    F.quad([x - w / 2, y, za], [x + w / 2, y, za], [x + w / 2, y, zb], [x - w / 2, y, zb], col, { k: i % 2 ? 1.03 : 0.98 });
  }
}

// --- Der Bahnhof an der Hochbahn ------------------------------------------------------------------------------------
// Bahnsteig in der Höhe der Wagenböden (Gleismitte bei z = −26,5: die Hochbahn, 31,5 m hinter der Bordsteinkante, die Zeile
// 5 m), darunter eine Arkade aus Backstein, vorn die Freitreppe. Hamburg 3:40:00: „Warum diese Hochbahn?“ – seine Frage,
// sie steht hier als Stationsname; 3:22:26: „weil die nur umsteigen, wenn keiner guckt“
const STEIG = { y: 7.62, vorn: -19.7, hinten: -24.1, halb: 16 };
function bahnhof(b) {
  const { F, G } = b;
  const nah = !b.lod;
  const schrift = [];
  const { y, vorn, hinten, halb } = STEIG;
  platten(b, 33, 19.4, 0.14, 2.75, PAL.sidewalk);
  // Arkade unter dem Bahnsteig: je Seite drei Bögen, darin Türen und Schaufenster
  const loecher = [];
  const n = nah ? 8 : 4;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) loecher.push(bogen(s * (5.2 + i * 4.35), 0.14, 3.1, 3.1, n));
  F.extrude([[-halb, 0], [halb, 0], [halb, y - 0.62], [-halb, y - 0.62]], vorn - 0.6, vorn, ZIEGEL, { holes: loecher, g: [0.88, 1.03] });
  for (const s of [-1, 1]) F.box(s * (halb - 0.3), 0, (vorn - 0.6 + hinten) / 2, 0.6, y - 0.62, vorn - 0.6 - hinten, ZIEGEL, { skip: 'fb' });
  F.rect(0, 0.1, vorn - 1.1, 2 * halb - 1.2, 5.4, mix(DUNKEL, PAL.walnut, 0.35), { beide: true });
  F.box(0, y - 0.9, vorn + 0.06, 2 * halb + 0.3, 0.3, 0.34, PAL.stone, { skip: 'k' });
  F.box(0, 0.1, vorn + 0.05, 2 * halb + 0.2, 0.5, 0.2, PAL.stone, { skip: 'kb' });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (5.2 + i * 4.35);
      if (nah) {
        // Bogensteine und Schlussstein
        for (let k = 0; k < 7; k++) {
          const a = ((k + 0.5) / 7) * Math.PI;
          b.xf([x + Math.cos(a) * 1.72, 3.24 + Math.sin(a) * 1.72, vorn], [0, 0, a - Math.PI / 2], 1, () => F.box(0, -0.17, 0.05, 0.62, 0.36, 0.14, k === 3 ? PAL.stone : mix(ZIEGEL, PAL.chalk, 0.35), { skip: 'k' }));
        }
      }
      const tuer = i === 1;
      // Rahmen mit Oberlicht; in der Mitte jeder Seite eine Doppeltür
      G.rect(x, 0.14, vorn - 0.34, 3.0, 4.6, PAL.glassDark, { g: [1.2, 0.75], licht: true });
      F.box(x, 3.1, vorn - 0.3, 3.1, 0.16, 0.12, STAHL, { skip: 'k' });
      for (const dx of tuer ? [-1.05, 0, 1.05] : [-0.75, 0.75]) F.box(x + dx, 0.14, vorn - 0.3, 0.12, tuer ? 3 : 4.3, 0.12, STAHL, { skip: 'kb' });
      F.box(x, 0.14, vorn - 0.3, 3.1, tuer ? 0.14 : 0.75, 0.12, STAHL, { skip: 'k' });
      if (nah && tuer) for (const dx of [-0.14, 0.14]) F.box(x + dx, 1.05, vorn - 0.29, 0.05, 0.5, 0.1, CITY.gold, { skip: 'k' });
    }
  }
  // Bahnsteig: Platte mit heller Kante (der weiße Streifen an der Bahnsteigkante)
  F.box(0, y - 0.62, (vorn + hinten) / 2 + 0.12, 2 * halb, 0.62, vorn - hinten + 0.5, PAL.concrete, { skip: '' });
  F.box(0, y, hinten + 0.42, 2 * halb, 0.03, 0.3, PAL.chalk, { skip: 'b' });
  // Freitreppe mit Podest auf halber Höhe, Wangen aus Backstein
  const m = { y0: 0.14, y1: 3.86, z0: -5.2, z1: -11.4, z2: -13.2, z3: vorn + 0.1 };
  treppe(b, 0, 4.4, m.y0, m.z0, m.y1, m.z1, 21, PAL.stone);
  F.quad([-2.2, m.y1, m.z1], [2.2, m.y1, m.z1], [2.2, m.y1, m.z2], [-2.2, m.y1, m.z2], PAL.stone);
  treppe(b, 0, 4.4, m.y1, m.z2, y - 0.02, m.z3, 21, PAL.stone); // (die letzte Stufe liegt unter der Bahnsteigplatte)
  for (const s of [-1, 1]) {
    // Wange: Umriss in der Ebene x = const (b.at dreht die xy-Ebene des Umrisses auf die zy-Ebene)
    b.at(s * 2.45, 0, 0, -Math.PI / 2, () => {
      const pts = [[m.z0 + 0.5, 0], [m.z0 + 0.5, 1.15], [m.z0, 1.15], [m.z1, m.y1 + 1], [m.z2, m.y1 + 1], [m.z3, y + 1], [m.z3 - 0.1, 0]];
      F.extrude(pts, -0.25, 0.25, ZIEGEL, { g: [0.88, 1.03] });
      for (const [p, q] of [[1, 2], [2, 3], [3, 4], [4, 5]]) {
        const [[z0, y0], [z1, y1]] = [pts[p], pts[q]];
        F.extrude([[z0, y0], [z1, y1], [z1, y1 + 0.14], [z0, y0 + 0.14]], -0.33, 0.33, PAL.stone);
      }
    });
    F.box(s * 2.45, 0, m.z0 + 0.62, 0.95, 1.5, 0.95, PAL.stone, { skip: 'b' });
    lantern(b, s * 2.45, 1.5, m.z0 + 0.62, 1.7);
  }
  // Geländer vorn am Bahnsteig, zwei Hälften neben der Treppe
  for (const s of [-1, 1]) {
    const x0 = 2.75;
    const w = halb - x0 - 0.1;
    const xm = s * (x0 + w / 2);
    for (const [yy, t] of [[1.05, 0.09], [0.14, 0.06]]) F.box(xm, y + yy, vorn + 0.02, w, t, t, STAHL, { skip: 'lr' });
    const k = nah ? 28 : 4;
    for (let i = 0; i <= k; i++) F.box(s * (x0 + (i / k) * w), y, vorn + 0.02, i % 7 === 0 || !nah ? 0.1 : 0.04, 1.1, i % 7 === 0 || !nah ? 0.1 : 0.04, STAHL, { skip: 'tb' });
    // Seite
    F.box(s * (halb - 0.1), y + 1.05, (vorn + hinten) / 2 + 0.4, 0.09, 0.09, vorn - hinten - 0.8, STAHL, { skip: 'fk' });
    F.box(s * (halb - 0.1), y, (vorn + hinten) / 2 + 0.4, 0.05, 1.05, vorn - hinten - 0.8, mix(STAHL, PAL.glass, 0.4), { skip: 'tb' });
  }
  // Dach auf Stützen: zwei flache Flügel, nach außen ansteigend
  const yd = y + 3.5;
  const zd = -21.7;
  for (let i = 0; i < 6; i++) {
    const x = -13.5 + i * 5.4;
    F.cyl(x, y, zd, 0.17, 0.13, yd - y, STAHL, { seg: nah ? 8 : 5, top: false });
    if (!nah) continue;
    F.cyl(x, y, zd, 0.28, 0.2, 0.35, PAL.stone, { seg: 8 });
    for (const s of [-1, 1]) {
      F.rod([x, yd - 1.0, zd], [x, yd + 0.24, zd + s * 1.9], 0.055, STAHL, { seg: 5 });
      F.box(x, yd + 0.1, zd + s * 1.3, 0.12, 0.16, 2.5, STAHL, { skip: 't' });
    }
  }
  b.at(0, 0, 0, Math.PI / 2, () => {
    // Umriss in der Ebene (−z, y): Rinne in der Mitte
    F.extrude([[-zd - 2.9, yd + 0.55], [-zd, yd + 0.18], [-zd + 2.75, yd + 0.55], [-zd + 2.75, yd + 0.77], [-zd, yd + 0.42], [-zd - 2.9, yd + 0.77]], -15.4, 15.4, mix(STAHL, PAL.chalk, 0.12), { down: mix(HOLZ, PAL.chalk, 0.2) });
  });
  // Blende mit dem Stationsnamen zur Straße
  F.box(0, yd + 0.3, zd + 2.95, 31, 0.62, 0.14, STAHL);
  schrift.push(brett(b, 'bahnhof', 0, yd + 1.05, zd + 3.1, 14, { rand: PAL.chalk, tief: 0.16 }));
  for (const s of [-1, 1]) F.box(s * 5, yd + 0.3, zd + 2.92, 0.16, 1.4, 0.16, PAL.darkMetal, { skip: 'b' });
  // Bahnhofsuhr unter dem Dach, Bänke, Kübel
  b.at(-6.6, 0, zd + 0.62, 0, () => {
    F.box(0, yd - 0.4, -0.1, 0.07, 0.62, 0.07, PAL.darkMetal);
    b.xf([0, yd - 0.85, 0], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, -0.2, 0, 0.55, 0.55, 0.22, PAL.darkMetal, { seg: nah ? 18 : 10, bottom: true }));
    clock(b, 0, yd - 0.85, 0.48);
  });
  for (const x of [-10.8, 7.2, 12.6]) bench(b, x, y, zd + 0.75);
  for (const s of [-1, 1]) for (const [x, r] of [[4.6, 0.75], [9.3, 0.6], [14.6, 0.75]]) tub(b, s * x, 0.14, -2.2 - r, r, [PAL.red, PAL.signYellow, PAL.chalk]);
  // „Umsteigen nur, wenn keiner guckt“: groß neben der Treppe
  schrift.push(standtafel(b, 'umsteigen', 6.7, 2.75, -5.6, 5.2, { rand: PAL.chalk, pfosten: PAL.steel }));
  // wer umsteigen will, wartet, bis keiner guckt: Alle stehen da und tun so, als wäre nichts
  const z = -20.7;
  const zutaten = [
    ['mann_stand', -12.4, y, z - 0.3, 0.5], ['frau_stand', -9.2, y, z, -0.3], ['opa_stand', -3.4, y, z, 0.2], ['frau2_stand', 4.4, y, z, -0.4],
    ['kind_stand', 5.2, y, z + 0.1, 0.3], ['mann_stand', 10.2, y, z - 0.2, 0.1], ['frau_stand', 14.4, y, z - 0.3, -0.6],
  ];
  return { w: 33, d: 24.4, h: yd + 2, schrift, zutaten };
}

// --- Folge zu Folge bauen wir ein Haus ---------------------------------------------------------------------------------
/**
 * Gussast eines Bausatzes: Rahmen aus Stäben, w × h, darin die Einzelteile an kurzen Stegen. teile: [[Art, x, y], …]
 * (x von links, y von unten): fenster, tuer, treppe, kamin.
 */
function gussast(b, w, h, col, teile) {
  const { F } = b;
  const r = 0.11;
  const seg = b.lod ? 4 : 6;
  const stab = (p, q) => F.rod(p, q, r, col, { seg, caps: true });
  stab([0, 0, 0], [w, 0, 0]);
  stab([0, h, 0], [w, h, 0]);
  stab([0, 0, 0], [0, h, 0]);
  stab([w, 0, 0], [w, h, 0]);
  stab([0, h / 2, 0], [w, h / 2, 0]);
  for (const [art, x, y] of teile) {
    if (art === 'fenster') {
      F.extrude(eck(x, y, 1.15, 1.45), -0.06, 0.06, col, { holes: [eck(x - 0.25, y + 0.15, 0.36, 0.5), eck(x + 0.25, y + 0.15, 0.36, 0.5), eck(x - 0.25, y + 0.78, 0.36, 0.5), eck(x + 0.25, y + 0.78, 0.36, 0.5)] });
    } else if (art === 'tuer') {
      F.extrude(eck(x, y, 1.05, 2.1), -0.06, 0.06, col, { holes: [bogen(x, y + 1.25, 0.6, 0.25, b.lod ? 3 : 6)] });
      if (!b.lod) F.rect(x, y + 0.2, 0.075, 0.6, 0.8, col, { k: 0.86 });
    } else if (art === 'kamin') {
      F.box(x, y, 0, 0.7, 1.5, 0.5, col);
      F.box(x, y + 1.5, 0, 0.9, 0.2, 0.7, col);
    } else {
      F.extrude([[x - 0.8, y], [x + 0.8, y], [x + 0.8, y + 1.4], [x + 0.4, y + 1.4], [x + 0.4, y + 1.05], [x, y + 1.05], [x, y + 0.7], [x - 0.4, y + 0.7], [x - 0.4, y + 0.35], [x - 0.8, y + 0.35]], -0.3, 0.3, col);
    }
    // Angüsse: zum nächsten Stab nach unten und oben
    const y0 = y > h / 2 ? h / 2 : 0;
    F.rod([x, y0, 0], [x, y + 0.04, 0], 0.045, col, { seg: 4 });
  }
}

/** Hauswand als Scheibe: b breit, h hoch, t dick, mit Löchern; Außenseite bei z = 0. */
const wand = (b, w, h, t, col, holes, o = {}) => b.F.extrude(eck(0, 0, w, h), -t, 0, col, { holes, ...o });

/** Rohbau 7,4 × 7,4 m nach Folge 1, 2 oder 3 des Bausatzes, Front bei z = 0. */
function rohbau(b, folge, farbe) {
  const { F } = b;
  const nah = !b.lod;
  const W = 7.4;
  const t = 0.3;
  const H = 3.5;
  // Grundplatte mit erhabenem Umriss
  F.box(0, 0, -W / 2, W + 1.3, 0.3, W + 1.3, PAL.concrete, { skip: 'b' });
  const y = 0.3;
  if (folge === 1) {
    for (const s of [-1, 1]) {
      F.box(0, y, -W / 2 + s * (W / 2 - t / 2), W, 0.42, t, farbe, { skip: 'b' });
      F.box(s * (W / 2 - t / 2), y, -W / 2, t, 0.42, W - 2 * t, farbe, { skip: 'bfk' });
    }
    F.box(-0.8, y, -W / 2, t, 0.42, W - 2 * t, farbe, { skip: 'bfk' });
    // das erste Teil steht: die Haustür
    F.extrude(eck(1.4, y, 1.5, 2.55), -t / 2 - 0.12, -t / 2 + 0.12, PAL.chalk, { holes: [eck(1.4, y + 0.02, 1.1, 2.2)] });
    F.box(1.4, y, -t / 2, 1.1, 2.2, 0.1, PAL.door[0], { skip: 'b' });
    return y + 2.6;
  }
  const vorn = [eck(1.4, 0.02, 1.15, 2.2), eck(-1.8, 0.95, 1.5, 1.45)];
  const seite = [eck(0, 0.95, 1.5, 1.45)];
  b.at(0, y, 0, 0, () => wand(b, W, H, t, farbe, vorn));
  b.at(0, y, -W, Math.PI, () => wand(b, W, H, t, farbe, seite));
  b.at(-W / 2, y, -W / 2, -Math.PI / 2, () => wand(b, W - 2 * t, H, t, farbe, seite, { sides: true }));
  b.at(W / 2, y, -W / 2, Math.PI / 2, () => wand(b, W - 2 * t, H, t, farbe, seite, { sides: true }));
  b.at(0, y, 0, 0, () => {
    F.box(1.4, 0, -t / 2, 1.1, 2.2, 0.1, PAL.door[1], { skip: 'b' });
    fenster(b, -1.8, 0.95, 1.5, 1.45, -t / 2);
  });
  if (folge === 2) {
    // Geschossdecke halb gelegt, die Balken schauen heraus
    for (let i = 0; i < 6; i++) F.box(-W / 2 + 0.9 + i * 1.12, y + H - 0.28, -W / 2, 0.2, 0.24, W - 2 * t, HOLZ, { skip: 'fk' });
    F.box(-W / 4, y + H - 0.04, -W / 2, W / 2 - t, 0.1, W - 2 * t, HOLZ, { skip: '' });
    return y + H + 0.1;
  }
  // Folge 3: Giebel, Dachstuhl, eine Dachseite gedeckt, die andere noch Sparren
  const rh = 3.2;
  const y1 = y + H;
  for (const s of [-1, 1]) b.at(s * (W / 2 - t / 2), 0, -W / 2, Math.PI / 2, () => F.extrude([[-W / 2, y1], [W / 2, y1], [0, y1 + rh]], -t / 2, t / 2, farbe, { holes: [eck(0, y1 + 0.6, 0.9, 1.1)] }));
  const L = Math.hypot(W / 2 + 0.5, rh);
  const neig = Math.atan2(rh, W / 2);
  F.box(0, y1 + rh - 0.22, -W / 2, W + 0.5, 0.24, 0.2, HOLZ);
  for (let i = 0; i < 8; i++) {
    const x = -W / 2 + 0.15 + (i / 7) * (W - 0.3);
    for (const s of [-1, 1]) b.xf([x, y1 + rh, -W / 2], [s * neig, 0, 0], 1, () => F.box(0, -0.2, s * (L / 2), 0.14, 0.18, L, HOLZ, { skip: 'k' }));
  }
  // die gedeckte Seite: vorn, bis auf die letzten Reihen
  b.xf([0, y1 + rh, -W / 2], [neig, 0, 0], 1, () => {
    const reihen = nah ? 7 : 1;
    const l = L * 0.72;
    for (let i = 0; i < reihen; i++) F.box(-0.7, 0.02, L - ((i + 0.5) / reihen) * l, W - 1.2, 0.1 + (i % 2) * 0.03, l / reihen + 0.06, PAL.roof[0], { k: 1 - (i % 2) * 0.05 });
  });
  return y1 + rh + 0.2;
}
/** Fenster mit Kreuz in einer Laibung bei z; fern nur die Scheibe, damit nachts dasselbe Fenster hell ist. */
function fenster(b, x, y, w, h, z) {
  const { F, G } = b;
  G.rect(x, y, z, w, h, PAL.glass, { g: [0.8, 1.15], licht: true, beide: true });
  if (b.lod) return;
  for (const [dx, dy, ww, hh] of [[0, 0, w, 0.09], [0, h - 0.09, w, 0.09], [0, h / 2 - 0.04, w, 0.08], [-w / 2 + 0.045, 0, 0.09, h], [w / 2 - 0.045, 0, 0.09, h], [0, 0, 0.08, h]]) F.box(x + dx, y + dy, z, ww, hh, 0.09, PAL.frame);
}

function bauplatz(b) {
  const { F } = b;
  const nah = !b.lod;
  const schrift = [];
  platten(b, 45, 19.2, 0.1, 3.2, mix(PAL.sidewalk, CITY.sand, 0.65));
  // drei Folgen nebeneinander: Grundriss, Mauern, Dachstuhl
  let h = 0;
  const farben = [PAL.wall[1], PAL.wall[2], PAL.wall[3]];
  for (const [i, x] of [-17.3, -7.2, 2.9].entries()) {
    b.at(x, 0.1, -4.4, 0, () => {
      h = Math.max(h, rohbau(b, i + 1, farben[i]));
    });
    // Nummer der Folge auf einem Steckschild davor
    F.box(x - 3.1, 0.1, -2.6, 0.1, 1.1, 0.1, PAL.timber, { skip: 'b' });
    F.box(x - 3.1, 1.05, -2.55, 1.05, 0.8, 0.09, GUSS[i + 1]);
    for (let k = 0; k <= i; k++) F.box(x - 3.1 + (k - i / 2) * 0.24, 1.2, -2.49, 0.12, 0.5, 0.05, PAL.chalk, { skip: 'k' });
  }
  schrift.push(standtafel(b, 'folge', -7.2, 1.55, -1.1, 9.6, { rand: PAL.red }));
  // Gussäste mit den nächsten Teilen, in Ständern
  const aeste = [
    [9.1, -8.6, 0.16, 0, [['fenster', 1.1, 0.5], ['fenster', 2.7, 0.5], ['tuer', 4.4, 0.3], ['fenster', 1.1, 3.4], ['kamin', 2.75, 3.3], ['fenster', 4.4, 3.4]]],
    [14.9, -11.2, -0.12, 2, [['treppe', 1.4, 0.4], ['tuer', 3.6, 0.3], ['fenster', 1.2, 3.4], ['fenster', 2.8, 3.4], ['fenster', 4.4, 3.4]]],
  ];
  for (const [x, z, ry, f, teile] of aeste) {
    b.at(x, 0, z, ry, () => {
      for (const s of [0.7, 4.8]) {
        F.box(s, 0.1, 0, 0.26, 0.55, 1.5, PAL.timber, { skip: 'b' });
      }
      b.xf([0, 0.62, 0], [-0.05, 0, 0], 1, () => gussast(b, 5.5, 5.6, GUSS[f], teile));
    });
  }
  // der Bauplan auf einem Bauzaun-Brett
  schrift.push(standtafel(b, 'bauplan', 11.8, 2.55, -2.4, 5.2, { rand: HOLZ }));
  // Zeitschriftenkiosk: ein Büdchen mit runder Ecke, vorn hängt Heft 1 dreimal aus
  b.at(19.4, 0.1, -3.4, 0, () => {
    F.rbox(0, 0, -1.6, 4.6, 0.5, 3.2, 0.5, PAL.stone, { seg: 3 });
    F.rbox(0, 0.5, -1.6, 4.4, 2.5, 3.0, 0.5, PAL.signYellow, { seg: 3, top: false, g: [0.9, 1.04] });
    F.rbox(0, 3.0, -1.6, 5.2, 0.24, 3.9, 0.6, PAL.red, { seg: 3, bottom: true });
    F.rbox(0, 3.24, -1.6, 4.3, 0.2, 3.0, 0.5, PAL.chalk, { seg: 3 });
    if (nah) {
      F.box(0, 0.92, 0.17, 4.1, 0.08, 0.6, HOLZ);
      for (let i = 0; i < 7; i++) F.box(-1.75 + i * 0.58, 1.0, 0.22, 0.42, 0.12 + (i % 3) * 0.05, 0.36, [PAL.signBlue, PAL.chalk, PAL.signBlue, PAL.red][i % 4]);
    }
  });
  for (const dx of [-1.38, 0, 1.38]) schrift.push(brett(b, 'heft', 19.4 + dx, 2.1, -3.36, 1.16, { rand: PAL.chalk, tief: 0.06, luft: 0.03 }));
  return { w: 45, d: 19.2, h: Math.max(h, 7), schrift };
}

// --- Bananen-Studio und Sprachstudio -------------------------------------------------------------------------------------
/** fn in einem verschobenen, um ry gedrehten Rahmen bauen; Tafeln und Zutaten, die es nennt, kommen im Rahmen der Szene zurück. */
function rahmen(b, x, y, z, ry, fn) {
  let out;
  b.at(x, y, z, ry, () => {
    out = fn();
  });
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return {
    ...out,
    schrift: (out.schrift ?? []).map((f) => ({ ...f, x: x + f.x * c + f.z * s, y: y + f.y, z: z - f.x * s + f.z * c, ry: (f.ry ?? 0) + ry })),
    zutaten: (out.zutaten ?? []).map(([n, px, py, pz, r = 0, ...rest]) => [n, x + px * c + pz * s, y + py, z - px * s + pz * c, r + ry, ...rest]),
  };
}

/** Bürostuhl, Sitz 0,475 m hoch (Leute sitzen darauf: people.js _sit), Lehne hinten (−z). */
function stuhl(b, x, y, z, ry, col) {
  const { F } = b;
  b.at(x, y, z, ry, () => {
    F.cyl(0, 0, 0, 0.3, 0.26, 0.07, PAL.darkMetal, { seg: b.lod ? 5 : 10 });
    F.cyl(0, 0.07, 0, 0.05, 0.05, 0.32, PAL.steel, { seg: 6, top: false });
    F.rbox(0, 0.38, 0, 0.62, 0.1, 0.6, 0.14, col, { seg: 2, bottom: true });
    b.xf([0, 0.5, -0.3], [-0.12, 0, 0], 1, () => F.rbox(0, 0, 0, 0.58, 0.95, 0.12, 0.05, col, { seg: 2 }));
  });
}
/** Mikrofon am Schwenkarm: Fuß auf dem Tisch bei (x, y, z), der Kopf hängt bei hin. */
function mikrofon(b, x, y, z, hin) {
  const { F } = b;
  const m = [(x + hin[0]) / 2 + 0.25, y + 0.75, (z + hin[2]) / 2];
  F.rod([x, y, z], m, 0.025, PAL.darkMetal, { seg: 5 });
  F.rod(m, [hin[0], hin[1] + 0.1, hin[2]], 0.025, PAL.darkMetal, { seg: 5 });
  F.ball(hin[0], hin[1], hin[2], 0.12, CITY.ink, { ws: 8, hs: 6, sy: 1.25 });
}
/** Studioleuchte auf Stativ, strahlt nach +z. */
function leuchte(b, x, y, z, ry) {
  const { F, L } = b;
  b.at(x, y, z, ry, () => {
    for (let i = 0; i < 3; i++) F.rod([0, 0.9, 0], [Math.sin(i * 2.09) * 0.45, 0, Math.cos(i * 2.09) * 0.45], 0.022, PAL.darkMetal, { seg: 4 });
    F.rod([0, 0.9, 0], [0, 2.1, 0], 0.028, PAL.darkMetal, { seg: 5 });
    b.xf([0, 2.15, 0], [0.25, 0, 0], 1, () => {
      F.frust(0, -0.4, 0, 0.9, 0.3, 0.9, 0.3, 0.8, CITY.ink);
      L.rect(0, -0.34, 0.16, 0.78, 0.68, PAL.haze);
    });
  });
}
/** Die lustige Tapete: Kreide mit drei Reihen Bananen, Mitte unten bei (0, y, z), w × h. Sie leuchtet abends mit. */
function tapete(b, y, z, w, h) {
  const { G } = b;
  const n = b.lod ? 2 : 6;
  const s = h / 3;
  const m = Math.round(w / s);
  const kurve = (a, c, e) => Array.from({ length: n + 1 }, (_, i) => [0, 1].map((k) => (1 - i / n) ** 2 * a[k] + 2 * (1 - i / n) * (i / n) * c[k] + (i / n) ** 2 * e[k]));
  const unten = kurve([-0.46, 0.2], [-0.1, -0.5], [0.44, -0.02]);
  const oben = kurve([-0.36, 0.26], [-0.02, -0.14], [0.42, 0.1]);
  G.rect(0, y, z, w, h, PAL.chalk, ABENDS);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < m; i++) {
      b.xf([-w / 2 + (i + 0.3 + (j % 2) * 0.4) * (w / m), y + (j + 0.5) * s, z + 0.012], [0, 0, 1 - ((i * 7 + j * 5) % 5) * 0.5], s * 0.76, () => {
        for (let k = 0; k < n; k++) G.quad([...unten[k], 0], [...unten[k + 1], 0], [...oben[k + 1], 0], [...oben[k], 0], PAL.signYellow, ABENDS);
        if (b.lod) return;
        G.rect(-0.42, 0.18, 0.012, 0.1, 0.11, PAL.ink);
        G.rect(0.45, -0.02, 0.012, 0.07, 0.12, PAL.ink);
      });
    }
  }
}
/** „LIVE“ als Leuchtkasten, Mitte (x, y, z), w breit: Schild und Buchstaben leuchten selbst, die rote Lampe „auf Sendung“. */
function leuchtkasten(b, x, y, z, w) {
  const { F, L } = b;
  const h = w * 0.43;
  const s = h * 0.62; // Höhe der Buchstaben
  const d = s * 0.21; // Strichstärke
  F.box(x, y - h / 2 - 0.08, z - 0.2, w + 0.16, h + 0.16, 0.4, PAL.ink);
  b.at(x, y - s / 2, z, 0, () => {
    L.rect(0, (s - h) / 2, 0.012, w, h, PAL.red);
    const strich = (x0, y0, ww, hh) => L.rect(x0 + ww / 2, y0, 0.024, ww, hh, PAL.haze);
    let cx = -1.345 * s;
    strich(cx, 0, d, s);
    strich(cx + d, 0, 0.6 * s - d, d);
    cx += 0.77 * s;
    strich(cx, 0, d, s);
    cx += d + 0.15 * s;
    const v = 0.8 * s;
    for (const r of [0, 1]) {
      const px = (t) => cx + (r ? v - t : t);
      const ecken = [[px(0), s], [px(v / 2 - d / 2), 0], [px(v / 2 + d / 2), 0], [px(d * 1.1), s]];
      L.quad(...(r ? ecken.reverse() : ecken).map(([a, c]) => [a, c, 0.024]), PAL.haze);
    }
    cx += v + 0.16 * s;
    strich(cx, 0, d, s);
    for (const [y0, l] of [[0, 0.6], [s / 2 - d / 2, 0.53], [s - d, 0.6]]) strich(cx + d, y0, l * s - d, d);
  });
}
// „Bananen-Studio“ und „ich habe eine lustige Tapete besorgt“ (https://youtu.be/tzqvhAvMlH4?t=131), darüber das
// Sprachstudio: „in seinem riesigen Center“, „über 120 Schalthebel“, „vier Monitoren“
// (https://youtu.be/hwIbo9D8WAI?t=90). Vorn offen wie ein Puppenhaus und dem ankommenden Wagen entgegengedreht, damit man
// hineinsieht; abends brennt drinnen Licht
function studio(b) {
  const nah = !b.lod;
  const { F, G, L } = b;
  platten(b, 16, 13, 0.12, 2.6, PAL.sidewalk);
  const W = 11.4;
  const D = 5.4;
  const H = 3.5; // Geschosshöhe mit Decke
  const S = 0.34; // Sockel und Decken
  const kern = rahmen(b, -0.4, 0.12, -3.6, 0.42, () => {
    const schrift = [];
    const wandF = PAL.signYellow;
    for (let e = 0; e < 3; e++) F.box(0, e * H, -D / 2, W + 0.7, S, D + 0.5, e === 2 ? PAL.darkMetal : PAL.frame, { skip: e ? '' : 'b' });
    for (const s of [-1, 1]) F.box(s * (W / 2 + 0.16), S, -D / 2 - 0.05, 0.32, 2 * H - S, D + 0.1, wandF, { skip: 'tb' });
    F.box(0, S, -D - 0.12, W, 2 * H - S, 0.3, wandF, { skip: 'tblr' });
    // Rückwände: unten die Bananentapete, oben Schaumstoff in Petrol; dazu die Seitenwände und die Decken von innen
    const innen = H - S;
    tapete(b, S, -D + 0.05, W, innen);
    G.rect(0, H + S, -D + 0.05, W, innen, mix(PAL.petrol, PAL.water, 0.25), ABENDS);
    for (const y of [S, H + S]) {
      G.quad([-W / 2 + 0.02, y, 0], [-W / 2 + 0.02, y, -D], [-W / 2 + 0.02, y + innen, -D], [-W / 2 + 0.02, y + innen, 0], wandF, ABENDS);
      G.quad([W / 2 - 0.02, y, -D], [W / 2 - 0.02, y, 0], [W / 2 - 0.02, y + innen, 0], [W / 2 - 0.02, y + innen, -D], wandF, ABENDS);
      G.quad([-W / 2, y + innen - 0.02, -D], [W / 2, y + innen - 0.02, -D], [W / 2, y + innen - 0.02, 0], [-W / 2, y + innen - 0.02, 0], PAL.chalk, ABENDS);
    }
    if (nah) for (let i = 0; i < 19; i++) for (let j = 0; j < 2; j++) F.box(-W / 2 + (i + 0.5) * (W / 19), H + S + 0.12 + j * 1.55, -D + 0.08, 0.36, 1.32, 0.09, mix(PAL.petrol, PAL.water, 0.4), { skip: 'kb' });
    // die Böden: Holz unten, Teppich oben
    F.quad([-W / 2, S + 0.012, 0], [W / 2, S + 0.012, 0], [W / 2, S + 0.012, -D], [-W / 2, S + 0.012, -D], HOLZ);
    F.quad([-W / 2, H + S + 0.012, 0], [W / 2, H + S + 0.012, 0], [W / 2, H + S + 0.012, -D], [-W / 2, H + S + 0.012, -D], mix(PAL.red, PAL.walnut, 0.35));
    // unten: Schreibtisch mit zwei Bildschirmen und Mikrofon, dahinter der Stuhl, links und rechts Leuchten, ein grünes Sofa
    b.at(-1.0, S, -2.5, 0, () => {
      F.rbox(0, 0.86, 0, 3.7, 0.12, 1.25, 0.1, PAL.walnut, { seg: 2, bottom: true });
      for (const s of [-1, 1]) F.box(s * 1.6, 0, 0, 0.12, 0.86, 1.05, PAL.darkMetal, { skip: 'tb' });
      F.box(0, 0.3, -0.4, 3.1, 0.56, 0.06, PAL.walnut, { k: 0.85 });
      for (const s of [-1, 1]) b.at(s * 0.72 - 0.35, 0.98, -0.12, s * 0.22 + Math.PI, () => {
        F.box(0, 0, 0, 0.36, 0.05, 0.24, PAL.darkMetal);
        F.box(0, 0.05, 0, 0.07, 0.3, 0.07, PAL.darkMetal);
        F.box(0, 0.3, 0, 1.22, 0.74, 0.07, CITY.ink);
        G.rect(0, 0.35, 0.045, 1.12, 0.64, s > 0 ? PAL.signBlue : PAL.water, { licht: true });
      });
      mikrofon(b, 1.45, 0.98, 0.2, [0.55, 1.72, 0.05]);
      // eine Flasche Bananensaft und eine Schale Bananen
      F.lathe(1.25, 0.98, 0.35, [[0.09, 0], [0.1, 0.05], [0.1, 0.3], [0.04, 0.42], [0.04, 0.5]], [PAL.signYellow, PAL.signYellow, PAL.signYellow, PAL.signGreen], { seg: nah ? 10 : 5 });
    });
    stuhl(b, -1.2, S, -3.7, 0, PAL.red);
    leuchte(b, -4.8, S, -1.3, 0.75);
    leuchte(b, 1.9, S, -1.1, -0.7);
    b.at(4.05, S, -3.5, -0.35, () => {
      if (nah) for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.box(sx, 0.01, sz * 0.36, 0.1, 0.16, 0.1, PAL.darkMetal, { skip: 'tb' });
      F.rbox(0, 0.12, 0, 2.4, 0.42, 1.0, 0.16, PAL.awning[2], { seg: 2 });
      F.rbox(0, 0.5, -0.42, 2.4, 0.62, 0.3, 0.12, PAL.awning[2], { seg: 2 });
      for (const s of [-1, 1]) F.rbox(s * 1.12, 0.12, 0.02, 0.28, 0.72, 1.0, 0.1, PAL.awning[2], { seg: 2 });
    });
    // oben: vier Monitore über der Wand voller Schalthebel, davor das Pult mit zwei Stühlen
    schrift.push(brett(b, 'monitore', -0.6, H + 2.92, -D + 0.24, 5.0, { rand: PAL.darkMetal, tief: 0.2 }));
    // (die Rahmen übereinander, nicht ineinander: 1,5 cm Luft)
    schrift.push(brett(b, 'hebel', -0.6, H + 1.36, -D + 0.24, 5.9, { rand: PAL.steel, tief: 0.2 }));
    schrift.push(brett(b, 'hebelzahl', 4.15, H + 2.3, -D + 0.22, 2.5, { rand: PAL.red, tief: 0.08 }));
    b.at(-0.6, H + S, -3.3, 0, () => {
      F.rbox(0, 0.72, 0, 5.2, 0.12, 0.95, 0.1, PAL.walnut, { seg: 2, bottom: true });
      for (const s of [-1, 1]) F.box(s * 2.3, 0, 0, 0.12, 0.72, 0.8, PAL.darkMetal, { skip: 'tb' });
      if (nah) for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) F.box(-2.3 + i * 0.2, 0.84, -0.2 + j * 0.34, 0.05, 0.09 + ((i * 5 + j * 3) % 4) * 0.02, 0.05, GUSS[(i + j) % 4], { skip: 'b' });
      mikrofon(b, -2.3, 0.84, 0.2, [-1.25, 1.3, 0.35]);
      mikrofon(b, 2.3, 0.84, 0.2, [1.05, 1.3, 0.35]);
    });
    for (const x of [-1.85, 0.65]) stuhl(b, x, H + S, -2.1, Math.PI, PAL.darkMetal);
    // Leuchtröhren unter den Decken, Rahmen vorn
    for (const e of [1, 2]) for (const x of [-3, 3]) L.box(x, e * H - 0.09, -2.6, 2.6, 0.09, 0.16, PAL.haze, { skip: 't' });
    // Namen an den Kanten der Decken
    schrift.push(brett(b, 'studio', 0, H + 0.17, 0.4, 7.6, { rand: PAL.ink, tief: 0.14 }));
    schrift.push(brett(b, 'sprach', 0, 2 * H + 0.5, 0.4, 6.2, { rand: PAL.chalk, tief: 0.14 }));
    // auf dem Dach: Schüssel zum Senden und die rote Lampe „auf Sendung“
    b.at(-3.9, 2 * H + S, -3.4, 0.5, () => {
      F.cyl(0, 0, 0, 0.09, 0.07, 1.0, PAL.steel, { seg: 6 });
      b.xf([0, 1.35, 0.1], [0.9, 0, 0], 1, () => {
        F.lathe(0, 0, 0, [[0.08, -0.32], [0.62, -0.2], [1.0, 0.06]], PAL.chalk, { seg: nah ? 16 : 8, top: false, bottom: true });
        F.lathe(0, 0.02, 0, [[0.98, 0.04], [0.6, -0.2], [0, -0.28]], PAL.chalk, { seg: nah ? 16 : 8, top: false, k: 0.88 });
        F.rod([0, -0.26, 0], [0, 0.55, 0], 0.03, PAL.darkMetal, { seg: 5, caps: true });
      });
    });
    leuchtkasten(b, 4.2, 2 * H + 2.15, -1.6, 2.7);
    for (const s of [-1, 1]) F.box(4.2 + s * 0.8, 2 * H + S - 0.02, -1.8, 0.09, 1.3, 0.09, PAL.darkMetal, { skip: 'tb' });
    return {
      schrift,
      // der Mann mit der Kamera filmt, oben sitzen die beiden Stimmen des Sprachstudios am Pult
      zutaten: [['fan_film', 0.1, S, -0.75, Math.PI + 0.35], ['mann_sit', -1.85, H + S, -2.1, Math.PI], ['frau_sit', 0.65, H + S, -2.1, Math.PI]],
    };
  });
  return { w: 16, d: 13, h: 2 * H + 3, schrift: kern.schrift, zutaten: kern.zutaten };
}

// --- Der Angler am grünen Knopf ------------------------------------------------------------------------------------------
// Hamburg 2:10:24: „Petri Heil“ … „Wenn du da auf diesen grünen Knopf drückst, dann wird der Angler diesen … Stopfen oder
// sowas ziehen“, das Wasser läuft ab und kommt wieder. Das Becken steht aufgeschnitten auf dem Platz, vorn sieht man
// hinein; Wasser und Stöpsel bewegt modellstadt-leben.js (SEE: Maße im Rahmen der Szene)
export const SEE = { x: 0.6, z: -4.6, ry: -0.32, w: 8.6, d: 4.4, y0: 0.72, hoch: 1.9, loch: [1.3, -0.7], haken: 3.55 };
function angler(b) {
  const { F } = b;
  const nah = !b.lod;
  platten(b, 14, 11.5, 0.12, 2.4, PAL.sidewalk);
  const { w, d, y0, hoch, loch } = SEE;
  const kern = rahmen(b, SEE.x, 0.12, SEE.z, SEE.ry, () => {
    const schrift = [];
    const erde = mix(PAL.earth, CITY.sand, 0.3);
    const y = y0 - 0.12;
    const o = y + hoch + 0.25; // Oberkante des Ufers
    // Sockel mit Erdschichten, Wände, hinten und an den Seiten Wiese
    F.box(0, 0, 0, w + 1.8, y, d + 1.6, erde, { skip: 'bt' });
    F.box(0, y - 0.22, d / 2 + 0.81, w + 1.82, 0.12, 0.03, mix(erde, PAL.earth, 0.6), { skip: 'k' });
    F.box(0, y, -d / 2 - 0.4, w + 1.8, hoch + 0.25, 0.8, erde, { skip: 'bt' });
    for (const s of [-1, 1]) F.box(s * (w / 2 + 0.45), y, 0.4, 0.9, hoch + 0.25, d + 0.8, erde, { skip: 'btk' });
    // Beckenboden und blaue Rückwand
    F.quad([-w / 2, y, d / 2 + 0.7], [w / 2, y, d / 2 + 0.7], [w / 2, y, -d / 2], [-w / 2, y, -d / 2], mix(CITY.sand, PAL.water, 0.25));
    F.rect(0, y, -d / 2 + 0.05, w, hoch + 0.2, mix(PAL.water, CITY.sand, 0.4));
    // Gras auf dem Ufer, mit weicher Kante
    const gras = PAL.grass[1];
    F.box(0, o, -d / 2 - 0.4, w + 1.9, 0.14, 0.9, gras, { skip: 'b' });
    for (const s of [-1, 1]) F.box(s * (w / 2 + 0.47), o, 0.42, 0.96, 0.14, d + 0.78, gras, { skip: 'bk' });
    // Glasscheibe vorn: Rahmen aus dunklem Metall (das Glas selbst bleibt weg: man sieht hinein)
    for (const s of [-1, 1]) F.box(s * (w / 2 - 0.05), y, d / 2 + 0.76, 0.14, hoch + 0.35, 0.12, PAL.darkMetal, { skip: 'b' });
    F.box(0, y, d / 2 + 0.76, w, 0.12, 0.12, PAL.darkMetal, { skip: 'lr' });
    F.box(0, y + hoch + 0.23, d / 2 + 0.76, w, 0.12, 0.12, PAL.darkMetal, { skip: 'lr' });
    if (nah) for (const dx of [-w / 6, w / 6]) F.box(dx, y + 0.1, d / 2 + 0.76, 0.07, hoch + 0.2, 0.09, PAL.darkMetal, { skip: 'tb' });
    // Abfluss: dunkles Loch mit Kragen
    F.lathe(loch[0], y, loch[1], [[0.46, 0.012], [0.42, 0.07], [0.3, 0.07], [0.3, 0.02]], PAL.steel, { seg: nah ? 14 : 8, top: false });
    F.disc(loch[0], y + 0.018, loch[1], 0.3, CITY.ink, { up: true, seg: nah ? 14 : 8 });
    if (nah) {
      // Steine, Schilf und Seerosenblätter am Rand
      for (const [px, pz, r] of [[-3.6, -1.5, 0.34], [-3.2, -1.2, 0.22], [3.7, 0.9, 0.3], [-0.9, -1.6, 0.26], [3.3, -1.6, 0.36]]) F.ball(px, y + r * 0.35, pz, r, PAL.stone, { ws: 7, hs: 4, sy: 0.7 });
      for (let i = 0; i < 11; i++) {
        const px = w / 2 + 0.35 + (i % 4) * 0.18;
        const pz = -1.6 + i * 0.3;
        F.rod([px, o + 0.1, pz], [px + 0.08, o + 1.0 + (i % 3) * 0.22, pz], 0.022, CITY.leaf, { seg: 4 });
        if (i % 2) F.cyl(px + 0.08, o + 0.85 + (i % 3) * 0.22, pz, 0.05, 0.05, 0.26, PAL.walnut, { seg: 5 });
      }
    }
    // Hocker, Eimer und die Angel; der Angler sitzt hinten am Ufer
    const ax = loch[0] + 0.6;
    const az = -d / 2 - 0.42;
    F.cyl(ax, o + 0.1, az, 0.3, 0.27, 0.36, PAL.red, { seg: nah ? 10 : 6 });
    F.lathe(ax + 1.0, o + 0.12, az + 0.1, [[0.2, 0], [0.26, 0.42]], PAL.signBlue, { seg: 8, top: false });
    F.disc(ax + 1.0, o + 0.46, az + 0.1, 0.23, PAL.water, { up: true, seg: 8 });
    const spitze = [loch[0], y + SEE.haken + 0.35, loch[1]];
    F.rod([ax - 0.12, o + 1.05, az + 0.35], spitze, 0.032, PAL.walnut, { r1: 0.012, seg: 5 });
    schrift.push(standtafelAuf(b, 'petri', -2.4, o + 1.0, -d / 2 - 0.35, 3.4, o));
    return { schrift, zutaten: [['opa_sit', ax, o - 0.02, az, 0.12]] };
  });
  // der grüne Knopf: groß, auf einem Pult mit schräger Oberseite vorn am Gehweg
  const kx = -5.9;
  const kz = -1.3;
  b.at(kx, 0.12, kz, Math.PI / 2, () => F.extrude([[-0.46, 0], [0.46, 0], [0.4, 1.16], [-0.4, 0.86]], -0.42, 0.42, PAL.darkMetal));
  b.xf([kx, 0.12 + 1.01, kz], [0.359, 0, 0], 1, () => {
    F.cyl(0, 0, 0, 0.36, 0.34, 0.07, PAL.chalk, { seg: nah ? 20 : 8 });
    F.ball(0, 0.05, 0, 0.27, PAL.signGreen, { ws: nah ? 18 : 8, hs: nah ? 9 : 4, sy: 0.62 });
  });
  const schrift = [...kern.schrift, standtafel(b, 'knopf', kx, 2.2, kz - 0.75, 2.1, { rand: PAL.signGreen, pfosten: PAL.steel, dick: 0.09 })];
  return { w: 14, d: 11.5, h: 5, schrift, zutaten: [...kern.zutaten, ['kind_cheer', kx + 0.95, 0.12, kz + 0.25, -0.5], ['frau_stand', kx + 2.0, 0.12, kz + 0.1, Math.PI + 0.3]] };
}
/** Das Wasser im See, voll: Oberfläche und die Seite hinter der offenen Scheibe; leben.js staucht es beim Ablaufen. */
function see(b) {
  const { W } = b;
  const { w, d, hoch, loch } = SEE;
  const col = mix(PAL.water, PAL.glass, 0.35);
  const [z0, z1] = [-d / 2 + 0.02, d / 2 + 0.7];
  W.poolRect(0, hoch, (z0 + z1) / 2, w - 0.02, z1 - z0, col, { c: loch, hit: 0, rings: 0.5 });
  W.quad([-w / 2 + 0.01, 0, z1], [w / 2 - 0.01, 0, z1], [w / 2 - 0.01, hoch, z1], [-w / 2 + 0.01, hoch, z1], mix(col, PAL.signBlue, 0.25), { flat: true });
  return { w, d: z1 - z0, h: hoch };
}
/** Drei Enten; sie sinken mit dem Wasser und sitzen dann auf dem Trockenen. */
function enten(b) {
  for (const [x, z, ry] of [[-2.6, 0.6, 0.7], [-1.5, 1.4, -0.5], [2.9, 0.9, 2.4]]) b.xf([x, 0, z], [0, ry, 0], 1.7, () => duck(b, 0, 0, 0));
  return { w: SEE.w, d: SEE.d, h: 0.8 };
}
/** Der Stöpsel mit Ring, Unterkante bei y = 0; daran die Schnur (msSchnur: 1 m, leben.js streckt sie). */
function stopfen(b) {
  const { F } = b;
  const seg = b.lod ? 8 : 14;
  F.lathe(0, 0, 0, [[0.24, 0], [0.32, 0.3], [0.44, 0.32], [0.44, 0.44], [0.1, 0.5]], CITY.ink, { seg, bottom: true });
  b.xf([0, 0.6, 0], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.13, 0.035, CITY.gold, { seg: 10, tube: 5 }));
  return { w: 0.9, d: 0.9, h: 0.75 };
}
const schnur = (b) => {
  b.F.cyl(0, 0, 0, 0.018, 0.018, 1, PAL.chalk, { seg: 4, top: false });
  return { w: 0.04, d: 0.04, h: 1 };
};

/** Tafel auf zwei kurzen Pfosten, die auf y0 stehen. */
function standtafelAuf(b, key, x, y, z, w, y0) {
  const h = w / schriftAspekt(key);
  for (const s of [-1, 1]) b.F.box(x + s * w * 0.36, y0, z - 0.12, 0.1, y + h / 2 - y0 + 0.05, 0.1, PAL.timber, { skip: 'b' });
  return brett(b, key, x, y, z, w, { rand: PAL.signBlue });
}

// --- Die falsche Bude ------------------------------------------------------------------------------------------------------
/** Verkaufsbude aus Holz, w breit, 2,6 m tief, Front bei z = 0. */
function bude(b, w, farbe, key, waren) {
  const { F, G } = b;
  const nah = !b.lod;
  const H = 2.55;
  const holz = CITY.wood;
  F.box(0, 0, -1.3, w, 1.0, 2.6, holz, { skip: 'b' });
  if (nah) for (let i = 0; i < Math.round(w / 0.4); i++) F.box(-w / 2 + 0.2 + i * 0.4, 0.04, 0.02, 0.33, 0.9, 0.05, i % 2 ? holz : mix(holz, CITY.woodDark, 0.25), { skip: 'kb' });
  F.box(0, 1.0, 0.1, w + 0.2, 0.09, 0.75, CITY.woodDark, { skip: '' });
  F.box(0, 1.0, -2.55, w, H - 1.0, 0.12, holz, { skip: 'tb' });
  G.rect(0, 1.02, -2.48, w - 0.2, H - 1.1, mix(CITY.woodDark, PAL.chalk, 0.12), ABENDS);
  for (const s of [-1, 1]) {
    F.box(s * (w / 2 - 0.06), 1.0, -1.75, 0.12, H - 1.0, 1.6, holz, { skip: 'tb' });
    F.box(s * (w / 2 - 0.07), 1.0, -0.1, 0.14, H - 1.0, 0.14, CITY.woodDark, { skip: 'tb' });
  }
  // Satteldach aus Zeltstoff, Giebel zur Straße
  b.gable(0, H, -1.3, w, 2.6, 0.95, farbe, { glatt: true, axis: 'z', oe: 0.3, og: 0.45, ridge: false });
  F.extrude([[-w / 2, H], [w / 2, H], [0, H + 0.95]], -2.6, -2.5, holz, { sides: false });
  b.awning(0, H + 0.04, w + 0.1, 0.95, 0.42, farbe);
  waren();
  return brett(b, key, 0, H + 0.62, 0.56, w - 0.4, { rand: PAL.darkMetal, tief: 0.1 });
}
/** Das „Wurstauto“ (Hamburg 2:20:11 und 2:22:44): Wagen mit einer Bratwurst im Brötchen auf dem Dach, +x vorn. */
function wurstauto(b) {
  const { F, G, L } = b;
  const nah = !b.lod;
  const lack = PAL.signYellow;
  F.rbox(0, 0.42, 0, 4.5, 0.78, 1.86, 0.4, lack, { seg: 3, bottom: true });
  // Kabine
  F.extrude([[-1.75, 1.2], [1.0, 1.2], [0.45, 1.92], [-1.6, 1.92]], -0.8, 0.8, lack);
  G.extrude([[-1.55, 1.24], [0.86, 1.24], [0.4, 1.82], [-1.48, 1.82]], -0.815, 0.815, PAL.glassDark, { sides: false });
  for (const s of [-1, 1]) F.box(-0.45, 1.2, s * 0.8, 0.12, 0.7, 0.06, lack, { skip: 'tb' });
  G.quad([1.02, 1.24, 0.72], [1.02, 1.24, -0.72], [0.5, 1.86, -0.68], [0.5, 1.86, 0.68], PAL.glassDark);
  for (const x of [-1.4, 1.42]) for (const s of [-1, 1]) {
    b.xf([x, 0.42, s * 0.86], [Math.PI / 2, 0, 0], 1, () => {
      F.cyl(0, -0.13, 0, 0.42, 0.42, 0.26, CITY.ink, { seg: nah ? 14 : 8, bottom: true });
      F.cyl(0, s * 0.135 - 0.005, 0, 0.2, 0.2, 0.012, PAL.chalk, { seg: 8, bottom: true });
    });
  }
  for (const s of [-1, 1]) {
    L.box(2.24, 0.78, s * 0.6, 0.06, 0.2, 0.3, PAL.haze, { skip: 'l' });
    F.box(-2.24, 0.78, s * 0.62, 0.06, 0.2, 0.24, PAL.red, { skip: 'r' });
  }
  F.box(2.2, 0.42, 0, 0.16, 0.2, 1.7, PAL.steel);
  // Brötchen (zwei Hälften) und Wurst, leicht gebogen
  const wurst = mix(PAL.brick, PAL.walnut, 0.3);
  const n = nah ? 7 : 4;
  const biegung = (x) => 2.42 + 0.05 * x * x;
  b.organisch(() => {
    for (const s of [-1, 1]) F.ball(-0.2, 2.18, s * 0.4, 0.44, mix(PAL.gold, CITY.sand, 0.45), { ws: nah ? 14 : 8, hs: nah ? 8 : 4, lat: [-1.2, 1.4], sx: 4.4, sy: 0.72 });
  });
  for (let i = 0; i < n; i++) {
    const x0 = -2.6 + (i / n) * 4.8;
    const x1 = -2.6 + ((i + 1) / n) * 4.8;
    F.rod([x0, biegung(x0 + 0.2), 0], [x1, biegung(x1 + 0.2), 0], 0.34, wurst, { seg: nah ? 10 : 6 });
  }
  for (const x of [-2.6, 2.2]) F.ball(x, biegung(x + 0.2), 0, 0.34, wurst, { ws: nah ? 10 : 6, hs: nah ? 7 : 4 });
  // Senf in Wellen
  if (nah) {
    const P = (k) => [-2.2 + k * 0.33, biegung(-2.0 + k * 0.33) + 0.33, k % 2 ? 0.13 : -0.13];
    for (let k = 0; k < 13; k++) F.rod(P(k), P(k + 1), 0.055, PAL.gold, { seg: 5, caps: true });
  }
  // (zwischen den Rädern, sie stehen ein wenig vor dem Blech)
  return [{ key: 'wurst', x: 0, y: 0.86, z: 0.95, ry: 0, w: 1.9 }, { key: 'wurst', x: 0, y: 0.86, z: -0.95, ry: Math.PI, w: 1.9 }];
}
// „Die falsche Bude“ (https://youtu.be/04er2kAqm-0?t=13): Man steht an der einen und gehört an die andere
function buden(b) {
  const { F } = b;
  const nah = !b.lod;
  platten(b, 18, 9.5, 0.12, 2.4, PAL.sidewalk);
  const schrift = [];
  const waren = (farben) => () => {
    if (!nah) return;
    for (let i = 0; i < 9; i++) F.lathe(-1.55 + i * 0.39, 1.09, 0.12, [[0.09, 0], [0.13, 0.22], [0.13, 0.26]], farben[i % farben.length], { seg: 7 });
  };
  for (const [x, ry, farbe, key, f] of [[4.9, 0.3, PAL.red, 'falsch', [PAL.red, PAL.chalk]], [-0.6, 0.18, PAL.signBlue, 'andere', [PAL.signBlue, PAL.signYellow]]]) {
    schrift.push(...rahmen(b, x, 0.12, -3.2, ry, () => ({ schrift: [bude(b, 4.0, farbe, key, waren(f))] })).schrift);
  }
  schrift.push(...rahmen(b, -5.9, 0.12, -3.0, 0.55, () => ({ schrift: wurstauto(b) })).schrift);
  return {
    w: 18, d: 9.5, h: 4.2, schrift,
    zutaten: [
      ['markt_stand', 5.2, 0.12, -4.3, 0.3], ['markt_wave', -0.4, 0.12, -4.2, 0.4],
      ['mann_stand', 4.3, 0.12, -1.5, Math.PI + 0.3], ['frau_stand', 5.4, 0.12, -1.35, Math.PI + 0.2], ['kind_stand', 6.2, 0.12, -1.3, Math.PI + 0.5],
    ],
  };
}

// --- Oma auf dem Gabelstapler ------------------------------------------------------------------------------------------------
/** Gabelstapler, +z vorn; die Gabel (mit Palette) in Höhe hoch. Der Sitz liegt so, dass oma_sit auf y = 0,55 passt. */
function stapler(b, hoch) {
  const { F, L } = b;
  const nah = !b.lod;
  const lack = PAL.orange;
  F.rbox(0, 0.3, -0.5, 1.3, 0.62, 2.1, 0.18, lack, { seg: 2, bottom: true });
  F.rbox(0, 0.3, -1.45, 1.34, 1.05, 0.62, 0.2, PAL.darkMetal, { seg: 3 });
  F.box(0, 0.92, -0.72, 0.8, 0.12, 0.7, CITY.ink, { skip: 'b' });
  b.xf([0, 1.02, -1.05], [-0.14, 0, 0], 1, () => F.rbox(0, 0, 0, 0.72, 0.7, 0.13, 0.05, CITY.ink, { seg: 2 }));
  // Fahrerschutzdach
  for (const s of [-1, 1]) {
    F.rod([s * 0.56, 0.9, 0.42], [s * 0.54, 2.32, 0.1], 0.04, PAL.darkMetal, { seg: 5 });
    F.rod([s * 0.56, 1.3, -1.3], [s * 0.54, 2.32, -1.15], 0.04, PAL.darkMetal, { seg: 5 });
  }
  F.box(0, 2.32, -0.52, 1.24, 0.07, 1.5, PAL.darkMetal);
  L.ball(0.4, 2.47, -1.1, 0.1, PAL.orange, { ws: 8, hs: 5 });
  // Lenkrad
  F.rod([0, 0.88, 0.39], [0, 1.3, 0.1], 0.03, PAL.darkMetal, { seg: 5 });
  b.xf([0, 1.32, 0.08], [-0.6, 0, 0], 1, () => {
    F.torus(0, 0, 0, 0.2, 0.028, CITY.ink, { seg: nah ? 14 : 8, tube: 4 });
    if (nah) for (const a of [0, 2.1, 4.2]) F.rod([0, -0.02, 0], [Math.sin(a) * 0.19, 0, Math.cos(a) * 0.19], 0.018, CITY.ink, { seg: 4 });
  });
  // Räder
  for (const [z, r] of [[0.42, 0.36], [-1.2, 0.3]]) for (const s of [-1, 1]) {
    b.xf([s * 0.62, r, z], [0, 0, Math.PI / 2], 1, () => {
      F.cyl(0, -0.13, 0, r, r, 0.26, CITY.ink, { seg: nah ? 14 : 8, bottom: true });
      F.cyl(0, -s * 0.135 - 0.005, 0, r * 0.5, r * 0.5, 0.012, PAL.signYellow, { seg: 8, bottom: true });
    });
  }
  // Hubmast und Gabel
  const M = hoch + 1.0;
  for (const s of [-1, 1]) F.box(s * 0.42, 0.12, 0.92, 0.12, M, 0.16, PAL.darkMetal, { skip: 'b' });
  for (const y of [0.3, M * 0.5, M]) F.box(0, y, 0.92, 0.84, 0.1, 0.12, PAL.darkMetal, { skip: 'lr' });
  F.box(0, hoch - 0.05, 1.03, 1.0, 0.62, 0.08, PAL.darkMetal);
  for (const s of [-1, 1]) F.box(s * 0.32, hoch + 0.1, 1.68, 0.13, 0.07, 1.3, PAL.steel);
  // Palette auf der Gabel
  F.box(0, hoch + 0.17, 1.72, 1.5, 0.06, 1.2, HOLZ);
  for (const s of [-1, 0, 1]) F.box(s * 0.65, hoch + 0.07, 1.72, 0.14, 0.1, 1.2, HOLZ, { skip: 't' });
}
// Hamburg 2:48:58: „Da war irgendwo eine Oma auf dem Gabelstapler anscheinend.“ Sie stapelt, was die Stadt braucht
function oma(b) {
  const { F } = b;
  platten(b, 13, 10.5, 0.12, 2.6, PAL.sidewalk);
  const hoch = 2.55;
  const kern = rahmen(b, 1.7, 0.12, -4.4, 0.62, () => {
    stapler(b, hoch);
    return { zutaten: [['oma_sit', 0, 0.56, -0.72, 0], ['papphaufen', 0, hoch + 0.23, 1.72, 0.1]] };
  });
  // Regal voller Papphaufen dahinter
  for (const x of [-5.9, -2.6, 0.7]) for (const z of [-8.9, -7.4]) F.box(x, 0.12, z, 0.14, 4.3, 0.14, PAL.signBlue, { skip: 'b' });
  for (const y of [0.35, 2.3]) {
    for (const z of [-8.9, -7.4]) F.box(-2.6, y, z, 6.7, 0.16, 0.1, PAL.orange, { skip: 'lr' });
    F.box(-2.6, y + 0.16, -8.15, 6.6, 0.06, 1.6, HOLZ);
  }
  const zutaten = [...kern.zutaten];
  for (const [x, y, ry] of [[-4.25, 0.57, 0.1], [-0.95, 0.57, -0.15], [-4.25, 2.52, -0.1], [-0.95, 2.52, 0.2]]) zutaten.push(['papphaufen', x, y, -8.15, ry]);
  return { w: 13, d: 10.5, h: 5, schrift: [standtafel(b, 'oma', -3.4, 2.1, -1.4, 3.5, { rand: PAL.ink, pfosten: PAL.steel, ry: 0.25 })], zutaten };
}

// --- Drei Läden nebeneinander --------------------------------------------------------------------------------------------
/**
 * Kleiner Laden mit offener Auslage: Haus w × 9 m, Giebel zur Straße, im Erdgeschoss links die Nische mit der Ware (nische(),
 * Boden bei y = 0,9, 0,9 m tief), rechts die Tür. o: wand, dach, markise [a, b], key (Schild), tuer, laden (Fensterläden).
 */
function laden(b, w, o, nische) {
  const { F, G, T } = b;
  const nah = !b.lod;
  const D = 9;
  const H = 6.3; // Traufe
  const nx = -0.85; // Mitte der Nische
  const nw = w - 3.0;
  F.box(0, 0, -D / 2, w + 0.1, 0.3, D + 0.1, PAL.stone, { skip: 'b' });
  // Vorderwand mit dem Loch der Auslage und der Tür, Seiten, dahinter die Nische
  const tx = w / 2 - 1.05;
  T.extrude(eck(0, 0.3, w, H - 0.3), -0.3, 0, o.wand, { holes: [eck(nx, 0.95, nw, 2.05)], g: [0.92, 1.03] });
  for (const s of [-1, 1]) T.box(s * (w / 2 - 0.15), 0.3, -D / 2 - 0.15, 0.3, H - 0.3, D - 0.3, o.wand, { skip: 'btf', g: [0.92, 1.03] });
  T.box(0, 0.3, -D + 0.15, w - 0.6, H - 0.3, 0.3, o.wand, { skip: 'btf' });
  // (heller als die Wand draußen: Die Auslage liegt im Schatten der Markise und ist beleuchtet; sie beginnt hinter der
  // 30 cm dicken Wand, deren Laibung liegt davor in denselben Ebenen)
  F.quad([nx - nw / 2, 0.95, -0.3], [nx + nw / 2, 0.95, -0.3], [nx + nw / 2, 0.95, -1.25], [nx - nw / 2, 0.95, -1.25], CITY.wood, { k: 1.25 });
  F.quad([nx - nw / 2, 3.0, -1.25], [nx + nw / 2, 3.0, -1.25], [nx + nw / 2, 3.0, -0.3], [nx - nw / 2, 3.0, -0.3], o.innen, { k: 0.9 });
  F.rect(nx, 0.95, -1.24, nw, 2.05, o.innen, { k: 1.7 });
  F.quad([nx - nw / 2, 0.95, -0.3], [nx - nw / 2, 0.95, -1.25], [nx - nw / 2, 3.0, -1.25], [nx - nw / 2, 3.0, -0.3], o.innen, { k: 1.4 });
  F.quad([nx + nw / 2, 0.95, -1.25], [nx + nw / 2, 0.95, -0.3], [nx + nw / 2, 3.0, -0.3], [nx + nw / 2, 3.0, -1.25], o.innen, { k: 1.4 });
  for (const [x, y, ww, hh] of [[nx, 0.83, nw + 0.24, 0.14], [nx, 3.0, nw + 0.24, 0.12], [nx - nw / 2 - 0.06, 0.95, 0.12, 2.05], [nx + nw / 2 + 0.06, 0.95, 0.12, 2.05]]) F.box(x, y, 0.055, ww, hh, 0.11, PAL.frame, { skip: 'k' });
  b.L.box(nx, 2.92, -0.6, nw - 0.5, 0.06, 0.14, PAL.haze, { skip: 't' });
  nische(nx, nw);
  b.door(tx, 1.05, 2.15, o.tuer, { y: 0.3, glass: true, steps: true });
  // Schild über der Auslage, Markise darunter
  const s = brett(b, o.key, 0, 4.0, 0.16, w - 0.7, { rand: PAL.darkMetal, tief: 0.1 });
  b.awning(nx, 3.32, nw + 0.5, 1.0, 0.36, ...o.markise);
  // Obergeschoss und Giebel
  for (const x of [-w * 0.27, w * 0.27]) b.win(x, 4.92, 1.0, 1.15, { shutter: o.laden, flowers: nah ? PAL.red : 0 });
  const rh = 3.4;
  T.extrude([[-w / 2, H], [w / 2, H], [0, H + rh]], -D + 0.01, -0.01, o.wand, { sides: false, g: [0.94, 1] });
  // (die Traufe reicht bis zur Mitte der 60 cm zum Nachbarn: Weiter steckten die Dächer der Reihe ineinander)
  b.gable(0, H, -D / 2, w, D, rh, o.dach, { axis: 'z', oe: 0.25 });
  b.chimney(w * 0.22, H + rh * 0.4, -D * 0.6, rh * 0.6 + 0.6);
  G.rect(0, H + 0.9, 0.012, 0.8, 0.9, PAL.glass, { g: [0.8, 1.2] });
  for (const [x, y, ww, hh] of [[0, H + 0.82, 1.0, 0.1], [0, H + 1.78, 1.0, 0.1], [-0.45, H + 0.9, 0.1, 0.9], [0.45, H + 0.9, 0.1, 0.9]]) G.rect(x, y, 0.02, ww, hh, PAL.frame);
  return { w, d: D, h: H + rh + 0.9, over: 1.05, schrift: [s] };
}
/** Brotlaib, um ry gedreht. */
const brot = (b, x, y, z, l, col, ry = 0) => b.at(x, y, z, ry, () => b.F.ball(0, l * 0.3, 0, l * 0.36, col, { ws: b.lod ? 6 : 10, hs: b.lod ? 3 : 6, sx: 1.4, sy: 0.72, k: 1.35 }));
// Das Gegenteil von „Oh Gott, was ist das für eine unfreundliche Bäckerei?“ (Berlin 21.01.2017,
// https://youtu.be/sczCF5oOubM?t=6517): die freundliche, sogar ihre Brezel lächelt
function baeckerei(b) {
  const { F } = b;
  const nah = !b.lod;
  const kruste = mix(PAL.walnut, PAL.gold, 0.45);
  const info = laden(b, 8.4, { wand: PAL.wall[1], innen: PAL.wall[0], dach: PAL.roof[0], markise: [PAL.orange, PAL.chalk], key: 'baeckerei', tuer: PAL.door[0], laden: PAL.door[1] }, (nx, nw) => {
    for (const y of [1.6, 2.25]) F.box(nx, y, -0.95, nw - 0.1, 0.06, 0.5, CITY.wood);
    const n = nah ? 7 : 4;
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) brot(b, nx - nw / 2 + ((i + 0.5) / n) * nw, [0.96, 1.66, 2.31][j], j ? -0.95 : -0.55, 0.62 - j * 0.1, mix(kruste, CITY.sand, 0.2 + ((i + j) % 3) * 0.25), ((i * 5 + j) % 4) * 0.25);
  });
  // die Brezel am Ausleger, freundlich: zwei Augen und ein Lächeln
  const [px, py, pz] = [3.2, 5.25, 1.15];
  F.rod([px, py + 1.15, 0], [px, py + 1.15, 1.45], 0.045, PAL.darkMetal, { seg: 6, caps: true });
  F.rod([px, py + 0.35, 0], [px, py + 1.12, 0.9], 0.03, PAL.darkMetal, { seg: 5 });
  for (const s of [-1, 1]) F.rod([px + s * 0.01, py + 1.15, pz + s * 0.3], [px, py + 0.78, pz + s * 0.42], 0.02, PAL.darkMetal, { seg: 4 });
  b.at(px, py, pz, Math.PI / 2, () => {
    b.organisch(() => {
      // Brezelform: zwei Schlaufen, die Enden kreuzen sich vorn und liegen unten auf
      const m = nah ? 34 : 14;
      const weg = [];
      for (let i = 0; i <= m; i++) {
        const t = (i / m) * 2 - 1;
        const a = t * 2.55;
        weg.push([Math.sin(a) * (1.02 - 0.16 * t * t), 0.1 + Math.cos(a * 0.98) * 0.72 - 0.18 * Math.abs(t), 0]);
      }
      const seg = nah ? 9 : 5;
      schlauch(F, weg, 0.17, kruste, { seg });
      for (const [q, dz] of [[weg[0], 0.12], [weg[m], -0.12]]) schlauch(F, [q, [q[0] * 0.3, 0.12, dz], [-q[0] * 0.55, 0.66, dz * 0.6]], 0.13, kruste, { seg });
    });
    for (const s of [1, -1]) b.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      for (const e of [-0.34, 0.34]) {
        F.ball(e, 0.86, 0.16, 0.13, PAL.chalk, { ws: 8, hs: 6 });
        F.ball(e, 0.86, 0.26, 0.06, CITY.ink, { ws: 6, hs: 4 });
      }
      if (nah) for (let i = 0; i < 5; i++) {
        const t = (i / 5) * 2 - 1;
        const t1 = ((i + 1) / 5) * 2 - 1;
        F.rod([t * 0.26, 0.6 + t * t * 0.1, 0.2], [t1 * 0.26, 0.6 + t1 * t1 * 0.1, 0.2], 0.03, CITY.ink, { seg: 4, caps: true });
      }
    });
  });
  return { ...info, over: 1.7 };
}
/** Bürste mit Stiel: Kopf bei (0, 0), Borsten nach unten; col der Lack, borsten ihre Farbe. */
function buerste(b, l, col, borsten) {
  const { F } = b;
  F.rbox(0, 0.16, 0, l * 0.42, 0.09, 0.2, 0.06, col, { seg: 2, bottom: true });
  F.frust(0, 0, 0, l * 0.44, 0.24, l * 0.38, 0.16, 0.16, borsten, { skip: 't' });
  F.rod([l * 0.18, 0.2, 0], [l * 0.75, 0.24, 0], 0.045, col, { seg: 6, caps: true });
}
// „Herzlich willkommen, Bürsten-Wunderland. Wir haben alle Bürsten da.“ (https://youtu.be/8XKioZT76RU?t=1)
function buersten(b) {
  const { F } = b;
  const nah = !b.lod;
  const info = laden(b, 8.4, { wand: PAL.wall[5], innen: PAL.wall[3], dach: PAL.roof[1], markise: [PAL.red, PAL.chalk], key: 'buersten', tuer: PAL.door[2], laden: PAL.door[2] }, (nx, nw) => {
    for (const y of [1.62, 2.3]) F.box(nx, y, -0.95, nw - 0.1, 0.06, 0.5, CITY.wood);
    const n = nah ? 6 : 3;
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) b.at(nx - nw / 2 + ((i + 0.4) / n) * nw, [0.96, 1.68, 2.36][j], j ? -0.92 : -0.6, 0.3 + ((i * 3 + j) % 3) * 0.2, () => buerste(b, 0.95, GUSS[(i + j) % 4], (i + j) % 2 ? CITY.sand : PAL.walnut));
  });
  // Besen und Schrubber stehen draußen im Fass, über der Tür hängt die größte Bürste der Stadt
  F.lathe(-3.55, 0, 0.75, [[0.42, 0], [0.52, 0.4], [0.45, 0.85], [0.41, 0.85], [0.42, 0.77]], CITY.woodDark, { seg: nah ? 12 : 7, top: false });
  F.disc(-3.55, 0.78, 0.75, 0.45, CITY.ink, { up: true, seg: nah ? 12 : 7 });
  for (let i = 0; i < (nah ? 6 : 3); i++) {
    const a = i * 1.05;
    const [x, z] = [-3.55 + Math.cos(a) * 0.24, 0.75 + Math.sin(a) * 0.24];
    const [x1, z1] = [-3.55 + Math.cos(a) * 0.5, 0.75 + Math.sin(a) * 0.5];
    F.rod([x, 0.4, z], [x1, 1.75, z1], 0.03, CITY.wood, { seg: 5 });
    F.frust(x1, 1.72, z1, 0.2, 0.2, 0.42, 0.3, 0.42, [PAL.gold, PAL.red, PAL.signBlue][i % 3], { skip: nah ? '' : 'b' });
  }
  b.xf([0, 7.95, 0.3], [0, 0, -0.18], 1, () => {
    F.rbox(-0.7, 0.1, 0, 2.6, 0.34, 0.5, 0.2, PAL.red, { seg: 3, bottom: true });
    F.rod([0.5, 0.27, 0], [2.6, 0.27, 0], 0.13, PAL.red, { seg: nah ? 9 : 6, caps: true });
    const k = nah ? 9 : 3;
    for (let i = 0; i < k; i++) F.frust(-0.7 + ((i + 0.5) / k - 0.5) * 2.4, -0.62, 0, 2.2 / k, 0.5, 2.0 / k, 0.3, 0.74, i % 2 ? CITY.sand : mix(CITY.sand, PAL.walnut, 0.3), { skip: 't' });
  });
  return info;
}
// „Klingt so, als hätten sie nur ein Buch“ (https://youtu.be/00_TUR7pJ64?t=128): lauter leere Regalbretter und auf dem
// mittleren genau eins
function buch(b) {
  const { F, L } = b;
  return laden(b, 8.4, { wand: PAL.wall[4], innen: PAL.wall[0], dach: PAL.roof[2], markise: [PAL.signGreen, PAL.chalk], key: 'buch', tuer: PAL.door[1], laden: PAL.door[1] }, (nx, nw) => {
    for (const y of [1.5, 2.35]) F.box(nx, y, -0.9, nw - 0.1, 0.07, 0.62, CITY.woodDark);
    for (const s of [-1, 0, 1]) F.box(nx + s * (nw / 2 - 0.05), 0.95, -0.92, 0.07, 2.0, 0.6, CITY.woodDark, { skip: 'tb' });
    b.xf([nx + 0.95, 1.57, -0.74], [-0.1, -0.2, 0], 1, () => {
      // Deckel, Seiten und Rücken; vorn ein helles Titelfeld
      const k = 1.4;
      F.box(0, 0, 0.1, 0.62, 0.74, 0.04, PAL.red, { k });
      F.box(0, 0, -0.1, 0.62, 0.74, 0.04, PAL.red);
      F.box(-0.29, 0, 0, 0.04, 0.74, 0.17, PAL.red, { k });
      F.box(0.0, 0.03, 0, 0.56, 0.68, 0.16, PAL.chalk, { k });
      F.rect(0, 0.4, 0.124, 0.42, 0.2, PAL.signYellow, { k });
      F.rect(0, 0.12, 0.124, 0.32, 0.06, PAL.signYellow, { k });
    });
    // der Strahler gehört ihm allein
    F.rod([nx + 0.95, 2.98, -0.3], [nx + 0.95, 2.86, -0.36], 0.03, PAL.darkMetal, { seg: 5 });
    L.ball(nx + 0.95, 2.8, -0.38, 0.08, PAL.haze, { ws: 7, hs: 5 });
  });
}

// --- DSGVO GmbH & Co. KG ---------------------------------------------------------------------------------------------------
/** Ein Mensch aus groben Klötzen: „dann muss ich Sie verpixeln“ (https://youtu.be/3Bz2WAeyeXI?t=634). */
function verpixelt(b, x, z, ry) {
  const { F } = b;
  const haut = PAL.wall[2];
  const reihe = [
    // [y, Klötze quer als Farben, Kante]
    [0, [PAL.signBlue, null, PAL.signBlue]], [0.24, [PAL.signBlue, null, PAL.signBlue]], [0.48, [PAL.signBlue, PAL.petrol, PAL.signBlue]],
    [0.72, [haut, PAL.red, PAL.orange, haut]], [0.96, [PAL.red, PAL.orange, PAL.red, PAL.orange]], [1.2, [PAL.orange, PAL.red, PAL.red, PAL.red]],
    [1.44, [haut, mix(haut, PAL.walnut, 0.35), haut]], [1.68, [mix(haut, PAL.walnut, 0.2), haut, mix(haut, PAL.walnut, 0.5)]], [1.92, [PAL.walnut, PAL.earth, PAL.walnut]],
  ];
  b.at(x, 0.12, z, ry, () => {
    for (const [y, farben] of reihe) {
      farben.forEach((f, i) => {
        if (f === null) return;
        for (const s of b.lod ? [0] : [-0.5, 0.5]) F.box((i - (farben.length - 1) / 2) * 0.24, y, s * 0.24, 0.24, 0.24, b.lod ? 0.48 : 0.24, s > 0 ? f : mix(f, PAL.ink, 0.08));
      });
    }
  });
}
// „DSGVO GmbH & Co. KG“ (https://youtu.be/i18ttNga9wE?t=14230): hinter dem großen Fenster sieht man nur Pixel
function pixelbuero(b) {
  const { F, G } = b;
  const nah = !b.lod;
  const w = 8.6;
  const D = 9;
  const H = 6.9;
  const wandF = PAL.chalk;
  platten(b, 9, 10.5, 0.12, 2.2, PAL.sidewalk);
  b.at(0, 0, -1.5, 0, () => {
    F.rbox(0, 0.12, -D / 2, w, H, D, 0.3, wandF, { seg: 3, g: [0.92, 1.03] });
    F.rbox(0, H + 0.12, -D / 2, w + 0.4, 0.3, D + 0.4, 0.4, PAL.signBlue, { seg: 3, bottom: true });
    b.door(2.75, 1.25, 2.3, PAL.signBlue, { y: 0.12, glass: true });
    F.box(2.75, 2.75, 0.55, 1.9, 0.12, 1.1, PAL.signBlue);
    for (const x of [-2.6, 0, 2.6]) b.win(x, 4.75, 1.7, 1.25, { cross: 1, sill: false });
  });
  const schrift = [
    brett(b, 'pixel', -1.35, 2.05, -1.44, 3.5, { rand: PAL.darkMetal, tief: 0.12, luft: 0.1 }),
    brett(b, 'dsgvo', 0, 4.05, -1.4, 7.4, { rand: PAL.steel, tief: 0.12 }),
    standtafel(b, 'video', -2.7, 1.5, -0.55, 2.5, { rand: PAL.signBlue, pfosten: PAL.steel, dick: 0.09 }),
  ];
  // drei Kameras an der Dachkante, alle schauen auf die Straße
  for (const [x, ry] of [[-3.5, 0.5], [0, 0.1], [3.5, -0.35]]) {
    b.at(x, H - 0.25, -1.45, ry, () => {
      F.rod([0, 0, 0], [0, -0.05, 0.4], 0.04, PAL.darkMetal, { seg: 5 });
      b.xf([0, -0.12, 0.62], [0.35, 0, 0], 1, () => {
        F.box(0, -0.13, 0, 0.26, 0.26, 0.66, PAL.steel);
        F.box(0, 0.13, 0.06, 0.32, 0.03, 0.8, PAL.chalk);
        b.at(0, 0, 0.335, 0, () => G.disc(0, 0, 0, 0.09, CITY.ink, { seg: nah ? 10 : 6 }));
      });
    });
  }
  verpixelt(b, 1.2, -0.75, 0.35);
  verpixelt(b, 3.9, -0.6, -0.2);
  return { w: 9, d: 10.5, h: H + 0.5, schrift };
}

// --- Das Alien in der Raumfähre -------------------------------------------------------------------------------------------------
/** Raumfähre, Nase nach +x, 17 m lang, steht auf ihrem Fahrwerk (y = 0). */
function raumfaehre(b) {
  const { F, G } = b;
  const nah = !b.lod;
  const weiss = PAL.chalk;
  const dunkel = CITY.ink;
  // Querschnitt [z, y] um die Achse: unten flach (Hitzeschild), oben rund; loft zieht nach +y, gekippt nach +x
  const quer = [[-1.5, 0.12], [-1.2, 0], [1.2, 0], [1.5, 0.12], [1.5, 1.5], [1.25, 2.2], [0.75, 2.62], [0, 2.75], [-0.75, 2.62], [-1.25, 2.2], [-1.5, 1.5]];
  const ring = (x, sz, y0, y1) => [quer.map(([z, y]) => [-(y0 + (y / 2.75) * (y1 - y0)), z * sz]), x];
  const L0 = -7.6;
  b.xf([0, 1.25, 0], [0, 0, -Math.PI / 2], 1, () => {
    loft(F, [ring(L0, 0.96, 0.05, 2.7), ring(L0 + 1, 1, 0, 2.75), ring(4.2, 1, 0, 2.75), ring(5.7, 0.96, 0.02, 2.5), ring(6.6, 0.84, 0.1, 1.95), ring(7.6, 0.62, 0.25, 1.5), ring(8.5, 0.34, 0.45, 1.15), ring(8.95, 0.12, 0.62, 0.9)], weiss, { smooth: 0.72, bottom: true });
    // schwarzer Hitzeschild unten, als flache Schale darunter
    const unten = [[-1.5, 0.35], [-1.52, 0.1], [-1.2, -0.03], [1.2, -0.03], [1.52, 0.1], [1.5, 0.35]];
    const schale = (x, sz, dy) => [unten.map(([z, y]) => [-(y + dy), z * sz]), x];
    loft(F, [schale(L0 - 0.02, 0.97, 0.03), schale(4.2, 1.01, 0), schale(5.7, 0.98, 0.02), schale(6.6, 0.87, 0.09), schale(7.6, 0.66, 0.22), schale(8.5, 0.39, 0.4), schale(9.0, 0.16, 0.55)], dunkel, { smooth: 0.72, bottom: true });
  });
  // Deltaflügel mit schwarzer Vorderkante
  for (const s of [-1, 1]) {
    const fl = [[-7.3, 1.4], [-6.0, 5.6], [-4.9, 5.7], [-1.6, 3.0], [3.4, 1.4]];
    b.xf([0, 1.42, 0], [-Math.PI / 2, 0, 0], 1, () => {
      F.extrude(fl.map(([x, z]) => [x, -s * z]), -0.02, 0.2, weiss);
      F.extrude(fl.map(([x, z]) => [x, -s * z]), -0.09, -0.02, dunkel, { sides: true });
    });
    F.rod([3.4, 1.5, s * 1.45], [-1.6, 1.5, s * 3.0], 0.13, dunkel, { seg: 5 });
    F.rod([-1.6, 1.5, s * 3.0], [-4.9, 1.5, s * 5.7], 0.13, dunkel, { seg: 5, caps: true });
    // Triebwerksgondeln oben am Heck
    F.ball(-6.6, 3.55, s * 0.95, 0.62, weiss, { ws: nah ? 12 : 7, hs: nah ? 7 : 4, sx: 2.1 });
  }
  // Seitenleitwerk
  F.extrude([[-7.7, 3.8], [-8.7, 7.0], [-7.2, 7.0], [-4.3, 3.8]], -0.14, 0.14, weiss);
  F.extrude([[-7.75, 4.4], [-8.62, 6.7], [-8.1, 6.7], [-7.2, 4.4]], -0.16, 0.16, mix(weiss, PAL.stone, 0.5));
  // drei Triebwerke
  for (const [y, z] of [[3.1, 0], [2.0, -0.72], [2.0, 0.72]]) {
    b.xf([-7.6, y, z], [0, 0, Math.PI / 2], 1, () => {
      F.lathe(0, 0, 0, [[0.28, 0], [0.4, 0.35], [0.62, 1.0]], PAL.steel, { seg: nah ? 12 : 7, top: false });
      F.lathe(0, 0.02, 0, [[0.6, 0.98], [0.38, 0.35], [0, 0.2]], dunkel, { seg: nah ? 12 : 7, top: false });
    });
  }
  // Bugkappe und die Scheiben des Cockpits: dunkle Fassung, darin je Seite drei Fenster. haut(x, z): Höhe des Rumpfs dort
  const bug = [[5.7, 0.96, 0.02, 2.5], [6.6, 0.84, 0.1, 1.95], [7.6, 0.62, 0.25, 1.5]];
  const haut = (x, z, dy) => {
    const i = x < 6.6 ? 0 : 1;
    const t = (x - bug[i][0]) / (bug[i + 1][0] - bug[i][0]);
    const [sz, y0, y1] = [1, 2, 3].map((k) => bug[i][k] + (bug[i + 1][k] - bug[i][k]) * t);
    const a = Math.min(1.5, Math.abs(z) / sz);
    // der obere Bogen des Querschnitts (quer): [Abstand von der Mitte, Höhe]
    const Q = [[0, 2.75], [0.75, 2.62], [1.25, 2.2], [1.5, 1.5]];
    const j = a < 0.75 ? 0 : a < 1.25 ? 1 : 2;
    const y = Q[j][1] + ((a - Q[j][0]) / (Q[j + 1][0] - Q[j][0])) * (Q[j + 1][1] - Q[j][1]);
    return [x, 1.25 + y0 + (y / 2.75) * (y1 - y0) + dy, z];
  };
  const scheibe = (part, x0, x1, za, zb, dy, col, o) => part.quad(haut(x0, za, dy), haut(x0, zb, dy), haut(x1, zb * 0.9, dy), haut(x1, za * 0.9, dy), col, { beide: true, ...o });
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [[0, 0.75], [0.75, 1.16]]) scheibe(F, 5.72, 6.52, s * z0, s * z1, 0.05, dunkel);
    for (const [z0, z1] of [[0.05, 0.36], [0.44, 0.74], [0.82, 1.08]]) scheibe(G, 5.84, 6.4, s * z0, s * z1, 0.09, PAL.glass, { licht: true });
  }
  b.xf([0, 1.25, 0], [0, 0, -Math.PI / 2], 1, () => loft(F, [ring(8.2, 0.47, 0.37, 1.29), ring(8.55, 0.35, 0.44, 1.16), ring(9.02, 0.13, 0.6, 0.92)], mix(PAL.darkMetal, PAL.steel, 0.35), { smooth: 0.72 }));
  // Fahrwerk
  for (const [x, z] of [[5.6, 0], [-3.2, 1.6], [-3.2, -1.6]]) {
    F.rod([x, 0.4, z], [x, 1.5, z], 0.08, PAL.steel, { seg: 6 });
    for (const s of [-1, 1]) b.xf([x, 0.4, z + s * 0.17], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, -0.09, 0, 0.4, 0.4, 0.18, dunkel, { seg: nah ? 14 : 8, bottom: true }));
  }
}
/** Das Alien: grün, drei Augen, zwei Fühler; schaut nach +z und winkt. Mitte des Kopfs bei (0, 0). */
function alien(b, s = 1) {
  const { F } = b;
  const nah = !b.lod;
  const gruen = mix(PAL.signGreen, PAL.signYellow, 0.42);
  b.xf([0, 0, 0], [0, 0, 0], s, () => b.organisch(() => {
    F.ball(0, 0, 0, 0.62, gruen, { ws: nah ? 16 : 8, hs: nah ? 12 : 6, sy: 0.9 });
    F.ball(0, -0.95, -0.05, 0.5, gruen, { ws: nah ? 12 : 7, hs: nah ? 8 : 5, sy: 1.15 });
    for (const [x, y] of [[-0.27, 0.12], [0.27, 0.12], [0, 0.36]]) {
      F.ball(x, y, 0.5, 0.17, PAL.chalk, { ws: 9, hs: 6 });
      F.ball(x + 0.02, y - 0.02, 0.64, 0.08, CITY.ink, { ws: 7, hs: 5 });
    }
    for (let i = 0; i < 6; i++) {
      const p = (t) => [t * 0.28, -0.24 + t * t * 0.1, 0.575 - t * t * 0.08];
      F.rod(p((i / 6) * 2 - 1), p(((i + 1) / 6) * 2 - 1), 0.035, CITY.ink, { seg: 4, caps: true });
    }
    for (const k of [-1, 1]) {
      F.rod([k * 0.22, 0.48, 0], [k * 0.42, 0.98, 0.05], 0.04, gruen, { seg: 5 });
      F.ball(k * 0.42, 1.02, 0.05, 0.11, PAL.signYellow, { ws: 7, hs: 5 });
    }
    // ein Arm winkt, der andere hält sich fest
    F.rod([0.4, -0.7, 0.1], [0.98, -0.25, 0.3], 0.11, gruen, { seg: 6, caps: true });
    F.rod([0.98, -0.25, 0.3], [1.05, 0.45, 0.32], 0.1, gruen, { seg: 6, caps: true });
    F.ball(1.05, 0.55, 0.32, 0.17, gruen, { ws: 8, hs: 5 });
    F.rod([-0.4, -0.75, 0.1], [-0.72, -1.12, 0.42], 0.11, gruen, { seg: 6, caps: true });
  }));
}
/** Löschfahrzeug, +x vorn, 7,6 m; gibt die Aufschrift beider Seiten zurück. */
function feuerwehr(b) {
  const { F, G, L } = b;
  const nah = !b.lod;
  const rot = PAL.red;
  F.box(0, 0.48, 0, 7.5, 0.32, 2.2, PAL.darkMetal, { skip: 't' });
  // Aufbau und Mannschaftskabine
  F.rbox(-1.45, 0.8, 0, 4.7, 2.3, 2.4, 0.14, rot, { seg: 2 });
  F.rbox(2.35, 0.8, 0, 2.85, 2.1, 2.36, 0.34, rot, { seg: 3 });
  F.box(-1.45, 3.1, 0, 4.5, 0.12, 2.2, PAL.steel, { skip: 'b' });
  const schrift = [];
  for (const s of [-1, 1]) {
    b.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      // drei Rollläden, darunter der helle Streifen mit dem Namen, die Fenster der Kabine, Türfugen
      for (let i = 0; i < 3; i++) {
        const x = s * (-3.0 + i * 1.55);
        F.rect(x, 1.72, 1.23, 1.36, 1.16, PAL.steel, { g: [0.8, 0.98] });
        if (nah) for (let k = 1; k < 6; k++) F.rect(x, 1.72 + k * 0.19, 1.236, 1.36, 0.02, PAL.darkMetal);
      }
      G.rect(s * 2.95, 1.75, 1.186, 1.0, 0.8, PAL.glassDark, { licht: true });
      G.rect(s * 1.7, 1.75, 1.186, 1.1, 0.8, PAL.glassDark, { licht: true });
      if (nah) for (const [x, z] of [[2.36, 1.19], [1.12, 1.16]]) F.rect(s * x, 0.95, z, 0.03, 1.75, PAL.darkMetal);
      if (nah) F.box(s * 3.55, 1.9, 1.32, 0.12, 0.5, 0.2, CITY.ink);
      for (const x of [-2.5, 2.45]) F.rect(s * x, 0.5, 1.23, 1.5, 0.62, CITY.ink);
    });
    schrift.push({ key: 'feuerwehr', x: -1.45, y: 1.38, z: s * 1.225, ry: s > 0 ? 0 : Math.PI, w: 4.4 });
  }
  b.at(3.775, 0, 0, Math.PI / 2, () => {
    G.rect(0, 1.62, 0.012, 1.7, 0.95, PAL.glassDark, { licht: true });
    F.rect(0, 0.95, 0.012, 1.3, 0.42, PAL.darkMetal);
    F.box(0, 0.52, 0.06, 2.3, 0.3, 0.16, PAL.chalk, { skip: 'k' });
    for (const s of [-1, 1]) L.rect(s * 0.88, 1.0, 0.016, 0.3, 0.3, PAL.haze);
  });
  for (const x of [-2.5, 2.45]) {
    for (const s of [-1, 1]) {
      b.xf([x, 0.52, s * 1.08], [Math.PI / 2, 0, 0], 1, () => {
        F.cyl(0, -0.17, 0, 0.52, 0.52, 0.34, CITY.ink, { seg: nah ? 16 : 8, bottom: true });
        F.cyl(0, s * 0.175 - 0.008, 0, 0.28, 0.28, 0.016, PAL.chalk, { seg: nah ? 12 : 8, bottom: true });
      });
    }
  }
  // Leiter, Werfer und Blaulichter auf dem Dach
  for (const s of [-1, 1]) F.box(-1.2, 3.42, s * 0.36 + 0.45, 5.2, 0.12, 0.07, PAL.chalk);
  if (nah) for (let i = 0; i < 11; i++) F.box(-3.6 + i * 0.48, 3.44, 0.45, 0.06, 0.06, 0.7, PAL.chalk, { skip: 'fk' });
  for (const x of [-3.0, 0.4]) F.box(x, 3.2, 0.45, 0.14, 0.24, 0.8, PAL.darkMetal, { skip: 'b' });
  F.box(2.75, 2.88, 0, 0.5, 0.1, 1.9, PAL.chalk, { skip: 'b' });
  for (const s of [-1, 1]) L.cyl(2.75, 2.96, s * 0.7, 0.19, 0.15, 0.27, PAL.signBlue, { seg: nah ? 12 : 6 });
  return schrift;
}
// Hamburg 2:48:28 bis 2:48:43: Feuerwehreinsatz am Space Shuttle, „denn da ist ein Alien drin. Dieser Alien muss in
// Schach gehalten werden.“ Zwei Löschzüge halten ihn mit Wasser in Schach, er winkt aus der Luke. Von links kommt der
// Wagen: Dort zeigt die Nase der Fähre hin, die Löschzüge stehen links dahinter und rechts daneben
const FAEHRE = { x: -0.6, z: -9.4, ry: Math.PI + 0.38 };
function alienszene(b) {
  const { F, W } = b;
  const nah = !b.lod;
  platten(b, 30, 19, 0.12, 3, mix(PAL.sidewalk, PAL.stone, 0.4));
  rahmen(b, FAEHRE.x, 0.12, FAEHRE.z, FAEHRE.ry, () => {
    raumfaehre(b);
    // offene Ladeluke oben: die beiden Klappen stehen auf, dazwischen schaut das Alien heraus, zum Fahrer gedreht
    for (const s of [-1, 1]) b.xf([0.4, 3.67, s * 1.02], [s * 0.95, 0, 0], 1, () => F.box(0, 0, 0, 4.2, 1.2, 0.1, mix(PAL.chalk, PAL.stone, 0.25)));
    F.box(0.4, 3.9, 0, 4.1, 0.14, 1.5, CITY.ink, { skip: 'b' });
    b.at(1.0, 5.55, 0, -FAEHRE.ry - 0.5, () => alien(b, 1.5));
    return {};
  });
  const wasser = mix(PAL.water, PAL.chalk, 0.45);
  const schrift = [];
  for (const [x, z, ry, tx, tz, vy] of [[-10.6, -15.6, 0.12, -2.5, -9.75, 5.6], [11.0, -12.4, Math.PI + 0.2, 0.55, -10.8, 5.8]]) {
    schrift.push(...rahmen(b, x, 0.12, z, ry, () => ({ schrift: feuerwehr(b) })).schrift);
    // Werfer auf dem Dach; von dort im Bogen auf die Fähre: (tx, tz) auf ihrem Rücken, 4,1 m hoch
    const [px, py, pz] = [x + Math.cos(ry) * 1.2, 4.0, z - Math.sin(ry) * 1.2];
    const zeit = (vy + Math.sqrt(vy * vy - 2 * 9.81 * (4.1 - py))) / 9.81;
    const v = [(tx - px) / zeit, vy, (tz - pz) / zeit];
    F.rod([px - v[0] * 0.05, 3.2, pz - v[2] * 0.05], [px + v[0] * 0.012, 4.05, pz + v[2] * 0.012], 0.1, PAL.darkMetal, { seg: 6, caps: true });
    W.jet([px, py, pz], v, 4.1, 0.1, wasser, { r1: 0.3, n: nah ? 12 : 6, seg: nah ? 6 : 4 });
  }
  schrift.push(standtafel(b, 'alien', 10.2, 2.0, -1.3, 7.2, { rand: PAL.ink, pfosten: PAL.steel, ry: -0.36 }));
  return {
    w: 30, d: 19, h: 8.4, schrift,
    zutaten: [
      ['kind_cheer', -4.4, 0.12, -1.3, Math.PI + 0.1], ['fan_film', -6.6, 0.12, -1.6, Math.PI - 0.5], ['frau_stand', 3.1, 0.12, -1.4, Math.PI + 0.3],
      ['cone', -8.6, 0.12, -2.9, 0], ['cone', -5.6, 0.12, -2.9, 0], ['cone', -2.6, 0.12, -2.9, 0], ['cone', 0.4, 0.12, -2.9, 0], ['cone', 3.4, 0.12, -2.9, 0],
    ],
  };
}

// --- Sehr hohe Pollerdichte ------------------------------------------------------------------------------------------------------
// Hamburg 0:14:17: „Hamburg hat eine sehr hohe Pollerdichte.“ Hier auch: dicht an dicht, und einer ist wirklich sehr hoch
/**
 * Eine Hälfte eines durchgebrochenen Glückskekses auf dem Boden: Die Bruchstelle (hohl, y0 bis y1 = r bis 2,6 r) schaut nach
 * innen, die Spitze nach außen und unten; seite 1: rechts, −1: links. r die halbe Höhe der Bruchstelle. Gebacken ist der
 * Teig am Rand, wo die beiden Lagen aufeinanderliegen, und an der Spitze dunkler.
 */
function keksHaelfte(b, x, y, z, r, seite, col) {
  const na = b.lod ? 7 : 18;
  const [bruch, spitze] = [0.2, 2.05]; // Lage auf dem Bogen (rad)
  // Querschnitt (rad): 0 der Rand außen, π/2 vorn, π die Falte innen
  const halb = b.lod ? [0.6, 1.3, 2.2] : [0.2, 0.45, 0.8, 1.2, 1.65, 2.15, 2.65];
  const runde = [0, ...halb, Math.PI, ...[...halb].reverse().map((t) => 2 * Math.PI - t)];
  const nt = runde.length;
  const punkt = (a, t, dick) => {
    const d = Math.max(0, 1 - (a / spitze) ** 2.4) ** 0.6 * dick;
    const R = r * (1 + d * Math.cos(t));
    return [seite * R * Math.sin(a), R * Math.cos(a), r * d * Math.sin(t) * Math.abs(Math.sin(t / 2))];
  };
  const tief = Math.min(...Array.from({ length: 60 }, (_, i) => punkt(bruch + (i / 59) * (spitze - bruch), 0, 1)[1]));
  // außen die ganze Hälfte, innen die Höhlung bis dorthin, wo man vom Bruch aus noch hineinsieht
  const schale = (dick, bis, innen) => {
    const P = [];
    const N = [];
    const K = [];
    const I = [];
    const dreh = seite * innen;
    for (let i = 0; i <= na; i++) {
      const a = bruch + (i / na) * (bis - bruch);
      const s = Math.min(a, spitze - 0.03);
      for (let j = 0; j <= nt; j++) {
        const t = runde[j % nt];
        const [p0, pa, pt] = [punkt(s, t, dick), punkt(s + 1e-3, t, dick), punkt(s, t + 1e-3, dick)];
        const [u, w] = [pa, pt].map((q) => q.map((v, m) => v - p0[m]));
        // (der Rand hat keine Richtung nach vorn oder hinten: Er zeigt nach außen)
        const n = t ? [u[2] * w[1] - u[1] * w[2], u[0] * w[2] - u[2] * w[0], u[1] * w[0] - u[0] * w[1]].map((v) => v * dreh) : [seite * Math.sin(a) * innen, Math.cos(a) * innen, 0];
        const l = Math.hypot(...n) || 1;
        P.push(...punkt(a, t, dick));
        N.push(...n.map((v) => v / l));
        const rand = Math.exp(-((Math.min(t, 2 * Math.PI - t) / 0.42) ** 2));
        K.push(innen > 0 ? (1.06 - 0.36 * (a / spitze) ** 4) * (1 - 0.42 * rand) : 0.86 - 0.5 * (i / na));
        if (i && j) {
          const m = i * (nt + 1) + j;
          if (dreh > 0) I.push(m - nt - 2, m, m - 1, m - nt - 2, m - nt - 1, m);
          else I.push(m - nt - 2, m - 1, m, m - nt - 2, m, m - nt - 1);
        }
      }
    }
    b.F._tris(P, N, I, col, {}, K);
  };
  b.at(x, y - tief, z, 0, () => {
    schale(1, spitze, 1);
    schale(0.86, 1.3, -1);
    // die Bruchkante zwischen außen und innen
    for (let j = 0; j < nt; j++) {
      const [t0, t1] = [runde[j], runde[(j + 1) % nt]];
      const q = [punkt(bruch, t0, 1), punkt(bruch, t1, 1), punkt(bruch, t1, 0.86), punkt(bruch, t0, 0.86)];
      b.F.quad(...(seite > 0 ? q.reverse() : q), col, { k: 1.12 });
    }
  });
}
/**
 * Derselbe Platz, wenn keine Weihnachtsbäume verkauft werden (modellstadt-plan.js zeit, ohne): ein riesiger Glückskeks,
 * durchgebrochen, dazwischen sein Zettel. Er ist aus demselben Stream: „Dies ist ein Platzhalter. Bitte nicht vorlesen.
 * Ja, okay, das ist blöd gelaufen.“ (https://youtu.be/5UPO34y5bkY?t=150)
 */
function platzhalter(b) {
  const { F } = b;
  const [z, ry, r, y] = [-4.6, 0.45, 1.42, 0.46];
  platten(b, 13, 9, 0.12, 2.2, PAL.sidewalk);
  b.at(0, 0, z, ry, () => {
    F.box(0, 0.12, 0, 11.4, y - 0.12, 2.5, PAL.stone, { skip: 'b' });
    keksHaelfte(b, -3.0, y - 0.03, 0, r, -1, KEKS);
    keksHaelfte(b, 3.45, y - 0.03, 0, r, 1, KEKS);
  });
  // (rechts steckt der Zettel weiter im Keks: Aus dem Wagen verdeckt die Hälfte davor kein Wort)
  const x = 0.28;
  const zettel = brett(b, 'platzhalter', x * Math.cos(ry), y + 1.62 * r, z - x * Math.sin(ry), 7.5, { rand: PAL.chalk, tief: 0.08, ry });
  return { w: 13, d: 9, h: 5.2, schrift: [zettel], zutaten: [['frau2_stand', -1.5, 0.12, -1.0, Math.PI - 0.1], ['opa_stand', -0.1, 0.12, -1.3, Math.PI + 0.25]] };
}
function poller(b) {
  const { F } = b;
  const nah = !b.lod;
  platten(b, 13, 9, 0.12, 2.2, PAL.sidewalk);
  const seg = nah ? 9 : 5;
  const arten = [
    (x, z) => F.lathe(x, 0.12, z, [[0.13, 0], [0.12, 0.85], [0.06, 0.98]], PAL.signBlue, { seg }),
    (x, z) => {
      F.cyl(x, 0.12, z, 0.1, 0.1, 1.0, PAL.red, { seg });
      F.cyl(x, 0.62, z, 0.106, 0.106, 0.22, PAL.chalk, { seg, top: false });
    },
    (x, z) => {
      F.cyl(x, 0.12, z, 0.11, 0.09, 0.8, PAL.darkMetal, { seg });
      F.ball(x, 1.0, z, 0.15, PAL.darkMetal, { ws: seg, hs: nah ? 6 : 3 });
    },
    (x, z) => F.lathe(x, 0.12, z, [[0.2, 0], [0.2, 0.36], [0.13, 0.5]], PAL.stone, { seg }),
    (x, z) => F.box(x, 0.12, z, 0.2, 0.95, 0.2, CITY.woodDark, { skip: 'b' }),
  ];
  for (let j = 0; j < 7; j++) {
    for (let i = 0; i < 12; i++) {
      const x = -5.6 + i * 1.0 + (j % 2) * 0.5;
      const z = -1.4 - j * 1.02;
      // Platz für den großen und das Schild
      if (Math.hypot(x - 2.6, z + 5.2) < 1.35 || (Math.abs(x + 2.6) < 0.3 && z > -1.6)) continue;
      arten[(i * 2 + j * 3) % 5](x, z);
    }
  }
  F.lathe(2.6, 0.12, -5.2, [[0.95, 0], [0.95, 0.5], [0.7, 0.75], [0.58, 6.9], [0.78, 7.05], [0.78, 7.3], [0.3, 7.9]], [PAL.darkMetal, PAL.darkMetal, PAL.red, PAL.darkMetal, PAL.darkMetal, PAL.gold], { seg: nah ? 18 : 9 });
  const r = (y) => 0.73 - ((y - 0.75) * 0.12) / 6.15; // (überall 3 cm vor dem roten Schaft, sonst springen die Ringe aus der Ferne)
  for (const y of [2.2, 4.4]) F.lathe(2.6, 0.12, -5.2, [[r(y), y], [r(y + 0.8), y + 0.8]], PAL.chalk, { seg: nah ? 18 : 9, top: false });
  return { w: 13, d: 9, h: 8.1, schrift: [standtafel(b, 'poller', -2.6, 2.35, -0.75, 4.2, { rand: PAL.signBlue, pfosten: PAL.steel })] };
}

// --- Der allerletzte Weihnachtsbaum -------------------------------------------------------------------------------------------------
// https://youtu.be/5UPO34y5bkY?t=68: „der allerletzte Weihnachtsbaum“ … „wir wussten ja nicht, dass hier zwei stehen“
function tannen(b) {
  const { F, L } = b;
  const nah = !b.lod;
  platten(b, 13, 9, 0.12, 2.2, PAL.sidewalk);
  const schrift = [];
  for (const [x, r, h] of [[-3.1, 2.05, 6.4], [3.1, 1.95, 6.1]]) {
    // Christbaumständer und Tanne; vorn das Schild, bei beiden dasselbe
    F.lathe(x, 0.12, -4.6, [[0.62, 0], [0.55, 0.22], [0.26, 0.42]], PAL.red, { seg: nah ? 14 : 8 });
    spruce(b, x, 0.4, -4.6, r, h);
    schrift.push(standtafel(b, 'tanne', x, 1.5, -1.6, 5.2, { rand: PAL.chalk, pfosten: PAL.timber, dick: 0.1 }));
  }
  // Lichterkette darüber und ein Netztrichter zum Einpacken
  for (const x of [-6.1, 0, 6.1]) F.cyl(x, 0.12, -2.4, 0.06, 0.05, 4.3, CITY.woodDark, { seg: 6 });
  const n = nah ? 12 : 6;
  for (const x0 of [-6.1, 0]) {
    const p = (t) => [x0 + t * 6.1, 4.4 - Math.sin(t * Math.PI) * 0.75, -2.4];
    for (let i = 0; i < n; i++) {
      F.rod(p(i / n), p((i + 1) / n), 0.018, CITY.ink, { seg: 3 });
      if (i) {
        const [px, py, pz] = p(i / n);
        L.ball(px, py - 0.1, pz, 0.085, [PAL.signYellow, PAL.red, PAL.signGreen, PAL.signBlue][i % 4], { ws: nah ? 7 : 5, hs: nah ? 5 : 3 });
      }
    }
  }
  F.lathe(0, 0.95, -5.6, [[0.42, 0], [0.42, 0.1], [0.75, 0.9]], PAL.steel, { seg: nah ? 14 : 8, top: false });
  F.lathe(0, 0.97, -5.6, [[0.73, 0.9], [0.4, 0.1], [0.4, 0]], PAL.darkMetal, { seg: nah ? 14 : 8, top: false });
  for (let i = 0; i < 3; i++) F.rod([Math.sin(i * 2.09) * 0.4, 1.1, -5.6 + Math.cos(i * 2.09) * 0.4], [Math.sin(i * 2.09) * 0.6, 0.12, -5.6 + Math.cos(i * 2.09) * 0.6], 0.04, PAL.steel, { seg: 5 });
  return { w: 13, d: 9, h: 7, schrift, zutaten: [['markt_wave', -0.9, 0.12, -3.4, 0.3], ['opa_stand', 0.75, 0.12, -2.6, Math.PI - 0.9]] };
}

// --- Toiletten mit Fenstern -----------------------------------------------------------------------------------------------------------
// https://youtu.be/HsdGNQONajg: „Toiletten mit Fenstern“. Drei Kabinen, jede mit Blick auf die Straße
function toiletten(b) {
  const { F, G } = b;
  const nah = !b.lod;
  platten(b, 11, 8.5, 0.12, 2.2, PAL.sidewalk);
  const W = 9.6;
  const D = 4.6;
  const H = 3.5;
  let schrift;
  b.at(0, 0.12, -2.4, 0, () => {
    const wandF = PAL.wall[3];
    const kachel = mix(PAL.chalk, PAL.water, 0.18);
    const holes = [];
    for (let i = -1; i <= 1; i++) holes.push(eck(i * 3.1, 0.62, 2.35, 2.25));
    F.extrude(eck(0, 0, W, H), -0.25, 0, wandF, { holes, g: [0.92, 1.03] });
    for (const s of [-1, 1]) F.box(s * (W / 2 - 0.125), 0, -D / 2 - 0.12, 0.25, H, D - 0.25, wandF, { skip: 'btf' });
    F.box(0, 0, -D + 0.12, W - 0.5, H, 0.25, wandF, { skip: 'btf' });
    F.rbox(0, H, -D / 2, W + 0.9, 0.28, D + 0.9, 0.3, PAL.red, { seg: 2, bottom: true });
    for (let i = -1; i <= 1; i++) {
      const x = i * 3.1;
      // Kabine: gekachelte Wände, Boden
      G.rect(x, 0.05, -2.6, 2.9, H - 0.1, kachel, ABENDS);
      F.quad([x - 1.45, 0.05, -0.25], [x + 1.45, 0.05, -0.25], [x + 1.45, 0.05, -2.6], [x - 1.45, 0.05, -2.6], PAL.stone);
      // (2 cm vor der Außenwand, sonst flimmern beide ineinander)
      G.quad([x - 1.43, 0.05, -0.25], [x - 1.43, 0.05, -2.6], [x - 1.43, H, -2.6], [x - 1.43, H, -0.25], kachel, { k: 0.85, licht: true });
      G.quad([x + 1.43, 0.05, -2.6], [x + 1.43, 0.05, -0.25], [x + 1.43, H, -0.25], [x + 1.43, H, -2.6], kachel, { k: 0.92, licht: true });
      F.quad([x - 1.45, H - 0.05, -2.6], [x + 1.45, H - 0.05, -2.6], [x + 1.45, H - 0.05, -0.25], [x - 1.45, H - 0.05, -0.25], kachel, { k: 0.8 });
      b.L.box(x, H - 0.16, -1.4, 1.2, 0.08, 0.2, PAL.haze, { skip: 't' });
      // Toilette mit Spülkasten auf einem Podest, damit man sie auch wirklich sieht
      F.box(x, 0.05, -1.85, 1.5, 0.5, 1.4, mix(PAL.stone, PAL.chalk, 0.4), { skip: 'bk' });
      b.at(x, 0.55, -1.75, 0, () => {
        F.lathe(0, 0, 0, [[0.24, 0], [0.2, 0.18], [0.36, 0.44], [0.38, 0.5]], PAL.chalk, { seg: nah ? 14 : 8, sz: 1.2, top: false });
        F.lathe(0, 0.5, 0, [[0.4, 0], [0.4, 0.05], [0.24, 0.05]], PAL.red, { seg: nah ? 14 : 8, sz: 1.2, top: false });
        F.disc(0, 0.46, 0, 0.27, PAL.water, { up: true, seg: nah ? 12 : 8 });
        F.rbox(0, 0.42, -0.58, 0.86, 0.75, 0.34, 0.08, PAL.chalk, { seg: 2, bottom: true });
        F.ball(0.24, 1.2, -0.52, 0.06, CITY.gold, { ws: 6, hs: 4 });
      });
      // Rahmen, halb zugezogene Vorhänge, Blumenkasten
      for (const [dx, y, w, h] of [[0, 0.55, 2.5, 0.1], [0, 2.85, 2.5, 0.1], [-1.2, 0.62, 0.1, 2.25], [1.2, 0.62, 0.1, 2.25]]) F.box(x + dx, y, 0.03, w, h, 0.12, PAL.frame, { skip: 'k' });
      for (const s of [-1, 1]) for (let k = 0; k < (nah ? 3 : 1); k++) F.box(x + s * (1.02 - k * 0.12), 0.68, -0.28 - (k % 2) * 0.05, nah ? 0.12 : 0.34, 2.3, 0.05, k % 2 ? PAL.signYellow : mix(PAL.signYellow, PAL.orange, 0.3));
      if (nah) b.flowerBox(x, 0.56, 2.2, [PAL.red, PAL.blossom[1], PAL.orange][i + 1]);
    }
  });
  schrift = [brett(b, 'toiletten', 0, H + 1.08, -2.0, 7.8, { rand: PAL.signBlue, tief: 0.14 })];
  for (const s of [-1, 1]) F.box(s * 2.6, H + 0.38, -2.12, 0.1, 0.9, 0.1, PAL.steel, { skip: 'b' });
  return { w: 11, d: 8.5, h: H + 2, schrift, zutaten: [['frau2_stand', 4.7, 0.12, -1.4, -0.9]] };
}

// --- Der nächste Anbau -------------------------------------------------------------------------------------------------------------------
// Hamburg 4:39:10: „Und dann muss halt jedes Jahr angebaut werden. So nochmal das Gleiche ungefähr.“ Am Ortsende wird
// darum gebaut: die nächsten Grundplatten, ein Turmkran mit einem Dach am Haken, und die Schilder für die nächsten Straßen
// stehen schon da, noch ohne Namen
function anbau(b) {
  const { F } = b;
  const nah = !b.lod;
  platten(b, 39, 19, 0.1, 3.2, mix(PAL.sidewalk, CITY.sand, 0.65));
  let h = 0;
  for (const [x, z, f, col] of [[12.6, -5, 2, PAL.wall[5]], [2.2, -5, 1, PAL.wall[4]], [-8.2, -5, 1, PAL.wall[1]]]) {
    b.at(x, 0.1, z, 0, () => {
      h = Math.max(h, rohbau(b, f, col));
    });
  }
  // leere Straßenschilder, in einer Reihe am Gehweg
  for (let i = 0; i < 7; i++) {
    const x = 17.2 - i * 2.15;
    F.cyl(x, 0.1, -1.3, 0.05, 0.045, 2.5, PAL.steel, { seg: nah ? 7 : 5 });
    b.at(x, 0, -1.3, 0.35, () => {
      F.box(0, 2.0, 0.07, 1.8, 0.42, 0.05, PAL.chalk);
      F.box(0, 2.04, 0.115, 1.7, 0.34, 0.012, PAL.signBlue, { skip: 'k' });
    });
  }
  // Turmkran hinter den Platten, am Haken das nächste Dach
  const kx = -14.6;
  const kz = -13.5;
  const KH = 17;
  const gelb = PAL.signYellow;
  F.box(kx, 0.1, kz, 3.4, 0.7, 3.4, PAL.concrete, { skip: 'b' });
  const eckig = 0.62;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.box(kx + sx * eckig, 0.8, kz + sz * eckig, 0.16, KH, 0.16, gelb, { skip: 'b' });
  const st = nah ? 11 : 5;
  for (let i = 0; i < st; i++) {
    const [y0, y1] = [0.8 + (i / st) * KH, 0.8 + ((i + 1) / st) * KH];
    for (const s of [-1, 1]) {
      const k = i % 2 ? s : -s;
      F.rod([kx - eckig * k, y0, kz + eckig * s], [kx + eckig * k, y1, kz + eckig * s], 0.045, gelb, { seg: 4 });
      F.rod([kx + eckig * s, y0, kz - eckig * k], [kx + eckig * s, y1, kz + eckig * k], 0.045, gelb, { seg: 4 });
    }
  }
  b.at(kx, 0.8 + KH, kz, -0.42, () => {
    F.box(0, 0, 0, 1.7, 0.5, 1.7, PAL.darkMetal);
    F.rbox(1.35, -1.7, 0.2, 1.2, 1.6, 1.3, 0.15, PAL.chalk, { seg: 2, bottom: true });
    b.G.rect(1.35, -1.2, 0.87, 0.9, 0.7, PAL.glassDark, { licht: true });
    // Ausleger (nach +x) und Gegenausleger
    for (const [y, z] of [[0.5, -0.45], [0.5, 0.45], [1.5, 0]]) F.box(6.2, y, z, 23.4, 0.13, 0.13, gelb);
    const m = nah ? 18 : 8;
    for (let i = 0; i < m; i++) {
      const [x0, x1] = [-5.4 + (i / m) * 23.2, -5.4 + ((i + 1) / m) * 23.2];
      for (const s of [-1, 1]) F.rod([x0, i % 2 ? 1.56 : 0.56, i % 2 ? 0 : s * 0.45], [x1, i % 2 ? 0.56 : 1.56, i % 2 ? s * 0.45 : 0], 0.04, gelb, { seg: 4 });
    }
    F.box(-4.6, -0.7, 0, 1.6, 1.5, 1.3, PAL.concrete);
    F.rod([0, 1.5, 0], [0, 3.6, 0], 0.09, gelb, { seg: 5 });
    F.rod([0, 3.6, 0], [15, 1.6, 0], 0.03, PAL.darkMetal, { seg: 4 });
    F.rod([0, 3.6, 0], [-5.2, 1.6, 0], 0.03, PAL.darkMetal, { seg: 4 });
    // Laufkatze, Seil, Haken und das Dach: rot gedeckt, wie für die Häuser darunter
    const lx = 12.4;
    F.box(lx, 0.2, 0, 1.0, 0.3, 0.9, PAL.darkMetal);
    const dy = -9.6;
    F.rod([lx, 0.2, 0], [lx, dy + 4.0, 0], 0.03, PAL.darkMetal, { seg: 4 });
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.rod([lx, dy + 4.0, 0], [lx + sx * 2.4, dy + 1.6, sz * 1.9], 0.025, PAL.darkMetal, { seg: 3 });
    b.gable(lx, dy, 0, 7.4, 7.4, 3.2, PAL.roof[0], { axis: 'x', ridge: false });
    for (const s of [-1, 1]) b.at(lx + s * 3.55, dy, 0, Math.PI / 2, () => F.extrude([[-3.7, 0], [3.7, 0], [0, 3.2]], -0.12, 0.12, PAL.wall[4]));
  });
  // Gussäste mit den nächsten Fenstern und Türen
  b.at(6.0, 0, -14.6, 0.1, () => {
    for (const s of [0.7, 4.8]) F.box(s, 0.1, 0, 0.26, 0.55, 1.5, PAL.timber, { skip: 'b' });
    b.xf([0, 0.62, 0], [-0.05, 0, 0], 1, () => gussast(b, 5.5, 5.6, GUSS[1], [['fenster', 1.1, 0.5], ['tuer', 2.8, 0.3], ['fenster', 4.4, 0.5], ['tuer', 1.2, 3.2], ['kamin', 2.75, 3.3], ['treppe', 4.3, 3.3]]));
  });
  return { w: 39, d: 19, h: 22.5, zutaten: [['cone', 18.6, 0.1, -0.7, 0], ['cone', 7.4, 0.1, -0.6, 0], ['cone', -3, 0.1, -0.6, 0], ['cone', -13.4, 0.1, -0.7, 0], ['mann_wave', -3.0, 0.1, -3.0, 0.4]] };
}

// --- Die Sachen des Modellbauers (in seinem Maßstab: 87-mal so groß) ---------------------------------------------------
/** Grundplatte zwischen seinen Knien: der Umriss des Hauses, das er gerade darüberhält. */
function grundplatte(b) {
  const { F } = b;
  F.box(0, 0, 0, 15, 0.7, 17, PAL.concrete, { skip: 'b' });
  const t = 0.45;
  for (const s of [-1, 1]) {
    F.box(0, 0.7, s * 5.5, 8, 0.5, t, PAL.chalk, { skip: 'b' });
    F.box(s * 4, 0.7, 0, t, 0.5, 11 - t, PAL.chalk, { skip: 'bfk' });
  }
  F.box(0, 0.7, 0, 8 - t, 0.5, t, PAL.chalk, { skip: 'blr' });
  F.box(0, 0.7, 7.3, 3.4, 0.14, 2.2, PAL.stone, { skip: 'b' });
  return { w: 15, d: 17, h: 1.2 };
}
/** Heft 1 vor seiner Pappe, 23 × 30 cm mal 87; hinten hält eine Stütze aus Pappe. */
function heft(b) {
  const { F } = b;
  const w = 20;
  const h = w / schriftAspekt('heft');
  const pappe = mix(CITY.sand, PAL.wood, 0.35);
  b.xf([0, 0, 0], [-0.05, 0, 0], 1, () => {
    F.box(0, 0, -0.35, w + 1.2, h + 1.4, 0.7, pappe, { skip: 'b' });
  });
  // Stütze dahinter
  b.at(0, 0, -0.4, Math.PI / 2, () => F.extrude([[0, 0], [9, 0], [2.2, h * 0.8]], -0.3, 0.3, pappe));
  // (das Heft steht senkrecht davor: Schriftfelder haben keine Neigung)
  const y = h / 2 + 0.5;
  F.box(0, 0.3, 1.15 - 0.35, w + 0.25, h + 0.4, 0.5, PAL.chalk, { skip: 'b' });
  // die Leiste, auf der es steht (es schwebte 30 cm über dem Boden und einen halben Meter vor der Pappe)
  F.box(0, 0, 0.55, w + 1.2, 0.31, 1.3, pappe, { skip: 'b' });
  return { w: w + 1.2, d: 18.8, h: h + 2, schrift: [{ key: 'heft', x: 0, y, z: 1.15 - 0.35 + 0.29, ry: 0, w }] };
}

/**
 * Bananensaft für den Modellbauer, die Flasche so groß wie er: 24 cm im Maßstab 1:87, also gut 20 m. Das Etikett zeigt
 * zur Straße (+z).
 */
function flasche(b) {
  const { F } = b;
  const seg = b.lod ? 14 : 26;
  const saft = PAL.signYellow;
  const R = 3.5;
  F.lathe(0, 0, 0, [[R * 0.9, 0], [R, 0.7], [R, 11.6], [R * 0.86, 13.4], [R * 0.52, 15.4], [R * 0.4, 16.8]], [saft, saft, saft, saft, mix(saft, PAL.chalk, 0.55)], { seg, top: false });
  F.lathe(0, 0, 0, [[R * 0.4, 16.8], [R * 0.38, 18.4]], mix(PAL.glass, PAL.chalk, 0.5), { seg, top: false });
  F.lathe(0, 0, 0, [[R * 0.46, 18.4], [R * 0.46, 20.2], [R * 0.4, 20.5]], PAL.signGreen, { seg, bottom: true });
  // Etikett: ein heller Ring mit zwei grünen Rändern (ihre Kanten reichen bis ans Glas), davor das Schriftfeld
  const ring = (r, y0, y1, col) => F.lathe(0, 0, 0, [[R, y0], [r, y0], [r, y1], [R, y1]], col, { seg, top: false });
  ring(R + 0.05, 3.6, 9.6, PAL.chalk);
  for (const y of [3.5, 9.5]) ring(R + 0.09, y, y + 0.28, PAL.signGreen);
  // (r: das Feld legt sich um die Flasche, leben.js schriftNetz)
  return { w: 2 * R, d: 2 * R, h: 20.6, schrift: [{ key: 'etikett', x: 0, y: 6.65, z: 0, ry: 0, w: 9.6, r: R + 0.09 }] };
}
export const SZENEN_BAU = {
  msBahnhof: ['region', {}, bahnhof],
  msBauplatz: ['region', {}, bauplatz],
  msStudio: ['region', {}, studio],
  msAngler: ['region', {}, angler],
  msBuden: ['region', {}, buden],
  msOma: ['region', {}, oma],
  msBaeckerei: ['region', {}, baeckerei],
  msBuersten: ['region', {}, buersten],
  msBuch: ['region', {}, buch],
  msPixel: ['region', {}, pixelbuero],
  msAlien: ['region', {}, alienszene],
  msPoller: ['region', {}, poller],
  msTannen: ['region', {}, tannen],
  msPlatzhalter: ['region', {}, platzhalter],
  msToiletten: ['region', {}, toiletten],
  msAnbau: ['region', {}, anbau],
  msSee: ['bahn', { fade: 3 }, see],
  msEnten: ['bahn', { fade: 3 }, enten],
  msStopfen: ['bahn', { fade: 3 }, stopfen],
  msSchnur: ['bahn', { fade: 3 }, schnur],
  msPlatte: ['bahn', {}, grundplatte],
  msHeft: ['bahn', {}, heft],
  msFlasche: ['bahn', {}, flasche],
};
// Werkzeug für die Server-Farm (modellstadt-serverfarm.js)
export { standtafel, eck, bogen, schlauch, platten, treppe, rahmen };
