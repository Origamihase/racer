// Stadt-Baukasten, Teil Wahrzeichen: die Burg auf dem Berg hinter dem Ort. Jede hat die Form (burgformen.js), die Steine und die
// Farben der echten Burg über diesem Ort, abgelesen auf den Fotos in plan/ORTE.md („Burgen am Hang“).
import { CITY, wurfAn } from './citycore.js';
import { burghuegel, schlossfelsen } from './berge.js';
import { FORMEN } from './burgformen.js';
import { NBG, merlons } from './wahrzeichen-kassel-bis-wiesbaden.js';
import { arch } from './town.js';
import { landmark } from './wahrzeichen-liste.js';

// Dächer: Schiefer, Ziegel, braune Ziegel, flach und graubraun
const [SCHIEFER, ZIEGEL, BRAUN, GRAUBRAUN] = [0x6a7480, 0xb8553c, 0x8d5f4b, 0x857a6b];
const PUTZ = 0xe4d9c4;
const WEISS = 0xf0ebe2;

/**
 * Farbe einer Mauer auf dem Foto → Farbe der Wand im Spiel. Dort ist die Sonne gelber, und die Burg steht weit weg vor hellem
 * Himmel, darum ist die Wand ein wenig heller. Putz behält die Farbe vom Foto, sonst wäre er grau.
 */
const vomFoto = (hex) => [[16, 1.055], [8, 1.15], [0, 1.24]].reduce((c, [s, k]) => c | (Math.min(Math.round(((hex >> s) & 255) * k), 240) << s), 0);

/**
 * Ort → Farben seiner Burg. mauer: alles, was nicht einzeln dabeisteht: ring (Ringmauer), rund (Rundtürme), palas (Häuser), turm
 * (viereckige Türme) und Namen, die nur in ihrer Form vorkommen. Gemauert ist sie aus Bruchstein, sonst nennt aus die Art; putz
 * nennt die Teile, die verputzt und damit glatt sind. dach: Farbe der Dächer, daecher: einzelne in einer anderen.
 */
export const BURGEN = {
  Bacharach: { mauer: 0x928374, weiss: WEISS, putz: ['weiss'] },
  'Bingen am Rhein': { mauer: 0x928777 },
  Cochem: { mauer: 0x968783 },
  Coburg: { mauer: 0xaaa08d, aus: 'quader', dach: ZIEGEL, daecher: { blau: 0x5d6d8a } },
  Edertal: { mauer: 0x9f9386, palas: 0xd9cfbe, putz: ['palas'] },
  Eisenach: { mauer: 0xb09079, ring: 0xe8e0d4, putz: ['ring'], dach: ZIEGEL, daecher: { dunkel: 0x4c4a50 } },
  Ellwangen: { mauer: 0xe1bc81, putz: ['mauer'], dach: ZIEGEL },
  Feldkirch: { mauer: 0x9b9082, palas: 0xdaccb5, putz: ['palas'], dach: BRAUN },
  Graz: { mauer: 0xb07d68, palas: 0xe8e0d4, turm: 0xe8e0d4, putz: ['palas', 'turm'], dach: BRAUN },
  Hilpoltstein: { mauer: 0x997f72, aus: 'quader' },
  Koblenz: { mauer: 0xa28b77, palas: 0xdccdb2, putz: ['palas'], dach: GRAUBRAUN },
  'Königstein im Taunus': { mauer: 0xa19a92 },
  Lahnstein: { mauer: 0x9d896b, hell: 0xdccdb2, putz: ['hell'] },
  Landshut: { mauer: 0xa47765, aus: 'backstein', palas: WEISS, creme: 0xd6c7bd, putz: ['palas', 'creme'], dach: ZIEGEL },
  Luxemburg: { mauer: 0x948975 },
  'Lörrach': { mauer: 0xb49a80 },
  Marburg: { mauer: 0xc89e86, dach: GRAUBRAUN },
  'Nürburg': { mauer: 0x807970 },
  Passau: { mauer: 0xecd89a, weiss: WEISS, stein: 0xa79774, putz: ['mauer', 'weiss'], dach: ZIEGEL, daecher: { hell: 0xd9c98f } },
  Rattenberg: { mauer: 0xa18b7e },
  'Reutte (Österreich)': { mauer: 0xb6afa2 },
  'Rüdesheim': { mauer: 0x998077 },
  Salzburg: { mauer: 0xebe4d5, putz: ['mauer'] },
  Schriesheim: { mauer: 0xa78060, gasthaus: 0xdccdb2, putz: ['gasthaus'], dach: BRAUN },
  Siegen: { mauer: 0xa6957c },
  'Singen (Hohentwiel)': { mauer: 0xa6a297 },
  'St. Goar': { mauer: 0x968067 },
  'St. Goarshausen': { mauer: 0x9b826f, turm: 0x625953 },
  'Staufen im Breisgau': { mauer: 0xb1977b },
  'Traben-Trarbach': { mauer: 0xad947b },
  Vaduz: { mauer: 0xbbad99, palas: 0xe6dccb, weiss: WEISS, putz: ['palas', 'weiss'], dach: 0x725b50 },
};

/** Rundturm mit Kegeldach: Mitte (x, z), Fuß y, Radius r, Höhe h. */
export function roundTower(b, x, y, z, r, h, wall, roof) {
  const { F } = b;
  F.cyl(x, y, z, r, r * 0.96, h, wall, { seg: b.lod ? 8 : 12, top: false, g: [0.86, 1.04] });
  b.dach(() => F.lathe(x, y + h, z, [[r + 0.5, 0], [0.15, r * 1.9]], roof, { seg: b.lod ? 8 : 12, bottom: true }));
}

/**
 * Mauer einer Ruine in der xy-Ebene, t dick nach hinten: von (−w / 2, y) an w breit, ihre Krone folgt rand = [[x, Höhe], …] von
 * rechts nach links und ist verwittert. fenster: Bogenöffnungen [x, y, w, h], man sieht hindurch.
 */
function ruinenwand(b, w, y, t, rand, col, fenster = []) {
  const krone = [];
  for (let i = 0; i + 1 < rand.length; i++) {
    const [[ax, ay], [cx, cy]] = [rand[i], rand[i + 1]];
    const n = Math.max(1, Math.round(Math.abs(cx - ax) / 2.4));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const [x, h] = [ax + ((cx - ax) * k) / n, ay + ((cy - ay) * k) / n];
      krone.push([x, y + h - (k % n ? 1.1 * wurfAn(x, h, 41) : 0)]);
    }
  }
  b.F.extrude([[-w / 2, y], [w / 2, y], ...krone], -t, 0, col, { holes: fenster.map(([x, u, br, h]) => arch(x, br, y + u, h, b.lod ? 4 : 6)), g: [0.86, 1.04] });
}

/** So hoch liegt die Kuppe, so weit hinten ihre Mitte. */
const KUPPE = 45.5;
const CZ = -80;
const G0 = [0.86, 1.04];
/** Zinnen von x0 bis x1, fern halb so viele und doppelt so breit: Von weitem sieht man dieselbe gezackte Kante. */
const zinnen = (b, x0, x1, y, z, t, col) => {
  if (!b.lod) return merlons(b, x0, x1, y, z, t, col);
  for (let x = x0 + 1.35; x < x1 - 0.6; x += 4.4) b.F.box(x, y, z, 2.2, 1.1, t, col);
  return undefined;
};
/** Art → Farbe, wenn keine dabeisteht. */
const FARBE = { haus: 'palas', turm: 'turm', rund: 'rund', mauer: 'ring', ruine: 'palas' };

/** Was oben auf einem Turm sitzt: Mitte (0, 0), y = seine Oberkante, r = halbe Breite (viereckig: n = 4) oder Radius. */
function oben(b, y, r, n, wand, dach, { oben: art = 'zinnen', g = 0, erker, gauben, kranz, stange }, keim) {
  const { F } = b;
  const near = !b.lod;
  const eckig = n < 8;
  // Radius bis zur Ecke, mit der Fläche nach vorn
  const wie = { seg: n, a0: eckig ? Math.PI / n : 0, facet: eckig };
  const R = eckig ? r / Math.cos(Math.PI / n) : r;
  if (art === 'zinnen' || art === 'platt') {
    // Wehrplattform auf einem Kranz, der unten im Schatten liegt, ohne Zinnen nur ein schmaler Rand
    if (art === 'platt') F.lathe(0, y - 0.7, 0, [[R + 0.01, 0], [R + 0.22, 0.3], [R + 0.22, 1], [0.05, 1.01]], wand, { ...wie, ks: [0.6, 0.85, 1, 0.9] });
    else F.lathe(0, y - 1.6, 0, [[R + 0.01, 0], [R * 1.09, 1.2], [R * 1.09, 2.2], [0.05, 2.21]], wand, { ...wie, ks: [0.55, 0.78, 1, 0.9] });
    if (art === 'zinnen') {
      const zahl = eckig ? n * (near ? 3 : 2) : Math.max(6, Math.round(r * (near ? 2.4 : 1.8)));
      for (let i = 0; i < zahl; i++) {
        const seite = eckig ? Math.floor((i * n) / zahl) : i;
        const je = zahl / n;
        const quer = eckig ? ((i % je) - (je - 1) / 2) * ((2 * r * 1.09 - 1.3) / Math.max(1, je - 1)) * (n === 4 ? 1 : 0.62) : 0;
        b.at(0, 0, 0, (seite * 2 * Math.PI) / (eckig ? n : zahl), () => F.box(quer, y + 0.55, r * 1.09 - 0.42, Math.min(1.5, r * 0.6), 1.3, 0.8, wand));
      }
    }
  } else if (art === 'stumpf') {
    // abgebrochen: Reste der Mauer ringsum, verschieden hoch
    const zahl = eckig ? 8 : near ? 12 : 8;
    for (let i = 0; i < zahl; i++) {
      const h = 2.6 * wurfAn(keim, i, 47) - 0.4;
      if (h < 0.3) continue;
      const [w, t] = eckig ? [r * 0.98, 1.05] : [(2 * Math.PI * r) / zahl, 1.0];
      if (eckig) b.at(0, 0, 0, (Math.floor(i / 2) * Math.PI) / 2, () => F.box((i % 2 ? 0.5 : -0.5) * w, y - 0.2, r - t / 2 - 0.02, w - 0.03 * i, h + 0.2, t, wand));
      else b.at(0, 0, 0, (i * 2 * Math.PI) / zahl, () => F.box(0, y - 0.2, r * 0.94 - t / 2, w * 0.98, h + 0.2, t, wand));
    }
  } else if (art === 'haube') {
    // geschweifte Haube, darauf eine Laterne mit eigenem Spitzdach
    b.dach(() => F.lathe(0, y, 0, [[R * 1.12, 0], [R * 1.02, 0.12 * g], [R * 0.72, 0.36 * g], [R * 0.36, 0.5 * g]], dach, { ...wie, bottom: true }));
    F.lathe(0, y + 0.5 * g - 0.02, 0, [[R * 0.32, 0], [R * 0.32, 0.2 * g]], wand, wie);
    b.dach(() => F.lathe(0, y + 0.7 * g, 0, [[R * 0.44, 0], [R * 0.3, 0.1 * g], [0.06, 0.3 * g]], dach, { ...wie, bottom: true }));
  } else {
    if (kranz) F.lathe(0, y - 1.8, 0, [[r + 0.01, 0], [r + 0.5, 0.5], [r + 0.5, 1.82]], dach, { ...wie, ks: [0.5, 0.6, 0.7] });
    b.dach(() => F.lathe(0, y, 0, [[R + (eckig ? 0.55 : 0.7), 0], [0.12, g]], dach, { ...wie, bottom: true }));
    if (near) F.ball(0, y + g + 0.2, 0, 0.35, CITY.gold, { ws: 6, hs: 3 });
    for (let i = 0; i < (gauben ?? 0); i++) b.at(0, 0, 0, ((i + 0.5) * 2 * Math.PI) / gauben, () => {
      // Türmchen am Fuß des Dachs
      F.cyl(0, y - 1.2, r * 0.86, 0.9, 0.9, 3.6, wand, { seg: near ? 8 : 6, top: false });
      b.dach(() => F.lathe(0, y + 2.4, r * 0.86, [[1.2, 0], [0.08, 3.6]], dach, { seg: near ? 8 : 6, bottom: true }));
    });
  }
  if (erker) for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    if (!near && sz < 0) continue;
    const [x, z] = [sx * r, sz * r];
    F.lathe(x, y - 4.8, z, [[0.12, 0], [1.1, 1.8]], wand, { seg: 8, top: false });
    F.cyl(x, y - 3, z, 1.1, 1.1, 4, wand, { seg: 8, top: false });
    b.dach(() => F.lathe(x, y + 1, z, [[1.4, 0], [0.1, 3.4]], dach, { seg: 8, bottom: true }));
  }
  if (stange) F.rod([0, y, 0], [0, y + (art === 'zelt' ? g : 0) + stange, 0], 0.13, CITY.wood, { seg: near ? 5 : 3, r1: 0.07 });
}

/** So hoch ist die Krone einer Ruinenmauer an der Stelle x. */
const kronenhoehe = (krone, x) => {
  const i = Math.max(1, krone.findIndex(([q]) => q <= x));
  const [[ax, ay], [cx, cy]] = [krone[i - 1], krone[i]];
  return ay + ((cy - ay) * (x - ax)) / (cx - ax);
};

/** Liegt (x, z) in der Höhe y über der Kuppe in diesem Teil? Alles von seiner Mitte aus, grob wie gebaut, das Dach gehört dazu. */
const DRIN = {
  haus: ([w, d, h, g], { dach = 'sattel' }) => (x, y, z) => {
    const k = y < h ? 1 : dach === 'sattel' || dach === 'walm' ? 1 - (y - h) / g : 0;
    return k > 0 && Math.abs(z) < (d / 2) * k && Math.abs(x) < (w / 2) * (dach === 'walm' ? k : 1);
  },
  turm: ([w, h], { ecken = 4, oben: art = 'zinnen', g = 0 }) => (x, y, z) => {
    const k = y < h ? 1 : art === 'zinnen' ? +(y < h + 1.9) : g ? 1 - (y - h) / g : 0;
    return ecken === 4 ? Math.max(Math.abs(x), Math.abs(z)) < (w / 2) * k : Math.hypot(x, z) < (w / 2) * 1.1 * k;
  },
  rund: ([r, h], o) => DRIN.turm([(2 * r * 1.02) / 1.1, h], { ...o, ecken: 8 }),
  ruine: ([w, krone], { tief = 0 }) => (x, y, z) => {
    if (Math.abs(x) > w / 2 || z > 0.05 || z < -Math.max(tief, 1.1)) return false;
    if (z > -1.1) return y < kronenhoehe(krone, x);
    const seite = x < 0 ? krone.at(-1)[1] : krone[0][1];
    return (w / 2 - Math.abs(x) < 1.1 || z < 1.1 - tief) && y < seite * 0.8;
  },
  mauer: ([pts, h], { zinnen: mit }) => (x, y, z) => y < h + (mit ? 1.1 : 0) && pts.slice(1).some(([x1, z1], i) => {
    const [x0, z0] = pts[i];
    const l = Math.hypot(x1 - x0, z1 - z0);
    const [ex, ez] = [(x1 - x0) / l, (z1 - z0) / l];
    const laengs = (x - x0) * ex + (z - z0) * ez;
    return laengs > -0.55 && laengs < l + 0.55 && Math.abs((x - x0) * ez - (z - z0) * ex) < 0.75;
  }),
};

/**
 * Wo in einer Wand, br breit, die Fenster sitzen: gleichmäßig verteilt, aber nur, wo kein Turm, keine Mauer und kein Nachbarhaus
 * davorsteht (frei(u) = Stelle von −br / 2 bis br / 2). Sonst steckten sie halb darin.
 */
function fensterplaetze(br, frei) {
  const n = Math.round(br / 0.25);
  const aus = [];
  let von = 0;
  for (let i = 0; i <= n; i++) {
    if (i < n && frei(-br / 2 + (br / n) * (i + 0.5))) continue;
    // neben einem anderen Teil bleibt ein Stück Wand stehen
    const [a, c] = [von ? (br / n) * von + 0.3 : 0, i < n ? (br / n) * i - 0.3 : br];
    const zahl = c - a < 1.9 ? 0 : Math.max(1, Math[c - a < br ? 'round' : 'floor']((c - a) / 3.6));
    for (let k = 0; k < zahl; k++) aus.push(-br / 2 + a + ((c - a) / zahl) * (k + 0.5));
    von = i + 1;
  }
  return aus;
}

/**
 * Je Art ein Teil einer Burg bauen (Maße und Besonderheiten: burgformen.js). u = so tief reicht seine Mauer. frei(ry, u, v, y0, y1):
 * Steht an der Wand, die nach ry schaut, an der Stelle u, v vor der Mitte, von y0 bis y1 über der Kuppe nichts anderes?
 */
const TEIL = {
  haus(b, [w, d, h, g], u, wand, dach, o, frei) {
    const { F, G } = b;
    const near = !b.lod;
    const y = KUPPE + h;
    F.box(0, u, 0, w, y - u, d, wand, { g: G0 });
    const art = o.dach ?? 'sattel';
    if (art === 'walm') b.hip(0, y, 0, w, d, g, dach, { oe: 0.5 });
    else if (art === 'flach') b.dach(() => F.box(0, y - 0.05, 0, w + 0.7, g, d + 0.7, dach, { bottom: true }));
    else if (art === 'zinnen') {
      for (const s of [-1, 1]) {
        if (near || s > 0) zinnen(b, -w / 2, w / 2, y - 0.02, s * (d / 2 - 0.42), 0.8, wand);
        b.at(s * (w / 2 - 0.42), 0, 0, Math.PI / 2, () => zinnen(b, -d / 2 + 0.9, d / 2 - 0.9, y - 0.02, 0, 0.8, wand));
      }
    } else {
      b.gable(0, y, 0, w, d, g, dach, { axis: 'x', oe: 0.4, og: o.stufen ? -0.45 : 0.3, ridge: near });
      for (const s of [-1, 1]) b.at((s * w) / 2, 0, 0, (s * Math.PI) / 2, () => {
        if (!o.stufen) return F.extrude([[-d / 2, y], [d / 2, y], [0, y + g]], -0.3, 0, wand);
        // Treppengiebel: fünf Stufen je Seite, die oberste überragt den First
        const n = 5;
        const pts = [[-d / 2, y - 0.5], [d / 2, y - 0.5]];
        for (let i = 0; i < n; i++) for (const k of [0, 1]) pts.push([(d / 2) * (1 - (i + k * 0.86) / n), y + ((i + 1) * (g + 0.9)) / n]);
        F.extrude([...pts, ...pts.slice(2).reverse().map(([x, q]) => [-x, q])], -0.62, 0.03, wand);
      });
    }
    // Fenster vorn und an den beiden Giebelseiten
    const reihen = o.reihen ?? 2;
    const hoch = (h - 1.4) / reihen;
    for (const [ry, br, vor] of [[0, w, d / 2], [-Math.PI / 2, d, w / 2], [Math.PI / 2, d, w / 2]]) b.at(0, 0, 0, ry, () => {
      const hf = Math.min(2.1, hoch * 0.6);
      for (let k = 0; k < reihen; k++) {
        const y0 = 1.4 + k * hoch;
        for (const x of fensterplaetze(br, (q) => frei(ry, q, vor + 0.05, y0, y0 + hf))) G.rect(x, KUPPE + y0, vor + 0.05, 1.25, hf, NBG.pane);
      }
    });
    const gauben = near ? (o.gauben ?? 0) : 0;
    for (let i = 0; i < gauben; i++) {
      const steil = g / (d / 2);
      const [x, z] = [-w / 2 + (w / gauben) * (i + 0.5), d * 0.27];
      const fuss = y + (d / 2 - z) * steil;
      if (![-0.9, 0, 0.9].every((q) => frei(0, x + q, z + 0.13, fuss - KUPPE, fuss - KUPPE + 1.4))) continue;
      b.dach(() => F.box(x, fuss - 0.5, z - 1.1, 1.8, 2.0, 2.4, dach));
      G.rect(x, fuss + 0.15, z + 0.13, 1.0, 1.0, NBG.pane);
    }
  },
  turm(b, [w, h], u, wand, dach, o, frei) {
    const n = o.ecken ?? 4;
    const r = w / 2;
    const y = KUPPE + h;
    const near = !b.lod;
    if (n === 4) b.F.box(0, u, 0, w, y - u, w, wand, { g: G0 });
    else b.F.lathe(0, u, 0, [[r / Math.cos(Math.PI / n), 0], [r / Math.cos(Math.PI / n), y - u]], wand, { seg: n, a0: Math.PI / n, facet: true });
    const br = Math.min(1.1, w * 0.2);
    for (let k = h - 5; k > 6; k -= 7) if ([-0.7, 0, 0.7].every((q) => frei(0, q * br, r + 0.05, k, k + 1.9))) b.G.rect(0, KUPPE + k, r + 0.05, br, 1.9, NBG.pane);
    if (o.aufsatz) {
      const [aw, ah] = o.aufsatz;
      oben(b, y, r, n, wand, dach, { oben: 'platt' }, w);
      b.F.box(0, y, 0, aw, ah, aw, wand, { g: G0 });
      if (near) for (const x of [-1.4, 1.4]) b.G.rect(x, y + ah - 3.2, aw / 2 + 0.05, 0.9, 1.7, NBG.pane);
      return oben(b, y + ah, aw / 2, 4, wand, dach, o, w);
    }
    return oben(b, y, r, n, wand, dach, o, w + h);
  },
  rund(b, [r, h], u, wand, dach, o, frei) {
    const y = KUPPE + h;
    const near = !b.lod;
    const n = o.ecken ?? (near ? 16 : 8); // (Naturstein rundet auf ein Vielfaches von vier)
    b.F.cyl(0, u, 0, r * 1.02, r, y - u, wand, { seg: n, g: G0 });
    // leere Fenster in einer Turmruine, sonst Scharten, links und rechts auf der Mitte einer Turmseite (vorn liegt eine Kante)
    const reihen = o.loecher ?? (r > 2.6 && near ? 1 : 0);
    for (let k = 0; k < reihen; k++) for (const s of [-1, 1]) {
      const yf = KUPPE + h * (0.42 + 0.3 * k);
      const vor = r * (1 + (0.02 * (y - yf)) / (y - u)) * Math.cos(Math.PI / n) + 0.04;
      const [ry, br, hf] = [(s * (n > 8 ? 3 : 1) * Math.PI) / n, o.loecher ? 1.3 : 0.4, o.loecher ? 2.2 : 1.6];
      if ([-0.7, 0, 0.7].every((q) => frei(ry, q * br, vor, yf - KUPPE, yf - KUPPE + hf))) b.at(0, 0, 0, ry, () => b.G.rect(0, yf, vor, br, hf, NBG.pane));
    }
    return oben(b, y, r, n, wand, dach, o.ecken ? { ...o } : o, r + h);
  },
  ruine(b, [w, krone], u, wand, _dach, o) {
    const [spalten, reihen] = o.fenster ?? [0, 0];
    const t = 1.1;
    const hoehe = (x) => kronenhoehe(krone, x);
    const loecher = [];
    const oberste = Math.max(...krone.map((q) => q[1]));
    for (let k = 0; k < reihen; k++) for (let i = 0; i < spalten; i++) {
      const [x, y] = [-w / 2 + (w / spalten) * (i + 0.5), 1.6 + ((oberste - 2.6) / reihen) * k];
      const hoch = Math.min(2.8, ((oberste - 2.6) / reihen) * 0.62);
      if (Math.min(hoehe(x - 0.8), hoehe(x + 0.8)) > y + hoch + 1.9) loecher.push([x, y, 1.6, hoch]);
    }
    b.F.box(0, u, -t / 2, w, KUPPE - u, t, wand, { k: 0.88, skip: 't' });
    ruinenwand(b, w, KUPPE, t, krone, wand, loecher);
    if (!o.tief) return;
    // die drei anderen Mauern, hinten niedriger
    const [l, r] = [krone.at(-1)[1], krone[0][1]];
    for (const [x, z, ry, br, a, c, hinten] of [[-w / 2 + 0.02, -o.tief / 2, -Math.PI / 2, o.tief, l, l * 0.8, 0], [w / 2 - 0.02, -o.tief / 2, Math.PI / 2, o.tief, r * 0.8, r, 1], [0, -o.tief + 0.03, Math.PI, w - 0.06, l * 0.8, r * 0.8, 2]]) b.at(x, 0, z, ry, () => {
      const kr = hinten === 2 ? [[br / 2, a], [0.1 * br, Math.min(a, c) * 0.72], [-br / 2, c]] : [[br / 2 - 0.05, a], [-br / 2 + 0.05, c]];
      b.F.box(0, u, -t / 2, br - 0.1, KUPPE - u, t, wand, { k: 0.88, skip: 't' });
      ruinenwand(b, br - 0.1, KUPPE, t, kr, wand);
    });
  },
};

/** Die Burg bauen, C: Farbe je Name, D: Farbe je Dach (alle: die übliche), form aus burgformen.js. */
function* burg(b, C, D, { teile, breit = 0, fels }) {
  const netz = yield* (fels ? schlossfelsen(b, { top: KUPPE, x0: -34, x1: 34, z0: CZ + 16, z1: CZ - 15, halb: 80, tief: 138, wand: [0.5, 0.8], fels, weite: 10.6, nadel: 0.12, grob: 1.2 }) : burghuegel(b, { top: 46, cz: CZ, breit }));
  yield;
  // So tief liegt der Hang unter einem Teil, der bis r um (x, z) reicht
  const tief = (x, z, r) => {
    let y = KUPPE;
    for (let i = 0; i < 12; i++) for (const k of [0.5, 1.08]) y = Math.min(y, netz.hoehe(x + k * r * Math.sin((i * Math.PI) / 6), CZ + z + k * r * Math.cos((i * Math.PI) / 6)));
    return y - 0.8;
  };
  // Was alles steht, damit die Fenster des einen Teils nicht im anderen stecken
  const stueck = teile.map(([art, ...m]) => {
    const o = typeof m.at(-1) === 'object' && !Array.isArray(m.at(-1)) ? m.pop() : {};
    const [x, z] = art === 'mauer' ? [0, 0] : m.splice(0, 2);
    const dreh = o.vorn ? Math.PI / 2 : ((o.dreh ?? 0) * Math.PI) / 180;
    const [c, s, drin] = [Math.cos(dreh), Math.sin(dreh), DRIN[art](m, o)];
    return { art, m, o, x, z, dreh, drin: (qx, y, qz) => drin((qx - x) * c - (qz - z) * s, y, (qx - x) * s + (qz - z) * c) };
  });
  const freiVor = (p) => (ry, u, v, y0, y1) => {
    const [c, s] = [Math.cos(p.dreh + ry), Math.sin(p.dreh + ry)];
    const [x, z] = [p.x + u * c + v * s, p.z - u * s + v * c];
    return stueck.every((q) => q === p || !(q.drin(x, y0, z) || q.drin(x, y1, z)));
  };
  let hoechste = 0;
  let nr = 0;
  for (const p of stueck) {
    const { art, m, o } = p;
    if (nr++ % 4 === 3) yield;
    const wand = C[o.f ?? FARBE[art]];
    const dach = D[o.d] ?? D.alle;
    if (art === 'mauer') {
      const [pts, h] = m;
      pts.slice(1).forEach(([x1, z1], i) => {
        const [x0, z0] = pts[i];
        const l = Math.hypot(x1 - x0, z1 - z0);
        const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
        const u = Math.min(...[0, 0.25, 0.5, 0.75, 1].map((k) => tief(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, 1.6)));
        // (jedes Stück ein wenig anders dick und hoch, sonst lägen an den Ecken zwei Flächen in einer Ebene)
        b.at(mx, 0, CZ + mz, Math.atan2(-(z1 - z0), x1 - x0), () => {
          const y = KUPPE + h + 0.05 * (i % 3);
          if (u < y - 0.5) b.F.box(0, u, 0, l + 1.1, y - u, 1.4 + 0.06 * (i % 2), wand, { g: G0 });
          if (o.zinnen) zinnen(b, -l / 2, l / 2, y - 0.02, 0, 1.3, wand);
        });
      });
      continue;
    }
    const { x, z } = p;
    const halb = { haus: () => Math.hypot(m[0], m[1]) / 2, turm: () => m[0] * 0.71, rund: () => m[0], ruine: () => m[0] / 2 }[art]();
    let u = tief(x, z, halb);
    if (art === 'ruine' && o.tief) u = Math.min(u, tief(x, z - o.tief, halb));
    b.at(x, 0, CZ + z, p.dreh, () => TEIL[art](b, m, u, wand, dach, o, freiVor(p)));
    const h = art === 'haus' ? m[2] + m[3] : art === 'ruine' ? Math.max(...m[1].map((q) => q[1])) : m[1] + (o.g ?? 1.9) + (o.aufsatz?.[1] ?? 0) + (o.stange ?? 0);
    hoechste = Math.max(hoechste, h);
  }
  return { w: fels ? 160 : 200, d: fels ? 138 : 170, h: Math.ceil(KUPPE + hoechste + 0.6) };
}

const TEILE = ['ring', 'rund', 'palas', 'turm'];

/** Alle Burgen am Hang anmelden (wahrzeichen-kueste-alpen-sammel.js, damit die Reihenfolge der Wahrzeichen bleibt). */
export function burgen() {
  const anmelden = (name, places, form, { putz = [], aus = 'bruchstein', dach = SCHIEFER, daecher = {}, ...farbe }) => {
    const namen = [...new Set([...TEILE, ...Object.keys(farbe)])].filter((t) => t !== 'mauer');
    const glatt = (t) => putz.includes(farbe[t] === undefined ? 'mauer' : t);
    const C = Object.fromEntries(namen.map((t) => [t, (glatt(t) ? (x) => x : vomFoto)(farbe[t] ?? farbe.mauer)]));
    const steine = { [aus]: [...new Set(namen.filter((t) => !glatt(t)).map((t) => C[t]))] };
    landmark(name, { places, slot: 'skyline', far: true, title: 'Burg', strahler: KUPPE, ...steine }, (b) => burg(b, C, { alle: dach, ...daecher }, form));
  };
  // Wo keine bestimmte Burg gemeint ist (landmarks.js), steht eine verputzte
  anmelden('burgBerg', [], FORMEN.burgBerg, { mauer: PUTZ, putz: ['mauer'] });
  for (const [ort, wie] of Object.entries(BURGEN)) anmelden('burg-' + ort, [ort], FORMEN[ort], wie);
}
