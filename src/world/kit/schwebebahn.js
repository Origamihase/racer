// Wuppertals Schwebebahn über der Straße, wie in Vohwinkel in der Kaiserstraße: grüne Bögen mit dunkler Fahrbahn darunter,
// links hängt ein hellblauer Wagen und kommt dem Tesla entgegen. Maße und Stellen: schwebebahn-plan.js, die Vorlagen
// (Fotos von GeorgDerReisende u. a. auf Wikimedia Commons) stehen in plan/ORTE.md.
//
// Koordinaten: Ursprung auf der Straßenmitte in der Mitte der Strecke, +z zeigt dem ankommenden Wagen entgegen, die Straße
// liegt bei y = 0. Vom Foto übernommen: Beine unten schmal und oben breit, die Rippen im Bogen, das braune Blech über der
// Bahn, die Nummer am Bein, runde Tröge um die Füße, die offene Mitte der Fahrbahn und der Träger darüber. Am Wagen: die
// schwarze Scheibe im hellblauen Rahmen, die orange Anzeige, darunter das Schild mit der Wagennummer und das weiße
// Lichtband, drei Teile mit zwei Faltenbälgen, Türen nur außen. Weggelassen: Werbung und das Ziel auf der Anzeige.
import { mix } from './citycore.js';
import { rrect } from './wahrzeichen-formen.js';
import { druckschrift } from './feinbau.js';
import { SCHWEBEBAHN, STRECKE } from './schwebebahn-plan.js';

const C = {
  gruen: 0x74977f, kante: 0x8fb09a, braun: 0x7b5b4a, bahn: 0x2c322e, bahnHell: 0x3b423c, schiene: 0x8c8f90, stein: 0xb4ada0, erde: 0x5d4a3a,
  blau: 0x94c6e4, blauDunkel: 0x74a9cb, bauch: 0xc3ccd0, balg: 0x2f343a, scheibe: 0x232a33, rad: 0x8c4f3c, anzeige: 0xff9a2e, licht: 0xfff6dc, ruecklicht: 0xd2382e, nummer: 0xc23a34, zahl: 0x3c4d43, laub: 0x6f9a55,
};
const { abstand, zahl, bein, beinH, schiene, boden, spur, kragt, fuss } = SCHWEBEBAHN;
const BALKEN = 0.42; // Höhe der Balken, auf denen die Schiene liegt
const [UNTEN, BREIT] = [0.17, 0.4]; // halbe Breite eines Beins am Fuß und am Ansatz des Bogens
const SCHEITEL = [beinH + 3.72, beinH + 4.3]; // Bogen in der Mitte: innen, außen
const LAENGE = STRECKE + 2 * kragt;
// Der Wagen: 24,06 m lang, 2,2 m breit, von +z (Bug) nach −z
const WAGEN = { bug: 25, breit: 2.2, hoch: 2.25, teile: [9.55, 3.2, 9.55], balg: 0.38, nase: 0.5 };

/** Linie eines Bogens von Fuß zu Fuß; e = −1 innen, 1 außen, um so viel (dick) nach innen versetzt. */
function linie(e, n, dick = 0) {
  const halb = (y) => UNTEN + (BREIT - UNTEN) * Math.min(1, y / beinH) - dick;
  const out = [[bein + e * halb(0), 0]];
  const [a, b] = [bein + e * (BREIT - dick), (e < 0 ? SCHEITEL[0] + dick : SCHEITEL[1] - dick) - beinH];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (Math.PI / 2);
    out.push([a * Math.cos(t), beinH + b * Math.sin(t)]);
  }
  return [...out, ...out.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
}

function bogen(b, z, nr) {
  const { F } = b;
  const nah = !b.lod;
  const n = nah ? 9 : 4;
  const [innen, aussen] = [linie(-1, n), linie(1, n)];
  const band = (p, q) => [...q, ...[...p].reverse()];
  // Gurte: innen und außen je ein schmales Blech, quer zur Straße; dazwischen steht der Steg etwas zurück
  F.extrude(band(linie(1, n, 0.055), aussen), z - 0.24, z + 0.24, C.kante, { crease: 0.5 });
  F.extrude(band(innen, linie(-1, n, 0.055)), z - 0.24, z + 0.24, C.kante, { crease: 0.5 });
  const [p, q] = [linie(-1, n, 0.04), linie(1, n, 0.04)];
  // (das braune Blech über der Bahn: die mittleren Felder des Bogens)
  const m = Math.floor(p.length / 2);
  const w = nah ? 3 : 1;
  const steg = (i0, i1, farbe) => F.extrude(band(p.slice(i0, i1 + 1), q.slice(i0, i1 + 1)), z - 0.05, z + 0.05, farbe, { sides: false });
  steg(0, m - w, C.gruen);
  steg(m - w, m + w, C.braun);
  steg(m + w, p.length - 1, C.gruen);
  if (!nah) return;
  // Rippen auf dem Steg, je zwei Felder eine
  for (let i = 2; i < p.length - 2; i++) {
    const [[x0, y0], [x1, y1]] = [p[i], q[i]];
    for (const s of [-1, 1]) F.quad([x0, y0, z + s * 0.05], [x1, y1, z + s * 0.05], [x1, y1, z + s * 0.2], [x0, y0, z + s * 0.2], C.kante);
    for (const s of [-1, 1]) F.quad([x0, y0, z + s * 0.2], [x1, y1, z + s * 0.2], [x1, y1, z + s * 0.05], [x0, y0, z + s * 0.05], C.kante);
  }
  // Nummer der Stütze, am rechten Bein in Augenhöhe eines Busfahrers
  druckschrift(F, String(nr), bein, 3.5, z + 0.055, 0.24, 0.015, C.zahl);
}

function fahrbahn(b) {
  const { F } = b;
  const nah = !b.lod;
  const y0 = schiene - BALKEN;
  for (const s of [-1, 1]) {
    // Schienenbalken und Schiene außen, innen ein leichterer Balken neben der offenen Mitte
    F.box(s * spur, y0, 0, 0.28, BALKEN - 0.07, LAENGE, C.bahn);
    F.box(s * spur, schiene - 0.07, 0, 0.09, 0.07, LAENGE, C.schiene, { skip: 'b' });
    F.box(s * 0.3, y0 + 0.02, 0, 0.16, 0.26, LAENGE, C.bahn);
    // Riffelblech zwischen beiden Balken
    F.box(s * 1.12, y0 + 0.12, 0, 1.5, 0.05, LAENGE - 0.1, C.bahnHell);
  }
  const schritt = nah ? abstand / 8 : abstand / 2;
  for (let z = -LAENGE / 2 + 0.1; z <= LAENGE / 2 - 0.09; z += (LAENGE - 0.2) / Math.round(LAENGE / schritt)) {
    F.box(0, y0 - 0.06, z, 2 * spur - 0.26, 0.17, 0.13, C.bahn);
  }
  // Träger in der Mitte: Obergurt, Pfosten und Streben
  const yo = SCHEITEL[0] - 0.42;
  F.box(0, yo, 0, 0.5, 0.2, LAENGE, C.gruen);
  const feld = abstand / 4;
  const anzahl = Math.round(LAENGE / feld);
  for (let i = 0; i <= anzahl; i++) {
    const z = -LAENGE / 2 + 0.12 + (i * (LAENGE - 0.24)) / anzahl;
    if (nah || i % 2 === 0) F.box(0, y0 + 0.2, z, 0.14, yo - y0 - 0.2, 0.14, C.gruen, { skip: 'tb' });
    if (i === anzahl) break;
    const z1 = z + (LAENGE - 0.24) / anzahl;
    const [von, bis] = i % 2 ? [yo, y0 + 0.25] : [y0 + 0.25, yo];
    F.rod([0, von, z], [0, bis, z1], 0.055, C.gruen, { seg: nah ? 5 : 3 });
  }
  // An jedem Bogen hängt sie an zwei Laschen, unten liegt ein Querträger
  for (let i = 0; i < zahl; i++) {
    const z = STRECKE / 2 - i * abstand;
    F.box(0, y0 - 0.1, z, 2 * spur + 0.5, 0.3, 0.34, C.gruen);
    for (const s of [-1, 1]) F.box(s * 1.35, y0 + 0.2, z, 0.16, beinH + 3.6 - y0 - 0.2, 0.2, C.gruen, { skip: 'tb' });
  }
}

/** Ein Teil des Wagens von z1 (vorn) bis z0. */
function kasten(b, z0, z1, tueren) {
  const { F, G } = b;
  const nah = !b.lod;
  const { breit, hoch } = WAGEN;
  const ring = rrect(breit, hoch, 0.34, nah ? 4 : 2, 0, boden + hoch / 2);
  F.extrude(ring, z0, z1, C.blau, { crease: 0.6 });
  // helle Wanne unten, einen Finger breit vor der Wand
  const h = 0.52;
  const k = nah ? 4 : 2;
  const wanne = rrect(breit + 0.05, 2 * h, 0.36, k, 0, boden + h - 0.025);
  const [r, o] = [breit / 2 + 0.025, boden + h];
  F.extrude([...wanne.slice(0, k + 1), [r, o], [-r, o], ...wanne.slice(3 * k + 3)], z0 + 0.01, z1 - 0.01, C.bauch, { crease: 0.6 });
  const [zm, l] = [(z0 + z1) / 2, z1 - z0];
  for (const s of [-1, 1]) b.at((s * breit) / 2, 0, zm, (s * Math.PI) / 2, () => {
    G.rect(0, boden + 1.02, 0.014, l - 0.3, 0.86, C.scheibe, { licht: true });
    if (!nah) return;
    for (let x = -l / 2 + 1.6; x < l / 2 - 1; x += 1.55) G.rect(x, boden + 1.02, 0.02, 0.06, 0.86, C.blauDunkel);
    // Türen nur zur Seite der Bahnsteige, außen (vom Fahrer aus rechts)
    if (s < 0) for (const x of tueren) {
      G.rect(x, boden + 0.6, 0.024, 1.36, 1.42, C.blauDunkel);
      for (const t of [-1, 1]) G.rect(x + t * 0.33, boden + 0.7, 0.032, 0.56, 1.24, C.scheibe, { licht: true });
    }
  });
  F.rbox(0, boden + hoch - 0.03, zm, breit - 0.75, 0.16, l - 0.5, 0.2, C.bauch, { seg: 2 });
}

function wagen(b) {
  const { F, G, L } = b;
  const nah = !b.lod;
  const { bug, breit, hoch, teile, balg, nase } = WAGEN;
  let z = bug - nase;
  const enden = [z];
  teile.forEach((l, i) => {
    kasten(b, z - l, z, i === 1 ? [] : [-l / 4, l / 4]);
    z -= l;
    if (i < 2) {
      F.extrude(rrect(breit - 0.16, hoch - 0.16, 0.3, nah ? 4 : 2, 0, boden + hoch / 2), z - balg, z, C.balg, { caps: '', crease: 0.6 });
      if (nah) for (const d of [0.1, 0.28]) F.extrude(rrect(breit - 0.02, hoch - 0.02, 0.32, 4, 0, boden + hoch / 2), z - d - 0.04, z - d + 0.04, C.balg, { crease: 0.6 });
      z -= balg;
    }
  });
  enden.push(z);
  // Bug und Heck: die Kanten runden sich zur schwarzen Scheibe hin, im hellblauen Rahmen
  for (const [i, s] of [1, -1].entries()) b.at(0, 0, enden[i], s > 0 ? 0 : Math.PI, () => {
    const ring = (w, h, r) => rrect(w, h, r, nah ? 4 : 2, 0, boden + hoch / 2);
    const stufen = [[breit, hoch, 0.34, 0], [breit - 0.08, hoch - 0.07, 0.33, nase * 0.55], [breit - 0.24, hoch - 0.22, 0.28, nase]];
    for (let k = 0; k < 2; k++) {
      const [A, B] = [stufen[k], stufen[k + 1]];
      const [P, Q] = [ring(...A), ring(...B)];
      P.forEach((p, j) => {
        const n = (j + 1) % P.length;
        F.quad([p[0], p[1], A[3]], [P[n][0], P[n][1], A[3]], [Q[n][0], Q[n][1], B[3]], [Q[j][0], Q[j][1], B[3]], C.blau);
      });
    }
    F.extrude(ring(breit - 0.24, hoch - 0.22, 0.28), nase - 0.02, nase, C.blau, { caps: 'f', sides: false });
    G.extrude(rrect(breit - 0.36, hoch - 0.36, 0.2, nah ? 3 : 1, 0, boden + hoch / 2 + 0.02), nase, nase + 0.015, C.scheibe, { caps: 'f', sides: false });
    // Schild mit der Wagennummer, darunter das Lichtband, oben die Anzeige
    F.extrude(rrect(1.3, 0.34, 0.08, 2, 0, boden + 0.62), nase + 0.015, nase + 0.03, C.blau, { caps: 'f', sides: false });
    if (nah) druckschrift(F, '19', 0.42, boden + 0.52, nase + 0.036, 0.21, 0.02, C.nummer);
    if (s > 0) L.rect(-0.05, boden + 0.31, nase + 0.03, 0.72, 0.075, C.licht);
    for (const t of [-1, 1]) if (s < 0) L.rect(t * 0.68, boden + 0.3, nase + 0.03, 0.2, 0.09, C.ruecklicht);
    // (die Buchstaben sind Lichtpunkte: Eine Schrift mit einem Ziel stünde hier falsch)
    if (s > 0) for (const [x, w] of nah ? [[-0.52, 0.2], [-0.23, 0.13], [-0.05, 0.13], [0.13, 0.13], [0.31, 0.13], [0.49, 0.13]] : [[0, 1.2]]) L.rect(x, boden + hoch - 0.4, nase + 0.03, w, 0.13, C.anzeige);
  });
  // Vier Laufwerke: Räder auf der Schiene, außen herum die Arme zum Dach
  const lang = bug - nase - z;
  for (const t of [0.13, 0.37, 0.63, 0.87]) {
    const zl = bug - nase - t * lang;
    for (const d of [-0.62, 0.62]) F.rod([-0.075, schiene + 0.4, zl + d], [0.075, schiene + 0.4, zl + d], 0.4, C.rad, { seg: nah ? 14 : 7, caps: true });
    F.box(-0.3, schiene + 0.3, zl, 0.13, 0.24, 1.9, C.rad);
    F.box(-0.36, boden + hoch - 0.05, zl, 0.2, schiene + 0.45 - boden - hoch, 0.5, C.rad);
    F.box(-0.2, boden + hoch + 0.08, zl, 0.5, 0.1, 1.2, C.balg);
  }
}

export function registerSchwebebahn(T) {
  T.landmark('schwebebahn', { places: ['Wuppertal'], slot: 'strasse', title: 'Schwebebahn' }, function* (b) {
    // Auf dem grünen Stahl bleibt der Schnee liegen wie auf einem Dach.
    b.dach(() => { for (let i = 0; i < zahl; i++) bogen(b, STRECKE / 2 - i * abstand, 41 + i); });
    yield;
    b.dach(() => fahrbahn(b));
    yield;
    b.at(-spur, 0, 0, 0, () => wagen(b));
    return { w: 9.1, d: Math.round(LAENGE * 10) / 10, h: 11.2, centre: true };
  });
}

/** Der steinerne Trog um einen Fuß (street.js): Ursprung in seiner Mitte. */
export function schwebeFuss(b) {
  const { F } = b;
  const [w, d] = fuss;
  const seg = b.lod ? 8 : 18;
  F.lathe(0, 0, 0, [[w - 0.03, 0], [w, 0.4], [w - 0.02, 0.45], [w - 0.13, 0.45], [w - 0.14, 0.29]], C.stein, { seg, sz: d / w, top: false, ks: [0.78, 1, 1.05, 1.05, 0.8] });
  b.organisch(() => F.lathe(0, 0.3, 0, [[w - 0.12, 0], [0, 0.09]], C.erde, { seg, sz: d / w }), true);
  // (niedriges Grün links und rechts des Beins)
  b.organisch(() => {
    for (const [z, r] of [[-0.5, 0.2], [0.5, 0.2], [-0.3, 0.13], [0.34, 0.12]]) F.ball(0.05 * Math.sign(z) * (r > 0.15 ? 1 : -4), 0.38, z, r, mix(C.laub, 0xffffff, r > 0.15 ? 0 : 0.12), { ws: b.lod ? 5 : 8, hs: b.lod ? 3 : 5 });
  });
  return { w: 2 * w, d: 2 * d, h: 0.6, fleck: [2 * w + 0.35, 2 * d + 0.35] };
}
